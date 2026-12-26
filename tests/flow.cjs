// Dependency-free bundled game test. Input and UI use the production scripts.
// Canvas drawing, WebGL and Web Audio are intentionally inactive in this test.
const noop=()=>{};
const gradients={addColorStop:noop};
const gfx=new Proxy({createLinearGradient:()=>gradients,createRadialGradient:()=>gradients},{get:(o,k)=>o[k]||noop});
const can={createCanvas:()=>({...element('canvas'),getContext:()=>gfx})};
const fs=require('fs'),vm=require('node:vm'),assert=require('node:assert/strict');
let html=fs.readFileSync(process.argv[2]||__dirname+'/../Music-Playing-Yellow-Trucks.html','utf8'),S=Array.from(html.matchAll(/<script>([\s\S]*?)<\/script>/g),v=>v[1]);
console.log('bundle',S.length);
let evt={},nodes={},keys={},seen=new Set(),f,time=0,game;
const store=new Map(),storeObj={getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v)};
const element=(tag)=>({tagName:tag.toUpperCase(),style:{},dataset:{},appendChild(b){keys[b.dataset.key]=b},setAttribute(k,v){this[k]=v},addEventListener(){},matches:()=>false,remove(){delete keys[this.dataset.key]},querySelector(){return {}}});
const doc={documentElement:element('html'),title:'',getElementById:id=>nodes[id]??=(id==='hud'?can.createCanvas(2,2):element(id)),createElement:tag=>tag==='canvas'?can.createCanvas(1,1):element(tag),addEventListener:(name,cb)=>evt[name]=cb};
const env={console,window:null,document:doc,localStorage:storeObj,matchMedia:()=>({matches:false}),devicePixelRatio:1,innerWidth:1152,innerHeight:648,Path2D:can.Path2D,Math,performance,requestAnimationFrame:cb=>{f=cb},addEventListener:(k,cb)=>evt[k]=cb};
env.window=env.self=env;vm.createContext(env);
for(let [i,s] of S.entries()){
 if(i===S.length-1){
 env.THREE.WebGLRenderer=class {setPixelRatio(){}setSize(){}};
 env.makeDirector=()=>({shake(){},draw(){},icons:()=>[]});
 const wrap=env.drawInterface;
 env.drawInterface=(...a)=>{const draw=wrap(...a);return (g,...q)=>{game=g;seen.add(g.mode);return draw(g,...q)}};
 }
 vm.runInContext(s,env,{filename:'bundle-'+i+'.js'});
}
const tick=(n=1)=>{while(n--){time+=50;f(time);assert.equal(nodes.splash.hidden,true)}};
function click(fn){assert.ok(keys[fn],fn);keys[fn].onclick({button:0});tick()}
function key(code,v=true){evt[v?'keydown':'keyup']({code,target:element('canvas'),preventDefault(){}})}
function tap(k){key(k);tick();key(k,false)}
tick();click('truck6');assert.equal(game.id,2);click('truck0');click('song1');click('guide');click('back');click('sound');assert.equal(game.muted,true);click('start');tick(68);assert.equal(game.mode,'race');
key('KeyW');tick(19);tap('KeyE');assert(game.race.me.boost>0);tap('Escape');let stamp=game.race.now;tick(5);assert.equal(game.race.now,stamp);
click('guide');click('back');click('quality');click('resume');click('pause');click('retry');tick(69);tap('KeyP');click('garage');click('truck2');click('song0');tap('Enter');key('ArrowUp');tick(67);
let a=game.race.me;let used=false;
for(let i=0;i<5500&&game.mode==='race';i++){
  let s=game.race.road.wrap(a.s),aim=s>57&&s<96?4.55:0;
  if(a.x<aim-.39)key('ArrowRight');else key('ArrowRight',false);
  if(a.x>aim+.39)key('ArrowLeft');else key('ArrowLeft',false);
  key('ShiftLeft',Math.abs(game.race.road.bend(a.s))>.015);
  if(a.s>102&&!used){evt.pointerdown({button:2,preventDefault(){}});used=true}
  tick()
}
assert.equal(game.mode,'finish');assert.equal(game.unlocked,true);assert.ok(game.arrival);assert.equal(game.race.me.done,true);assert.equal(store.get('mpyt.1.recycler'),'true');tick(114);assert.equal(game.mode,'results');console.log('finished',a.time,'position',game.race.order.indexOf(a)+1,store);
click('garage');click('truck6');assert.equal(game.id,6);
env.innerWidth=430;env.innerHeight=900;evt.resize();evt.pointerdown({pointerType:'touch',button:0});tick();click('start');tick(67);
keys.gas.onpointerdown({button:0,pointerId:1,preventDefault(){}});tick(21);assert.ok(game.race.me.v>1);evt.pointerup({pointerId:1});evt.blur();tick();assert.equal(game.mode,'pause');console.log('passed',Array.from(seen));
