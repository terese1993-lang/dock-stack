'use strict';

const assert = require('node:assert/strict');
globalThis.planck = require('../vendor/planck.min.js');
require('../src/physics.js');

const dt = 1 / 120;
const near = (a, b, eps = 1e-7) => assert.ok(Math.abs(a - b) <= eps, a + ' expected near ' + b);
const run = (g, seconds, input) => {
  for (let i = 0; i < Math.round(seconds / dt); i++) g.step(dt, input);
};
function place(g, target, aimTime = 3.75) {
  run(g, aimTime, {target});
  assert.equal(g.drop(), true);
  assert.equal(g.drop(), false);
  for (let i = 0; i < 1200 && g.phase === 'fall'; i++) g.step(dt);
  assert.notEqual(g.phase, 'fall', 'placement timed out');
}

// A still load should not gain energy, slip sideways, or double-score.
{
  let frame = 0;
  const events = [];
  const g = new YardPhysics(e => events.push({...e, t: frame * dt}));
  assert.equal(g.boxes.length, 0);
  assert.equal(g.level, 1);
  near(g.held.w, 2.12);
  near(g.held.h, 1.5);
  near(g.held.y, -5.65);
  near(g.crane.y, -8.6);
  run(g, 5);
  near(g.held.x, 0);
  near(g.held.a, 0);
  const preview = g.nextKind;
  assert.ok(g.drop());
  assert.equal(g.held, null);
  for (frame = 1; frame <= 360; frame++) g.step(dt);
  assert.deepEqual(events.map(e => e.type), ['drop', 'impact', 'impact', 'land', 'spawn']);
  const [, impact, bounce, land, spawn] = events;
  assert.ok(bounce.power<impact.power*.2 && bounce.t>impact.t);
  assert.equal(g.points,100);
  near(impact.t, Math.sqrt(2 * 4.9 / 9.81), 0.02);
  near(impact.y, 0, 0.02);
  assert.ok(impact.power > 0.7 && impact.power <= 1);
  assert.equal(land.perfect, true);
  assert.equal(land.score, 1);
  near(land.top, -1.5, 0.01);
  near(spawn.t - land.t, 0.4);
  near(g.held.y, g.top - 5.65);
  near(g.held.x, -1.36);
  assert.equal(g.held.kind, preview);
  console.log('First impact, score, reload (s)', [impact, land, spawn].map(e => e.t.toFixed(3)));
}

// A landing is credited once, based on the box underneath it.
for (const [x,grade,gain] of [[0,'perfect',100],[.32,'steady',60],[.81,'tilted',20]]){
  const events=[],g=new YardPhysics(e=>events.push(e));
  place(g,0);place(g,x);
  const lands=events.filter(e=>e.type==='land');
  assert.equal(lands.length,2);assert.equal(lands[1].grade,grade);
  assert.equal(lands[1].gain,gain);assert.equal(g.points,100+gain);
  g.reset();assert.equal(g.points,0);
  run(g,3,{axis:1,limit:4.5});
  assert.equal(events.filter(e=>e.type==='bump').length,1);
  g.drop();run(g,3);assert.equal(g.phase,'over');assert.equal(g.points,0);
}
console.log('Landing grades, single bump and reset: PASS');

// The local grab point stays on the cable; opening the yoke preserves all velocities.
{
  const g = new YardPhysics();
  let error = 0, peak = 0;
  for (let i = 0; i < 600; i++) {
    g.step(dt, {axis: i % 222 < 111 ? 1 : -1, limit: 1.6});
    assert.ok(Math.abs(g.crane.x) <= 1.60001);
    const b = g.held;
    const x = b.x + 1.5 * Math.sin(b.a), y = b.y - 1.5 * Math.cos(b.a);
    error = Math.max(error, Math.abs(Math.hypot(x - g.crane.x, y - g.crane.y) - 1.45));
    peak = Math.max(peak, Math.abs(b.a));
  }
  assert.ok(error < 0.001 && peak > 0.08);
  g.reset();
  run(g, 0.375, {axis: 1});
  const initial = {...g.held};
  assert.ok(initial.vx > 1 && Math.abs(initial.omega) > 0.1);
  g.drop();
  assert.deepEqual(g.boxes[0], initial);
  run(g, 0.25);
  const b = g.boxes[0];
  near(b.vx, initial.vx);
  near(b.x, initial.x + initial.vx * 0.25);
  near(b.vy, initial.vy + 9.81 * 0.25);
  near(b.omega, initial.omega, 0.01);
  near(b.a, initial.a + initial.omega * 0.25, 0.002);
  console.log('Cable error (m), peak tilt (rad), release (m/s, rad/s)',
    [error, peak, initial.vx, initial.omega].map(x => x.toFixed(6)));
}

