const vm=require('vm'),fs=require('fs'),assert=require('assert/strict');
const elems=new Map(),storage=new Map();const ctx=new Proxy({}, {get:(t,k)=>k in t?t[k]:()=>{},set:(t,k,v)=>(t[k]=v,true)});
function elem(){return {style:{},dataset:{},children:[],classList:{set:new Set(),add(c){this.set.add(c)},remove(c){this.set.delete(c)},toggle(c,on){on?this.set.add(c):this.set.delete(c)},contains(c){return this.set.has(c)}},getContext:()=>ctx,replaceChildren(){this.children=[]},append(x){this.children.push(x)},querySelector:()=>elem(),querySelectorAll(){return this.children},addEventListener(k,f){this[k]=f},click(){(this.onclick||this._click)?.()},set innerHTML(x){this._html=x;if(this===elems.get('modal')){for(const m of x.matchAll(/id="([^"]+)"/g))elems.delete(m[1])}},get innerHTML(){return this._html}}}
function get(id){if(!elems.has(id))elems.set(id,elem());return elems.get(id)}
const pad=Object.fromEntries(['up','left','right','down'].map(d=>{const b=elem();b.dataset.dir=d;b.setPointerCapture=()=>{};return [d,b]}));
const docOn={},winOn={};const on=reg=>(k,f)=>{(reg[k]??=[]).push(f)};const fire=(reg,k,e)=>(reg[k]||[]).forEach(f=>f(e));
const sandbox={document:{getElementById:get,createElement:elem,querySelectorAll:q=>q==='[data-dir]'?Object.values(pad):[],addEventListener:on(docOn)},window:{innerWidth:1000,addEventListener:on(winOn)},localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)},performance:{now:()=>0},requestAnimationFrame(){},setTimeout(){},clearTimeout(){},console};
const src=fs.readFileSync('dist/game.js','utf8').replace(/\}\)\(\);\s*$/,'globalThis.hooks={getState:()=>state,keys,held,scale2x,cam,move,interact,nearest,interactions,collision,closeAll,completed,save,load,draw,resize,updateHUD,maps,houses,links,items,P,treasures,goods,gateReason,doorReason,showMap,showJournal,combatTick,attack,livingFoes,drink,rest,foes,shardSites,memorySites,toolGoods,gems,clues,resourceReady};})();');
vm.runInNewContext(src,sandbox);const h=sandbox.hooks,s=h.getState();
function choice(label){let b=get('choices').children.find(e=>e.textContent===label);assert.ok(b,label);b.onclick();}
function click(id){const b=get(id);assert.equal(typeof b.click,'function');b.click();}
function reach(label,auto=false,blocked=false){const start=[s.x,s.y],queue=[start],seen=new Set();let hit=null;for(let i=0;i<queue.length;i++){let [x,y]=queue[i];const k=x+','+y;if(seen.has(k)||h.collision(x,y))continue;seen.add(k);s.x=x;s.y=y;const n=h.nearest();if(n?.label===label&&(!auto||Math.hypot(n.x-x,n.y-y)<7)){hit=[x,y];break}for(const [dx,dy] of [[8,0],[-8,0],[0,8],[0,-8]])queue.push([x+dx,y+dy]);}assert.ok(hit,'Reachable '+label+' from '+s.scene+' at '+start);if(auto){const l=h.links[s.scene].find(l=>'Nach '+({village:'Mondhain',forest:'Flüsterwald',harbor:'Silberhafen',mountain:'Nebelgrat',dusk:'Dämmerhain',marsh:'Ruinenmoor'})[l.to]===label);const before=s.scene;h.keys.add(l.dir);for(let i=0;i<5&&s.scene===before;i++)h.move(.025);h.keys.clear();assert.equal(s.scene,blocked?before:l.to,'automatic gate: '+label);}else h.interact();h.updateHUD();h.draw(1,false);console.log('PASS',label,'→',s.scene);assert.ok(!h.collision(s.x,s.y),'not blocked after '+label);}
h.closeAll();h.keys.add('up');let y=s.y;h.move(.05);assert.ok(s.y<y);h.keys.clear();Object.assign(s,h.P(25,13));
h.showMap();click('map-close');h.showJournal();click('journal-close');
reach('Nach Flüsterwald',true,true);assert.equal(s.scene,'village');reach('Nach Silberhafen',true,true);assert.equal(s.scene,'village');
reach('Handelshaus betreten');reach('Mit Jori sprechen');click('buy-pass');assert.equal(s.coins,0);assert.equal(s.gearBag.length,0);click('shop-close');reach('Haus verlassen');
reach('Schatztruhe öffnen');assert.ok(s.coins>0);reach('Schatztruhe öffnen');assert.ok(s.coins>=8);reach('Schatztruhe öffnen');reach('Handelsfund sammeln');assert.equal(s.materials,1);
reach('Kräuterhaus betreten');reach('Mit Edda sprechen');choice('Ich helfe dir!');reach('Haus verlassen');
for(let i=0;i<3;i++)reach('Mondblume pflücken');assert.equal(s.collected.filter(i=>i[0]==='f').length,3);reach('Kräuterhaus betreten');reach('Mit Edda sprechen');assert.equal(s.herb,'done');choice('Weiter');reach('Haus verlassen');
reach('Werkstatt betreten');reach('Mit Borik sprechen');choice('Ich helfe dir!');reach('Mondmaschine bedienen');click('gear-check');assert.equal(s.gear,'active');assert.ok(!get('modal').innerHTML.includes('target-seq'));click('wheel-1');click('wheel-2');click('wheel-2');click('wheel-3');click('wheel-3');click('wheel-3');click('gear-check');assert.equal(s.gear,'done');choice('Weiter');reach('Plakette entziffern');choice('Weiter');assert.ok(s.notes.includes('machinePlate'));reach('Boriks Werkzeuge ansehen');click('sell-material');assert.equal(s.materials,0);click('buy-hammer');assert.ok(s.gearBag.includes('hammer'));click('tool-close');reach('Haus verlassen');
reach('Bibliothek betreten');reach('Mechanikerbuch lesen');choice('Weiter');assert.ok(s.notes.includes('machineBook'));reach('Mit Nela sprechen');choice('Ein Goldstück');choice('Noch einmal');choice('Wissen');assert.equal(s.wisdom,'done');choice('Weiter');reach('Haus verlassen');
reach('Gasthaus betreten');reach('Mit Mira sprechen');choice('Ich helfe dir!');reach('Haus verlassen');
reach('Rathaus betreten');reach('Mit Taro sprechen');choice('Ich helfe dir!');reach('Haus verlassen');
reach('Handelshaus betreten');reach('Mit Jori sprechen');let wasCoins=s.coins;click('buy-pass');assert.equal(s.coins,wasCoins-8);click('buy-pass');assert.equal(s.coins,wasCoins-8);click('buy-torch');assert.ok(s.gearBag.includes('torch'));click('shop-close');reach('Haus verlassen');
reach('Kartenhaus betreten');reach('Mit Rhea sprechen');choice('Ich helfe dir!');reach('Haus verlassen');
reach('Nach Flüsterwald',true);reach('Nach Nebelgrat',true,true);reach('Waldhütte betreten');reach('Mit Lumi sprechen');choice('Ich helfe dir!');reach('Haus verlassen');
for(let i=0;i<3;i++)reach('Waldlicht fangen');for(let i=0;i<2;i++)reach('Bernstein aufheben');
reach('Sternsplitter aufnehmen');reach('Eichenruine betreten');reach('Waldlicht fangen');reach('Bernstein aufheben');reach('Verlassen');reach('Rissigen Fels untersuchen');assert.ok(s.secretsOpened.includes('lensvault'));reach('Eichenkluft betreten');assert.ok(s.vaultSwitches.length===0);let closedGate=h.P(16,10);assert.ok(h.collision(closedGate.x,closedGate.y));reach('Verwitterte Schrift lesen');choice('Weiter');reach('Rechtes Zuggewicht prüfen');assert.ok(h.collision(closedGate.x,closedGate.y));reach('Linkes Zuggewicht prüfen');assert.ok(!h.collision(closedGate.x,closedGate.y));reach('Linse aufheben');reach('Schatztruhe öffnen');reach('Verlassen');reach('Waldhütte betreten');reach('Mit Lumi sprechen');assert.equal(s.forest,'done');choice('Weiter');reach('Haus verlassen');
reach('Nach Mondhain',true);reach('Rathaus betreten');reach('Mit Taro sprechen');assert.equal(s.amber,'done');choice('Weiter');reach('Haus verlassen');
reach('Nach Silberhafen',true);reach('Fischerhaus betreten');reach('Mit Ivo sprechen');assert.equal(s.letter,'done');choice('Weiter');reach('Haus verlassen');
reach('Leuchtturm betreten');reach('Mit Sia sprechen');choice('Ich helfe dir!');reach('Haus verlassen');reach('Linse aufheben');reach('Linse aufheben');reach('Lagerhaus betreten');reach('Schatztruhe öffnen');reach('Haus verlassen');reach('Gezeitenkeller betreten');reach('Sternsplitter aufnehmen');reach('Verlassen');
reach('Leuchtturm betreten');reach('Leuchtfeuer bedienen');click('lamp-check');assert.equal(s.light,'active');click('lens-0');click('lens-1');click('lens-2');click('lamp-check');assert.equal(s.light,'done');choice('Weiter');reach('Haus verlassen');
reach('Nach Nebelgrat',true);reach('Berghütte betreten');reach('Mit Orin sprechen');choice('Ich helfe dir!');reach('Haus verlassen');reach('Kristallhöhle betreten');reach('Stern-Rune berühren');assert.equal(s.runes.length,0);reach('Mond-Rune berühren');reach('Kristall-Rune berühren');reach('Stern-Rune berühren');assert.equal(s.stone,'done');choice('Weiter');reach('Verlassen');
assert.equal(h.completed(),6);reach('Mondschrein');choice('Weiter');assert.equal(s.human,false);reach('Sternwarte betreten');assert.equal(s.scene,'mountain');reach('Sternsplitter aufnehmen');reach('Nach Flüsterwald',true);reach('Nach Mondhain',true);reach('Kartenhaus betreten');reach('Mit Rhea sprechen');assert.equal(s.echo,'done');choice('Weiter');reach('Haus verlassen');reach('Nach Flüsterwald',true);reach('Nach Nebelgrat',true);reach('Sternwarte betreten');reach('Sternkarte einsetzen');click('star-check');assert.equal(s.starHeart,false);click('star-dial-1');click('star-dial-1');click('star-dial-2');click('star-check');assert.equal(s.starHeart,true);choice('Weiter');reach('Haus verlassen');reach('Mondschrein');choice('Fluch aufheben');assert.ok(s.human);click('explore-human');h.save();assert.equal(h.load().human,true);sandbox.window.innerWidth=390;h.resize();h.draw(2,false);
reach('Nach Flüsterwald',true);reach('Nach Nebelgrat',true);reach('Nach Silberhafen',true);reach('Nach Mondhain',true);
storage.set('kavi-mondhain-v1',JSON.stringify({version:1,herb:'done',gear:'active',wisdom:'new',flowers:[0,1,2],wheels:[2,0,1],human:false,seconds:20}));const migrated=h.load();assert.equal(migrated.herb,'done');assert.equal(migrated.collected.length,3);assert.equal(migrated.gear,'active');assert.equal(migrated.version,5);console.log('PASS 6 seals, Sternenherz, 16 interiors, automatic gates, shop, 4 regions and V1 migration');
storage.set('kavi-mondhain-v1',JSON.stringify({version:2,scene:'mountain',x:10,y:10,herb:'done',gear:'done',wisdom:'done',forest:'done',light:'done',stone:'done',human:true,seconds:100}));const v2=h.load();assert.equal(v2.human,true);assert.equal(v2.coins,24);assert.equal(v2.echo,'new');assert.equal(v2.scene,'village');assert.equal(v2.version,5);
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
const world=get('world'),size=()=>h.cam.w+'x'+h.cam.h;
sandbox.window.matchMedia=()=>({matches:true});sandbox.window.innerWidth=844;sandbox.window.innerHeight=390;h.resize();assert.equal(size(),'352x200','sehr breite Fläche: auf die Kartenbreite begrenzt');
world.parentElement={getBoundingClientRect:()=>({width:556,height:335})};h.resize();assert.equal(size(),'332x200','Ausschnitt folgt der Fläche zwischen den Tasten');h.draw(3,false);
world.parentElement={getBoundingClientRect:()=>({width:200,height:335})};h.resize();assert.equal(size(),'200x200','nie schmaler als hoch');
sandbox.window.matchMedia=()=>({matches:false});sandbox.window.innerWidth=390;h.resize();assert.equal(size(),'224x224','Hochformat unverändert');sandbox.window.innerWidth=1000;h.resize();assert.equal(size(),'352x220','Desktop unverändert');
assert.ok(css.includes('@media (orientation:landscape) and (max-height:520px)')&&fs.readFileSync('dist/game.js','utf8').includes("'(orientation:landscape) and (max-height:520px)'"),'Stylesheet und Spiel nutzen dieselbe Querformat-Bedingung');
console.log('PASS landscape camera and unchanged portrait/desktop sizes');

