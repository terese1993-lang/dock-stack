(() => {
  'use strict';

  // Local coordinates face right. The toes are at y=0 and the crown at y=-100.
  const ink = '#162536', pi = Math.PI, { sin, cos } = Math;
  const clamp = x => Math.max(0, Math.min(1, x));
  const ease = x => (x = clamp(x), x * x * (3 - 2 * x));
  const pulse = (t, a, b, edge) => ease((t - a) / edge) * ease((b - t) / edge);
  const paths = new Map();

  function paint(c, color, d, rim = 0) {
    if (!paths.has(d)) paths.set(d, new Path2D(d));
    const path = paths.get(d);
    if (rim) {
      c.lineWidth = rim;
      c.strokeStyle = ink;
      c.stroke(path);
    }
    c.fillStyle = color;
    c.fill(path);
  }

  function oval(c, color, x, y, rx, ry = rx) {
    c.fillStyle = color;
    c.beginPath();
    c.ellipse(x, y, rx, ry, 0, 0, 2 * pi);
    c.fill();
  }

  function foot(c, x, step, lift, tuck, near) {
    const tx = x + step - tuck * 11, ty = -lift - tuck * 20;
    c.beginPath();
    c.moveTo(x + 4, -21);
    c.lineTo(x - 1, -10 - tuck * 11);
    c.lineTo(tx, ty - 2);
    c.lineTo(tx + 10, ty);
    c.moveTo(tx - 5, ty);
    c.lineTo(tx, ty - 2);
    c.lineTo(tx + 5, ty + 1);
    c.strokeStyle = ink;
    c.lineWidth = 6;
    c.stroke();
    c.strokeStyle = near ? '#ff8e72' : '#c65d62';
    c.lineWidth = 3.6;
    c.stroke();
    if (near) oval(c, '#fcbe57', x - 1, -10 - tuck * 11, 3.4, 2.4);
  }

  function foldedWing(c, pied) {
    paint(c, '#405068', 'M13 -52C-6 -78 -46 -57 -70 -25L-57 -27L-62 -22Q-33 -19 -6 -30Q20 -32 13 -52Z', 4);
    paint(c, '#7f94a3', 'M-63 -29L-34 -48L-22 -44L-51 -29L-33 -34L-46 -28L-29 -30L-36 -26L-55 -25L-46 -31Z');
    paint(c, pied ? '#eee7d5' : '#b6c8c9', 'M-47 -42Q-24 -72 4 -59Q22 -51 9 -37L8 -40Q3 -33 -7 -34L-6 -36Q-20 -28 -47 -32L-41 -36L-51 -35Z');
    paint(c, pied ? '#abaea5' : '#8597aa', 'M-40 -36L-7 -46L-11 -41L7 -44L1 -39L-6 -39L-6 -36Q-22 -31 -42 -33Z');
    paint(c, '#253447', 'M-31 -54L-38 -49L-34 -39L-31 -33L-24 -33Q-32 -44 -31 -54ZM-17 -59L-24 -57Q-25 -43 -17 -35L-10 -36Q-18 -49 -17 -59Z');
    paint(c, '#fff9dd', 'M-33 -53Q-17 -66 1 -59L6 -55Q-13 -61 -33 -53ZM-12 -54L-1 -57L3 -54L-7 -51ZM-6 -48L4 -51L2 -48Z');
    if (pied) paint(c, '#5e6b83', 'M-4 -60L3 -59L9 -53L4 -54L6 -50Q-2 -52 -4 -60ZM-13 -45L-6 -47L-8 -43Z');
  }

  // A view along the wing on the upstroke, with the far wing angled forward.
  function openWing(c, pied, beat, spread, far) {
    c.save();
    c.translate(far ? 4 : -2, -54);
    c.rotate(far ? .54 : -.18 + .17 * cos(beat));
    const reach = sin(beat + (far ? .13 : 0));
    c.transform((far ? .76 : 1) * (.68 + .32 * spread), 0, .21 * cos(beat),
      (far ? .84 : 1) * reach * spread, 0, 0);
    paint(c, far ? '#465c70' : '#667d93', 'M15 1Q26 -34 2 -58Q-23 -92 -57 -99Q-51 -86 -43 -80L-63 -90Q-59 -78 -44 -70L-67 -79Q-62 -67 -47 -59L-66 -67Q-60 -53 -45 -49L-61 -53Q-57 -44 -42 -39L-53 -40Q-44 -22 -29 -19Q-28 -3 -6 5Z', 4);
    paint(c, far ? '#8197a7' : '#bfced1', 'M-54 -96L-10 -66L-21 -65ZM-57 -85L-20 -62L-28 -62ZM-59 -74L-23 -54L-34 -56ZM-58 -62L-21 -46L-35 -49ZM-54 -50L-26 -39L-39 -41Z');
    paint(c, far ? '#556c82' : (pied ? '#fff6dd' : '#d3dcd4'), 'M-1 8Q-24 0 -30 -26L-38 -34L-28 -34L-40 -44L-28 -44L-36 -55L-20 -51L-29 -65L-13 -58L-16 -68Q19 -47 17 -13Q22 5 -1 8Z');
    paint(c, far ? '#33445b' : '#334760', 'M-27 -29Q-12 -28 8 -43L10 -38Q-6 -23 -22 -22ZM-22 -18Q-1 -19 14 -32L15 -26Q1 -13 -16 -12Z');
    if (!far) paint(c, '#faf3d7', 'M-33 -90Q8 -65 15 -31L7 -43L10 -35Q-2 -66 -33 -90Z');
    c.restore();
  }

  function head(c, pied, shut, crumb) {
    paint(c, '#d89459', 'M13 -4Q30 -4 34 7L15 8Z', 4);
    paint(c, '#ffcf80', 'M17 -3Q27 -2 32 4L19 2Z');
    paint(c, pied ? '#677184' : '#3e5165', 'M-18 8C-25 -7 -13 -21 1 -19Q20 -18 19 -2Q20 12 6 16Q-9 19 -18 8Z', 3);
    paint(c, '#7f94a7', 'M-17 -4Q-11 -21 6 -17L14 -12Q2 -16 -9 -7L-10 -10Z');
    paint(c, pied ? '#f7f0db' : '#c9dbd6', 'M-18 1Q-18 -16 -1 -19Q14 -19 18 -8L10 -11L9 -8Q0 -14 -8 -7L-7 -11L-13 -4L-13 -7Z');
    paint(c, '#21334a', 'M-15 7Q-4 11 10 5L15 6Q4 20 -15 7Z');
    paint(c, '#fff4d8', 'M15 1Q15 -7 22 -5L25 -1L20 2Z');
    if (shut) {
      paint(c, ink, 'M-4 -3Q4 1 11 -4Q6 6 -4 -3Z');
    } else {
      oval(c, '#112133', 4, -3, 8.1);
      oval(c, '#ffb445', 4, -3, 6.7);
      oval(c, '#171c2c', 5, -3.4, 4.7);
      oval(c, '#fff9e3', 6.5, -5.6, 2);
    }
    if (crumb) paint(c, '#ffbc48', 'M26 6L37 1L39 6L28 10Z', 2);
  }

  function breast(c, pied, hx, hy, low) {
    // The throat joins the moving head to a fixed shoulder.
    c.beginPath();
    c.moveTo(-48, -39);
    c.bezierCurveTo(-29, -69, hx - 24, hy + 26 - 42 * low, hx - 16, hy - 6);
    c.lineTo(hx + 16, hy);
    c.bezierCurveTo(hx + 12, hy + 18, 47, -40 + 20 * low, 26, -22);
    c.bezierCurveTo(5, -3, -28, -14, -48, -39);
    c.closePath();
    c.strokeStyle = ink;
    c.lineWidth = 5;
    c.stroke();
    c.fillStyle = pied ? '#e5dfcb' : '#94a4b3';
    c.fill();
    paint(c, pied ? '#aaabb2' : '#62758c', 'M-39 -33Q-12 -22 16 -25L13 -22L28 -25Q9 -3 -24 -22Z');
    paint(c, '#fff4d7', 'M17 -25Q30 -34 33 -43Q35 -30 17 -25Z');
    c.save();
    c.translate(hx, hy);
    c.rotate(1.04 * low);
    paint(c, '#22555e', 'M-16 -4L15 0Q14 18 16 24L13 23L9 32L5 29L-4 36L-10 31L-15 33L-18 20L-24 18Q-17 12 -16 -4Z');
    paint(c, '#78669b', 'M-15 14L12 10L14 21L9 26L6 23L0 31L-6 28L-14 30Z');
    paint(c, '#28aaa0', 'M-17 4Q-10 15 15 8L13 19L9 18L3 24L0 22L-8 27L-10 20L-16 22Z');
    paint(c, '#93f8cb', 'M-14 11L-4 17L-9 19ZM2 18L14 12L8 20ZM-7 22L0 20L-5 25Z');
    c.restore();
  }

  // Show the chest and both wings during a bank, keeping the turn continuous.
  function frontView(c, pied, beat, turn) {
    c.save();
    c.rotate(.43 * turn);
    const flap = sin(beat);
    for (const side of [-1, 1]) {
      c.save();
      c.scale(side, 1);
      c.translate(12, -4);
      c.rotate(.37 - 1.06 * flap);
      c.scale((1 - .22 * flap * flap) * (1 - .38 * Math.abs(turn)), .87 + .2 * cos(beat));
      paint(c, '#859aac', 'M-8 5Q17 -26 56 -17L101 -3L83 1L97 6L76 7L89 12L67 12L75 17L47 15Q19 22 -8 5Z', 4);
      paint(c, pied ? '#fff4de' : '#d5e0dc', 'M-5 2Q16 -26 55 -17L88 -6L49 -11L62 -4L44 -6L55 1L40 0L46 7L26 6L25 12L-2 6Z');
      paint(c, '#40536a', 'M25 -16L31 -18L39 13L31 13ZM37 -17L42 -17L51 13L44 13Z');
      c.restore();
    }
    oval(c, ink, 0, -1, 26, 25);
    oval(c, pied ? '#e2ddce' : '#98aabe', 0, -1, 23, 23);
    paint(c, '#32867e', 'M-18 -7L-16 -19L17 -19L18 -7L12 2L9 0L2 8L-3 4L-7 7Z');
    c.translate(turn * 11, -17);
    oval(c, ink, 0, 0, 19, 18);
    oval(c, '#506379', 0, 0, 17, 16);
    paint(c, pied ? '#fff5dc' : '#acbec7', 'M-16 -5Q0 -27 16 -5Q0 -13 -16 -5Z');
    for (const x of [-11, 11]) {
      oval(c, '#ffc458', x, -1, 4.6, 5.6);
      oval(c, ink, x, -1, 3.1, 4);
    }
    paint(c, '#ffc473', 'M-6 2Q0 -4 6 2L0 12Z', 2);
    c.restore();
  }

  function fries(c) {
    paint(c, '#d4792d', 'M72 -4L99 -6L100 -1L73 0ZM81 -7L101 -11L102 -6L82 -2ZM106 -5L114 -4L113 -1L105 -1Z', 2.6);
    paint(c, '#ffd775', 'M72 -5L98 -7L99 -4L73 -2ZM80 -8L101 -12L101 -9L81 -5ZM106 -6L114 -5L113 -3L106 -3Z');
  }

  function drawBird(c, bird) {
    const { time, flight, pied } = bird;
    const t = time % 13;
    const peck = pulse(t, 1.9, 2.48, .22) + pulse(t, 2.7, 3.19, .18)
      + pulse(t, 3.69, 4.18, .2) + pulse(t, 9.34, 10.04, .26);
    const preen = pulse(t, 5.23, 6.68, .39);
    const shake = pulse(t, 7.1, 7.68, .12) * sin(32 * t);
    const stretch = pulse(t, 11.35, 12.2, .24);
    // Two steps. The supporting foot stays put until the other has landed.
    const left = 14 * (ease((t - .95) / .29) - ease((t - 8.48) / .29));
    const right = 14 * (ease((t - 1.24) / .29) - ease((t - 8.19) / .29));
    const walk = (left + right) / 2;
    const liftL = sin(pi * left / 14), liftR = sin(pi * right / 14);
    let air = 0, x = walk, y = 0, yaw = 1, pitch = 0, squat = 0, bank = 0, turn = 1;
    let spread = stretch, beat = t * 21;
    if (flight) {
      const u = clamp((flight.age - .085) / flight.duration);
      const land = flight.age - flight.duration - .085;
      const arc = 4 * u * (1 - u);
      air = pulse(flight.age, 0, flight.duration + .26, .18);
      spread = Math.max(stretch, pulse(flight.age, .03, flight.duration + .32, .21));
      squat = 6 * (pulse(flight.age, 0, .115, .05) + pulse(land, -.03, .21, .08));
      beat = 1.7 + flight.age * 30;
      x = walk * (1 - ease(flight.age / .24)) + flight.range * sin(2 * pi * u);
      y = -flight.height * arc + air * 2.3 * sin(beat - .45);
      turn = cos(2 * pi * u);
      bank = ease((.56 - Math.abs(turn)) / .32);
      yaw = Math.sign(turn || 1) * (.44 + .56 * ease(Math.abs(turn) * 2));
      pitch = air * (-.46 + .76 * u - .62 * ease((u - .84) / .16) + .045 * cos(beat));
    }
    fries(c);
    if (y > -90) oval(c, 'rgba(8,19,32,.55)', x, 1, 36 * clamp(1 + y / 90), 4);
    c.translate(x, y);
    if (bank === 1) {
      c.translate(0, -45);
      frontView(c, pied, beat, turn * 4);
      return;
    }
    c.scale(yaw, 1);
    c.translate(0, -45);
    c.rotate(pitch);
    c.translate(0, 45);
    const down = peck * (1 - air), groom = preen * (1 - air);
    const stride = (liftL + liftR) * (1 - air);
    const hx = 24 + 6 * stride + 2 * sin(4 * time) + 4 * shake * (1 - air)
      + (42 - walk) * down - 19 * groom + 19 * air - 20 * bank;
    const hy = -81 + 46 * down + (7 + 3 * sin(t * 26)) * groom + 28 * air - 8 * bank;
    foot(c, 9, right - walk, 6 * liftR, air, false);
    foot(c, -9, left - walk, 6 * liftL, air, true);
    c.translate(0, squat + 5 * down - 2.5 * stride + sin(4.3 * time));
    if (spread > .02) openWing(c, pied, beat, spread, true);
    c.save();
    c.translate(-23, -38);
    c.rotate(.22 * down + .31 * air + .037 * sin(5 * time));
    paint(c, '#465672', 'M3 -11L-56 12L-51 18L-54 22L-45 25L13 8Z', 4);
    paint(c, '#abbac5', 'M-52 11L-45 20L-42 23L-37 22L-45 10L-21 0Z');
    c.restore();
    breast(c, pied, hx, hy, down);
    if (spread < 1) {
      c.save();
      c.globalAlpha *= 1 - spread;
      foldedWing(c, pied);
      c.restore();
    }
    c.save();
    c.translate(hx, hy);
    c.rotate(.62 * down + 2.36 * groom - .12 * air + .12 * shake + .06 * sin(time * 5));
    head(c, pied, time % 3.41 > 3.31 || groom > .7, !flight && ((t > 2.28 && t < 2.63) || (t > 3.98 && t < 4.39)));
    c.restore();
    if (spread > .02) openWing(c, pied, beat, spread, false);
  }

  globalThis.DockPigeons = class DockPigeons {
    constructor() { this.reset(); }
    reset() { this.birds = []; }

    scare(power) {
      const ready = this.birds.filter(b => !b.flight);
      if (!(power > 0) || !ready.length) return 0;
      const first = Math.floor(Math.random() * ready.length);
      let count = 0;
      ready.forEach((b, i) => {
        if (i !== first && Math.random() >= power) return;
        b.flight = { age: 0, arrival: .75 * Math.random(), duration: 2.65 + 1.05 * Math.random() + .65 * clamp(power),
          range: 280 + 200 * Math.random(), height: 320 + 135 * Math.random() + 225 * clamp(power) };
        count++;
      });
      return count;
    }

    draw(c, dt, spots) {
      this.birds.length = spots.length;
      c.save();
      c.lineJoin = c.lineCap = 'round';
      spots.forEach(({x, y, size, face}, i) => {
        const b = this.birds[i] || (this.birds[i] = {
          time: (i * 3.17 + Math.random() * .72), rate: .9 + Math.random() * .2,
          flight: null, pied: i % 3 === 1
        });
        if (b.flight) {
          b.flight.age += dt;
          if (b.flight.age > .25) b.time = b.flight.arrival;
          if (b.flight.age >= b.flight.duration + .33) b.flight = null;
        }
        if (!b.flight) b.time += dt * b.rate;
        c.save();
        c.translate(x, y);
        c.scale((face < 0 ? -1 : 1) * size / 100, size / 100);
        drawBird(c, b);
        c.restore();
      });
      c.restore();
    }
  };
})();