// Same input durations at different display refresh rates.
{
  function play(hz) {
    const g = new YardPhysics();
    for (let i = 0; i < hz / 2; i++) g.step(1 / hz, {axis: -1});
    for (let i = 0; i < hz; i++) g.step(1 / hz, {target: 0});
    g.drop();
    for (let i = 0; i < hz * 3; i++) g.step(1 / hz);
    return [g.phase, g.score, g.boxes, g.held];
  }
  const reference = play(60);
  for (const hz of [30, 90, 120, 144]) assert.deepEqual(play(hz), reference);
}

// Run through the four difficulty bands at fixed wall-clock inputs, not just a single drop.
{
  function climb(hz) {
    const g = new YardPhysics();
    const peaks = [0, 0, 0, 0];
    for (let i = 0; i < 16; i++) {
      const level = Math.min(4, 1 + Math.floor(i / 4));
      assert.equal(g.level, level);
      for (let t = 0; i && t < 4 * hz; t++) {
        g.step(1 / hz, {target:0});
        peaks[level-1] = Math.max(peaks[level-1], Math.abs(g.held.a));
      }
      assert.ok(g.drop());
      for (let t=0; t < 3 * hz; t++) g.step(1 / hz);
      assert.equal(g.score, i+1);
      assert.equal(g.phase, 'aim');
    }
    assert.ok(peaks.every((angle,i) => angle < 0.4 && (!i || angle > peaks[i-1])));
    const snapshot = [g.boxes, g.held, g.nextKind, g.nextSize, g.top, g.score, g.level];
    if (hz === 60) console.log('Peak tilt by level (degrees)', peaks.map(a => (a*180/Math.PI).toFixed(2)));
    g.reset();
    assert.equal(g.level, 1);
    assert.deepEqual(g.nextSize, [2.36, 1.32]);
    return snapshot;
  }
  const reference = climb(60);
  for (const hz of [30, 144]) assert.deepEqual(climb(hz), reference);
}

// Repeatedly pass real controller input. No direct positioning or locked lower floors.
for (const [count, aimTime, spread] of [[12, 1.75, 0], [12, 3, 0.20], [36, 5, 0]]) {
  const g = new YardPhysics();
  const types = new Map();
  for (let i = 0; i < count; i++) {
    const prev = g.top;
    const {w, h, kind} = g.held;
    assert.ok(w>=1.32 && w<=2.65 && h>=1.02 && h<=1.95);
    if (types.has(kind)) assert.deepEqual(types.get(kind), [w, h]);
    types.set(kind, [w, h]);
    if (i===5) {
      assert.equal(types.size, 6);
      assert.equal(new Set([...types.values()].map(([w,h]) => w/h)).size, 6);
      assert.ok([...types.values()].some(([w,h]) => w<=1.4 && h>=1.9));
      assert.ok([...types.values()].some(([w,h]) => w>=2.6 && h<=1.1));
    }
    near(g.held.y - g.crane.y, 1.45 + 1.5);
    const next = [g.nextKind, ...g.nextSize];
    place(g, i % 2 ? -spread : spread, i ? aimTime : 0);
    assert.equal(g.phase, 'aim');
    assert.equal(g.score, i + 1);
    near(g._pieces[i].body.getMass(), w*h);
    assert.deepEqual([g.held.kind, g.held.w, g.held.h],next);
    near(prev - g.top, h, 0.1);
    near(g.held.y, g.top - 5.65);
  }
  run(g, 4);
  assert.equal(g.phase, 'aim');
  assert.ok(g.boxes.every(b => Math.abs(b.a) < 0.09));
  near(-g.top, g.boxes.reduce((sum,b)=>sum+b.h,0), 0.15);
  console.log('Tower levels, aim (s), spread (m), height (m)', count, aimTime, spread, -g.top.toFixed(3));
}