// All twenty-four chests must be reachable and one-time purchases/treasure cannot be duplicated.
const beforeScan={...s},allChests=h.treasures;
for(const t of allChests){const m=h.maps[t.scene];s.scene=t.scene;Object.assign(s,h.P(Math.floor(m.w/2),m.h-3));if(h.collision(s.x,s.y)){let found=false;for(let y=2;y<m.h-2&&!found;y++)for(let x=2;x<m.w-2;x++){const p=h.P(x,y);if(!h.collision(p.x,p.y)){Object.assign(s,p);found=true;break;}}}
 const p=h.P(t.x,t.y),q=[[s.x,s.y]],seen=new Set();let hit=false;
 for(let i=0;i<q.length;i++){const [x,y]=q[i],k=x+','+y;if(seen.has(k)||h.collision(x,y))continue;seen.add(k);if(Math.hypot(p.x-x,p.y-y)<20){hit=true;break;}for(const [dx,dy]of [[8,0],[-8,0],[0,8],[0,-8]])q.push([x+dx,y+dy]);}
 assert.ok(hit,'Treasure reachable: '+t.id+' ('+t.scene+')');
}
Object.assign(s,beforeScan);
s.scene='village';const house=h.houses.find(x=>x.id==='garden');Object.assign(s,h.P(house.x+Math.floor(house.w/2),house.y+house.h+1));h.keys.add('up');for(let i=0;i<30&&s.scene==='village';i++)h.move(.025);h.keys.clear();assert.equal(s.scene,'garden','walk through doorway');
Object.assign(s,h.P(Math.floor(h.maps.garden.w/2),h.maps.garden.h-3));h.keys.add('down');for(let i=0;i<30&&s.scene==='garden';i++)h.move(.025);h.keys.clear();assert.equal(s.scene,'village','walk through exit');
console.log('PASS all 24 treasure locations reachable; enter/exit buildings by walking');

