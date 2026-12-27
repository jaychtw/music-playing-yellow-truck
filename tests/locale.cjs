// Run node pack.cjs, then node tests/locale.cjs [bundle.html].
// Capture real menu and HUD text. The browser, WebGL and audio output are mocked.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const test = require('node:test');
const html = fs.readFileSync(process.argv[2] || __dirname + '/../Music-Playing-Yellow-Trucks.html', 'utf8');
const scripts = Array.from(html.matchAll(/<script>([\s\S]*?)<\/script>/g),
  ([,code], i) => new vm.Script(code, {filename: 'packed-' + i + '.js'}));
const page = html.slice(0,html.indexOf('<script>'));
const ids = new Set(Array.from(page.matchAll(/\bid="([^"]+)"/g), ([,id]) => id));
const pref = 'mpyt.1.lang';
const zh = 'zh-TW', en = 'en';
const han = /\p{Script=Han}/u;
const noop = () => {};

function boot(store = new Map(), phone = false) {
  const handlers = {}, keys = {}, nodes = {}, text = [];
  const gradient = () => ({addColorStop: noop});
  const ctx = new Proxy({
    createLinearGradient: gradient, createRadialGradient: gradient,
    fillText(value) { text.push(String(value)); },
    measureText(value) { return {width: String(value).length * 12}; }
  }, {get: (o, key) => o[key] ?? noop});
  function element(tag) {
    return {
      tagName: tag.toUpperCase(), dataset:{}, style:{}, textContent:'',
      setAttribute(k,v) { this[k] = String(v); },
      appendChild(b) { keys[b.dataset.key] = b; },
      remove() { delete keys[this.dataset.key]; },
      addEventListener: noop, matches: () => false, getContext: () => ctx,
      querySelector: () => ({})
    };
  }
  const doc = {
    documentElement: element('html'), title: '', createElement: element,
    getElementById(id) { return ids.has(id) ? (nodes[id] ??= element(id)) : null; },
    addEventListener(name, cb) { handlers[name] = cb; }
  };
  doc.documentElement.lang = html.match(/<html lang="([^"]+)"/)?.[1];
  let game, frame, time = 0;
  const env = {
    document:doc, console, performance, devicePixelRatio:1,
    innerWidth:phone?412:1280, innerHeight:phone?892:720,
    localStorage:{getItem:k=>store.get(k) ?? null, setItem:(k,v)=>store.set(k,String(v))},
    matchMedia:q=>({matches: phone && q.includes('coarse')}),
    addEventListener(name,cb) { handlers[name] = cb; },
    requestAnimationFrame(cb) { frame = cb; }
  };
  env.self = env.window = env;
  vm.createContext(env);
  scripts.slice(0,-1).forEach(s => s.runInContext(env));
  env.THREE.WebGLRenderer = class { setPixelRatio(){} setSize(){} };
  env.makeDirector = () => ({shake:noop,draw:noop,icons:()=>[]});
  const ui = env.drawInterface;
  env.drawInterface = (...args) => {
    const draw = ui(...args);
    return (g,...rest) => { game = g; return draw(g,...rest); };
  };
  scripts.at(-1).runInContext(env);
  function tick(n=1) {
    for(let i=0;i<n;i++) {
      text.length=0;
      frame(time+=50);
      assert.equal(nodes.splash.hidden,true,'launch or render failed');
      assert.doesNotMatch(text.join('|'),/undefined|null|\[object Object\]/);
    }
  }
  function click(id) {
    assert.ok(keys[id],id+' unavailable in '+game.mode);
    keys[id].onclick({button:0});
    tick();
  }
  function press(code,down=true) {
    handlers[down?'keydown':'keyup']({code,target:nodes.hud,preventDefault:noop});
  }
  function tap(code) { press(code); tick(); press(code,false); }
  function labels(lang) {
    assert.equal(doc.documentElement.lang,lang);
    assert.match(doc.title,lang===zh?/暴走垃圾車/:/Music Playing Yellow Trucks/i);
    const fields = [nodes.hud['aria-label'],nodes.controls['aria-label'],nodes.game['aria-label'],
      nodes.description.content,nodes['loading-note'].textContent,nodes.instructions.textContent];
    for(const [id,b] of Object.entries(keys)) {
      assert.ok(b['aria-label']?.trim(),id+' accessible label');
      if(id==='lang') {
        assert.match(b['aria-label'],lang===zh?/English/:/繁體中文/);
        assert.equal(b.lang,lang===zh?en:zh);
      } else fields.push(b['aria-label']);
    }
    for(const label of fields) {
      assert.ok(label?.trim(),'empty document or button label');
      assert.equal(han.test(label),lang===zh,lang+' label: '+label);
    }
  }
  function shows(...patterns) {
    const screen = text.join(' | ');
    for(const pattern of patterns) assert.match(screen,pattern);
    // Keep the bilingual badge, language switch, units and physical key names.
    if(doc.documentElement.lang===zh) {
      const copy=screen.replace(/Music Playing Yellow Trucks|English|KM\/H|SHIFT|ESC|ENTER|SPACE|TAB/gi,'');
      assert.doesNotMatch(copy,/[A-Za-z]{2,}/);
    } else assert.doesNotMatch(screen.replace(/繁中/g,''),han);
  }
  tick();
  return {game,keys,nodes,store,tick,click,press,tap,labels,shows};
}

