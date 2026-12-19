'use strict';

const assert = require('node:assert/strict');
globalThis.planck = require('../vendor/planck.min.js');
require('../src/physics.js');

// Isolate the wind, bird and tower fixtures that rely on fixed world positions.
// tide-test.cjs plays the full shipping sequence with the unmodified controller.
class MooredFixture extends YardPhysics {
  _updateCruise() {}
}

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

// An unobstructed drop by the left pier must travel every display frame,
// including on monitors faster than the fixed 120 Hz solver.
for (const hz of [60, 90, 120, 144, 180, 240]) {
  const g = new YardPhysics();
  run(g, 4, {target: -4.4});
  g.drop();
  let y;
  for (let frame = 1; frame <= Math.floor(hz * 1.14); frame++) {
    g.step(1 / hz);
    const actual = g.boxes[0], pose = g.sampleBoxes()[0];
    assert.notEqual(pose, actual);
    if (frame / hz > .1) {
      assert.ok(pose.y > y && pose.y <= actual.y);
      near((pose.y - y) * hz, actual.vy, .2);
    }
    y = pose.y;
  }
  g.reset();
  assert.deepEqual(g.sampleBoxes(), []);
}

// A still load should not gain energy, slip sideways, or double-score.
{
  let frame = 0;
  const events = [];
  const g = new YardPhysics(e => events.push({...e, t: frame * dt}));
  assert.equal(g.boxes.length, 0);
  assert.equal(g.level, 1);
  assert.equal(g.windDrift, 0);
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
  assert.ok(Math.abs(g.windDrift) >= 0.25 && Math.abs(g.windDrift) <= 0.42);
  console.log('First impact, score, reload (s)', [impact, land, spawn].map(e => e.t.toFixed(3)));
}

