// World units are metres and seconds. Positive y points down, positive angles clockwise.
(function (root) {
  'use strict';
  const P = root.planck;
  if (!P) throw new Error('Load planck.min.js before physics.js');
  const V = P.Vec2;
  const DT = 1 / 120;
  const CABLE = 1.45, GRIP = 1.5, HEIGHT = 5.65;
  const RELOAD = 0.4;
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const sizes = [[2.12, 1.5], [2.36, 1.32], [1.88, 1.73], [2.65, 1.02], [1.32, 1.95], [1.55, 1.18]];
  // Each group of six ships every profile once. First encounter is always the same.
  const order = [0, 1, 2, 3, 5, 4, 0, 4, 1, 2, 5, 3, 0, 2, 3, 4, 1, 5];
  const levels = [
    {speed: 3.8, accel: 30, damping: 7.5, brake: 5.5, reach: 1.36},
    {speed: 4.0, accel: 31, damping: 6.8, brake: 5.1, reach: 1.90},
    {speed: 4.2, accel: 32, damping: 5.5, brake: 4.7, reach: 2.12},
    {speed: 4.4, accel: 33, damping: 4.8, brake: 4.2, reach: 2.40}
  ];

  function readBox(piece) {
    const { body, box } = piece;
    const p = body.getPosition();
    // The grabber shifts the centre of mass. Report the velocity at the box centre.
    const v = body.getLinearVelocityFromLocalPoint(V(0, 0));
    box.x = p.x;
    box.y = p.y;
    box.a = body.getAngle();
    box.vx = v.x;
    box.vy = v.y;
    box.omega = body.getAngularVelocity();
  }

  function topEdge(b) {
    return b.y - 0.5 * (b.h * Math.abs(Math.cos(b.a)) + b.w * Math.abs(Math.sin(b.a)));
  }

  class YardPhysics {
    constructor(onEvent) {
      this.onEvent = typeof onEvent === 'function' ? onEvent : () => {};
      this.reset();
    }

    get nextSize() { return sizes[this.nextKind].slice(); }
    get level() { return Math.min(levels.length, 1 + Math.floor(this.score / 4)); }

    reset() {
      this._world = new P.World(V(0, 9.81));
      this._platform = this._world.createBody({position: V(0, 0.75)});
      // Compensate for Box2D's rounded collision skin at resting contacts.
      this._platform.createFixture(P.Box(2.3925, 0.7425), {friction: 0.86, restitution: 0.035});
      this._trolley = this._world.createKinematicBody(V(0, -HEIGHT - GRIP - CABLE));
      this._world.on('pre-solve', (contact) => this._collision(contact));
      this._pieces = [];
      this.boxes = [];
      this.crane = {x: 0, y: -HEIGHT - GRIP - CABLE};
      this.score = 0;
      this.points = 0;
      this.top = 0;
      this.nextKind = order[0];
      this._limit = 4.6;
      this._elapsed = 0;
      this._accumulator = 0;
      this._quiet = 0;
      this._reload = null;
      this._impact = null;
      this._lastImpact = -1;
      this._spawn();
    }

    _spawn() {
      const kind = this.nextKind;
      const [w, h] = this.nextSize;
      const id = this.score + 1;
      const x = this.crane.x, y = this.top - HEIGHT;
      const body = this._world.createDynamicBody({position: V(x, y), angularDamping: levels[this.level-1].damping});
      // Keep the nominal mass at 1 kg per square metre despite the skin inset.
      const fw = w - 0.015, fh = h - 0.015;
      body.createFixture(P.Box(fw / 2, fh / 2), {
        density: (w * h) / (fw * fh), friction: 0.76, restitution: 0.115
      });
      this.held = {id, x, y, w, h, a: 0, vx: 0, vy: 0, omega: 0, kind};
      body.setUserData(this.held);
      // The yoke is part of the same rigid body until the cable is released.
      const gap = GRIP - h / 2;
      this._yoke = body.createFixture(P.Box(0.43, gap / 2, V(0, -GRIP + gap / 2), 0), {
        density: 0.255 / (gap * 0.86), isSensor: true
      });
      this._joint = this._world.createJoint(new P.DistanceJoint({
        length: CABLE, localAnchorA: V(0, 0), localAnchorB: V(0, -GRIP)
      }, this._trolley, body));
      this._load = {box: this.held, body};
      this.nextKind = order[id % order.length];
      this.phase = 'aim';
      if (this.score) this.onEvent({type: 'spawn', id, kind, x, y});
    }

    drop() {
      if (this.phase !== 'aim' || !this.held) return false;
      const b = this.held, body = this._load.body;
      this._world.destroyJoint(this._joint);
      body.destroyFixture(this._yoke);
      body.setAngularDamping(0.025);
      body.setLinearVelocity(V(b.vx, b.vy));
      body.setAngularVelocity(b.omega);
      body.setAwake(true);
      this._trolley.setLinearVelocity(V(0, 0));
      this._pieces.push(this._load);
      this.boxes.push(b);
      this._load = this.held = this._joint = this._yoke = null;
      this._quiet = 0;
      this.phase = 'fall';
      this.onEvent({type: 'drop', ...b});
      return true;
    }

    step(dt, input = {}) {
      if (!Number.isFinite(dt) || dt <= 0) return;
      this._limit = input.limit > 0 && Number.isFinite(input.limit) ? input.limit : 4.6;
      // Bound catch-up after a background tab is restored.
      this._accumulator += Math.min(dt, 0.25);
      while (this._accumulator >= DT - 1e-10) {
        this._accumulator -= DT;
        this._elapsed += DT;
        this._tick(input);
      }
    }

    _drive({axis, target}) {
      const limit = this._limit;
      const x = this.crane.x;
      const {speed, accel, brake} = levels[this.level-1];
      const point = Number.isFinite(target);
      const dx = point ? clamp(target, -limit, limit) - x : 0;
      const goal = point
        ? Math.sign(dx) * Math.min(speed, Math.sqrt(2 * accel * Math.abs(dx)), Math.abs(dx) / DT)
        : speed * clamp(axis || 0, -1, 1);
      const vx = this._trolley.getLinearVelocity().x;
      // The trolley brakes sharply on key-up. The suspended load can still swing past it.
      const dv = accel * DT * (!point && (goal === 0 || goal * vx < 0) ? 1.5 : 1);
      let next = vx + clamp(goal - vx, -dv, dv);
      if (point && Math.abs(dx) < DT * Math.abs(next) && next * dx >= 0) next = dx / DT;
      if (Math.abs(x) <= limit + 1e-6) next = (clamp(x + next * DT, -limit, limit) - x) / DT;
      else next = -Math.sign(x) * Math.min(speed, (Math.abs(x) - limit) / DT);
      this._trolley.setLinearVelocity(V(next, 0));

      // Hydraulic anti-sway damper between the moving trolley and load.
      // Gravity and the off-centre cable anchor supply the restoring torque.
      const body = this._load.body;
      const relative = next - body.getLinearVelocity().x;
      body.applyForceToCenter(V(body.getMass() * brake * relative, 0), true);
    }

    _tick(input) {
      const lastX = this.crane.x;
      if (this.phase === 'aim') this._drive(input);
      if (this._reload) {
        const r = this._reload;
        r.time += DT;
        const f = Math.min(1, r.time / RELOAD);
        const ease = f * f * (3 - 2 * f);
        this._trolley.setLinearVelocity(V(
          (r.x0 + (r.x - r.x0) * ease - this.crane.x) / DT,
          (r.y0 + (r.y - r.y0) * ease - this.crane.y) / DT
        ));
      }
      this._world.step(DT, Math.min(80, 16 + this._pieces.length * 3), 8);
      const pivot = this._trolley.getPosition();
      this.crane.x = pivot.x;
      this.crane.y = pivot.y;
      if (this._load) {
        readBox(this._load);
        if (Math.abs(lastX) < this._limit - 1e-6 && Math.abs(pivot.x) >= this._limit - 1e-6) {
          const power = clamp(Math.abs(this.held.vx) / levels[this.level-1].speed, 0.2, 1);
          this.onEvent({type:'bump', id:this.held.id, x:pivot.x, y:pivot.y, side:Math.sign(pivot.x), power});
        }
      }
      let still = true, lost = null;
      for (const piece of this._pieces) {
        readBox(piece);
        const b = piece.box;
        if (b.vx * b.vx + b.vy * b.vy > 0.065 ** 2 || Math.abs(b.omega) > 0.05) still = false;
        if (!lost && b.y > 1.5) lost = b;
      }
      if (this._impact) {
        this._lastImpact = this._elapsed;
        const hit = this._impact;
        this._impact = null;
        this.onEvent(hit);
      }
      if (this.phase === 'over') return;
      if (lost) {
        this.phase = 'over';
        this._reload = null;
        this._trolley.setLinearVelocity(V(0, 0));
        this._blast(lost);
        this.onEvent({type: 'over', id: lost.id, x: lost.x, y: lost.y, score: this.score, points: this.points});
      } else if (this._reload) {
        if (this._reload.time >= RELOAD - 1e-9) {
          this._reload = null;
          this._trolley.setLinearVelocity(V(0, 0));
          this._spawn();
        }
      } else if (this.phase === 'fall') {
        this._quiet = still ? this._quiet + DT : 0;
        if (this._quiet >= 0.32) this._land();
      }
    }

    _blast(source) {
      const origin = V(source.x, source.y);
      const radius = 9;
      for (const piece of this._pieces) {
        const {body, box} = piece;
        if (box === source) continue;
        const dx = box.x - origin.x, dy = box.y - origin.y;
        const distance = Math.hypot(dx, dy);
        if (distance < 1e-6 || distance >= radius) continue;
        // Apply the pressure pulse at the facing panel, so the body's own mass
        // and inertia determine both the displacement and the spin.
        const p = body.getLocalPoint(origin);
        const hit = body.getWorldPoint(V(
          clamp(p.x, -box.w * 0.45, box.w * 0.45),
          clamp(p.y, -box.h * 0.45, box.h * 0.45)
        ));
        const impulse = 90 * (1 - distance / radius) ** 2;
        body.applyLinearImpulse(V(dx * impulse / distance, dy * impulse / distance), hit, true);
        readBox(piece);
      }
      this.onEvent({type: 'blast', id: source.id, x: origin.x, y: origin.y, power: 1});
    }

    _collision(contact) {
      if (this._elapsed - this._lastImpact < 0.095 || !contact.isTouching()) return;
      const a = contact.getFixtureA().getBody(), b = contact.getFixtureB().getBody();
      if (!a.getUserData() && !b.getUserData()) return;
      const m = contact.getWorldManifold(null);
      if (!m || !m.pointCount) return;
      const p = m.points[0], q = m.points[m.pointCount - 1];
      const point = V((p.x + q.x) / 2, (p.y + q.y) / 2);
      const va = a.getLinearVelocityFromWorldPoint(point), vb = b.getLinearVelocityFromWorldPoint(point);
      const speed = (va.x - vb.x) * m.normal.x + (va.y - vb.y) * m.normal.y;
      if (speed < 1 || (this._impact && speed <= this._impact.speed)) return;
      const first = a.getUserData(), second = b.getUserData();
      this._impact = {type: 'impact', id: Math.max(first ? first.id : 0, second ? second.id : 0),
        x: point.x, y: point.y, power: Math.min(1, speed / 10.5), speed};
    }

    _land() {
      const {box, body} = this._pieces[this._pieces.length - 1];
      let offset = null, touching = false, supportWidth = 0, normalY = 0;
      for (let edge = body.getContactList(); edge; edge = edge.next) {
        if (!edge.contact.isTouching()) continue;
        touching = true;
        const contact = edge.contact;
        const manifold = contact.getWorldManifold(null);
        if (!manifold || !manifold.pointCount) continue;
        // Contact normals point from fixture A to B. Score against a supporting
        // face underneath, never a side wall that the cargo happens to touch.
        const down = manifold.normal.y * (contact.getFixtureA().getBody() === body ? 1 : -1);
        const p = edge.other.getPosition();
        if (down > 0.5 && p.y > box.y && (offset === null || Math.abs(box.x - p.x) < Math.abs(offset))) {
          offset = box.x - p.x;
          normalY = down;
          const base = edge.other.getUserData();
          supportWidth = base ? Math.max(base.w * Math.abs(Math.cos(base.a)), base.h * Math.abs(Math.sin(base.a))) : 4.8;
        }
      }
      // A box wedged between two sides can rest without a support directly below.
      if (!touching) return;
      this.top = this.boxes.reduce((t, b) => Math.min(t, topEdge(b)), 0);
      this.score++;
      const error = offset === null ? Infinity : Math.abs(offset);
      const alignment = Math.min(normalY, Math.abs(Math.cos(box.a)));
      const perfect = error <= 0.14 && alignment >= Math.cos(3 * Math.PI / 180);
      const steady = error <= supportWidth / 4 && alignment >= Math.cos(8 * Math.PI / 180);
      const grade = perfect ? 'perfect' : steady ? 'steady' : 'tilted';
      const gain = perfect ? 100 : steady ? 60 : 20;
      this.points += gain;
      const extra = this.level === 1 ? (this.score === 1 ? 0 : 0.44) : (this.score * 5 % 7) * 0.09;
      const approach = levels[this.level - 1].reach + extra;
      const x = (this.score % 2 ? -1 : 1) * Math.min(approach, this._limit * 0.84);
      const y = this.top - HEIGHT - GRIP - CABLE;
      this._reload = {x0: this.crane.x, y0: this.crane.y, x, y, time: 0};
      this.onEvent({type: 'land', id: box.id, x: box.x, y: box.y, score: this.score,
        points: this.points, grade, gain, perfect, offset, top: this.top});
    }
  }

  root.YardPhysics = YardPhysics;
})(globalThis);