// Chapter II is a continuation, not a reset. A legacy completed V3 save keeps its accomplishments.
storage.set('kavi-mondhain-v1',JSON.stringify({version:3,scene:'village',...h.P(25,13),human:true,starHeart:true,herb:'done',gear:'done',wisdom:'done',forest:'done',light:'done',stone:'done',coins:37,gearBag:['pass','torch'],opened:['v1'],collected:['f0'],visited:['village','forest']}));
const v3=h.load();assert.equal(v3.version,5);assert.equal(v3.human,true);assert.equal(v3.starHeart,true);assert.equal(v3.coins,37);assert.equal(v3.dawn,'new');assert.equal(v3.health,5);assert.deepEqual([...v3.opened],['v1']);
Object.assign(s,v3);h.closeAll();
reach('Nach Flüsterwald',true);reach('Nach Dämmerhain',true,true);reach('Mit Nox sprechen');choice('Ich komme mit.');choice('Weiter');assert.equal(s.dawn,'active');assert.equal(s.foxMode,true);assert.equal(s.human,true);
reach('Nach Dämmerhain',true);reach('Nach Ruinenmoor',true,true);
reach('Kompasswerkstatt betreten');reach('Mit Silas sprechen');click('craft-compass');assert.ok(!s.gearBag.includes('compass'));click('compass-close');reach('Haus verlassen');
reach('Glanzsplitter sammeln');reach('Glanzsplitter sammeln');reach('Glanzsplitter sammeln');assert.equal(s.shards,3);
reach('Nach Flüsterwald',true);reach('Nach Mondhain',true);reach('Bibliothek betreten');reach('Nelas Erinnerungswort aufnehmen');choice('Weiter');reach('Haus verlassen');
reach('Nach Silberhafen',true);reach('Lockere Erde untersuchen');choice('Weiter');assert.ok(!s.secretsOpened.includes('tidevault'));reach('Fischerhaus betreten');reach('Ivos Werkzeuge ansehen');click('buy-spade');assert.ok(s.gearBag.includes('spade'));click('tool-close');reach('Haus verlassen');reach('Lockere Erde untersuchen');assert.ok(s.secretsOpened.includes('tidevault'));reach('Versunkene Kammer betreten');reach('Gezeiten-Erinnerung aufnehmen');choice('Weiter');reach('Verlassen');assert.equal(s.memories.length,2);reach('Schatztruhe öffnen');
reach('Nach Mondhain',true);reach('Nach Flüsterwald',true);reach('Nach Dämmerhain',true);
reach('Kompasswerkstatt betreten');reach('Mit Silas sprechen');let coinsBefore=s.coins;click('craft-compass');assert.equal(s.shards,0);assert.ok(s.gearBag.includes('compass'));assert.equal(s.coins,coinsBefore-12);
click('craft-compass');assert.equal(s.coins,coinsBefore-12);click('craft-heart');assert.equal(s.hearts,6);assert.ok(s.gearBag.includes('heart-charm'));click('buy-elixir');assert.equal(s.elixirs,1);click('compass-close');
s.health=3;h.drink();assert.equal(s.health,6);assert.equal(s.elixirs,0);reach('Haus verlassen');
function defeat(name,id,hp){for(let i=0;i<hp;i++){h.combatTick(.4);reach('Lichtstoß: '+name);}assert.ok(s.defeated.includes(id),id+' defeated');}
defeat('Schattenlicht','d-wisp',2);
// Deliberate death does not erase quest inventory or money; respawn point is walkable.
s.health=1;const enemy=h.livingFoes().find(f=>f.id==='d-creep');s.x=enemy.x;s.y=enemy.y;h.combatTick(2);assert.equal(s.scene,'dusk');assert.equal(s.health,s.hearts);assert.equal(s.memories.length,2);assert.ok(s.gearBag.includes('compass'));assert.ok(!h.collision(s.x,s.y));choice('Weiter');
defeat('Nebelwesen','d-creep',2);
reach('Nach Ruinenmoor',true);reach('Echotempel betreten');assert.equal(s.scene,'marsh');reach('Wurzellicht entzünden');assert.equal(s.beacons.length,0);
defeat('Wächter der Wurzeln','m-west',3);reach('Wurzellicht entzünden');defeat('Wächter der Wellen','m-south',3);reach('Wellenlicht entzünden');
defeat('Wächter der Sterne','m-east',3);reach('Sternlicht entzünden');assert.equal(s.beacons.length,3);
reach('Versunkenes Archiv betreten');reach('Mit Iria sprechen');choice('Weiter');reach('Verlassen');
reach('Echotempel betreten');assert.equal(s.scene,'echotemple');defeat('Echowächter','echo-keeper',5);
reach('Welle-Echo berühren');assert.equal(s.echoRunes.length,0);reach('Wurzel-Echo berühren');reach('Welle-Echo berühren');reach('Stern-Echo berühren');assert.equal(s.echoRunes.length,3);
reach('Echoherz berühren');choice('Das Echo bewahren');assert.equal(s.dawn,'done');click('dawn-end');h.save();const v4=h.load();assert.equal(v4.dawn,'done');assert.equal(v4.human,true);assert.equal(v4.foxMode,true);assert.equal(v4.defeated.length,6);assert.equal(v4.beacons.length,3);assert.equal(v4.hearts,6);
reach('Verlassen');reach('Nach Dämmerhain',true);reach('Nach Flüsterwald',true);reach('Mit Nox sprechen');choice('Mensch werden');assert.equal(s.foxMode,false);reach('Mit Nox sprechen');choice('Fuchsgestalt annehmen');assert.equal(s.foxMode,true);
console.log('PASS Chapter II: V3 migration, six regions, gated travel, cross-region memories, crafting, health and potion, combat, safe respawn, three beacons, final puzzle, save and shape choice');

