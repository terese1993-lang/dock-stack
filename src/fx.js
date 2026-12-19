(() => {
  'use strict';
  const {sin, cos, exp, PI, max, min} = Math;
  const clamp = x => max(0, min(1, x));
  const out = x => 1 - (1 - clamp(x)) ** 3;
  const paths = new Map();

  function ink(c, fill, d, edge, width) {
    if (!paths.has(d)) paths.set(d, new Path2D(d));
    const p = paths.get(d);
    if (edge) {
      c.strokeStyle = edge;
      c.lineWidth = width;
      c.stroke(p);
    }
    c.fillStyle = fill;
    c.fill(p);
  }

  function glow(c, x, y, rx, ry, alpha) {
    if (alpha <= 0) return;
    c.save();
    c.translate(x, y);
    c.scale(rx, ry);
    c.globalAlpha *= alpha;
    const light = c.createRadialGradient(0, 0, 0, 0, 0, 1);
    light.addColorStop(0, '#ffffc1');
    light.addColorStop(0.28, '#ffb528b0');
    light.addColorStop(0.64, '#ff571641');
    light.addColorStop(1, '#ff481500');
    c.fillStyle = light;
    c.fillRect(-1, -1, 2, 2);
    c.restore();
  }

  // Tapered streaks. The point sits at the head of a particle's trajectory.
  function streak(c, color, x, y, dx, dy, width) {
    const f = width / (Math.hypot(dx, dy) || 1);
    c.fillStyle = color;
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(x - dx * 0.16 + dy * f, y - dy * 0.16 - dx * f);
    c.lineTo(x - dx, y - dy);
    c.lineTo(x - dx * 0.16 - dy * f, y - dy * 0.16 + dx * f);
    c.fill();
  }

  // A shared, mottled paint dab. The irregular edge and dry flecks stay locked to
  // each turning billow. No readback of the game canvas is needed during play.
  let paints;
  function makePaints() {
    const n = 128, random = new Float32Array(n * n);
    let seed = 9625;
    for (let i = 0; i < random.length; i++) random[i] = (seed = seed * 16807 % 2147483647) / 2147483647 - 0.5;
    function grain(x, y) {
      const i = x | 0, j = y | 0, k = i + j * n;
      const f = x - i, g = y - j;
      return (random[k] + (random[k + 1] - random[k]) * f) * (1 - g)
        + (random[k + n] + (random[k + n + 1] - random[k + n]) * f) * g;
    }
    const layers = Array.from({length: 4}, () => {
      const a = document.createElement('canvas');
      a.width = a.height = n;
      return a.getContext('2d');
    });
    const maps = layers.map(c => c.createImageData(n, n));
    for (let y = 0; y < n; y++) {
      for (let x = 0; x < n; x++) {
        const k = 4 * (y * n + x);
        const large = grain(x / 22, y / 22), mid = grain(x / 7, y / 9);
        const dry = grain((x + y * 0.14) / 2.1, y / 1.7) + random[k >> 2] * 0.48;
        const brush = 0.39 * large + 0.28 * mid + 0.16 * dry;
        const radius = Math.hypot(x - 64, y - 64) / 62;
        const body = 0.73 - radius + brush;
        const edge = clamp(5 * (1 - radius));
        const soot = clamp((1 - y / n) * 0.74 + brush * 1.69 + 0.08 * dry);
        const heat = clamp(body * 1.34 + mid * 0.36 + dry * 0.17);
        const foam = clamp(0.53 + brush * 1.9 + dry * 0.69);
        maps[0].data.set([20 + 60 * soot, 27 + 54 * soot, 26 + 46 * soot, 250 * edge * clamp(body * 5.3)], k);
        maps[1].data.set([167 + 188 * heat, 46 + 187 * heat, 8 + 98 * heat ** 3, 252 * edge * clamp(body * 5.9)], k);
        maps[2].data.set([62 + 138 * foam, 98 + 115 * foam, 90 + 91 * foam, 215 * edge * clamp(body * 2.4) * foam], k);
        maps[3].data.set([9, 35, 32, 211 * edge * clamp(body * 2.6)], k);
      }
    }
    return layers.map((c, i) => { c.putImageData(maps[i], 0, 0); return c.canvas; });
  }

  function dab(c, kind, x, y, w, h, angle, alpha) {
    if (alpha < 0.006) return;
    c.save();
    c.globalAlpha *= clamp(alpha);
    c.translate(x, y);
    c.rotate(angle);
    c.drawImage(paints[kind], -w, -h, w * 2, h * 2);
    c.restore();
  }

  // The pressure front reaches the water first. Only brief cinders leave it.
  function burst(c, t, b) {
    const k = out(t / 0.2);
    if (t > 0.28) return;
    c.save();
    c.globalAlpha *= clamp(1.24 - t * 4.4);
    for (const ray of b.rays) {
      const x = ray.x * ray.r * k, y = ray.y * ray.r * k;
      const f = 0.08 + 0.13 * (1 - k);
      streak(c, '#e28236ae', x, y, x * f, y * f, ray.w);
      streak(c, '#ffe9a7bf', x, y, x * f * 0.68, y * f * 0.68, ray.w * 0.4);
    }
    c.restore();
  }

  function smoke(c, t, b) {
    for (const w of b.soot) {
      const age = t - w.at;
      const u = age / w.life;
      if (u <= 0 || u >= 1) continue;
      const swell = out(age / 0.47);
      const r = w.r * (0.17 + swell * 0.78 + u * 0.43);
      const x = w.x * swell + age * (0.74 + 0.24 * w.spin);
      const y = -w.y * swell - age * 1.38;
      const opacity = clamp(age * 10) * (1 - u ** 1.8);
      dab(c, 0, x, y, w.flip * r, r * 0.93, w.spin * (u + 0.1), opacity * 0.94);
      dab(c, 0, x + r * 0.32 * w.flip, y - r * 0.27, r * 0.61, r * 0.69, -u * 1.4, opacity * 0.68);
    }
  }

  function flame(c, t, b) {
    if (t >= 0.71) return;
    glow(c, 0, -0.88, 3.43, 2.17, clamp(1.06 - 1.84 * t) * 0.66);
    for (const f of b.fire) {
      const age = t - f.at;
      const u = age / f.life;
      if (u < 0 || u >= 1) continue;
      const k = out(age / 0.195);
      const r = f.r * (0.13 + 0.87 * k) * (1 - u ** 2);
      const x = f.x * k, y = -0.35 - f.y * k - u * 0.86;
      const opacity = clamp((1 - u) * 2.47);
      dab(c, 1, x, y, f.flip * r, r, f.spin * (u * 1.7 + 0.32), opacity);
      dab(c, 1, x - r * 0.17, y + r * 0.17, r * 0.51, r * 0.54, u * 2.3, opacity * 0.86);
    }
    const core = (0.41 + 0.79 * out(t / 0.14)) * clamp((0.58 - t) * 3.8);
    dab(c, 1, 0, -0.46, 1.44 * core, core * 0.86, -0.08, core);
    glow(c, 0, -0.51, core * 2.26, core * 1.67, clamp(1.56 - 3.8 * t));
  }

  // A stroke tapers at both ends, unlike a strip of solid colour along the waterline.
  function ripple(c, x, y, w, h, tint) {
    c.fillStyle = tint;
    c.beginPath();
    c.moveTo(x - w, y);
    c.quadraticCurveTo(x - w * 0.31, y - h * 0.51, x + w * 0.07, y - h * 0.22);
    c.lineTo(x + w * 0.52, y - h * 0.35);
    c.lineTo(x + w, y + h * 0.03);
    c.quadraticCurveTo(x + w * 0.25, y + h * 0.28, x - w * 0.18, y + h * 0.17);
    c.lineTo(x - w * 0.53, y + h * 0.29);
    c.fill();
  }

  function wakes(c, t, b) {
    const heat = clamp(1.17 - 1.73 * t);
    // A dark trough under the plume and a broken, foreshortened reflection.
    dab(c, 3, 0, 0.22, 3.35, 0.94, 0, 0.83 * clamp(1.28 - t));
    if (heat > 0) {
      glow(c, 0, 0.29, 2.02, 0.91, heat * 0.31);
      glow(c, 0, 0.80, 1.47, 1.24, heat * 0.11);
      const alpha = c.globalAlpha;
      for (const s of b.glints) {
        const flick = 0.69 + 0.31 * sin(s.ph + 13 * t);
        const x = s.x + 0.13 * sin(s.ph * 2 + 7 * t);
        const y = s.y + 0.025 * cos(s.ph + 5 * t);
        c.globalAlpha = alpha * heat * flick * (1 - 0.5 * y);
        ripple(c, x, y, s.w * flick, s.h * 1.39, '#dd722763');
        ripple(c, x - s.w * 0.18, y, s.w * 0.51, s.h * 0.67, s.warm ? '#ffd678ce' : '#f4953fb0');
      }
      c.globalAlpha = alpha;
    }
    const alpha = c.globalAlpha;
    for (const s of b.ripples) {
      const u = (t - s.at) / s.life;
      if (u <= 0 || u >= 1) continue;
      const r = 0.28 + (1 - (1 - u) ** 2) * s.dist;
      const x = s.x * r + 0.049 * sin(s.ph + 6 * t);
      const y = s.y * r + s.offset + 0.023 * sin(s.ph + 4 * t);
      const light = 0.72 + 0.28 * cos(s.ph + 8 * t);
      const near = s.y > 0;
      c.globalAlpha = alpha * clamp(u * 15) * (1 - u ** 1.68) * light * (near ? 0.76 : 0.43);
      const w = s.w * (0.44 + u * 0.97);
      ripple(c, x, y + 0.035, w * 1.35, s.h * 1.75, '#001b19b0');
      ripple(c, x, y, w, s.h, heat > 0.36 && Math.abs(x) < 1.16 ? '#d29751c8' : '#8db6a592');
      if (near && s.h > 0.044) ripple(c, x - w * 0.22, y - 0.011, w * 0.31, s.h * 0.43, '#c5cfadab');
    }
    c.globalAlpha = alpha;
  }

  // A fan of translucent sheets stretches out, breaks into spray, then folds back
  // into the foreground foam. All positions are offsets from the strike point.
  function water(c, t, b) {
    const alpha = c.globalAlpha;
    const hot = clamp(1.36 - 2.7 * t);
    for (const j of b.jets) {
      const u = (t - j.at) / j.life;
      if (u <= 0 || u >= 1) continue;
      const h = j.h * (1 - exp(-9 * u)) * (1 - u ** 1.57);
      const w = j.w * (0.19 + 0.81 * out(u * 1.05));
      const k = clamp(u * 15) * clamp((1 - u) * 3);
      const x = j.x + j.side * u * 0.68;
      const a = j.side * Math.atan2(-h, w);
      dab(c, 3, x + j.side * w * 0.53, j.floor - h * 0.31, w * 0.74, 0.16 + h * 0.36, a, 0.67 * k);
      dab(c, 2, x + j.side * w * 0.64, j.floor - h * 0.54, w * 0.77, 0.19 + 0.34 * h, a, 0.67 * k);
      dab(c, 2, x + j.side * w * 0.86, j.floor - h * 0.83, w * 0.46, 0.13 + 0.19 * h, a, 0.47 * k);
      c.save();
      c.translate(x, j.floor);
      c.scale(j.side, 1);
      for (const f of j.flecks) {
        const d = f.d + 0.058 * sin(f.ph + 3 * u);
        const xr = w * d, yr = -h * d * f.slope;
        const len = f.len * (1 - u * 0.48);
        const dx = w * len, dy = h * len * (1.58 - d);
        c.globalAlpha = alpha * k * f.opacity;
        const shade = hot > f.light && d < 0.64 ? '#e4ad61' : f.tint;
        c.strokeStyle = shade;
        c.lineWidth = f.size;
        c.beginPath();
        c.moveTo(xr, yr);
        c.quadraticCurveTo(xr - dx * 0.54, yr + dy * 0.24, xr - dx, yr + dy);
        c.stroke();
      }
      c.restore();
    }
    for (const f of b.foam) {
      const u = (t - f.at) / f.life;
      if (u <= 0 || u >= 1) continue;
      const k = sin(PI * u) ** 0.61;
      const x = f.x * (0.33 + out(u)), y = f.floor - f.h * k;
      dab(c, 2, x, y, f.r * (0.76 + u), f.r * 0.56 * k, f.roll, k * 0.81);
      c.globalAlpha = alpha * k * 0.64;
      ripple(c, x, y + 0.01, f.r * 0.51, 0.018 + f.r * 0.06, '#a6c8ad91');
      ripple(c, x + f.r * 0.24, y - 0.056 * k, f.r * 0.19, 0.023, '#d2dfbaa7');
      c.globalAlpha = alpha;
    }
  }

  function scatter(c, t, b) {
    for (const p of b.bits) {
      const age = t - p.at;
      if (age < 0 || age >= p.life) continue;
      const u = age / p.life;
      const drag = (1 - exp(-age * p.drag)) / p.drag;
      const g = 9.81 / p.drag;
      const x = p.x + p.vx * drag, y = p.y + p.vy * drag + g * (age - drag);
      if (b.blast && y > 0.33) continue;
      const vx = p.vx * (1 - p.drag * drag);
      const vy = p.vy * (1 - p.drag * drag) + 9.81 * drag;
      c.save();
      c.globalAlpha *= clamp((1 - u) * 4);
      if (p.type === 0) {
        const dt = min(age + 0.011, b.blast ? 0.026 : 0.059) * (1 - 0.64 * u);
        streak(c, b.blast ? '#f5812c88' : '#fb551b', x, y, vx * dt, vy * dt, p.r * 1.7);
        streak(c, u < 0.57 ? '#fff2ac' : '#ffac33', x, y, vx * dt * 0.78, vy * dt * 0.78, p.r);
      } else if (p.type === 1) {
        c.translate(x, y);
        c.rotate(p.spin * age);
        c.scale(p.r, p.r * (0.25 + Math.abs(sin(age * 8 + p.spin)) * 0.58));
        ink(c, '#382722ed', 'M-1-.25L.6-.54L1 .04L.15 .53L-.89 .32Z', '#1b211c9e', 0.14);
        ink(c, u < 0.55 ? '#ed942e' : '#958163', 'M-1-.25L.6-.54L1 .04L.44-.22L-.33-.06Z');
      } else {
        c.translate(x, y);
        c.rotate(Math.atan2(vy, vx));
        c.scale(p.r * (1 + Math.hypot(vx, vy) * 0.24), p.r);
        c.globalAlpha *= 0.68;
        ink(c, '#829f8f', 'M-1 0Q.2-1.55 .85-.52Q1.49.86 .17.87Z');
        ink(c, '#c3c9a8', 'M-1 0Q.2-1.55 .85-.52L.87-.19Q.42-.58-1 0Z');
      }
      c.restore();
    }
  }

  // Sample trajectories once per event so paused frames and variable dt do not flicker.
  function event(e) {
    const blast = e.type === 'blast';
    const p = clamp(e.power ?? 1);
    const b = {x: e.x, y: e.y, blast, p, t: 0, bits: [], soot: [], jets: [], rays: [], fire: [], foam: [], ripples: [], glints: []};
    const pick = (a, z) => a + Math.random() * (z - a);
    const side = i => i % 2 ? -1 : 1;
    const strength = blast ? 1 : 0.34 + p * 0.66;
    for (let i = 0; i < (blast ? 49 : 3 + p * 11); i++) {
      const a = pick(0.07, blast ? 1.53 : 0.69);
      const v = (blast ? pick(4, 16) : pick(2.15, 8.65)) * strength;
      b.bits.push({type: 0, at: pick(0, blast ? 0.17 : 0.034), x: blast ? pick(-0.39, 0.39) : 0, y: blast ? pick(-0.44, -0.15) : 0,
        vx: side(i) * cos(a) * v, vy: -sin(a) * v, r: pick(0.011, blast ? 0.023 : 0.033) * strength,
        life: blast ? pick(0.31, 0.96) : pick(0.17, 0.41) * strength, drag: 2.7});
    }
    if (!blast) return b;
    for (let i = 0; i < 32; i++) {
      const a = pick(0.02, 3.13);
      b.rays.push({x: cos(a), y: -sin(a), r: pick(1.12, 2.97), w: pick(0.008, 0.036)});
    }
    for (let i = 0; i < 13; i++) {
      const a = (0.07 + (i % 7) * 0.146) * PI;
      const k = i < 7 ? 1 : 0.51;
      const flip = side(i), spin = pick(-1.1, 1.1);
      b.soot.push({at: pick(0, 0.2), life: pick(1.06, 1.39), x: 1.76 * cos(a) * k,
        y: 0.43 + sin(a) * k * pick(1.1, 1.77), r: pick(0.9, 1.51), spin, flip});
      b.fire.push({at: i === 0 ? 0 : pick(0, 0.081), life: pick(0.34, 0.66), x: 1.42 * cos(a) * k,
        y: 1.22 * sin(a) * k, r: pick(0.78, 1.53), spin, flip});
    }
    for (let i = 0; i < 12; i++) {
      const row = Math.floor(i / 2);
      const flecks = [];
      for (let j = 0; j < 21; j++) {
        flecks.push({d: pick(0.25, 1.09), slope: pick(0.59, 1.17), ph: pick(0, 6.28),
          len: pick(0.014, 0.25), size: pick(0.009, 0.043), opacity: pick(0.12, 0.58),
          light: pick(0.09, 2.9), tint: ['#58826f', '#9fbca2', '#d1d6ac', '#486b5c'][j % 4]});
      }
      b.jets.push({side: side(i), x: side(i) * pick(0.04, 0.52), floor: row * 0.046,
        w: pick(0.96, 1.71) + row * 0.26, h: (2.1 - row * 0.32) * pick(0.76, 1.06),
        at: pick(0.015, 0.071) + row * 0.013, life: pick(0.48, 0.87), flecks});
    }
    for (let i = 0; i < 43; i++) {
      b.foam.push({at: pick(0.02, 0.41), life: pick(0.53, 0.98), r: pick(0.18, 0.52),
        x: side(i) * pick(0, 2.36), floor: pick(0.02, 0.38), h: pick(0.019, 0.176), roll: pick(-0.39, 0.39)});
    }
    for (let i = 0; i < 155; i++) {
      const a = pick(0, 2 * PI), row = i % 4;
      b.ripples.push({x: cos(a), y: sin(a) * 0.155, offset: pick(0.03, 0.24), dist: 4.67 - row * 0.54 + pick(-0.1, 0.13),
        at: row * 0.129 + pick(0, 0.082), life: pick(0.86, 1.13), w: pick(0.08, 0.51), h: pick(0.016, 0.067), ph: pick(0, 6.28)});
      const y = pick(0.02, 1.79);
      b.glints.push({x: (pick(-1, 1) + pick(-1, 1)) * (0.97 - y * 0.28), y, w: pick(0.047, 0.39),
        h: pick(0.018, 0.072), ph: pick(0, 6.28), warm: i % 4 === 0});
    }
    for (let i = 0; i < 153; i++) {
      const wood = i < 12;
      b.bits.push({type: wood ? 1 : 2, at: pick(0.03, wood ? 0.115 : 0.27), x: side(i) * pick(0, 0.84),
        y: wood ? -0.55 : 0.04, vx: side(i) * pick(1.1, 6.5), vy: pick(wood ? -8.94 : -7.68, -1.28),
        r: wood ? pick(0.06, 0.14) : pick(0.008, 0.033), spin: pick(-19, 19),
        life: pick(0.77, 1.29), drag: wood ? 0.65 : 1.42});
    }
    return b;
  }

  globalThis.DockFX = class DockFX {
    constructor() {
      if (!paints && globalThis.document) paints = makePaints();
      this.reset();
    }
    reset() { this.events = []; }
    emit(e) {
      if (e.type !== 'impact' && e.type !== 'blast') return;
      if (e.type === 'impact' && e.power <= 0) return;
      if (this.events.length >= 12) this.events.shift();
      this.events.push(event(e));
    }
    draw(c, dt = 0) {
      for (let i = 0; i < this.events.length;) {
        const b = this.events[i];
        const t = b.t += max(0, dt);
        if (t + 1e-9 >= (b.blast ? 1.6 : 0.45)) {
          this.events.splice(i, 1);
          continue;
        }
        i++;
        c.save();
        c.translate(b.x, b.y);
        c.lineJoin = 'round';
        if (b.blast) {
          wakes(c, t, b);
          burst(c, t, b);
          smoke(c, t, b);
          flame(c, t, b);
          water(c, t, b);
        } else {
          const a = clamp(1 - t * 6.7) * b.p;
          glow(c, 0, 0, 0.26 + 0.84 * b.p, 0.14 + 0.37 * b.p, a);
          if (a > 0) {
            streak(c, '#ffed93', a * 1.04, 0, a * 2.08, 0, 0.067 * a);
            streak(c, '#fffde2', 0, -a * 0.31, 0, -a * 0.57, 0.059 * a);
          }
        }
        scatter(c, t, b);
        c.restore();
      }
    }
  };
})();