// Just inside the rim, just outside, and completely clear of the platform.
{
  const events = [];
  const g = new YardPhysics(e => events.push(e));
  place(g, 2.32, 4);
  assert.equal(g.score, 1);
  assert.equal(events.find(e => e.type === 'land').perfect, false);
  g.reset();
  events.length = 0;
  place(g, 2.6, 4);
  assert.equal(g.score, 0);
  assert.equal(g.phase, 'over');
  assert.ok(g.boxes[0].y > 1.5 && g.boxes[0].a > 0.6);
  assert.equal(events.filter(e => e.type === 'impact').length, 1);
  const y = g.boxes[0].y;
  run(g, 0.5);
  assert.ok(g.boxes[0].y > y + 1);
  assert.equal(events.filter(e => e.type === 'over').length, 1);
  assert.equal(events.filter(e => e.type === 'blast').length, 1);
  g.reset();
  events.length = 0;
  place(g, -4.5, 4);
  assert.deepEqual(events.map(e => e.type), ['drop', 'blast', 'over']);
  assert.equal(g.drop(), false);
}

// A leaning load must disturb boxes that have already been credited.
{
  const events = [];
  const g = new YardPhysics(e => events.push(e));
  for (const x of [0, 0.4, 0.8]) place(g, x);
  assert.equal(g.score, 3);
  assert.ok(events.every(e => e.type !== 'blast'));
  const previous = g.boxes[1].x;
  place(g, 1.2);
  assert.equal(g.phase, 'over');
  assert.equal(g.score, 3);
  assert.ok(g.boxes[1].x > previous + 0.5);
  assert.ok(Math.abs(g.boxes[1].a) > 0.5);
  const [blast, over] = events.slice(-2);
  assert.equal(over.type, 'over');
  assert.deepEqual(blast, {type: 'blast', id: over.id, x: over.x, y: over.y, power: 1});
  assert.ok(blast.y > 1.5);
  console.log('Collapse, second box moved (m)', (g.boxes[1].x - previous).toFixed(3));
  run(g, 1.4);
  assert.equal(events.filter(e => e.type === 'blast').length, 1);
  assert.equal(events.filter(e => e.type === 'over').length, 1);
}

// Drop past an intact stack. The shock should wake nearby crates and fade with distance.
{
  const events = [];
  let frame = 0;
  const g = new YardPhysics(e => {
    if (e.type === 'blast' || e.type === 'over') events.push({...e, frame});
  });
  for (let i = 0; i < 7; i++) place(g, 0);
  run(g, 3.75, {target: 4.5});
  assert.ok(g.boxes.every(b => Math.hypot(b.vx, b.vy) < 0.01));
  assert.ok(g.drop());
  for (frame = 1; frame < 600 && g.phase === 'fall'; frame++) {
    assert.ok(g.boxes.every(b => b.y <= 1.5));
    g.step(dt);
  }
  assert.deepEqual(events.map(e => e.type), ['blast', 'over']);
  assert.equal(events[0].frame, events[1].frame);
  assert.equal(events[0].id, 8);
  const [bottom, next, , , , , distant] = g.boxes;
  assert.ok(bottom.vx < next.vx && next.vx < 0 && bottom.vy < 0);
  assert.ok(Math.abs(bottom.omega) > 0.1);
  assert.ok(Math.hypot(distant.vx, distant.vy, distant.omega) < 0.01);
  console.log('Blast, nearest crate (m/s, m/s, rad/s)', [bottom.vx, bottom.vy, bottom.omega].map(v => v.toFixed(3)));
  run(g, 1.4);
  assert.ok(bottom.x < -0.1);
  assert.equal(events.length, 2);
}

console.log('PASS');