// Version 5: expanded terrain, six unmarked secrets, reusable tools and V4 save migration.
for(const id of ['village','forest','harbor','mountain','dusk','marsh']){assert.equal(h.maps[id].w,96);assert.equal(h.maps[id].h,70);}
const lastSave={...s,gearBag:[...s.gearBag],opened:[...s.opened],secretsOpened:[...s.secretsOpened]};
for(const hse of h.houses.filter(x=>x.secret)){
 s.scene=hse.area;Object.assign(s,h.P(24,17));
 if(h.collision(s.x,s.y)){const l=h.links[s.scene][0];Object.assign(s,h.P(l.x,l.y));}
 s.gearBag=s.gearBag.filter(x=>x!==hse.secret);s.secretsOpened=s.secretsOpened.filter(x=>x!==hse.id);
 const label={hammer:'Rissigen Fels untersuchen',shears:'Verwachsene Ranken untersuchen',spade:'Lockere Erde untersuchen'}[hse.secret];
 reach(label);choice('Weiter');assert.equal(s.secretsOpened.includes(hse.id),false);
 s.gearBag.push(hse.secret);reach(label);assert.ok(s.secretsOpened.includes(hse.id));
 reach(hse.name+' betreten');assert.equal(s.scene,hse.id);reach('Verlassen');assert.equal(s.scene,hse.area);
}
Object.assign(s,lastSave);
storage.set('kavi-mondhain-v1',JSON.stringify({version:4,scene:'village',...h.P(25,13),human:true,starHeart:true,dawn:'done',gear:'done',opened:['v1','r2'],gearBag:['pass','torch'],coins:71,wheels:[2,0,1],lantern:[true,false,true],visited:['village','forest'],memories:['word','tide']}));
const oldV4=h.load();assert.equal(oldV4.version,5);assert.equal(oldV4.coins,71);assert.equal(oldV4.human,true);assert.equal(oldV4.dawn,'done');assert.deepEqual([...oldV4.opened],['v1','r2']);assert.deepEqual([...oldV4.memories],['word','tide']);assert.equal(oldV4.wheels.length,4);assert.equal(oldV4.lantern.length,5);assert.ok(oldV4.explored.village.length>0);
console.log('PASS V5: expanded maps, all six secret entries, tool lock and unlock, physical two-switch gate, V4 save migration, fog and indirect clues');
// Weichere Grafik: Scale2x rundet Treppenstufen ab, lässt Flächen und gerade Kanten aber unverändert.
{const A=1,B=2,grid=(rows)=>Uint32Array.from(rows.flat()),out=(src,w,hh)=>{const d=new Uint32Array(w*hh*4);h.scale2x(src,w,hh,d);return [...d].join('')};
assert.equal(out(grid([[A,A],[A,A]]),2,2),'1'.repeat(16),'einfarbige Fläche bleibt');
assert.equal(out(grid([[A,B],[A,B]]),2,2),'1122112211221122','gerade Kante bleibt scharf');
const diag=out(grid([[A,B,B],[A,A,B],[A,A,A]]),3,3);assert.notEqual(diag,[[A,A,B,B,B,B],[A,A,B,B,B,B],[A,A,A,A,B,B],[A,A,A,A,B,B],[A,A,A,A,A,A],[A,A,A,A,A,A]].flat().join(''),'Treppenstufe an schräger Kante wird abgerundet');
assert.equal(diag.length,36);h.draw(4,false);console.log('PASS smoother graphics: scale2x keeps flats and straight edges, rounds diagonals');}

