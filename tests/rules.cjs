// Run with node --test tests/rules.cjs from the project directory.
// The production physics and road definitions run without a DOM or WebGL.
const test = require('node:test');
const assert = require('node:assert/strict');
global.window = global;
global.THREE = require('../vendor/three.min.js');
require('../src/road.js');
require('../src/race.js');

const track = makeRoad(), dt = 1/60;
function make(id=2, music=0, run=0) {
  const log = [];
  const race = new Race(track, id, music, e => log.push(e), run);
  return {race, driver: race.me, log};
}
function bay(id=2, music=0) {
  const state = make(id,music);
  Object.assign(state.driver, {x:5.4, s:track.pits[0], nitro:0});
  return state;
}
function close(left,right,margin=1e-6) {
  assert.ok(Math.abs(left-right) < margin, left+' differs from '+right);
}
function tickPit(r, a, seconds, input={brake:true}) {
  for (let i=0; i<Math.round(seconds/dt); i++) {
    r.drive(a,dt,input);
    r.residents(dt);
  }
}

test('six distinct entrants, one starter charge, correct capacity for each class', () => {
  for (let id=0; id<7; id++) {
    const {race:r,driver:a}=make(id);
    assert.equal(r.cars.length,6);
    assert.equal(new Set(r.cars.map(o=>o.id)).size,6);
    assert.ok(r.cars.every(o=>o.nitro===1));
    assert.equal(a.max,[2,2,3,3,4,4,3][id]);
  }
});

test('both loadouts chain, respect capacity, then return to cruise', () => {
  let elapsed=[];
  for (let m=0; m<2; m++) {
    const {race:r,driver:a}=make(4,m);
    r.give(a,9);
    assert.equal(a.nitro,4);
    for (const expected of [1.5,1.75,2,2]) {
      r.fire(a);
      assert.equal(a.tempo,expected);
      if (a.nitro===3) assert.equal(a.v>0,m===0);
    }
    elapsed.push(a.boost);
    r.fire(a);
    assert.equal(a.nitro,0);
    assert.equal(a.boost,elapsed[m]);
    for(let i=0;i<20/dt;i++)r.drive(a,dt,{});
    assert.equal(a.boost,0);
    assert.equal(a.tempo,1);
    assert.equal(a.nitro,0);
  }
  assert.ok(elapsed[1]>elapsed[0]);
});

test('braking off the curb never services the truck, only Alley Hopper collects at a crawl', () => {
  for(let id=0;id<7;id++){
    const {race:r,driver:a}=bay(id);
    a.x=0;
    tickPit(r,a,2);
    assert.equal(a.pit,-1);
    assert.equal(a.nitro,0);
    a.x=5;
    a.v=6;
    r.service(a,dt,{});
    assert.equal(a.pit,id===0?0:-1);
  }
});

test('first bag arrives sooner for the Classic and when cranked. Partial fills survive departure', () => {
  function first(id,horn){
    const {race:r,driver:a}=bay(id);
    let frames=0;
    while (!a.landed && frames < 170) {
      tickPit(r,a,dt,{brake:true,horn:!frames&&horn});
      frames++;
    }
    close(a.nitro,1/3);
    a.x=1;
    tickPit(r,a,2,{});
    close(a.nitro,1/3);
    return frames*dt;
  }
  const baseline=first(3,false);
  close(baseline/first(2,false),1.2,.035);
  close(baseline/first(3,true),1.35,.035);
  close(baseline/first(2,true),1.2*1.35,.045);
});

test('granny launch needs a continuous half-second lift and costs no fuel', () => {
  const {race:r,driver:a,log}=bay();
  tickPit(r,a,1.4);
  assert.ok(a.landed);
  tickPit(r,a,.36,{gas:true});
  assert.ok(a.granny);
  const charge=a.nitro;
  tickPit(r,a,.3,{});
  assert.equal(a.boost,0);
  tickPit(r,a,.1,{gas:true});
  tickPit(r,a,.38,{});
  assert.equal(a.boost,0);
  tickPit(r,a,.16,{});
  assert.ok(a.boost);
  close(a.nitro,charge);
  assert.ok(log.some(e=>e.txt.includes('Good citizen')));
});

test('pink and stinky cargo, jam, emergency launch and both recycling exceptions', () => {
  for(let id=0;id<7;id++){
    const {race:r,driver:a}=bay(id);
    r.collect(a,'pink');
    assert.equal(a.nitro,1);
    r.collect(a,'stink');
    assert.equal(a.nitro,1.5);
    r.fire(a);
    assert.equal(a.stinky,false);
    assert.equal(r.props.filter(x=>x.kind==='cloud').length,1);
    const {race:f,driver:b}=bay(id);
    f.collect(b,'fan');
    if(id===5||id===6) {
      assert.equal(b.nitro,1);
      assert.equal(b.jam,0);
    } else {
      close(b.jam,.8);
      b.nitro=1;
      f.fire(b);
      assert.equal(b.boost,0);
      tickPit(f,b,.82);
      assert.equal(b.jam,0);
    }
    const {race:c,driver:d}=bay(id);
    c.collect(d,'can');
    assert.equal(d.nitro,id===6?1:0);
    assert.equal(d.boost>0,id!==6);
  }
});

