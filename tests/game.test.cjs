const vm=require('vm'),fs=require('fs'),assert=require('assert/strict');
const elems=new Map(),storage=new Map();const ctx=new Proxy({}, {get:(t,k)=>k in t?t[k]:()=>{},set:(t,k,v)=>(t[k]=v,true)});
function elem(){return {style:{},dataset:{},children:[],classList:{add(){},remove(){},toggle(){}},getContext:()=>ctx,replaceChildren(){this.children=[]},append(x){this.children.push(x)},querySelector:()=>elem(),querySelectorAll(){return this.children},addEventListener(k,f){this[k]=f},click(){(this.onclick||this._click)?.()},set innerHTML(x){this._html=x;if(this===elems.get('modal')){for(const m of x.matchAll(/id="([^"]+)"/g))elems.delete(m[1])}},get innerHTML(){return this._html}}}
function get(id){if(!elems.has(id))elems.set(id,elem());return elems.get(id)}
const sandbox={document:{getElementById:get,createElement:elem,querySelectorAll:()=>[],addEventListener(){}},window:{innerWidth:1000,addEventListener(){}},localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)},performance:{now:()=>0},requestAnimationFrame(){},setTimeout(){},clearTimeout(){},console};
const src=fs.readFileSync('dist/game.js','utf8').replace(/\}\)\(\);\s*$/,'globalThis.hooks={getState:()=>state,keys,move,interact,nearest,interactions,collision,closeAll,completed,save,load,draw,resize,updateHUD,maps,houses,links,items,P,showMap,showJournal};})();');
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