// Vorspann: Musik und Texte sind Daten und ohne Browser prüfbar; ohne Vorspann-Element bleibt das Skript still.
{const box={console,performance:{now:()=>0}};box.window=box;vm.runInNewContext(fs.readFileSync('dist/intro.js','utf8'),box);const I=box.KaviIntro;
assert.ok(Math.abs(I.hz('A4')-440)<1e-9&&Math.abs(I.hz('C5')-523.2511)<1e-3&&Math.abs(I.hz('G#3')-207.6523)<1e-3,'Notennamen ergeben die richtigen Frequenzen');
assert.throws(()=>I.hz('H4'),'unbekannte Note fällt auf');
for(const[name,bars]of[['Geschichte',I.STORY_BARS],['Titel',I.TITLE_BARS]])bars.forEach((b,i)=>assert.equal(I.seq('lead',1,0,b.mel,1).beats,4,name+': Takt '+(i+1)+' hat vier Schläge'));
for(const[name,ev,len]of[['Logo',I.logoSong(),I.LOGO_LEN],['Geschichte',I.storySong(),I.STORY_LEN],['Titel',I.titleSong(true),I.TITLE_LEN]]){assert.ok(ev.length>5,name+' hat Töne');
 for(const e of ev){assert.ok(Number.isFinite(e.t)&&e.t>=0&&e.t<len,name+': Ton beginnt im Abschnitt');assert.ok(e.d>0&&e.g>0&&e.g<=1&&Number.isFinite(e.f),name+': Dauer, Lautstärke und Tonhöhe gültig');}}
assert.ok(I.titleSong(true).some(e=>e.v==='crash')&&!I.titleSong(false).some(e=>e.v==='crash'),'Beckenschlag nur beim ersten Titeldurchlauf');
for(const line of I.STORY_LINES){for(const ch of line)assert.ok(I.GLYPH[ch],'Zeichen in der Pixelschrift vorhanden: '+ch);for(const max of[31,48,62]){const rows=I.wrap(line,max);assert.equal(rows.join(' '),line);assert.ok(rows.every(r=>r.length<=max),'Umbruch hält die Zeilenbreite');}}
for(const ch of 'KAAI PRÄSENTIERT KAVI DER FLUCH VON MONDHAIN TIPPEN ZUM STARTEN SPIELEN MIT TON')assert.ok(I.GLYPH[ch]&&I.GLYPH[ch].length===7&&I.GLYPH[ch].every(r=>r.length===5),'Glyphe 5×7: '+ch);
assert.notDeepEqual(I.GLYPH.D,I.GLYPH.O,'D und O bleiben unterscheidbar');
const html=fs.readFileSync('dist/index.html','utf8');assert.ok(/id="intro"[^>]*hidden/.test(html)&&html.indexOf('game.js')<html.indexOf('intro.js'),'Vorspann ist ohne Skript unsichtbar und lädt nach dem Spiel');
assert.ok(fs.readFileSync('dist/game.js','utf8').includes('window.KaviGfx={scale2x}'),'Spiel stellt die Glättung für den Vorspann bereit');
assert.equal(I.foxY(136)+7,136+I.FOX_FEET,'Fuchs läuft auf einer ebenen Linie');assert.ok(I.FOX_FEET>I.FRONT&&I.FOX_FEET>I.HOUSE_BASE,'und zwar im Vordergrund vor den Häusern, nicht auf dem Hügel dahinter');for(let x=0;x<420;x+=7)assert.ok(136-I.hillHeight(x)<136+I.FRONT,'Hügel bleibt hinter dem Vordergrund');
console.log('PASS intro: song data, bar lengths, pixel font coverage, line wrap, hidden fallback');}

