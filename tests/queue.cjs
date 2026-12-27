// Run the real fixed-step simulation, including pit admission and collision checks.
const test = require('node:test');
const assert = require('node:assert/strict');
global.window = global;
global.THREE = require('../vendor/three.min.js');
require('../src/road.js');
require('../src/race.js');

const track = makeRoad(), dt = 1/60, hold = {brake:true};
function setup(notify) {
  const race = new Race(track,2,0,notify);
  race.props = [];
  return race;
}
const ids = line => line.map(a=>a.idx);

test('six bays at each stop follow physical order across laps and serve only the head', () => {
  for (const [p,s] of track.pits.entries()) {
    const r = setup();
    const order = [4,0,5,2,1,3];
    const line = order.map(i=>r.cars[i]);
    const [leader,player] = line;
    line.forEach((a,i) => {
      const lap = i%2;
      Object.assign(a,{lap:lap+1,s:s+lap*track.length+(2.5-i)*track.pitGap,
        x:track.pitX+(lap-.5)*.6,nitro:1});
      assert.equal(r.getPit(a),p);
    });
    // All drivers hold the brake, even if they have enough nitro to launch.
    r.ai = () => hold;
    r.step(dt,hold);
    assert.deepEqual(ids(r.lines[p]),order);
    assert.deepEqual(line.map(a=>a.waiting),[0,1,2,3,4,5]);
    for (let i=0;i<95;i++) r.step(dt,{...hold,horn:true,fire:true});
    assert.ok(leader.landed>0);
    assert.ok(r.jobs.every(j=>j.a===leader));
    assert.ok(line.slice(1).every(a=>a.landed===0 && a.nitro===1));
    assert.equal(player.crank,0);
    assert.equal(player.boost,0);
    assert.equal(r.events.used,0);
    assert.deepEqual(ids(r.lines[p]),order);

    r.ai = a => a===leader ? {gas:true,fire:!a.boost} : hold;
    r.step(dt,hold);
    assert.deepEqual(ids(r.lines[p]),order.slice(1));
    assert.deepEqual(line.slice(1).map(a=>a.waiting),[0,1,2,3,4]);
    r.step(dt,{...hold,horn:true});
    assert.ok(player.crank>0);
    for (let i=0;i<60;i++) r.step(dt,hold);
    assert.ok(player.landed>0);
    assert.ok(line.slice(2).every(a=>a.landed===0));
  }
});

test('separate stops serve their own queues concurrently', () => {
  const r = setup();
  r.ai = () => hold;
  for (const [i,a] of r.cars.entries()) {
    Object.assign(a,{s:track.pits[i%3]-(i<3?0:track.pitGap),x:track.pitX,nitro:0});
  }
  for (let i=0;i<100;i++) r.step(dt,hold);
  for (const [p,line] of r.lines.entries()) {
    assert.deepEqual(ids(line),[p,p+3]);
    assert.ok(line[0].landed>0);
    assert.equal(line[1].landed,0);
    assert.equal(line[1].waiting,1);
  }
});

test('a driver arriving from the side cannot skip the tail or move anyone backward', () => {
  const r = setup(), s = track.pits[0];
  r.ai = () => hold;
  Object.assign(r.cars[1],{s:s+22,x:track.pitX});
  Object.assign(r.cars[2],{s,x:track.pitX});
  r.step(dt,hold);
  Object.assign(r.me,{s:s+11,x:3.19,vx:4,v:2.2});
  for (let i=0;i<18;i++) {
    const before = r.cars.map(a=>a.s);
    r.step(dt,{steer:1});
    assert.deepEqual(ids(r.lines[0]),[1,2]);
    assert.equal(r.getPit(r.me),-1);
    assert.ok(r.cars.every(a=>a.s>=before[a.idx]-1e-6));
  }
});

test('six trucks brake in line and all five rivals refill and exit past a parked leader', () => {
  const s = track.pits[0], joined = [], served = [], hits = [];
  const r = setup(({name,a}) => {
    // Early departures can already be racing into the next stop.
    if (Math.abs(a.s-s)>100) return;
    if (name==='pit') joined.push(a.idx);
    if (name==='catch' && a.landed===1) served.push(a.idx);
    if (name==='crash' || name==='bonus') hits.push(a.idx);
  });
  for (const [i,a] of r.cars.entries()) {
    Object.assign(a,{s:s-45-i*track.pitGap,x:track.pitX,v:21,nitro:0,aiPit:0,intent:1});
  }
  const cleared = () => r.cars.slice(1).every(a=>a.s>s+track.pitHalf);
  for (let i=0;i<30/dt && !cleared();i++) {
    const previous = r.cars.map(a=>a.s);
    r.step(dt,hold);
    const inbound = r.cars.filter(a=>a.s<=s+track.pitHalf && a.x>=3.2 && !a.merging);
    for (const [j,a] of inbound.entries()) {
      assert.ok(a.s>=previous[a.idx]-1e-6,a.name+' moved backward approaching the pit');
      if (!j) continue;
      const front = inbound[j-1];
      const min = a.pit===0 && front.pit===0 ? track.pitGap : (a.l+front.l)/2;
      assert.ok(front.s-a.s>=min-1e-6,a.name+' crowded '+front.name+' at '+r.now);
    }
  }
  assert.deepEqual(joined,[0,1,2,3,4,5]);
  assert.deepEqual(served,joined);
  assert.deepEqual(hits,[]);
  assert.ok(cleared(),'the stationary player blocked a rival');
  assert.deepEqual(ids(r.lines[0]),[0]);
  assert.ok(r.me.nitro>=r.me.max-1e-6);
});

test('holding the brake at a backed-up entrance follows the tail instead of reversing', () => {
  const r=setup(), s=track.pits[0]-track.pitHalf, front=r.cars[1];
  r.ai=()=>hold;
  Object.assign(front,{s:s+1,x:track.pitX,nitro:0});
  Object.assign(r.me,{s:s+1-track.pitGap,x:track.pitX,nitro:0});
  for(let i=0;i<320 && r.me.pit<0;i++) {
    const before=r.me.s;
    r.step(dt,hold);
    assert.ok(r.me.s>=before-1e-6);
    assert.ok(front.s-r.me.s>=track.pitGap-1e-6);
  }
  assert.equal(r.me.pit,0);
  assert.equal(r.me.waiting,1);
  assert.equal(r.me.nitro,0);
});

test('boosting past a fully refilled hauler leaves clearance for its trailer', () => {
  const r=setup(),s=track.pits[0],front=r.cars.find(o=>o.id===5);
  r.ai=()=>hold;
  Object.assign(front,{s:s+25,x:track.pitX,nitro:front.max});
  Object.assign(r.me,{s:s+15,x:track.pitX,nitro:1});
  r.step(dt,hold);
  assert.equal(r.me.waiting,0);
  for(let i=0;i<150;i++) {
    r.step(dt,{fire:!i,gas:true});
    assert.ok(Math.abs(front.s-r.me.s)>=(front.l+r.me.l)/2-1e-6 ||
      Math.abs(front.x-r.me.x)>=(front.w+r.me.w)/2-1e-6,'clear the trailer before passing');
    assert.equal(front.s,s+25);
    assert.equal(front.x,track.pitX);
  }
  assert.ok(r.me.s>front.s+track.pitGap);
  assert.equal(r.events.hit,0);
});
