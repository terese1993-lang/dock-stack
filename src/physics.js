// World units are metres and seconds. Positive y points down, positive angles clockwise.
(function (root) {
  'use strict';
  const P = root.planck;
  if (!P) throw new Error('Load planck.min.js before physics.js');
  const V = P.Vec2;
  const DT = 1 / 120, GRAVITY = 9.81;
  const CABLE = 1.45, GRIP = 1.5, HEIGHT = 5.65;
  const RELOAD = 0.4;
  const WIND_DECAY = 3;
  const BIRD_RADIUS = 0.28, RAM_IMPULSE = 2;
  const SHIP_SPEEDS = [0, 0.30, 0.45, 0.60, 0.72]; // peak horizontal speed in m/s
  const RAMP_SECONDS = 1.8;
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const sizes = [[2.12, 1.5], [2.36, 1.32], [1.88, 1.73], [2.65, 1.02], [1.32, 1.95], [1.55, 1.18]];
  // Each group of six ships every profile once. First encounter is always the same.
  const order = [0, 1, 2, 3, 5, 4, 0, 4, 1, 2, 5, 3, 0, 2, 3, 4, 1, 5];
  const levels = [
    {speed: 3.8, accel: 30, damping: 7.5, brake: 5.5, reach: 1.36, drift: [0.25, 0.33, 0.42]},
    {speed: 4.0, accel: 31, damping: 6.8, brake: 5.1, reach: 1.90, drift: [0.40, 0.50, 0.60]},
    {speed: 4.2, accel: 32, damping: 5.5, brake: 4.7, reach: 2.12, drift: [0.53, 0.65, 0.78]},
    {speed: 4.4, accel: 33, damping: 4.8, brake: 4.2, reach: 2.40, drift: [0.65, 0.80, 0.95]}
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
    constructor(onEvent, {seed, wind = true, raids = true} = {}) {
      this.onEvent = typeof onEvent === 'function' ? onEvent : () => {};
      this._seed = seed;
      this._windEnabled = wind;
      this._raidsEnabled = raids;
      this.reset();
    }

    get nextSize() { return sizes[this.nextKind].slice(); }
    get level() { return Math.min(levels.length, 1 + Math.floor(this.score / 4)); }

    reset() {
      this.tide = {stage: 0, x: 0, previous: 0, vx: 0, phase: 0,
        rate: 0, amplitude: 1.5, targetRate: 0, targetSpeed: 0};
      this._rampStart = this._rampTime = 0;
      this._world = new P.World(V(0, GRAVITY));
      this._windState = (this._seed ?? Math.random() * 0x100000000) >>> 0;
      this.windDrift = 0;
      this.raider = null;
      this._platform = this._world.createKinematicBody(V(0, 0.75));
      // Compensate for Box2D's rounded collision skin at resting contacts.
      this._platform.createFixture(P.Box(2.3925, 0.7425), {friction: 0.86, restitution: 0.035});
      this._trolley = this._world.createKinematicBody(V(0, -HEIGHT - GRIP - CABLE));
      this._world.on('pre-solve', (contact) => this._collision(contact));
      this._pieces = [];
      this.boxes = [];
      this._display = [];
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

    _nextWind() {
      if (!this.score || !this._windEnabled) return 0;
      // Shuffle the direction within each pair to avoid long one-sided runs.
      // Draw once per load, independent of frame rate, particles and aim time.
      this._windState = (Math.imul(this._windState, 1664525) + 1013904223) >>> 0;
      const sign = this.score % 2 ? (this._windState & 0x10000 ? 1 : -1) : -Math.sign(this.windDrift);
      const strengths = levels[this.level - 1].drift.filter(d => d !== Math.abs(this.windDrift));
      return sign * strengths[Math.floor(this._windState / 0x100000000 * strengths.length)];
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
      this._flight = null;
      // A stunned bird may still be leaving as the next load arrives.
      if (!this.raider?.prevPhase) this.raider = null;
      // Left on 9, right on 12, then switch sides every other load.
      const raid = this._raidsEnabled && (id === 9 || (id >= 12 && id % 2 === 0));
      this._raid = raid ? {id, dir: id === 9 || id % 4 === 2 ? 1 : -1, y, wait: 0.35} : null;
      this.windDrift = this._nextWind();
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
      this._flight = {body, box: b};
      if (this.windDrift) {
        // Model shelter lower down: the wind adds velocity A*t*exp(-k*t²).
        // Its integral over a nominal fall is windDrift. Neither the player's
        // horizontal momentum nor the position of a support enters this force.
        const fallTimeSq = 2 * (HEIGHT - b.h / 2) / GRAVITY;
        const k = WIND_DECAY / fallTimeSq;
        const acceleration = 2 * k * this.windDrift / (1 - Math.exp(-WIND_DECAY));
        this._flight.gust = {k, force: body.getMass() * acceleration, age: 0};
      }
      this._trolley.setLinearVelocity(V(0, 0));
      this._load.previous = {x: b.x, y: b.y, a: b.a};
      this._pieces.push(this._load);
      this._display.push({...b});
      this.boxes.push(b);
      this._load = this.held = this._joint = this._yoke = null;
      this._quiet = 0;
      this.phase = 'fall';
      this.onEvent({type: 'drop', ...b});
      return true;
    }

    // Interpolate released cargo between the last two fixed ticks. The same
    // pose drives drawing, refraction and pier contacts, never the solver.
    sampleBoxes() {
      const f = clamp(this._accumulator / DT, 0, 1);
      for (let i = 0; i < this._pieces.length; i++) {
        const {box, previous} = this._pieces[i], pose = this._display[i];
        pose.x = previous.x + (box.x - previous.x) * f;
        pose.y = previous.y + (box.y - previous.y) * f;
        pose.a = previous.a + (box.a - previous.a) * f;
        pose.vx = box.vx;
        pose.vy = box.vy;
        pose.omega = box.omega;
      }
      return this._display;
    }

    samplePlatformX() {
      const t = this.tide;
      return t.previous + (t.x - t.previous) * clamp(this._accumulator / DT, 0, 1);
    }

    _updateCruise() {
      const t = this.tide;
      const stage = Math.min(Math.floor(this.score / 3), SHIP_SPEEDS.length - 1);
      if (stage === t.stage) return;
      this._rampStart = t.rate;
      this._rampTime = 0;
      t.stage = stage;
      t.targetSpeed = SHIP_SPEEDS[stage];
      t.targetRate = t.targetSpeed / t.amplitude;
    }

    _moveBarge() {
      const t = this.tide;
      if (!t.stage) return;
      // Preserve phase through each acceleration. Planck moves the deck by
      // velocity, and contact friction alone carries the load through turns.
      if (this._rampTime < RAMP_SECONDS) {
        this._rampTime = Math.min(RAMP_SECONDS, this._rampTime + DT);
        const u = this._rampTime / RAMP_SECONDS;
        t.rate = this._rampStart + (t.targetRate - this._rampStart) * u * u * (3 - 2 * u);
      }
      t.phase = (t.phase + t.rate * DT) % (2 * Math.PI);
      t.previous = t.x;
      t.vx = (t.amplitude * Math.sin(t.phase) - t.x) / DT;
      this._platform.setLinearVelocity(V(t.vx, 0));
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
      this._moveBarge();
      if (this.phase === 'aim') this._drive(input);
      if (this._flight && this._flight.gust) {
        const gust = this._flight.gust;
        const u = gust.k * (gust.age + DT / 2) ** 2;
        this._flight.body.applyForceToCenter(V(gust.force * (1 - 2 * u) * Math.exp(-u), 0), true);
        gust.age += DT;
      }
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
      this.tide.x = this._platform.getPosition().x;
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
        const {box: b, previous} = piece;
        previous.x = b.x;
        previous.y = b.y;
        previous.a = b.a;
        readBox(piece);
        if (input.scene && this.phase !== 'over' && b.vy > .18) {
          input.scene.contact(b, (hit,x,y,drag) => {
            // A breakable surface gives way after one contact. Apply a small
            // opposing impulse at the actual strike, never snap the load back.
            // Once supported by the platform, a tipping box is governed
            // by its existing contacts, even when it clips some scenery.
            if (drag && this._flight?.box === b && b.vy > 1) {
              const j = Math.min(1.28, b.vy * drag) * piece.body.getMass();
              piece.body.applyLinearImpulse(V(0,-j), V(x,y), true);
              readBox(piece);
            }
            this.onEvent({type:'scenery',id:b.id,x,y,hit});
          });
        }
        const relativeVX = b.vx - this.tide.vx;
        if (relativeVX * relativeVX + b.vy * b.vy > 0.065 ** 2 || Math.abs(b.omega) > 0.05) still = false;
        if (!lost && b.y > 1.5) lost = b;
      }
      if (this._impact) {
        this._lastImpact = this._elapsed;
        const hit = this._impact;
        this._impact = null;
        this.onEvent(hit);
      }
      if (this.raider?.prevPhase || (!lost && (this._raid || this.raider))) this._flyby(input.viewWidth);
      if (this.phase === 'over') return;
      if (lost) {
        this.phase = 'over';
        this._flight = this._raid = null;
        if (!this.raider?.prevPhase) this.raider = null;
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

    _flyby(viewWidth) {
      if (this._raid) {
        this._raid.wait -= DT;
        if (this._raid.wait > 1e-9) return;
        const {id, dir, y} = this._raid;
        this._raid = null;
        // Fix the route at warning time. It never tracks the player's crane.
        const half = Number.isFinite(viewWidth) && viewWidth > 0 ? viewWidth / 2 : 9;
        const side = Math.max(half * 0.45, Math.min(half * 0.64, half - 2));
        const x = -dir * side;
        this.raider = {id, dir, x, y: y + 2.4, phase: 'warn', age: 0,
          base: y, half, side, speed: side / 0.65};
        this.onEvent({type: 'swoop', id, dir, x, y: y + 2.4, power: 0.8});
        return;
      }
      const r = this.raider;
      const oldY = r.y;
      r.age += DT;
      if (r.phase === 'warn') {
        const a = r.age * 2 * Math.PI;
        r.x = -r.dir * (r.side - 0.23 * (1 - Math.cos(a)));
        r.y = r.base + 2.4 + 0.19 * Math.sin(a);
        if (this._flight && this._birdContact(r, this._flight, oldY)) return;
        if (r.age >= 1 - 1e-9) {
          r.phase = 'dive';
          r.age = 0;
        }
      } else if (r.phase === 'dive') {
        const f = Math.min(1, r.age / 0.32);
        r.x = r.dir * (r.speed * r.age - r.side);
        r.y = r.base + 2.4 - 1.95 * f * f * (3 - 2 * f);
        const piece = this._load || this._flight;
        if (piece && this._birdContact(r, piece, oldY)) return;
        if (r.dir * r.x >= r.half - 0.5) {
          r.phase = 'exit';
          r.age = 0;
        }
      } else if (r.phase === 'stunned') {
        // Peel away to one side below the crate, then recover into the climb.
        const t = Math.min(1, r.age), left = 1 - t;
        r.x = r.hitX + r.kick * (1 - left ** 6) + r.vx * t * left ** 2;
        r.y = r.hitY + 2 * (1 - left ** 3) + 5 * r.power * t * left - 1.25 * t * t;
        // Keep the breast clear while the rotating bottom edge passes over it.
        // Resolve any remaining overlap on the bird alone.
        if (this._flight?.box.id === r.id) {
          const {body, box} = this._flight;
          const p = body.getLocalPoint(V(r.x, r.y));
          const dx = Math.max(0, Math.abs(p.x) - box.w / 2);
          if (dx < BIRD_RADIUS && p.y > 0) {
            const limit = box.h / 2 + Math.sqrt(BIRD_RADIUS ** 2 - dx ** 2);
            if (p.y < limit) {
              const outside = body.getWorldPoint(V(p.x, limit));
              r.x = outside.x;
              r.y = outside.y;
            }
          }
        }
        if (t >= 1 - 1e-9) {
          r.phase = 'exit';
          r.age = 0;
          r.speed = Math.max(r.speed, (r.half + 1 - r.dir * r.x) / 0.8);
        }
      } else if (r.phase === 'bounce') {
        const f = Math.min(1, r.age / 0.85);
        r.x = r.hitX + (-r.dir * (r.half + 1) - r.hitX) * f * (0.35 + 0.65 * f);
        r.y = r.hitY - 1.75 * f - 0.45 * Math.sin(Math.PI * f);
        if (f >= 1 - 1e-9) this.raider = null;
      } else {
        const takeoff = r.prevPhase ? Math.min(1, r.age / 0.15) : 1;
        r.x += r.dir * r.speed * takeoff * DT;
        r.y -= 3 * DT;
        if (r.dir * r.x >= r.half + 1) this.raider = null;
      }
    }

    _birdContact(r, piece, oldY) {
      const {body, box} = piece;
      // Test the breast circle in the rotated crate's frame, ignoring the yoke.
      const p = body.getLocalPoint(V(r.x, r.y));
      const hit = V(clamp(p.x, -box.w / 2, box.w / 2), clamp(p.y, -box.h / 2, box.h / 2));
      if ((p.x - hit.x) ** 2 + (p.y - hit.y) ** 2 > BIRD_RADIUS ** 2) return false;
      const point = body.getWorldPoint(hit);
      // Only a downward-facing contact from a descending, unsupported crate
      // can stun. A side swipe during the dive still pushes the crate.
      const down = r.y - point.y;
      const vy = body.getLinearVelocityFromWorldPoint(point).y;
      if (piece === this._flight && box.vy > 0 && vy > Math.max(0, (r.y - oldY) / DT) &&
          r.y > box.y && down > Math.abs(r.x - point.x)) {
        r.prevPhase = r.phase;
        r.prevAge = r.age;
        r.phase = 'stunned';
        r.age = 0;
        r.hitX = r.x;
        r.hitY = r.y;
        r.power = clamp(vy / 6, 0.4, 1);
        r.vx = box.vx;
        // Slip out by the nearer edge, allowing for the crate's motion.
        const side = Math.sign(p.x - 0.1 * box.vx * Math.abs(box.vx)) || r.dir;
        const room = r.half - side * r.x - 0.6;
        r.kick = room >= 0.5 ? side * Math.min(2.1, room) : -side * 2.1;
        this.onEvent({type: 'airStun', id: r.id, dir: r.dir, x: r.x, y: r.y, power: r.power});
        return true;
      }
      if (r.phase !== 'dive') return false;
      body.applyLinearImpulse(V(r.dir * RAM_IMPULSE, 0), point, true);
      readBox(piece);
      r.phase = 'bounce';
      r.age = 0;
      r.hitX = r.x;
      r.hitY = r.y;
      this.onEvent({type: 'ram', id: r.id, dir: r.dir, x: point.x, y: point.y,
        power: Math.min(1, RAM_IMPULSE / body.getMass())});
      return true;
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
      if (!contact.isTouching()) return;
      const a = contact.getFixtureA().getBody(), b = contact.getFixtureB().getBody();
      // End both wind and raid eligibility even if impact audio is on cooldown.
      if (this._flight && (a === this._flight.body || b === this._flight.body)) this._flight = null;
      if (this._elapsed - this._lastImpact < 0.095) return;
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
        rim: (!first || !second) && Math.abs((first || second).x - this._platform.getPosition().x) > 2.4,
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
      this._updateCruise();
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