// Spielmusik: je Stimmung einer Region acht Takte zu vier Schlägen, leise, ohne Browser prüfbar.
{const box={console,performance:{now:()=>0}};box.window=box;vm.runInNewContext(fs.readFileSync('dist/intro.js','utf8'),box);vm.runInNewContext(fs.readFileSync('dist/music.js','utf8'),box);const M=box.KaviMusic,I=box.KaviIntro;
const themes=[...fs.readFileSync('dist/game.js','utf8').matchAll(/theme:'([a-z]+)'/g)].map(m=>m[1]);assert.ok(themes.length>=6);
for(const th of new Set(themes)){const t=M.TUNES[th];assert.ok(t,'Melodie für Stimmung '+th);assert.equal(t.mel.length,M.BARS);assert.equal(t.bass.length,M.BARS);
 t.mel.forEach((m,i)=>{assert.equal(I.seq('mel',1,0,m,1).beats,4,th+': Takt '+(i+1)+' hat vier Schläge');for(const e of M.bar(th,i)){assert.ok(e.t>=0&&e.t+e.d<=M.barLen(th)+1e-9,th+': Ton bleibt im Takt');assert.ok(e.g>0&&e.g<=.06,th+': leise');assert.ok(e.f>60&&e.f<1300,th+': weder Brummen noch Pfeifen');}});
 assert.ok(t.mel.filter(m=>m.includes('R')).length>=2,th+': Melodie hat Pausen');}
M.setMuted(true);assert.equal(M.isMuted(),true);M.set('meadow');M.set('gibt-es-nicht');M.setMuted(false);assert.equal(M.isMuted(),false);
assert.ok(/music\.js/.test(fs.readFileSync('dist/index.html','utf8')));
console.log('PASS game music: one quiet tune per region theme, bar lengths, rests, mute switch');}