// A landing is credited once, based on the box underneath it.
for (const [x,grade,gain] of [[0,'perfect',100],[.32,'steady',60],[.81,'tilted',20]]){
  const events=[],g=new YardPhysics(e=>events.push(e), {wind:false, raids:false});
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

// The forecast is signed, stays fixed during aiming and predicts a still drop.
// Count wind applications on the actual Planck body through impact and bounce.
{
  const directions = new Set();
  for (const seed of [1, 42]) {
    let impactX;
    const g = new YardPhysics(e => {
      if (e.type === 'impact' && e.id === 2) impactX ??= g.boxes[1].x;
    }, {seed});
    place(g, 0, 0);
    const drift = g.windDrift;
    directions.add(Math.sign(drift));
    run(g, 15, {target: 0});
    assert.equal(g.windDrift, drift);
    near(g.held.x, 0, 0.001);
    near(g.held.vx, 0, 0.001);
    const base = {...g.boxes[0]};
    const cargo = g._load.body;
    const apply = cargo.applyForceToCenter.bind(cargo);
    let pushes = 0;
    cargo.applyForceToCenter = (force, wake) => {
      assert.equal(force.y, 0);
      pushes++;
      apply(force, wake);
    };
    assert.ok(g.drop());
    run(g, 0.5);
    assert.equal(pushes, 60);
    assert.equal(g.windDrift, drift);
    assert.ok(g.boxes[1].x / drift > 0.1 && g.boxes[1].x / drift < 0.9);
    near(g.boxes[0].x, base.x);
    near(g.boxes[0].y, base.y);
    for (let i = 0; i < 120 && impactX === undefined; i++) g.step(dt);
    near(impactX, drift, 0.015);
    const atContact = pushes;
    run(g, 0.5);
    assert.equal(pushes, atContact);
    g.reset();
    assert.equal(g.windDrift, 0);
    place(g, 0, 0);
    assert.equal(g.windDrift, drift);
  }
  assert.equal(directions.size, 2);
}

// The same wind must add the same displacement to two different moving releases.
// Neither the release velocity nor a target beneath the load can steer it.
{
  const shifts = [];
  for (const axis of [-1, 1]) {
    const xs = [];
    for (const wind of [false, true]) {
      const g = new YardPhysics(undefined, {seed: 42, wind});
      place(g, 0, 0);
      run(g, 0.3, {axis});
      const initial = {...g.held};
      assert.ok(axis * initial.vx > 1);
      assert.ok(g.drop());
      assert.deepEqual(g.boxes[1], initial);
      run(g, 0.5);
      if (!wind) near(g.boxes[1].x, initial.x + initial.vx * 0.5);
      xs.push(g.boxes[1].x);
    }
    shifts.push(xs[1] - xs[0]);
  }
  assert.ok(Math.abs(shifts[0]) > 0.1);
  near(shifts[0], shifts[1]);
}

// Use the controller to counter the forecast through every difficulty band.
{
  const ranges = [[0.25, 0.42], [0.40, 0.60], [0.53, 0.78], [0.65, 0.95]];
  function climbInWind(hz) {
    const attacks = [];
    const g = new MooredFixture(e => {
      if (e.type === 'swoop' || e.type === 'ram') attacks.push([e.id, e.dir, e.type]);
    }, {seed: 42});
    const winds = [];
    for (let i = 0; i < 18; i++) {
      const drift = g.windDrift;
      if (i) {
        const [low, high] = ranges[g.level - 1];
        assert.ok(Math.abs(drift) >= low && Math.abs(drift) <= high);
        assert.notEqual(Math.abs(drift), Math.abs(winds[i - 1]));
        if (i % 2 === 0) assert.ok(drift * winds[i - 1] < 0);
      }
      winds.push(drift);
      for (let t = 0; t < 4 * hz; t++) g.step(1 / hz, {target: -drift});
      assert.equal(g.windDrift, drift);
      assert.ok(g.drop());
      for (let t = 0; t < 5 * hz; t++) g.step(1 / hz);
      assert.equal(g.phase, 'aim');
      assert.equal(g.points, (i + 1) * 100);
    }
    const raids = [[9, 1], [12, -1], [14, 1], [16, -1], [18, 1]];
    assert.deepEqual(attacks, raids.flatMap(([id, dir]) => [[id, dir, 'swoop'], [id, dir, 'ram']]));
    return [winds, g.boxes, g.points];
  }
  const reference = climbInWind(30);
  assert.deepEqual(climbInWind(144), reference);
  const centred = [];
  for (const seed of [1, 42, 123456]) {
    const g = new MooredFixture(undefined, {seed});
    for (let i = 0; i < 12 && g.phase === 'aim'; i++) place(g, 0, 4);
    assert.equal(g.phase, 'over');
    assert.ok(g.score >= 2 && g.points < g.score * 100);
    centred.push(g.score);
  }
  console.log('Wind and raids: compensated points, centred-only counts', reference[2], centred);
}

function ninthLoad(raids = true) {
  const events = [];
  const g = new MooredFixture(e => events.push(e), {seed: 42, raids});
  for (let i = 0; i < 8; i++) place(g, -g.windDrift, 4);
  assert.equal(g.held.id, 9);
  assert.equal(g.raider, null);
  return {g, events};
}

// Compare the actual impact with the same wind and input without an attacker.
// A late release exposes a falling crate. The eight lower crates stay untouched.
for (const airborne of [false, true]) {
  const {g, events} = ninthLoad();
  const control = ninthLoad(false).g;
  const input = {target: -g.windDrift, viewWidth: airborne ? 18 : 10};
  const y = g.held.y;
  for (let tick = 1; tick <= 270; tick++) {
    g.step(dt, input);
    control.step(dt, input);
    if (tick < 42) assert.equal(g.raider, null);
    if (tick === 42) {
      assert.equal(g.raider.phase, 'warn');
      near(g.raider.x, airborne ? -5.76 : -3);
      near(g.raider.y, y + 2.4);
    }
    if (tick === 162) assert.equal(g.raider.phase, 'dive');
    if (airborne && tick === 210) {
      assert.ok(g.drop() && control.drop());
    }
    if (g.raider?.phase === 'bounce') break;
  }
  const hit = events.find(e => e.type === 'ram');
  assert.ok(hit && hit.id === 9 && hit.dir === 1 && hit.power > 0);
  assert.equal(g.raider.phase, 'bounce');
  near(g.raider.x, g.raider.hitX);
  near(g.raider.y, g.raider.hitY);
  assert.ok(Math.hypot(hit.x - g.raider.x, hit.y - g.raider.y) <= 0.281);
  const crate = g.held || g.boxes[8], other = control.held || control.boxes[8];
  assert.equal(g.phase, airborne ? 'fall' : 'aim');
  near(crate.x, other.x);
  near(crate.y, other.y);
  assert.ok(crate.vx - other.vx > 0.4);
  assert.ok(Math.abs(crate.omega - other.omega) > 0.1);
  const body = (g._load || g._pieces[8]).body;
  const free = (control._load || control._pieces[8]).body;
  near(body.getMass() * (body.getLinearVelocity().x - free.getLinearVelocity().x), 2);
  near(body.getLinearVelocity().y, free.getLinearVelocity().y);
  assert.deepEqual(g.boxes.slice(0, 8), control.boxes.slice(0, 8));
  run(g, 0.9, input);
  assert.equal(g.raider, null);
  assert.equal(events.filter(e => e.type === 'ram').length, 1);
  assert.equal(events.filter(e => e.type === 'airStun').length, 0);
  if (!airborne) {
    place(g, input.target, 2);
    assert.equal(g.points, 900);
    assert.equal(g.raider, null);
  }
}

// Release early with a little extra room for the moving load. The bird crosses
// the original height regardless of the crate's position and leaves unopposed.
{
  const {g, events} = ninthLoad();
  const y = g.held.y;
  run(g, 1.3, {target: 0.7});
  assert.ok(g.drop());
  run(g, 0.7);
  near(g.raider.x, 0);
  near(g.raider.y, y + 0.45);
  assert.ok(g.boxes[8].y > g.raider.y + 1);
  let exited = false;
  for (let t = 0; t < 1200 && g.phase === 'fall'; t++) {
    g.step(dt);
    if (g.raider?.phase === 'exit') exited = true;
  }
  assert.ok(exited);
  assert.equal(g.raider, null);
  assert.equal(events.filter(e => e.type === 'ram').length, 0);
  assert.equal(events.filter(e => e.type === 'airStun').length, 0);
  assert.equal(g.points, 900);
  const pending = ninthLoad().g;
  run(pending, 0.5);
  assert.equal(pending.raider.phase, 'warn');
  pending.reset();
  run(pending, 2);
  assert.equal(pending.raider, null);
  near(pending.held.x, 0);
  console.log('Raid timing, impact, early release, untouched stack and reset: PASS');
}

// A descending lower face can knock the bird down during a warning or dive.
// Compare with an identical release in an empty sky, including interpolated poses.
for (const [viewWidth, target, release, phase] of [
  [10, -4, 0.75, 'warn'], [18, -4, 1.2, 'dive'], [9, 0, 0.9, 'dive'], [10, -1, 1.15, 'dive']
]) {
  const {g, events} = ninthLoad(), control = ninthLoad(false).g;
  const input = {viewWidth, target};
  for (const game of [g, control]) {
    run(game, release, input);
    assert.ok(game.drop());
  }
  const gap = r => {
    const p = g._pieces[8].body.getLocalPoint(planck.Vec2(r.x, r.y));
    const b = g.boxes[8];
    return Math.hypot(Math.max(0, Math.abs(p.x) - b.w / 2), Math.max(0, Math.abs(p.y) - b.h / 2));
  };
  let hit, fell = false, flew = false;
  for (let tick = 0; tick < 360; tick++) {
    g.step(dt, input);
    control.step(dt, input);
    const r = g.raider;
    if (r?.phase === 'stunned') {
      if (!hit) {
        hit = events.find(e => e.type === 'airStun');
        assert.ok(hit && hit.id === 9 && hit.dir === 1 && hit.power > 0 && hit.power <= 1);
        assert.equal(r.prevPhase, phase);
        assert.ok(r.prevAge > 0);
        near(r.age, 0);
        near(r.hitX, hit.x);
        near(r.hitY, hit.y);
        near(r.power, hit.power);
        assert.ok(gap(r) <= 0.281 && g.boxes[8].y < r.y && g.boxes[8].vy > 0);
        assert.equal(g.phase, 'fall');
      }
      if (r.age > 0) assert.ok(gap(r) >= 0.28 - 1e-7, 'falling bird re-entered the crate');
      if (r.y > hit.y + 1 && Math.abs(r.x - hit.x) > 0.4) fell = true;
      assert.deepEqual(g.sampleBoxes()[8], control.sampleBoxes()[8]);
    }
    if (hit && r?.phase === 'exit' && r.y < hit.y) flew = true;
  }
  assert.ok(hit && fell && flew);
  assert.equal(g.raider, null);
  assert.equal(events.filter(e => e.type === 'airStun').length, 1);
  assert.equal(events.filter(e => e.type === 'ram').length, 0);
  assert.deepEqual(g.boxes, control.boxes);
}
console.log('Overhead hits, stun recovery and unchanged cargo motion: PASS');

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
    const g = new MooredFixture(undefined, {wind:false, raids:false});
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
  const g = new MooredFixture(undefined, {wind:false, raids:false});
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
  const g = new MooredFixture(e => events.push(e), {wind:false, raids:false});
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
  const g = new MooredFixture(e => {
    if (e.type === 'blast' || e.type === 'over') events.push({...e, frame});
  }, {wind:false, raids:false});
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

// Projection of breakable scenery at desktop and narrow phone sizes. The
// impulse, the water entry and the number of shatters must not depend on FPS.
{
  require('../src/contacts.js');
  function aim(hz, target, mobile) {
    const view = mobile
      ? {w:390,h:844,s:390/9.27,base:844*.736,x:0,ascend:0}
      : {w:1200,h:750,s:63,base:750*.738,x:0,ascend:0};
    const layout = mobile
      ? {sx:-22.2456,sy:693.768,a:143.52/1199,dx:282.2781,dy:689.76,b:115.83/1199}
      : {sx:-48.99,sy:612.75,a:426/1199,dx:858.96,dy:628.5,b:348/1199};
    const scene = new HarborContacts();
    const events = [];
    const g = new YardPhysics(e=>events.push(e),{seed:42});
    const limit=view.w/2/view.s-.46;
    const x = target==='shop' ? layout.sx+435*layout.a : target==='right' ? view.w-2 : view.w*.5;
    const input={target:(x-view.w*.5)/view.s,limit,scene};
    const frame=()=>{scene.begin(view,1/hz); scene.docks(layout);g.step(1/hz,input)};
    for(let i=0;i<hz*5;i++)frame();
    assert.equal(scene.hits.size,0);
    g.drop();
    for(let i=0;i<hz*2;i++)frame();
    const keys=events.filter(e=>e.type==='scenery').map(e=>e.hit.key);
    assert.equal(new Set(keys).size,keys.length);
    const blast=events.find(e=>e.type==='blast');
    if(target==='middle'){
      assert.deepEqual(keys,[]);assert.equal(g.points,100);assert.equal(blast,undefined);
    }else {
      if(target==='shop'){
        assert.deepEqual(keys,['shop','leftPier']);
        assert.equal(scene.hits.get('shop').kind,'sign');
      }else{
        assert.ok(keys.includes('lamp')&&keys.includes('rightPier')&&keys.some(k=>k.startsWith('post')));
      }
      assert.ok(blast);assert.equal(g.points,0);
    }
    g.reset();scene.reset();assert.equal(scene.hits.size,0);
    return {keys,blast};
  }
  for(const mobile of [false,true])for(const target of ['shop','right','middle']){
    const ref=aim(60,target,mobile);
    for(const hz of [30,144])assert.deepEqual(aim(hz,target,mobile),ref);
  }
  const scene = new HarborContacts();
  scene.begin({s:10,w:200,h:200,x:0,base:100,ascend:0},0);
  scene.rect('miss',111,111,115,115);
  scene.rect('drone',107,105,112,108);
  scene.rect('train',-20,100,-2,103);
  const events=[];
  scene.contact({w:2,h:2,a:Math.PI/4,x:0,y:0,vy:8},hit=>events.push(hit.kind));
  assert.deepEqual(events,['drone']);
  scene.begin({s:10,w:200,h:200,x:0,base:100,ascend:0},6);
  assert.equal(scene.hits.size,0);
  console.log('Breakable scenery, rotating corners and mobile edges: PASS');
}

console.log('PASS');