test('Taiwan default, English opt-in, saved settings and reload',()=>{
  assert.equal(page.match(/<html lang="([^"]+)"/)?.[1],zh);
  const u=boot();
  u.labels(zh);
  u.shows(/暴走垃圾車/,/開始比賽/,/給愛麗絲/,/少女的祈禱/);
  for(let i=0;i<6;i++) {
    u.click('truck'+i);
    assert.match(u.nodes.status.textContent,han);
  }
  u.click('truck6'); u.shows(/解鎖/);
  assert.equal(u.game.id,5);
  u.click('truck4'); u.click('song1'); u.click('lang');
  u.labels(en);
  u.shows(/START RACE/,/COMPACTOR TITAN/,/POWER OF ELISE/,/MAIDEN/);
  assert.deepEqual([u.game.id,u.game.m],[4,1]);
  assert.equal(JSON.parse(u.store.get(pref)),en);
  const second=boot(u.store);
  second.labels(en);
  second.click('guide'); second.shows(/HOW TO PLAY/,/DRIFT/); second.click('back');
  second.tap('KeyL'); second.labels(zh);
  assert.equal(JSON.parse(u.store.get(pref)),zh);
  const third=boot(u.store);
  third.labels(zh);
  third.click('guide'); third.shows(/暫停/,/加速/,/35%/);
  third.labels(zh);
});

test('unknown and malformed language settings fall back to Taiwan',()=>{
  for(const raw of ['"zh-CN"','{']) boot(new Map([[pref,raw]])).labels(zh);
});

test('pause language switch preserves race, pit, unlock and results',()=>{
  const u=boot();
  u.click('truck4'); u.click('song1'); u.click('start'); u.tick(68);
  assert.equal(u.game.mode,'race');
  u.shows(/名次/,/圈數/,/少女的祈禱/); u.labels(zh);
  u.press('KeyW'); u.tick(20); u.press('KeyW',false);
  const r=u.game.race, a=r.me;
  assert.deepEqual([a.id,a.m],[4,1]);
  assert.ok(a.v>0);
  u.click('pause'); u.shows(/暫停/,/車庫/); u.labels(zh);
  const snapshot=()=>[r.now,a.id,a.m,a.s,a.x,a.v,a.lap,a.nitro];
  const before=snapshot();
  u.click('lang'); u.labels(en); u.shows(/PAUSED/,/RESUME/,/GARAGE/);
  u.tick(10);
  assert.equal(u.game.mode,'pause');
  assert.deepEqual(snapshot(),before);
  u.click('resume'); u.tick(4);
  assert.equal(u.game.race,r);
  assert.ok(r.now>before[0]);
  u.shows(/POS/,/LAP/,/MAIDEN/);
  // Jump to a real service box, then exercise live simulation and event text.
  Object.assign(a,{s:r.road.pits[0],x:5.5,v:0,vx:0,nitro:0});
  u.tick(2); u.shows(/PIT STOP/,/REFILLING NITRO/);
  u.click('pause'); u.tap('KeyL'); u.click('resume'); u.tick();
  u.shows(/補給站/,/氮氣/);
  u.tap('Space'); u.shows(/35%/,/音量加大/);
  assert.match(u.nodes.status.textContent,han);
  // Switching with a live event should repaint its notification immediately.
  const hornTime=r.now;
  u.tap('KeyL'); u.shows(/LOUDER!/,/PIT STOP/);
  u.tap('KeyL'); u.shows(/音量加大/,/補給站/);
  assert.ok(r.now>hornTime && a.crank>0);
  // Advance to the last metres of the third lap. The full course is tested in flow.cjs.
  Object.assign(a,{s:r.road.length*3+31.95,x:0,v:13,lap:3});
  u.tick(3);
  assert.equal(u.game.mode,'finish');
  u.tick(44); u.shows(/解鎖/,/回收/);
  u.tick(60);
  assert.equal(u.game.mode,'results');
  u.shows(/車庫/,/回收/,/圈/); u.labels(zh);
  u.tap('KeyL'); u.shows(/WHITE RECYCLER/,/RACE AGAIN/,/BEST LAP/);
  u.click('garage');
  const next=boot(u.store);
  assert.equal(next.game.unlocked,true);
  assert.equal(next.game.best,u.game.best);
  next.click('truck6'); next.shows(/WHITE RECYCLER/); next.labels(en);
});