// Braking or maintaining a safe gap is fine. A collision impulse, lost
// nitro, spilled scraps or crash feedback would all count as a ram.
function safeContact(state,a,b) {
  const {race:r,log}=state;
  const before=r.props.length,events=log.length,charge=[a.nitro,b.nitro];
  r.contact(a,b);
  for (const truck of [a,b]) {
    for (const key of ['stun','spin','bump','spring','vx']) {
      assert.equal(truck[key],0,truck.name+' received '+key);
    }
  }
  assert.deepEqual([a.nitro,b.nitro],charge);
  assert.equal(r.props.length,before);
  assert.equal(r.events.hit,0);
  assert.ok(!log.slice(events).some(e=>e.name==='crash'||e.name==='bonus'));
}

test('pit service keeps its place and incoming bags against a boosted Titan', () => {
  for (const [p,s] of track.pits.entries()) {
    const state=make(4),{race:r,driver:a}=state;
    const rival=r.cars.find(o=>o.id===2);
    Object.assign(rival,{s,x:5.65,nitro:1});
    r.enter(rival,p);
    r.jobs.push({a:rival,p,air:true,progress:.995,kind:'pink',trip:rival.trip});
    Object.assign(a,{s:s-2,x:5.65,v:39,boost:1});
    safeContact(state,a,rival);
    assert.equal(rival.pit,p);
    assert.equal(r.getPit(rival),p);
    assert.equal(rival.v,0);
    assert.equal(r.jobs.length,1);
    r.residents(dt);
    assert.equal(r.jobs.length,0);
    close(rival.nitro,2);
    close(a.nitro,1);
  }
});

test('the protected lane includes both ends, even before service and across laps', () => {
  assert.equal(track.pitHalf,34);
  for (const [p,s] of track.pits.entries()) {
    for (const edge of [-1,1]) {
      const state=make(0),{race:r,driver:a}=state;
      const titan=r.cars.find(o=>o.id===4);
      // The Titan is alongside but still outside the painted lane.
      Object.assign(a,{s:s+track.length+edge*(track.pitHalf-.1),x:3.4,v:13});
      Object.assign(titan,{s:a.s-track.length,x:2.1,v:36,boost:2});
      assert.equal(a.pit,-1);
      assert.equal(r.getPit(a),p);
      assert.equal(r.getPit(titan),-1);
      safeContact(state,a,titan);
      assert.equal(r.getPit(a),p);
    }
  }
});

test('equal classes cannot knock out a peer, including the Recycler and Hauler trailer', () => {
  for (const [id,peer] of [[0,1],[2,3],[4,5],[6,2],[6,3]]) {
    for (const swap of [false,true]) {
      const state=make(id),{race:r,driver:a}=state;
      const b=r.cars.find(o=>o.id===peer);
      const [fast,slow]=swap?[b,a]:[a,b];
      const whip=fast.id===5;
      // Straddle the lap seam. Only the extended trailer reaches the Titan.
      Object.assign(fast,{s:track.length+1,x:0,v:40,boost:1,cart:whip?1:0});
      Object.assign(slow,{s:-1,x:whip?-3.6:-1.8,v:8});
      safeContact(state,a,b);
      assert.ok(Math.abs(slow.x)<4,'peer was shoved out of its lane');
    }
  }
});

test('rear contact cannot launch or sidestep a stopped truck of the same class', () => {
  const state=make(3),{race:r,driver:a}=state;
  const b=r.cars.find(o=>o.id===2);
  Object.assign(a,{s:60,x:0,v:32});
  Object.assign(b,{s:a.s+(a.l+b.l)*.44,x:0,v:0});
  safeContact(state,a,b);
  assert.equal(b.v,0);
  assert.equal(b.x,0);
});

test('on the open road the Titan still knocks a half unit loose from lighter classes', () => {
  for (const id of [0,2]) {
    const {race:r,driver:a}=make(4),rival=r.cars.find(o=>o.id===id);
    Object.assign(a,{s:track.length+1,x:0,v:32});
    Object.assign(rival,{s:-1,x:1.7,v:8,nitro:1});
    r.contact(a,rival);
    assert.ok(rival.stun>0);
    close(rival.nitro,.5);
    assert.equal(r.props.filter(b=>b.kind==='bag' && b.charge===.5).length,1);
  }
});

