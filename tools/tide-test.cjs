'use strict';
const assert = require('node:assert/strict');
globalThis.planck = require('../vendor/planck.min.js');
require('../src/physics.js');

const speeds = [0, 0.30, 0.45, 0.60, 0.72];
const near = (a,b,eps=1e-7) => assert.ok(Math.abs(a-b)<=eps, a+' expected near '+b);
function advance(g,seconds,input,hz=120) {
  for (let n=0; n<Math.round(seconds*hz); n++) {
    const {x,vx,rate} = g.tide;
    g.step(1/hz,input);
    const t = g.tide;
    assert.equal(t.stage,Math.min(4,Math.floor(g.score/3)));
    assert.equal(t.targetSpeed,speeds[t.stage]);
    near(t.targetRate,t.targetSpeed/1.5);
    near(t.x,1.5*Math.sin(t.phase));
    near(t.x,g._platform.getPosition().x);
    near(t.vx,g._platform.getLinearVelocity().x);
    // Bound each step, including the frame where a new speed is requested.
    assert.ok(t.rate>=rate && t.rate<=t.targetRate+1e-9);
    assert.ok(t.rate-rate<=0.17/hz && Math.abs(t.vx-vx)<=0.50/hz);
    assert.ok(Math.abs(t.x-x)<=t.targetSpeed/hz+1e-9);
  }
}

function release(g,hz=120) {
  assert.ok(g.drop());
  // Give both refresh rates the same opportunities to aim the next load.
  for (let n=0; n<720 && g.phase==='fall'; n++) advance(g,1/60,{},hz);
  assert.notEqual(g.phase,'fall','unresolved drop');
}

function checkMoored(g) {
  assert.deepEqual(g.tide,{stage:0,x:0,previous:0,vx:0,phase:0,
    rate:0,amplitude:1.5,targetRate:0,targetSpeed:0});
  assert.ok(g._platform.isKinematic());
  assert.equal(g.samplePlatformX(),0);
}

// The third crate has to settle first. Neither aiming, releasing nor the
// first bounce should move the ship, no matter how long a player waits.
{
  const g = new YardPhysics(undefined,{wind:false,raids:false});
  checkMoored(g);
  for (let n=0;n<3;n++) {
    advance(g,12,{target:0});
    checkMoored(g);
    assert.ok(g.drop());
    advance(g,1.1);
    assert.equal(g.score,n);
    checkMoored(g);
    for (let tick=0;tick<600 && g.score===n && g.phase==='fall';tick++) advance(g,1/120);
    assert.equal(g.score,n+1);
    if (n<2) advance(g,0.5);
  }
  const t=g.tide;
  assert.equal(t.stage,1);
  assert.equal(t.x,0);
  assert.equal(t.vx,0);
  const offsets=g.boxes.map(b=>b.x-t.x);
  advance(g,0.9);
  near(t.rate,0.10);
  advance(g,0.9);
  near(t.rate,0.20);
  assert.ok(g.boxes.every(b=>b.vx>0.29));

  // Both the drawn and physical contacts must survive both turns. Keep all
  // three crates dynamic, with no joints tying them to the ship.
  assert.ok(g._pieces.every(p=>p.body.isDynamic() && !p.body.getJointList()));
  let lo=0,hi=0;
  for (let n=0;n<34*144;n++) {
    g.step(1/144);
    lo=Math.min(lo,t.x);
    hi=Math.max(hi,t.x);
    const shown=g.sampleBoxes();
    for (let i=0;i<3;i++) {
      near(g.boxes[i].x-t.x,offsets[i],0.001);
      near(shown[i].x-g.samplePlatformX(),offsets[i],0.001);
    }
  }
  near(lo,-1.5,0.001);
  near(hi,1.5,0.001);
  assert.equal(g.phase,'aim');
  assert.equal(g.score,3);
}

// Stack slightly to port so the fourth crate can reach the exposed deck.
// The same world position is safe on the right turn and open water on the left.
for (const [target,wait,rim,phase] of [
  [3.6,7,false,'aim'], [1.6,22.6,true,'over'], [3.6,22.6,undefined,'over']
]) {
  const events=[];
  const g=new YardPhysics(e=>{if(e.id===4) events.push(e);},{wind:false,raids:false});
  for(let n=0;n<3;n++) {
    advance(g,4,{target:-0.8});
    release(g);
  }
  const points=g.points;
  advance(g,wait,{target});
  release(g);
  assert.equal(events.find(e=>e.type==='impact')?.rim,rim);
  assert.equal(g.phase,phase);
  assert.equal(g.points,points+(phase==='aim'?20:0));
  assert.equal(events.filter(e=>e.type==='blast').length,phase==='over'?1:0);
  if(phase==='aim') near(events.find(e=>e.type==='land').offset,g.boxes[3].x-g.tide.x,0.001);
}

// Real controller input, including wind and attacks. Wait out each ramp,
// then allow four seconds of aiming and about one second in free fall.
function play(hz,lead,options={}) {
  const lands=[],stages=[];
  const g=new YardPhysics(e=>{
    if(e.type!=='land') return;
    lands.push(e);
    const stage=Math.min(4,Math.floor(e.score/3));
    assert.equal(g.tide.stage,stage);
    if(stage>stages.length) {
      near(g.tide.rate,speeds[stage-1]/1.5);
      stages.push([e.score,g.tide.targetSpeed]);
    }
  },{seed:42,...options});
  for (let i=0;i<18 && g.phase==='aim';i++) {
    if (g.tide.rate<g.tide.targetRate) advance(g,1.5,{},hz);
    const {phase,rate,amplitude}=g.tide;
    near(rate,g.tide.targetRate);
    const target=lead ? amplitude*Math.sin(phase+rate*5)-g.windDrift : 0;
    advance(g,4,{target},hz);
    release(g,hz);
  }
  assert.equal(g.score,lands.length);
  assert.equal(g.points,lands.reduce((sum,e)=>sum+e.gain,0));
  const result={score:g.score,points:g.points,phase:g.phase,stages,lands,boxes:g.boxes};
  g.reset();
  advance(g,5);
  checkMoored(g);
  assert.equal(g.score,0);
  assert.equal(g.points,0);
  assert.equal(g.held.kind,0);
  assert.equal(g.windDrift,0);
  return result;
}
const pilot=play(60,true);
assert.deepEqual(play(120,true),pilot);
assert.equal(pilot.score,18);
assert.equal(pilot.phase,'aim');
assert.ok(pilot.points>=1600);
assert.deepEqual(pilot.stages,[[3,0.30],[6,0.45],[9,0.60],[12,0.72]]);
const fixed=[play(60,false),play(120,false,{wind:false,raids:false})];
assert.ok(fixed.every(g=>g.phase==='over' && g.score===3));
console.log('Ship PASS: 60/120 Hz identical, led drops',pilot.score,pilot.points,
  'stages',pilot.stages,'fixed centre',fixed.map(g=>g.score));