test('portrait guide, touch controls and pit action labels',()=>{
  const u=boot(new Map(),true);
  u.click('guide'); u.shows(/暫停/,/加速/); u.click('back');
  u.click('start'); u.tick(68);
  assert.ok(u.keys.gas && u.keys.drift && u.keys.boost && u.keys.brake);
  u.labels(zh); u.shows(/油門/,/煞車/,/甩尾/,/噴射/);
  const r=u.game.race;
  Object.assign(r.me,{s:r.road.pits[0],x:5.5,v:0,vx:0,nitro:0});
  u.tick(2); u.labels(zh);
  assert.ok(u.keys.horn); u.shows(/補給站/);
  u.click('pause'); u.click('lang'); u.click('resume'); u.tick();
  u.labels(en); u.shows(/PIT STOP/,/CRANK/,/BOOST/);
});

function queuedDriver(phone) {
  const u=boot(new Map(),phone);
  u.click('start'); u.tick(80);
  const r=u.game.race, a=r.me, leader=r.cars[1], curb=r.road.pits[0];
  Object.assign(leader,{s:curb+r.road.pitGap,x:r.road.pitX,v:0,vx:0,nitro:0,aiPit:0,intent:1});
  Object.assign(a,{s:curb,x:r.road.pitX,v:0,vx:0,nitro:1});
  u.tick(2);
  u.shows(/排隊中・第 2 輛/,/左轉＋油門即可離隊/);
  assert.match(u.nodes.status.textContent,/排隊中・第 2 輛/);
  return u;
}

test('the pit queue shows position and exit controls until it is your turn',()=>{
  const u=queuedDriver(true), a=u.game.race.me;
  assert.ok(u.keys.left && u.keys.gas && !u.keys.horn && !u.keys.boost);
  u.tap('Space'); u.tap('KeyE');
  assert.deepEqual([a.crank,a.boost,a.nitro],[0,0,1]);
  u.tap('KeyL'); u.labels(en);
  u.shows(/QUEUE POSITION 2/,/STEER LEFT \+ GAS TO LEAVE/);
  assert.ok(!u.keys.horn && !u.keys.boost);
  for(let i=0;i<120 && a.waiting;i++)u.tick();
  u.shows(/REFILLING NITRO/,/CRANK/,/BOOST/);
  assert.match(u.nodes.status.textContent,/REFILLING NITRO/);
  assert.ok(u.keys.horn && u.keys.boost);
  u.tap('Space'); assert.ok(a.crank>0);
});

test('the displayed shortcut leaves the queue without consuming nitro',()=>{
  const u=queuedDriver(false), a=u.game.race.me;
  u.press('KeyA'); u.press('KeyW'); u.tick(12);
  assert.deepEqual([a.pit,a.waiting,a.nitro],[-1,0,1]);
  assert.ok(a.x<3.2);
});
