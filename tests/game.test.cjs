const vm=require('vm'),fs=require('fs'),assert=require('assert/strict');
const elems=new Map(),storage=new Map();const ctx=new Proxy({}, {get:(t,k)=>k in t?t[k]:()=>{},set:(t,k,v)=>(t[k]=v,true)});
function elem(){return {style:{},dataset:{},children:[],classList:{set:new Set(),add(c){this.set.add(c)},remove(c){this.set.delete(c)},toggle(c,on){on?this.set.add(c):this.set.delete(c)},contains(c){return this.set.has(c)}},getContext:()=>ctx,replaceChildren(){this.children=[]},append(x){this.children.push(x)},querySelector:()=>elem(),querySelectorAll(){return this.children},addEventListener(k,f){this[k]=f},click(){(this.onclick||this._click)?.()},set innerHTML(x){this._html=x;if(this===elems.get('modal')){for(const m of x.matchAll(/id="([^"]+)"/g))elems.delete(m[1])}},get innerHTML(){return this._html}}}
function get(id){if(!elems.has(id))elems.set(id,elem());return elems.get(id)}
const pad=Object.fromEntries(['up','left','right','down'].map(d=>{const b=elem();b.dataset.dir=d;b.setPointerCapture=()=>{};return [d,b]}));
const docOn={},winOn={};const on=reg=>(k,f)=>{(reg[k]??=[]).push(f)};const fire=(reg,k,e)=>(reg[k]||[]).forEach(f=>f(e));
const sandbox={document:{getElementById:get,createElement:elem,querySelectorAll:q=>q==='[data-dir]'?Object.values(pad):[],addEventListener:on(docOn)},window:{innerWidth:1000,addEventListener:on(winOn)},localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)},performance:{now:()=>0},requestAnimationFrame(){},setTimeout(){},clearTimeout(){},console};
const src=fs.readFileSync('dist/game.js','utf8').replace(/\}\)\(\);\s*$/,'globalThis.hooks={getState:()=>state,keys,held,move,interact,nearest,interactions,collision,closeAll,completed,save,load,draw,resize,updateHUD,maps,houses,links,items,P,showMap,showJournal};})();');
vm.runInNewContext(src,sandbox);const h=sandbox.hooks,s=h.getState();
function choice(label){let b=get('choices').children.find(e=>e.textContent===label);assert.ok(b,label);b.onclick();}
function click(id){const b=get(id);assert.equal(typeof b.click,'function');b.click();}
function reach(label){const start=[s.x,s.y],queue=[start],seen=new Set();let hit=null;for(let i=0;i<queue.length;i++){let [x,y]=queue[i];const k=x+','+y;if(seen.has(k)||h.collision(x,y))continue;seen.add(k);s.x=x;s.y=y;const n=h.nearest();if(n?.label===label){hit=[x,y];break}for(const [dx,dy] of [[8,0],[-8,0],[0,8],[0,-8]])queue.push([x+dx,y+dy]);}assert.ok(hit,'Reachable '+label+' from '+s.scene+' at '+start);h.interact();h.updateHUD();h.draw(1,false);console.log('PASS',label,'→',s.scene);assert.ok(!h.collision(s.x,s.y),'not blocked after '+label);}
h.closeAll();h.keys.add('up');let y=s.y;h.move(.05);assert.ok(s.y<y);h.keys.clear();Object.assign(s,h.P(25,13));
h.showMap();click('map-close');h.showJournal();click('journal-close');
reach('Kräuterhaus betreten');reach('Mit Edda sprechen');choice('Ich helfe dir!');reach('Haus verlassen');
for(let i=0;i<3;i++)reach('Mondblume pflücken');assert.equal(s.collected.filter(i=>i[0]==='f').length,3);reach('Kräuterhaus betreten');reach('Mit Edda sprechen');assert.equal(s.herb,'done');choice('Weiter');reach('Haus verlassen');
reach('Werkstatt betreten');reach('Mit Borik sprechen');choice('Ich helfe dir!');reach('Mondmaschine bedienen');click('gear-check');assert.equal(s.gear,'active');click('wheel-0');click('wheel-0');click('wheel-2');click('gear-check');assert.equal(s.gear,'done');choice('Weiter');reach('Haus verlassen');
reach('Bibliothek betreten');reach('Mit Nela sprechen');choice('Ein Goldstück');choice('Noch einmal');choice('Wissen');assert.equal(s.wisdom,'done');choice('Weiter');reach('Haus verlassen');
reach('Gasthaus betreten');reach('Mit Mira sprechen');choice('Ich helfe dir!');reach('Haus verlassen');
reach('Rathaus betreten');reach('Mit Taro sprechen');choice('Ich helfe dir!');reach('Haus verlassen');
reach('Nach Flüsterwald');reach('Waldhütte betreten');reach('Mit Lumi sprechen');choice('Ich helfe dir!');reach('Haus verlassen');
for(let i=0;i<3;i++)reach('Waldlicht fangen');for(let i=0;i<2;i++)reach('Bernstein aufheben');
reach('Eichenruine betreten');reach('Waldlicht fangen');reach('Bernstein aufheben');reach('Verlassen');reach('Waldhütte betreten');reach('Mit Lumi sprechen');assert.equal(s.forest,'done');choice('Weiter');reach('Haus verlassen');
reach('Nach Mondhain');reach('Rathaus betreten');reach('Mit Taro sprechen');assert.equal(s.amber,'done');choice('Weiter');reach('Haus verlassen');
reach('Nach Silberhafen');reach('Fischerhaus betreten');reach('Mit Ivo sprechen');assert.equal(s.letter,'done');choice('Weiter');reach('Haus verlassen');
reach('Leuchtturm betreten');reach('Mit Sia sprechen');choice('Ich helfe dir!');reach('Haus verlassen');reach('Linse aufheben');reach('Linse aufheben');reach('Lagerhaus betreten');reach('Linse aufheben');reach('Haus verlassen');
reach('Leuchtturm betreten');reach('Leuchtfeuer bedienen');click('lamp-check');assert.equal(s.light,'active');click('lens-0');click('lens-2');click('lamp-check');assert.equal(s.light,'done');choice('Weiter');reach('Haus verlassen');
reach('Nach Nebelgrat');reach('Berghütte betreten');reach('Mit Orin sprechen');choice('Ich helfe dir!');reach('Haus verlassen');reach('Kristallhöhle betreten');reach('Stern-Rune berühren');assert.equal(s.runes.length,0);reach('Mond-Rune berühren');reach('Kristall-Rune berühren');reach('Stern-Rune berühren');assert.equal(s.stone,'done');choice('Weiter');reach('Verlassen');
assert.equal(h.completed(),6);reach('Mondschrein');choice('Fluch aufheben');assert.ok(s.human);click('explore-human');h.save();assert.equal(h.load().human,true);sandbox.window.innerWidth=390;h.resize();h.draw(2,false);
reach('Nach Flüsterwald');reach('Nach Nebelgrat');reach('Nach Silberhafen');reach('Nach Mondhain');
storage.set('kavi-mondhain-v1',JSON.stringify({version:1,herb:'done',gear:'active',wisdom:'new',flowers:[0,1,2],wheels:[2,0,1],human:false,seconds:20}));const migrated=h.load();assert.equal(migrated.herb,'done');assert.equal(migrated.collected.length,3);assert.equal(migrated.gear,'active');assert.equal(migrated.version,2);console.log('PASS 6 seals, 2 sides, all 12 interiors, 4 regions, return paths, mobile render and old save migration');
// Bildschirmtasten: eine gehaltene Richtung darf nie hängen bleiben, auch wenn das Loslassen den Knopf nicht erreicht.
const down=(d,id,isPrimary=true)=>pad[d].pointerdown({pointerId:id,isPrimary,preventDefault(){}});
const dirs=()=>[...h.held.values()].sort().join(','),lit=()=>Object.keys(pad).filter(d=>pad[d].classList.contains('active')).sort().join(',');
h.closeAll();
down('left',1);assert.equal(dirs(),'left');assert.equal(lit(),'left');pad.left.pointerup({pointerId:1});assert.equal(dirs(),'');assert.equal(lit(),'');
down('left',2);fire(winOn,'pointerup',{pointerId:2});assert.equal(dirs(),'','Loslassen außerhalb des Knopfs');assert.equal(lit(),'');
down('left',3);fire(docOn,'touchcancel',{touches:[]});assert.equal(dirs(),'','Systemgeste bricht die Berührung ab');assert.equal(lit(),'');
down('left',4);down('up',5,false);assert.equal(dirs(),'left,up','zwei Finger gleichzeitig = diagonal');fire(docOn,'touchend',{touches:[{}]});assert.equal(dirs(),'left,up','ein Finger liegt noch auf');pad.up.pointerup({pointerId:5});assert.equal(dirs(),'left');assert.equal(lit(),'left');
down('right',6);assert.equal(dirs(),'right','verlorenes Loslassen: der nächste erste Finger räumt auf');assert.equal(lit(),'right');fire(docOn,'touchend',{touches:[]});
let prevented=false;pad.left.touchstart({preventDefault(){prevented=true}});assert.ok(prevented,'langer Druck löst keine Textauswahl aus');
h.showMap();down('left',7);assert.equal(dirs(),'','außerhalb des Spiels keine Bewegung');click('map-close');
const css=fs.readFileSync('dist/style.css','utf8');assert.ok(/-webkit-user-select:none/.test(css)&&/-webkit-touch-callout:none/.test(css),'iOS: Markieren und Kontextmenü abgeschaltet');assert.ok(!/\.dpad button:active/.test(css),'kein klebender :active-Zustand');
console.log('PASS touch controls: release, cancel, multi-touch, stuck pointer recovery, no text selection');
// Querformat am Handy: breiter Bildausschnitt im Seitenverhältnis der freien Fläche, sonst die bisherigen Größen.
const world=get('world'),size=()=>world.width+'x'+world.height;
sandbox.window.matchMedia=()=>({matches:true});sandbox.window.innerWidth=844;sandbox.window.innerHeight=390;h.resize();assert.equal(size(),'352x200','sehr breite Fläche: auf die Kartenbreite begrenzt');
world.parentElement={getBoundingClientRect:()=>({width:556,height:335})};h.resize();assert.equal(size(),'332x200','Ausschnitt folgt der Fläche zwischen den Tasten');h.draw(3,false);
world.parentElement={getBoundingClientRect:()=>({width:200,height:335})};h.resize();assert.equal(size(),'200x200','nie schmaler als hoch');
sandbox.window.matchMedia=()=>({matches:false});sandbox.window.innerWidth=390;h.resize();assert.equal(size(),'224x224','Hochformat unverändert');sandbox.window.innerWidth=1000;h.resize();assert.equal(size(),'352x220','Desktop unverändert');
assert.ok(css.includes('@media (orientation:landscape) and (max-height:520px)')&&fs.readFileSync('dist/game.js','utf8').includes("'(orientation:landscape) and (max-height:520px)'"),'Stylesheet und Spiel nutzen dieselbe Querformat-Bedingung');
console.log('PASS landscape camera and unchanged portrait/desktop sizes');