// Hochformat: Steuertasten ragen nicht halb unter einem Dialog hervor.
assert.ok(fs.readFileSync('dist/style.css','utf8').includes('@media (max-width:700px) and (orientation:portrait){#game[data-mode="dialogue"] .controls{visibility:hidden}}'),'Steuertasten im Hochformat während eines Dialogs ausgeblendet');
h.closeAll();assert.equal(sandbox.document.getElementById('game').dataset.mode,'play','Modus steht am Spielfeld, daran hängt die Regel');
console.log('PASS portrait dialogue hides the covered controls');

// Web-App: Symbol und Angaben für „Zum Home-Bildschirm“.
{const man=JSON.parse(fs.readFileSync('dist/manifest.json','utf8')),page=fs.readFileSync('dist/index.html','utf8');
assert.equal(man.display,'standalone');assert.equal(man.short_name,'Kavi');
const png=f=>{const b=fs.readFileSync('dist/'+f);assert.equal(b.toString('latin1',1,4),'PNG',f+' ist ein PNG');assert.equal(b[25],2,f+' hat keinen Alphakanal (iOS füllt Transparenz schwarz)');return b.readUInt32BE(16)+'x'+b.readUInt32BE(20);};
for(const i of man.icons)assert.equal(png(i.src),i.sizes,'Symbolgröße stimmt: '+i.src);
assert.ok(man.icons.some(i=>i.purpose==='maskable')&&man.icons.some(i=>i.sizes==='192x192'));
assert.equal(png('assets/icon-180.png'),'180x180');
assert.ok(page.includes('rel="manifest" href="manifest.json"')&&page.includes('rel="apple-touch-icon" href="assets/icon-180.png"')&&page.includes('apple-mobile-web-app-capable'));
console.log('PASS web app: manifest, opaque icons in declared sizes, page links');}
