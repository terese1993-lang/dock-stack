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
  function frontView(c, pied, beat, turn, shut = false, fry = 0) {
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
      if (shut) oval(c, ink, x, -1, 5.2, 1.8);
      else {
        oval(c, '#ffc458', x, -1, 4.6, 5.6);
        oval(c, ink, x, -1, 3.1, 4);
      }
    }
    paint(c, '#ffc473', 'M-6 2Q0 -4 6 2L0 12Z', 2);
    if (fry) potato(c, 0, 10, pi / 2 - turn, fry);
    c.restore();
  }

  function potato(c, x, y, angle, length) {
    c.save();
    c.translate(x, y);
    c.rotate(angle);
    c.scale(length, 1);
    paint(c, '#ee8722', 'M0 -7L69 -10L78 -5L77 7L5 9L0 5Z', 6);
    paint(c, '#ffcf30', 'M0 -7L69 -10L77 -5L70 2L3 5Z');
    paint(c, '#fff7a8', 'M3 -6L68 -9L64 -5L6 -1Z');
    c.restore();
  }

  function fries(c) {
    paint(c, '#d4792d', 'M72 -4L99 -6L100 -1L73 0ZM81 -7L101 -11L102 -6L82 -2ZM106 -5L114 -4L113 -1L105 -1Z', 2.6);
    paint(c, '#ffd775', 'M72 -5L98 -7L99 -4L73 -2ZM80 -8L101 -12L101 -9L81 -5ZM106 -6L114 -5L113 -3L106 -3Z');
  }

  // Draw in bird units. Feathers lose their speed and flutter, the chips keep
  // tumbling under gravity. All motion comes from the same clock as the bird.
  function scatter(c, age, power, face, withFries = true) {
    if (age > 1.25) return;
    const strength = .76 + .24 * power;
    if (age < .19) {
      c.save();
      c.translate(0, -42);
      const scale = strength * (.73 + .6 * ease(age / .12));
      c.scale(scale, scale);
      c.globalAlpha *= 1 - ease((age - .075) / .115);
      const burst = 'M-125 12L-62 -13L-99 -78L-40 -52L-34 -112L6 -58L75 -108L55 -38L133 -46L76 2L114 40L21 30L1 63L-37 31L-97 53L-72 19Z';
      paint(c, '#ffab25', burst, 8);
      c.scale(.78, .8);
      paint(c, '#fffac0', burst);
      c.restore();
    }
    const drag = (1 - Math.exp(-4.5 * age)) / 4.5;
    for (let i = 0; i < (withFries ? 11 : 8); i++) {
      const chip = i >= 8, sign = i % 2 ? -1 : 1;
      const life = chip ? .68 + (i - 8) * .08 : (.86 + .055 * i) * (withFries ? 1 : .67);
      if (age >= life) continue;
      const turn = i * 2.4 + age * (chip ? 16 : 7) * sign;
      const dx = sign * (430 + (i * 229) % 880) * strength;
      const dy = (600 + (i * 467) % 820) * strength;
      c.save();
      c.globalAlpha *= ease((life - age) / .24);
      if (chip) {
        c.translate(face * 84 + dx * .54 * age, -6 - dy * .78 * age + 1290 * age * age);
        c.rotate(turn);
        paint(c, '#f49733', 'M-23 -6L19 -6L23 -2L22 6L-21 6Z', 5);
        paint(c, '#ffeb85', 'M-22 -6H18L22 0H-21Z');
      } else {
        c.translate(sign * 28 + dx * drag + 28 * age * sin(turn), -44 - dy * drag + 306 * (age - drag));
        c.rotate(turn + .63 * sin(turn));
        c.scale(1, .55 + .45 * Math.abs(cos(turn)));
        feather(c, i % 3);
      }
      c.restore();
    }
  }

  function feather(c, white) {
    paint(c, white ? '#ffffee' : '#c2deeb',
      'M-29 5Q-8 -25 21 -3L11 -2L22 1L16 6L5 4L10 8Q-5 16 -29 5Z', 4);
    paint(c, '#728ca0', 'M-22 4Q-1 -6 30 6L29 9Q3 0 -22 4Z');
  }

  // A few loose feathers stay at the tap, with no impact flash or dizzy stars.
  function flutter(c, {x, y, size, age, reduced}) {
    c.save();
    c.translate(x, y);
    c.scale(size / 100, size / 100);
    c.globalAlpha *= 1 - ease((age - .42) / .37);
    const lift = 1 - Math.exp(-age * 8);
    for (let i = 0; i < (reduced ? 2 : 4); i++) {
      const side = i % 2 ? 1 : -1, k = age * 9 + 2.3 * i;
      const s = .43 + .09 * (i % 3);
      c.save();
      c.translate(side * (26 + (36 + i * 19) * lift) + 11 * sin(k),
        -17 - (43 + i * 16) * lift + 195 * age * age + 12 * cos(k));
      c.rotate(side * (.72 * k + .41 * sin(k)));
      c.scale(s, s * (.66 + .34 * cos(k)));
      feather(c, i !== 1);
      c.restore();
    }
    c.restore();
  }

  function stars(c, age) {
    const show = pulse(age, .26, .95, .12);
    if (!show) return;
    c.save();
    c.globalAlpha *= show;
    c.translate(19, -131);
    c.rotate(-.12 + .12 * sin(19 * age));
    c.beginPath();
    c.ellipse(0, 0, 66, 18, 0, 0, pi * 2);
    c.lineWidth = 4;
    c.strokeStyle = '#ffe27b';
    c.stroke();
    for (let i = 0; i < 3; i++) {
      const a = 12 * age + i * 2 * pi / 3;
      const r = show * (1 + .15 * sin(a));
      c.save();
      c.translate(66 * cos(a), 18 * sin(a));
      c.rotate(a * .75);
      c.scale(r, r);
      paint(c, '#ffdb37', 'M0 -23L7 -8L23 -7L11 5L14 21L0 13L-14 21L-11 5L-23 -7L-7 -8Z', 6);
      paint(c, '#ffffc7', 'M0 -19L1 -2L-17 -6L-5 -6Z');
      c.restore();
    }
    c.restore();
  }

  // Compute the ground pose once, before either collision checks or painting.
  function groundPose(time) {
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
    const stride = liftL + liftR;
    const sway = 2 * sin(4 * time), breath = sin(4.3 * time);
    const hx = 24 + 6 * stride + sway + 4 * shake + (42 - walk) * peck - 19 * preen;
    const hy = -81 + 46 * peck + (7 + 3 * sin(t * 26)) * preen;
    const bob = 5 * peck - 2.5 * stride + breath;
    const tilt = sin(time * 5);
    return { t, peck, preen, shake, stretch, left, right, walk, liftL, liftR, sway, breath, hx, hy, bob, tilt };
  }

  // Interpolate the actual joint positions, never the clock (which could run
  // backwards through several unrelated pecks and wing stretches).
  function strikePose(strike, age) {
    const f = ease((age - .02) / .2);
    if (!f) return strike.start;
    if (f === 1) return strike.rest;
    const pose = {...strike.start};
    for (const key in pose) pose[key] += (strike.rest[key] - pose[key]) * f;
    return pose;
  }

  // The second paper cup and the serving ledge are in shop tile coordinates.
  // Reproject them every frame, including during zooms and orientation changes.
  function snackPose({flight, spot, shop}) {
    const {age, flee, reduced, start} = flight;
    const beat = 1.7 + age * (reduced ? 19 : 30);
    if (flee) {
      const u = ease(age / 1.48), air = flee.air + (1 - flee.air) * ease(age / .17);
      const x = flee.x * (1 - u) + (flight.leave ? 1250 * u : 105 * sin(pi * u));
      let y = flee.y * (1 - u) - (flight.leave ? 1350 * u : 230 * sin(pi * u));
      if (flight.stun) y += 94 * pulse(flight.stun.age, 0, 1, .43);
      const turn = flee.turn + (1 - flee.turn) * ease(age / .36);
      return course(x, y, turn, beat, air * (flight.leave ? 1 : 1 - ease((age - 1.32) / .22)),
        flee.pitch * (1 - ease(age / .2)) - .41 * pulse(age, 0, 1.4, .2));
    }
    const down = ease((age - .08) / .97), back = ease((age - 1.79) / 1.2);
    const dx = (spot.x - shop.x) * 100 / spot.size - 91;
    const dy = (shop.y - spot.y) * 100 / spot.size;
    const bend = reduced ? 0 : 1;
    const x = start.walk * (1 - down) + dx * (down - back)
      + bend * (Math.min(dx * .28, 56) * sin(pi * down) + 76 * sin(2 * pi * back));
    const y = dy * (down - back) - bend * (58 * sin(pi * down) + 97 * sin(pi * back));
    const air = pulse(age, 0, 1.1, .18) + pulse(age, 1.73, 3.04, .18);
    const pitch = air * (.46 * sin(pi * down) - .48 * sin(pi * back));
    const turn = 1 - 2 * pulse(back, .09, .92, .22);
    return course(x, y, turn, beat, air, pitch);
  }

  function course(x, y, turn, beat, air, pitch) {
    const bank = ease((.56 - Math.abs(turn)) / .32);
    const yaw = Math.sign(turn || 1) * (.44 + .56 * ease(Math.abs(turn) * 2));
    return { x, y, yaw, pitch, squat: 0, bank, turn, air, spread: air, beat };
  }

  function startle(b, x, w, reduced) {
    const {spot, pose} = b;
    const start = b.flight ? flightPose(b) : course(pose.walk, 0, 1, 0, 0, 0);
    const face = spot.face < 0 ? -1 : 1;
    const unit = spot.size / 100, cx = spot.x + start.x * unit * face;
    // Go away from the finger, but turn inward near the edge of the screen.
    const side = cx < spot.size * 2 ? 1 : w - cx < spot.size * 2 ? -1 : cx > x ? 1 : -1;
    const room = (side > 0 ? w - cx : cx) / unit - 85;
    const dx = side * face * Math.max(0, Math.min(room, reduced ? 60 : 172));
    const peak = Math.max(112 - spot.y / unit, Math.min(-85, start.y - (reduced ? 104 : 229)));
    dropFry(b);
    b.flight = { age: 0, duration: 1.43, arrival: 0, start: pose, rest: groundPose(0),
      poke: {start, dx, peak, reduced} };
  }

  function startledPose({age, poke, stun}) {
    const {start, dx, peak, reduced} = poke;
    const lift = 1 - (1 - clamp(age / .49)) ** 2, land = ease((age - .48) / 1.02);
    const air = (start.air + (1 - start.air) * ease(age / .13)) * (1 - ease((age - 1.35) / .2));
    const side = Math.sign(dx || 1), returning = -Math.sign(start.x + dx || 1);
    const turn = start.turn + (side - start.turn) * ease(age / .23)
      + (returning - side) * ease((age - .35) / .31) + (1 - returning) * ease((age - 1.13) / .29);
    const beat = (start.air > 0 ? start.beat : 1.2) + age * (reduced ? 20 : 27) + 2 * pi * ease(age / (reduced ? .72 : .42));
    const x = (start.x + dx * lift) * (1 - land);
    let y = (start.y + (peak - start.y) * lift) * (1 - land) + air * ease(age / .12) * 3 * sin(beat);
    if (stun) y += Math.min(142, Math.max(0, -y * .9)) * pulse(stun.age, 0, 1, .43);
    const pitch = start.pitch * (1 - ease(age / .18))
      - .52 * pulse(age, 0, .57, .14) + .26 * sin(pi * land) - .28 * pulse(age, 1.26, 1.55, .13);
    const f = course(x, y, turn, beat, air, pitch);
    f.spread = Math.max(air, (.55 + .45 * ease(age / .08)) * (1 - ease((age - 1.39) / .23)));
    f.squat = 7 * pulse(age, 1.43, 1.67, .11);
    return f;
  }

  function dropFry(b) {
    if (b.fry) {
      const f = b.flight ? flightPose(b) : course(b.pose.walk, 0, 1, 0, 0, 0);
      const {hx, hy, bob} = headPose(b.pose, f.air, f.bank, f.squat);
      const tilt = .62 * b.pose.peck * (1 - f.air) - .12 * f.air + .06 * b.pose.tilt;
      const u = hx + 29 * cos(tilt) - 5 * sin(tilt), v = 45 + hy + bob + 29 * sin(tilt) + 5 * cos(tilt);
      const angle = f.pitch + tilt + .36 + .08 * sin(f.beat);
      b.drop = { x: f.x + f.yaw * (u * cos(f.pitch) - v * sin(f.pitch)),
        y: f.y - 45 + u * sin(f.pitch) + v * cos(f.pitch),
        angle: f.yaw < 0 ? pi - angle : angle, age: 0, length: b.fry };
    }
    b.fry = 0;
    b.eating = null;
  }

  function fleeShop(b, leave) {
    dropFry(b);
    const flee = b.flight ? flightPose(b) : course(b.pose.walk, 0, 1, 0, 0, 0);
    b.flight = { trip: true, age: 0, duration: 1.38, arrival: 0, flee, leave,
      start: b.pose, rest: groundPose(0), reduced: b.shop.reduced };
  }

  function foraging(b, dt) {
    const f = b.flight;
    if (f?.trip) {
      const t = f.age;
      b.pose = strikePose(f, t);
      if (f.flee) return;
      if (t > 1.1 && t < 1.73) {
        const reach = pulse(t, 1.1, 1.73, .24);
        const depth = 45 * b.shop.a * 100 / b.spot.size;
        b.pose = {...b.pose, peck: reach, hx: 24 + 44 * reach, hy: -81 + (59 - depth) * reach};
      }
      // Pull the chip out of the carton as the beak lifts.
      if (t >= 1.39) b.fry = .08 + .92 * ease((t - 1.39) / .33);
    } else if (b.eating != null) {
      const t = b.eating += dt;
      const gulp = pulse(t, .05, .34, .13) + pulse(t, .46, .75, .13) + pulse(t, .86, 1.18, .14);
      b.fry = 1 - (ease((t - .14) / .11) + ease((t - .55) / .11) + ease((t - .95) / .11)) / 3;
      b.pose.hy -= gulp * 12;
      b.pose.tilt -= gulp * 5;
      if (t > 1.47) b.eating = null;
    }
  }

  function crumbs(c, b) {
    if (b.drop) {
      const {x, y, age, angle, length} = b.drop;
      c.save();
      c.globalAlpha *= 1 - ease((age - .57) / .23);
      potato(c, x + age * 101, y - 106 * age + 930 * age * age, angle + age * (b.shop.reduced ? 1 : 9), length);
      c.restore();
    }
    if (b.eating == null) return;
    for (const bite of [.16, .57, .97]) {
      const t = b.eating - bite;
      if (t < 0 || t > .5) continue;
      for (let i = 0; i < (b.shop.reduced ? 1 : 4); ++i) {
        const x = 58 + (i * 68 - 39) * t, y = -91 - (i % 2 ? 87 : 12) * t + 659 * t * t;
        const r = (6.6 - i * .79) * (1 - ease((t - .34) / .16));
        oval(c, '#ad5016', x, y, r * 1.3);
        oval(c, '#ffdb4b', x, y, r);
      }
    }
  }

  // The same flight sample drives the painted bird and its collision circles.
  // Positions are relative to the perch in units of one hundredth of a bird.
  function flightPose(bird) {
    const { flight, pose } = bird;
    if (flight.poke) return startledPose(flight);
    if (flight.trip) return snackPose(bird);
    const { age, duration, range, height, stun } = flight;
    const u = clamp((age - .085) / duration);
    const land = age - duration - .085;
    const air = pulse(age, 0, duration + .26, .18);
    const spread = Math.max(pose.stretch, pulse(age, .03, duration + .32, .21));
    const squat = 6 * (pulse(age, 0, .115, .05) + pulse(land, -.03, .21, .08));
    const beat = 1.7 + age * 30;
    const phase = 2 * pi * u;
    const x = pose.walk * (1 - ease(age / .24)) + range * sin(phase);
    let y = -height * (4 * u * (1 - u)) + air * 2.3 * sin(beat - .45);
    if (stun) {
      // Drop below the current flight path, never through the pier on a low pass.
      const dip = ease(stun.age / .44) - ease((stun.age - .49) / .52);
      y += Math.min(Math.max(0, -y * .86), 145 + 96 * stun.power) * dip;
    }
    const turn = cos(phase);
    const bank = ease((.56 - Math.abs(turn)) / .32);
    const yaw = Math.sign(turn || 1) * (.44 + .56 * ease(Math.abs(turn) * 2));
    const pitch = air * (-.46 + .76 * u - .62 * ease((u - .84) / .16) + .045 * cos(beat));
    return { x, y, yaw, pitch, squat, bank, turn, air, spread, beat };
  }

  function headPose(pose, air, bank, squat) {
    return {
      hx: pose.hx * (1 - air) + (43 + pose.sway) * air - 20 * bank,
      hy: pose.hy * (1 - air) - 53 * air - 8 * bank,
      bob: squat + pose.bob * (1 - air) + pose.breath * air
    };
  }

  function atCounter({flight}) {
    return flight?.trip && !flight.flee && flight.age >= 1.1 && flight.age <= 1.73;
  }

  function flyingTarget(bird, index, pointer = false) {
    const { spot, flight, pose } = bird;
    if (!flight || flight.strike || flight.stun
      || (!pointer && !flight.trip && ((!flight.poke && flight.age <= .085) || flight.age >= flight.duration + .085))) return;
    const f = flightPose(bird);
    const scale = spot.size / 100, dx = (spot.face < 0 ? -1 : 1) * scale;
    const x = spot.x + f.x * dx, y = spot.y + (f.y - 45) * scale;
    const front = f.bank === 1;
    const { hx, hy, bob } = headPose(pose, f.air, f.bank, f.squat);
    const a = front ? .43 * f.turn * 4 : f.pitch;
    const u = front ? 44 * f.turn : hx, v = front ? -17 : 45 + hy + bob;
    return { index, x, y, size: spot.size, parts: [
      { x, y, r: scale * (front ? 25 : 31) },
      { x: x + dx * (front ? 1 : f.yaw) * (u * cos(a) - v * sin(a)),
        y: y + scale * (u * sin(a) + v * cos(a)), r: 20 * scale }
    ] };
  }

  // Feather spray stays where the collision occurred. The halo and rolling body
  // move with the chest. Coordinates outside this pair can be pixels or metres.
  function airborneSpray(c, stun, scale) {
    if (stun.age > .84) return;
    c.save();
    c.translate(stun.x, stun.y);
    c.scale(scale, scale);
    c.translate(0, 42);
    scatter(c, stun.age, stun.power, 1, false);
    c.restore();
  }

  function dizzy(c, age, reduced) {
    c.save();
    c.translate(0, 42);
    stars(c, .20 + age * .75);
    c.restore();
    const roll = reduced ? 0 : 2 * pi * ease((age - .035) / .435);
    c.rotate(roll + .25 * sin(age * 24) * pulse(age, .33, .96, .15));
    const compression = pulse(age, 0, .14, .065);
    c.scale(1 + .13 * compression, 1 - .23 * compression);
  }

  function dazedWings(age, beat, spread) {
    return {
      beat: beat + 2 * pi * ease((age - .61) / .32),
      spread: spread * (1 - .76 * pulse(age, 0, .89, .17))
    };
  }

  function drawBird(c, bird, face = 1) {
    const { time, flight, pied, pose } = bird;
    const { t, stretch, walk } = pose;
    const strike = flight?.strike;
    let air = 0, x = walk, y = 0, yaw = 1, pitch = 0, squat = 0, bank = 0, turn = 1;
    let spread = stretch, beat = t * 21;
    if (strike) {
      const { age, duration, range, height } = flight, { power } = strike;
      scatter(c, age, power, face);
      // Keep the contact foot and original heading. Build sideways speed for
      // 100 ms, then coast out and bank back without a horizontal sprite flip.
      const start = .018, ramp = .1, elapsed = Math.max(0, age - start);
      const glide = elapsed < ramp ? elapsed * elapsed / (2 * ramp) : elapsed - ramp / 2;
      const turnAt = 1.32, topAt = 1.49, landAt = duration + .085;
      const out = sin(.5 * pi * clamp(glide / (turnAt - start - ramp / 2)));
      const back = ease((age - turnAt) / (landAt - turnAt));
      x = walk * face + range * out * (1 - back);
      // Each extremum has a horizontal tangent. First tumble off the pier,
      // lose a little height, then catch the air and climb away.
      const leap = 176 + 82 * power, dip = 76 + 32 * power;
      const climb = ease((age - .55) / (topAt - .55));
      const land = ease((age - topAt) / (landAt - topAt));
      y = (-leap * ease((age - .033) / .274) + dip * ease((age - .307) / .243)
        - (height - leap + dip) * climb) * (1 - land);
      const squash = pulse(age, 0, .14, .064);
      const roll = ease((age - .071) / .396);
      const scale = 1 + .36 * pulse(age, .064, 1.07, .23);
      air = pulse(age, .43, duration + .26, .21);
      yaw = face;
      pitch = -face * 2 * pi * roll + .2 * sin(30 * age) * pulse(age, .35, .69, .13)
        + air * (-.54 + .78 * land - .52 * ease((land - .78) / .22) + .04 * cos(age * 30));
      squat = 6 * pulse(age - landAt, -.03, .21, .08);
      spread = Math.max(stretch, .56 * pulse(age, .10, duration + .32, .18) + .44 * air);
      const wingAngle = strike.start.t * 21 - 1.7;
      beat = 1.7 + age * 30 + Math.atan2(sin(wingAngle), cos(wingAngle)) * (1 - ease(age / .22));
      if (age > landAt) {
        c.save();
        c.scale(face, 1);
        c.globalAlpha *= ease((age - landAt) / .23);
        fries(c);
        c.restore();
      }
      if (age > topAt && y > -90) oval(c, 'rgba(8,19,32,.55)', x, 1, 36 * clamp(1 + y / 90), 4);
      c.translate(x, y);
      c.scale(scale, scale);
      stars(c, age);
      c.scale(1 + .21 * squash, 1 - .41 * squash);
    } else if (flight) {
      ({ x, y, yaw, pitch, squat, bank, turn, air, spread, beat } = flightPose(bird));
    }
    if (!strike) {
      if (!flight?.stun && !bird.shop?.broken) fries(c);
      if (flight?.trip) {
        if (air < 1 && !bird.shop.broken) oval(c, 'rgba(8,19,32,.55)', x, y + 1, 36 * (1 - air), 4);
      } else if (y > -90) oval(c, 'rgba(8,19,32,.55)', x, 1, 36 * clamp(1 + y / 90), 4);
      c.translate(x, y);
    }
    const stun = flight?.stun;
    if (stun && stun.age < 1) {
      c.translate(0, -45);
      dizzy(c, stun.age, stun.reduced);
      c.translate(0, 45);
      ({ beat, spread } = dazedWings(stun.age, beat, spread));
    }
    const shut = stun?.age < .79;
    if (bank === 1) {
      c.translate(0, -45);
      frontView(c, pied, beat, turn * 4, shut, bird.fry);
      return;
    }
    c.scale(yaw, 1);
    c.translate(0, -45);
    c.rotate(pitch);
    c.translate(0, 45);
    profile(c, bird, beat, spread, air, bank, squat, false, shut);
  }

  function profile(c, bird, beat, spread, air, bank, squat, charging = false, shut = false) {
    const { time, flight, pied, pose } = bird;
    const { t, peck, preen, shake, left, right, walk, liftL, liftR } = pose;
    const down = peck * (1 - air), groom = preen * (1 - air);
    const {hx, hy, bob} = headPose(pose, air, bank, squat);
    foot(c, 9, right - walk, 6 * liftR, air, false);
    foot(c, -9, left - walk, 6 * liftL, air, true);
    c.translate(0, bob);
    if (spread > .02) openWing(c, pied, beat, spread, true);
    c.save();
    c.translate(-23, -38);
    c.rotate(.22 * down + .31 * air + .037 * pose.tilt);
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
    c.rotate(.62 * down + 2.36 * groom - .12 * air + .12 * shake + .06 * pose.tilt);
    head(c, pied, shut || (flight?.strike && flight.age < .31) || time % 3.41 > 3.31 || groom > .7,
      !flight && ((t > 2.28 && t < 2.63) || (t > 3.98 && t < 4.39)));
    if (bird.fry > .01) potato(c, 29, 5, .36 + .08 * sin(beat), bird.fry);
    if (charging) paint(c, ink, 'M-8 -14Q3 -10 15 -8L13 -3Q-3 -5 -8 -14Z');
    c.restore();
    if (spread > .02) openWing(c, pied, beat, spread, false);
  }

  // This pigeon is driven by the simulation. Its chest, not its feet, is the origin.
  const raiderBody = { time: 0, pose: groundPose(0), pied: true };
  const grayBody = { ...raiderBody, pied: false };

  function raiderPose(phase, age, reduced) {
    const warn = phase === 'warn', dive = phase === 'dive';
    const beat = 1.55 + age * (reduced ? 20 : warn ? 34 : 28);
    const pitch = warn ? -.29 : dive ? -.33 - .17 * sin(pi * clamp(age / .32)) + .33 * ease((age - .18) / .14) : -.38;
    return { beat, pitch, spread: dive ? .82 + .18 * cos(beat) : 1, air: warn ? .61 : 1 };
  }

  function warning(c, age, scale, reduced) {
    c.save();
    const size = Math.max(.78, Math.min(1.44, 43 / scale)) * (reduced ? 1 : 1 + .09 * sin(age * 17));
    c.translate(69 + 46 * size, -58 - 22 * size);
    c.scale(size, size);
    paint(c, '#ffbc23', 'M-7 -34Q0 -45 7 -34L37 18Q42 29 29 29H-29Q-42 29 -37 18Z', 8);
    paint(c, '#fff6b1', 'M-33 18L-5 -31Q0 -39 5 -31L14 -15L1 -27Z');
    paint(c, ink, 'M-5 -16H5L4 7H-4Z');
    oval(c, ink, 0, 17, 5.6);
    c.translate(reduced ? 0 : 6 * sin(age * 17), 0);
    paint(c, '#ffdc54', 'M44 -13H56L72 5L56 23H44L58 5Z', 6);
    c.restore();
  }

  function takeOff(power) {
    return { age: 0, arrival: .75 * Math.random(), duration: 2.65 + 1.05 * Math.random() + .65 * clamp(power),
      range: 280 + 200 * Math.random(), height: 320 + 135 * Math.random() + 225 * clamp(power) };
  }

  globalThis.DockPigeons = class DockPigeons {
    constructor() { this.reset(); }
    reset() {
      this.birds = [];
      this.shop = null;
      this.hunger = 1.4;
      this.flurries = [];
      this.raiderTarget = this.raiderReaction = null;
    }

    snack(sx, sy, a, broken, reduced) {
      this.shop = { x: sx + 490 * a, y: sy - 93 * a, a, broken, reduced };
    }

    canHit(index) {
      const b = this.birds[index];
      return Number.isInteger(index) && !!b && !b.gone && (!b.flight || atCounter(b));
    }

    hurtboxes(index) {
      if (!this.canHit(index)) return [];
      if (atCounter(this.birds[index])) return flyingTarget(this.birds[index], index).parts;
      const { spot, pose: { walk, bob, hx, hy } } = this.birds[index];
      const scale = spot.size / 100;
      const dx = (spot.face < 0 ? -1 : 1) * scale;
      return [
        { x: spot.x + (walk - 4) * dx, y: spot.y + (bob - 39) * scale, r: 35 * scale },
        { x: spot.x + (walk + hx) * dx, y: spot.y + (bob + hy) * scale, r: 21 * scale }
      ];
    }

    airborneTargets() {
      const targets = [];
      this.birds.forEach((bird, i) => {
        if (atCounter(bird)) return;
        const target = flyingTarget(bird, i);
        if (target) targets.push(target);
      });
      return targets;
    }

    // CSS pixels, as drawn. Choose only one bird even with overlapping touch halos.
    poke(x, y, flyers, t, w, h, margin = 0, probe = false) {
      if (!Number.isFinite(x) || !Number.isFinite(y)) return false;
      let best = null, distance = margin;
      const consider = (bird, parts, size) => {
        if (!parts) return;
        for (const part of parts) {
          const d = Math.hypot(x - part.x, y - part.y) - part.r - size * (part === parts[0] ? .14 : .07);
          if (d <= distance) {
            best = {bird, size, chest: parts[0]};
            distance = d;
          }
        }
      };
      this.birds.forEach((bird, i) => {
        if (bird.gone || bird.flight?.leave) return;
        consider(bird, bird.flight ? flyingTarget(bird, i, true)?.parts : this.hurtboxes(i), bird.spot.size);
      });
      for (const b of flyers) if (!b.stun) consider(b, b.parts(), b.size);
      const raider = this.raiderTarget;
      if (raider) consider(raider.bird, raider.parts, raider.size);
      if (!best || probe) return !!best;

      const {bird, size, chest} = best, reduced = !!this.shop?.reduced;
      if (bird === raider?.bird) this.raiderReaction = {bird, age: 0};
      else if (bird.spot) {
        startle(bird, x, w, reduced);
        if (bird === this.birds[0]) this.hunger = Math.max(this.hunger, 2);
      } else bird.dodge(t, h, reduced);
      if (this.flurries.length >= 5) this.flurries.shift();
      this.flurries.push({x: chest.x, y: chest.y, size, age: 0, reduced});
      return true;
    }

    hitAirborne(index, power = 1) {
      const bird = this.birds[index];
      if (!bird) return false;
      const impact = flyingTarget(bird, index);
      if (!impact) return false;
      if (bird.flight.trip) fleeShop(bird, bird.shop.broken);
      const flight = bird.flight;
      flight.stun = { age: 0, start: flight.age, power: clamp(power), x: impact.x, y: impact.y,
        reduced: globalThis.matchMedia?.('(prefers-reduced-motion:reduce)').matches };
      return true;
    }

    hit(index, side, power = 1) {
      if (!this.canHit(index)) return false;
      const b = this.birds[index], from = b.spot;
      // A hit at the window starts the tumble at the beak's current location.
      if (atCounter(b)) return this.hitAirborne(index, power);
      dropFry(b);
      power = clamp(power);
      const arrival = .5;
      b.flight = { age: 0, arrival, duration: 2.85, range: 365 + 70 * power, height: 632 + 100 * power,
        strike: { side: side < 0 ? -1 : 1, power, start: b.pose, rest: groundPose(arrival) } };
      for (const other of this.birds) {
        if (other.flight || other.gone) continue;
        const {x, y, size} = other.spot;
        const unit = Math.max(from.size, size);
        if (Math.abs(x - from.x) < 3.5 * unit && Math.hypot(x - from.x, y - from.y) < 5.6 * unit) {
          dropFry(other);
          other.flight = takeOff(power);
        }
      }
      return true;
    }

    scare(power) {
      const ready = this.birds.filter(b => !b.gone && (!b.flight || b.flight.trip && !b.flight.flee));
      if (!(power > 0) || !ready.length) return 0;
      const first = Math.floor(Math.random() * ready.length);
      let count = 0;
      ready.forEach((b, i) => {
        if (i !== first && Math.random() >= power) return;
        if (b.flight) fleeShop(b, b.shop.broken);
        else {
          dropFry(b);
          b.flight = takeOff(power);
        }
        count++;
      });
      return count;
    }

    draw(c, dt, spots, afterPose) {
      this.raiderTarget = null;
      if (dt > 0) {
        if (this.raiderReaction && (this.raiderReaction.age += dt) >= .4) this.raiderReaction = null;
        for (const f of this.flurries) f.age += dt;
        while (this.flurries[0]?.age >= .79) this.flurries.shift();
      }
      this.birds.length = spots.length;
      spots.forEach((spot, i) => {
        const b = this.birds[i] || (this.birds[i] = {
          time: (i * 3.17 + Math.random() * .72), rate: .9 + Math.random() * .2,
          flight: null, pied: i % 3 === 1
        });
        b.spot = spot;
        if (i === 0 && this.shop) {
          b.shop = this.shop;
          if (b.drop && (b.drop.age += dt) >= .8) b.drop = null;
          if (dt > 0 && !b.shop.broken && !b.flight && b.eating == null && (this.hunger -= dt) <= 0) {
            b.flight = {trip: true, age: 0, duration: 2.72, arrival: 0, start: b.pose || groundPose(b.time),
              rest: groundPose(0), reduced: b.shop.reduced};
            this.hunger = 5.6;
          }
        }
        let idle = dt;
        if (b.flight) {
          const {stun, duration} = b.flight;
          if (stun) {
            // Ease out of the current route at its actual speed. A late hit
            // must finish its tumble before the final approach to the perch.
            const age = stun.age += dt;
            const coast = Math.min(.105, (duration + .085 - stun.start) / 2);
            const resume = Math.max(0, age - .83);
            b.flight.age = stun.start + coast * (1 - Math.exp(-age / coast))
              + (resume < .32 ? resume * resume / .64 : resume - .16);
          } else b.flight.age += dt;
          if (b.flight.age > .25) b.time = b.flight.arrival;
          if (b.flight.age >= b.flight.duration + .33) {
            if (b.flight.leave) b.gone = true;
            if (b.fry) b.eating = 0;
            if (b.flight.strike || stun) idle = b.flight.age - (b.flight.duration + .33);
            b.flight = null;
          }
        }
        if (!b.flight) b.time += idle * b.rate;
        const transition = b.flight?.strike || (b.flight?.poke && b.flight);
        b.pose = transition ? strikePose(transition, b.flight.age) : groundPose(b.time);
        if (b.shop) foraging(b, dt);
      });
      // Register impacts before drawing so the first hit frame has no standing double.
      if (dt > 0) afterPose?.();
      const thief = this.birds[0];
      if (dt > 0 && thief?.shop?.broken && !thief.gone && !thief.flight?.leave
        && !thief.flight?.strike && !thief.flight?.stun) fleeShop(thief, true);
      c.save();
      c.lineJoin = c.lineCap = 'round';
      spots.forEach(({x, y, size, face}, i) => {
        const b = this.birds[i];
        if (b.gone || b.flight?.strike && !b.drop) return;
        c.save();
        c.translate(x, y);
        c.scale((face < 0 ? -1 : 1) * size / 100, size / 100);
        if (b.shop) crumbs(c, b);
        if (b.flight?.stun) {
          if (!b.shop?.broken) fries(c);
        } else if (!b.flight?.strike) drawBird(c, b);
        c.restore();
      });
      c.restore();
    }

    // Foreground pass in screen coordinates, after cargo and spray. Read-only.
    drawFront(c, spots) {
      for (const f of this.flurries) flutter(c, f);
      spots.forEach(({x, y, size, face}, i) => {
        const b = this.birds[i], flight = b?.flight;
        if (!flight?.strike && !flight?.stun) return;
        c.save();
        c.lineJoin = c.lineCap = 'round';
        if (flight.stun) airborneSpray(c, flight.stun, size / 100);
        c.translate(x, y);
        const side = flight.strike?.side ?? (face < 0 ? -1 : 1);
        c.scale(side * size / 100, size / 100);
        drawBird(c, b, (face < 0 ? -1 : 1) * side);
        c.restore();
      });
    }

    drawFlyer(c, bird, reduced) {
      if (!bird) return;
      const { x, y, size, dir, pitch, pied, stun, air = 1, pivot = 45 } = bird;
      let { beat, spread = 1 } = bird;
      c.save();
      c.lineJoin = c.lineCap = 'round';
      if (stun) airborneSpray(c, stun, size / 100);
      c.translate(x, y);
      c.scale(dir * size / 100, size / 100);
      if (stun && stun.age < 1) {
        dizzy(c, stun.age, reduced);
        ({ beat, spread } = dazedWings(stun.age, beat, spread));
      }
      c.rotate(pitch);
      c.translate(0, pivot);
      profile(c, pied ? raiderBody : grayBody, beat, spread, air, 0, 0, false, stun?.age < .79);
      c.restore();
    }

    drawRaider(c, raider, scale, reduced) {
      if (!raider) return;
      const { phase, age, x, y, dir, hitX = x, hitY = y } = raider;
      if (phase === 'stunned') {
        const prev = raiderPose(raider.prevPhase, raider.prevAge ?? 0, reduced);
        const f = ease(age / .28), speed = reduced ? 20 : 28;
        const end = prev.beat + speed - 1.55;
        const beat = prev.beat + age * speed - Math.atan2(sin(end), cos(end)) * ease(age);
        this.drawFlyer(c, { x, y, dir, size: .85, pivot: 42, pied: true, beat, pitch: prev.pitch * (1 - f) - .38 * f,
          spread: prev.spread * (1 - f) + f, air: prev.air * (1 - f) + f,
          stun: { age, x: hitX, y: hitY, power: raider.power ?? 1 } }, reduced);
        return;
      }
      const warn = phase === 'warn', dive = phase === 'dive', hit = phase === 'bounce';
      const unit = .85 / 100;
      // Project the current frame for taps. The simulation still owns the attack and collision.
      if (!hit && c.getTransform) {
        const m = c.getTransform(), inv = scale / m.a, size = .85 * scale;
        const cx = (m.a * x + m.c * y + m.e) * inv, cy = (m.b * x + m.d * y + m.f) * inv;
        this.raiderTarget = {bird: raider, size, parts: [
          {x: cx, y: cy, r: .34 * size},
          {x: cx + dir * size * .38, y: cy - size * .18, r: .21 * size}
        ]};
      }
      c.save();
      c.lineJoin = c.lineCap = 'round';
      if (hit) {
        c.save();
        c.translate(hitX, hitY);
        c.scale(dir * unit, unit);
        c.translate(0, 42);
        scatter(c, age, .55, 1, false);
        c.restore();
      }
      c.translate(x, y);
      c.scale(dir * unit, unit);
      if (warn) warning(c, age, scale, reduced);
      let {beat, pitch, spread} = raiderPose(phase, age, reduced);
      if (!hit && this.raiderReaction?.bird === raider) {
        const u = this.raiderReaction.age;
        beat += 2 * pi * ease(u / .35);
        pitch -= (reduced ? .12 : .27) * pulse(u, 0, .4, .085);
      }
      if (dive) {
        c.save();
        c.rotate(pitch);
        c.globalAlpha *= .92 * ease(age / .075);
        paint(c, '#ffe072', 'M-185 -9L-69 -13L-62 -5ZM-163 24L-73 16L-63 22Z', 3);
        paint(c, '#fff8d5', 'M-218 8L-80 1L-75 9Z');
        c.restore();
      }
      if (hit) {
        c.save();
        c.translate(0, 42);
        stars(c, age + .17);
        c.restore();
        const turn = ease((age - .31) / .15);
        if (turn > .25 && turn < .75) {
          frontView(c, true, beat, 2 - 4 * turn);
          c.restore();
          return;
        }
        c.scale(1 - 2 * turn, 1);
        pitch = reduced ? -.37 : -.37 - 2 * pi * ease(age / .32);
        spread = .34 + .66 * ease((age - .15) / .21);
      }
      c.rotate(pitch);
      c.translate(0, 42);
      profile(c, raiderBody, beat, spread, warn ? .61 : 1, 0, 0, warn || dive);
      c.restore();
    }
  };
})();