test('Scraps drops slicks, Sweeper removes both hazards, Recycler drafts only behind nearby trucks', () => {
  const {race:r,driver:a}=make(1);
  const before=r.props.length;
  r.fire(a);
  r.hit(a,7,1);
  assert.equal(r.props.length,before+2);
  const broom=r.cars.find(o=>o.id===3);
  broom.v=21;
  for (const kind of ['splash','cloud','trash']) {
    const obj=r.prop(kind,broom.s,broom.x);
    r.obstacle(broom,obj);
    assert.ok(obj.off>0);
    assert.equal(broom.blind,0);
    assert.equal(broom.spin,0);
  }
  const {race:f,driver:recycler}=make(6);
  f.cars.slice(1).forEach((o,i)=>o.s=120+i*20);
  f.drive(recycler,dt,{gas:true});
  assert.ok(!recycler.slip);
  Object.assign(f.cars[1],{x:recycler.x,s:recycler.s+9});
  f.drive(recycler,dt,{gas:true});
  assert.ok(recycler.slip);
});

test('all seven trucks can finish three laps and produce a stable result', () => {
  for(let id=0;id<7;id++){
    const {race:r,driver:a,log}=make(id,id%2,id);
    for(let i=0;i<285/dt && !a.done;i++){
      const s=track.wrap(a.s);
      const target=(a.cls<2 && s>48 && s<r.fork.start) ? 4.55 : 0;
      const steer=Math.max(-1,Math.min(1,(target-a.x)*.3));
      r.step(dt,{steer,gas:true,drift:Math.abs(track.bend(a.s+6))>.012,fire:i===95});
      if(i%60===0)for(const b of r.cars){
        assert.ok(Number.isFinite(b.s+b.x+b.v+b.nitro));
        assert.ok(b.nitro>=0&&b.nitro<=b.max);
      }
    }
    assert.ok(a.done,'timeout on truck '+id);
    assert.equal(log.filter(e=>e.a===a&&e.name==='lap').length,2);
    assert.equal(log.filter(e=>e.a===a&&e.name==='finish').length,1);
    assert.equal(r.finished.indexOf(a),r.order.indexOf(a));
    const end=r.now;
    r.step(dt,{gas:true});
    assert.equal(r.now,end);
  }
});

test('all five rivals can race, pit and complete the event with the player stationary', () => {
  const {race:r,driver:a,log}=make();
  for(let i=0;i<285/dt && r.finished.length<5;i++)r.step(dt,{});
  assert.equal(r.finished.length,5);
  assert.ok(!a.done);
  assert.ok(r.finished.every(o=>o.trip>0));
  assert.ok(log.some(e=>e.a!==a && e.name==='catch'));
});

test('aerosol forces an exit even while service brake is held', () => {
  const {race:r,driver:a}=bay(2,1);
  r.enter(a,0);
  r.collect(a,'can');
  tickPit(r,a,1.35,{brake:true});
  assert.equal(a.pit,-1);
  assert.ok(a.s>track.pits[0]+track.pitHalf);
  assert.ok(a.v>20);
  assert.equal(a.nitro,0);
});

test('Hauler swings on drift, can swat at trailer length, then returns to its normal width', () => {
  const {race:r,driver:a}=make(5);
  a.v=20;
  for(let i=0;i<22;i++)r.drive(a,dt,{gas:true,steer:1,drift:true});
  assert.ok(a.cart>.6);
  const b=r.cars.find(o=>o.id===0);
  Object.assign(b,{s:a.s-2,x:a.x-3.05,v:8});
  r.contact(a,b);
  assert.ok(b.stun>0);
  for(let i=0;i<100;i++)r.drive(a,dt,{gas:true,steer:0});
  assert.equal(a.cart,0);
});

test('shortcut distance wraps safely on every lap, heavy traffic pays a squeeze penalty', () => {
  const speeds=[];
  for(const id of [0,2,4]){
    const {race:r,driver:a}=make(id);
    const f=track.forks[0];
    a.x=4.55;
    a.lap=2;
    a.s=track.length+f.start-.04;
    a.v=24;
    r.drive(a,dt,{gas:true});
    assert.equal(a.branch,true);
    assert.equal(r.events.short,1);
    close(a.x,0,.04);
    for(let i=0;i<120;i++)r.drive(a,dt,{gas:true});
    speeds.push(a.v);
    a.s=track.length+f.end-.03;
    r.drive(a,dt,{gas:true});
    assert.equal(a.branch,false);
    assert.equal(a.lap,2);
    assert.equal(r.events.short,1);
  }
  assert.ok(speeds[2]<Math.min(speeds[0],speeds[1]));
});

test('a reversing or sideswiping peer cannot move a stationary truck', () => {
  for(const [id,other] of [[0,1],[3,2],[5,4]]) {
    const state=make(id), {race:r,driver:a}=state, b=r.cars.find(o=>o.id===other);
    Object.assign(b,{x:0,s:67,v:0});
    Object.assign(a,{x:0,s:b.s+(a.l+b.l)/2,v:-6});
    safeContact(state,a,b);
    assert.equal(b.s,67);
    assert.equal(b.x,0);
    assert.equal(a.v,0);
    Object.assign(a,{s:b.s,x:-(a.w+b.w)/2+.1,vx:6,v:25});
    safeContact(state,a,b);
    assert.equal(b.s,67);
    assert.equal(b.x,0);
    assert.equal(b.v,0);
    assert.equal(a.vx,0);
  }
});
