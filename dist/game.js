(() => {
'use strict';
const $=id=>document.getElementById(id),canvas=$('world');
// Die Welt wird weiter in kleiner Pixelauflösung in einen Puffer gezeichnet (ctx). present() bringt ihn
// geglättet und in Geräteauflösung auf die sichtbare Fläche (vctx); Schrift wird dort scharf nachgezeichnet.
const buf=document.createElement('canvas'),ctx=buf.getContext('2d',{alpha:false,willReadFrequently:true}),vctx=canvas.getContext('2d',{alpha:false});
const textLists=new WeakMap();let frameLabels=[];
const view={w:0,h:0,scale:1,passes:2,cost:0,frames:0,hi:null,hctx:null,img1:null,img2:null,u1:null,u2:null};
const T=16,CW=96,CH=70,STORE='kavi-mondhain-v1',keys=new Set(),held=new Map();
const questKeys=['herb','gear','wisdom','forest','light','stone'];
const regions={village:{name:'Mondhain',symbol:'▥ ♧',theme:'meadow',desc:'Dorfplatz, Markt, Obstwiesen und sieben Häuser'},forest:{name:'Flüsterwald',symbol:'♠ ♧ ♠',theme:'forest',desc:'Leuchtende Lichtungen und alte Ruinen'},harbor:{name:'Silberhafen',symbol:'≈ ▥ ≈',theme:'coast',desc:'Docks, Leuchtturm und Gezeitenkeller'},mountain:{name:'Nebelgrat',symbol:'▲ ▲',theme:'mountain',desc:'Felswege, Kristallhöhle, Sternwarte und Mondschrein'}};
Object.assign(regions,{
 dusk:{name:'Dämmerhain',symbol:'☾ ♠',theme:'dusk',desc:'Moosige Sternenwege, Nachtwacht, Kompasswerkstatt'},
 marsh:{name:'Ruinenmoor',symbol:'≈ ✦',theme:'marsh',desc:'Sumpfinseln, drei Wächter und der Echotempel'}
});
const houses=[
{id:'garden',area:'village',name:'Kräuterhaus',x:5,y:5,w:6,h:5,roof:'green',npc:'Edda',color:'green',quest:'herb'},
{id:'forge',area:'village',name:'Werkstatt',x:17,y:5,w:6,h:5,roof:'orange',npc:'Borik',color:'orange',quest:'gear'},
{id:'archive',area:'village',name:'Bibliothek',x:30,y:5,w:6,h:5,roof:'blue',npc:'Nela',color:'purple',quest:'wisdom'},
{id:'inn',area:'village',name:'Gasthaus',x:14,y:24,w:6,h:5,roof:'red',npc:'Mira',color:'red',quest:'letter'},
{id:'hall',area:'village',name:'Rathaus',x:36,y:23,w:7,h:5,roof:'purple',npc:'Taro',color:'blue',quest:'amber'},
{id:'ranger',area:'forest',name:'Waldhütte',x:9,y:6,w:6,h:5,roof:'green',npc:'Lumi',color:'green',quest:'forest'},
{id:'ruin',area:'forest',name:'Eichenruine',x:34,y:22,w:6,h:5,roof:'stone',npc:'',color:'green'},
{id:'fish',area:'harbor',name:'Fischerhaus',x:7,y:8,w:6,h:5,roof:'blue',npc:'Ivo',color:'blue',quest:'letter'},
{id:'lighthouse',area:'harbor',name:'Leuchtturm',x:34,y:6,w:5,h:7,roof:'red',npc:'Sia',color:'orange',quest:'light'},
{id:'warehouse',area:'harbor',name:'Lagerhaus',x:34,y:20,w:7,h:5,roof:'orange',npc:'',color:'orange'},
{id:'lodge',area:'mountain',name:'Berghütte',x:8,y:8,w:6,h:5,roof:'orange',npc:'Orin',color:'purple',quest:'stone'},
{id:'cave',area:'mountain',name:'Kristallhöhle',x:33,y:6,w:7,h:5,roof:'stone',npc:'',color:'blue'}
];
houses.push(
 {id:'market',area:'village',name:'Handelshaus',x:49,y:10,w:7,h:5,roof:'orange',npc:'Jori',color:'orange'},
 {id:'cartographer',area:'village',name:'Kartenhaus',x:43,y:33,w:7,h:5,roof:'blue',npc:'Rhea',color:'purple',quest:'echo'},
 {id:'tidecellar',area:'harbor',name:'Gezeitenkeller',x:52,y:9,w:7,h:5,roof:'stone',npc:'',color:'blue'},
 {id:'observatory',area:'mountain',name:'Sternwarte',x:51,y:30,w:8,h:6,roof:'purple',npc:'',color:'purple'}
);
houses.push(
 {id:'watch',area:'dusk',name:'Nachtwacht',x:10,y:7,w:8,h:6,roof:'purple',npc:'Mara',color:'purple'},
 {id:'compass',area:'dusk',name:'Kompasswerkstatt',x:37,y:8,w:9,h:6,roof:'orange',npc:'Silas',color:'orange'},
 {id:'marsharchive',area:'marsh',name:'Versunkenes Archiv',x:9,y:8,w:9,h:6,roof:'stone',npc:'Iria',color:'mint'},
 {id:'echotemple',area:'marsh',name:'Echotempel',x:47,y:7,w:11,h:8,roof:'stone',npc:'',color:'purple'}
);
// Secret entrances share the normal seamless doorway system, but have no map marker.
houses.push(
 {id:'rootvault',area:'village',name:'Wurzelgewölbe',x:87,y:8,w:1,h:1,roof:'stone',secret:'shears'},
 {id:'lensvault',area:'forest',name:'Eichenkluft',x:76,y:40,w:1,h:1,roof:'stone',secret:'hammer'},
 {id:'tidevault',area:'harbor',name:'Versunkene Kammer',x:85,y:59,w:1,h:1,roof:'stone',secret:'spade'},
 {id:'skyvault',area:'mountain',name:'Windgrotte',x:88,y:34,w:1,h:1,roof:'stone',secret:'hammer'},
 {id:'moonvault',area:'dusk',name:'Mondwurzelhöhle',x:16,y:60,w:1,h:1,roof:'stone',secret:'shears'},
 {id:'reedvault',area:'marsh',name:'Schilfgruft',x:80,y:54,w:1,h:1,roof:'stone',secret:'spade'}
);
const houseBy=Object.fromEntries(houses.map(h=>[h.id,h]));
const P=(x,y)=>({x:x*T+8,y:y*T+8}),tile=(x,y)=>Math.floor(y/T)+','+Math.floor(x/T);
const links={
village:[{to:'forest',x:62,y:17,tx:3,ty:17,gate:'bridge',dir:'right'},{to:'harbor',x:24,y:44,tx:24,ty:3,gate:'pass',dir:'down'}],
forest:[{to:'village',x:1,y:17,tx:60,ty:17,dir:'left'},{to:'mountain',x:24,y:44,tx:24,ty:3,gate:'ridge',dir:'down'}],
harbor:[{to:'village',x:24,y:1,tx:24,ty:42,dir:'up'},{to:'mountain',x:62,y:17,tx:3,ty:17,gate:'ridge',dir:'right'}],
mountain:[{to:'forest',x:24,y:1,tx:24,ty:42,dir:'up'},{to:'harbor',x:1,y:17,tx:60,ty:17,dir:'left'}]
};
links.forest.push({to:'dusk',x:62,y:17,tx:3,ty:17,gate:'dawn',dir:'right'});
links.dusk=[{to:'forest',x:1,y:17,tx:60,ty:17,dir:'left'},{to:'marsh',x:30,y:44,tx:30,ty:3,gate:'compass',dir:'down'}];
links.marsh=[{to:'dusk',x:30,y:1,tx:30,ty:42,dir:'up'}];
for(const list of Object.values(links))for(const l of list){if(l.x===62)l.x=CW-2;if(l.y===44)l.y=CH-2;if(l.tx===60)l.tx=CW-4;if(l.ty===42)l.ty=CH-4;}
const gateReason=l=>l.gate==='dawn'&&state.dawn==='new'?'Schatten versperren den Weg. Suche den Raben im östlichen Flüsterwald.':l.gate==='compass'&&!state.gearBag.includes('compass')?'Du benötigst den Nachtkompass von Silas.':l.gate==='bridge'&&state.gear!=='done'?'Die Waldbrücke ist kaputt. Hilf Borik in der Werkstatt.':l.gate==='pass'&&!state.gearBag.includes('pass')?'Du brauchst einen Hafenpass aus Joris Handelshaus.':l.gate==='ridge'&&(state.forest!=='done'||state.light!=='done')?'Der Gebirgspfad öffnet sich erst mit Wald- und Lichtsiegel.':null;
const goods=[{id:'pass',name:'Hafenpass',cost:8,desc:'Öffnet den Südweg nach Silberhafen.'},{id:'torch',name:'Kristalllaterne',cost:12,desc:'Erhellt die Kristallhöhle in Nebelgrat.'},{id:'boots',name:'Wanderstiefel',cost:10,desc:'Du läufst dauerhaft 25 % schneller.'}];
const toolGoods=[
 {id:'hammer',name:'Mondhammer',cost:9,desc:'Bricht brüchigen Stein. Bleibt in deinem Beutel.',shop:'forge'},
 {id:'shears',name:'Rankenschere',cost:8,desc:'Durchtrennt dicht verwachsene Ranken.',shop:'ranger'},
 {id:'spade',name:'Grabkralle',cost:7,desc:'Legt verborgene Öffnungen in lockerer Erde frei.',shop:'fish'}
];
const secretInfo={
 hammer:{inspect:'Rissigen Fels untersuchen',hint:'Ein feiner Riss zieht sich durch den Stein. Vielleicht lässt er sich aufbrechen.',action:'Der Mondhammer löst die Steinplatte.'},
 shears:{inspect:'Verwachsene Ranken untersuchen',hint:'Hinter dem dichten Wurzelgeflecht zieht kalte Luft hindurch.',action:'Die Ranken geben einen schmalen Durchgang frei.'},
 spade:{inspect:'Lockere Erde untersuchen',hint:'Hier klingt der Boden hohl. Unter der Erde muss etwas liegen.',action:'Unter der Erde erscheint eine alte Steintreppe.'}
};
const gems=[
 {id:'berry-v',scene:'village',x:14,y:61},{id:'berry-v2',scene:'village',x:73,y:14},
 {id:'berry-f',scene:'forest',x:86,y:11},{id:'berry-f2',scene:'forest',x:17,y:62},
 {id:'shell-h',scene:'harbor',x:73,y:14},{id:'shell-h2',scene:'harbor',x:88,y:34},
 {id:'gem-m',scene:'mountain',x:77,y:42},{id:'gem-d',scene:'dusk',x:87,y:8},{id:'gem-r',scene:'marsh',x:77,y:42}
];
const clues={
 machineBook:{title:'Mechanikerbucheintrag',text:'Den Westen bewacht der Mond. Die Pflanze erwacht vor dem fernen Licht.'},
 machinePlate:{title:'Plakette am Getriebe',text:'Das Zeichen des Wassers schließt den Kreislauf im Osten.'},
 caveStone:{title:'Inschrift am Höhleneingang',text:'Zwischen den Zeichen des Nachthimmels ruht das Kind des Gesteins. Der nähere Himmelskörper geht voran.'},
 starChart:{title:'Randnotiz der Sternkarte',text:'Der Tag eröffnet die Reise, die Nacht beschließt sie. Dazwischen weist ein fernes Licht den Weg.'},
 echoStone:{title:'Echoschrift',text:'Aus der Erde wächst das Leben. Das Wasser trägt es weiter. Erst am Ende erreicht sein Echo den Himmel.'}
};
const treasures=[
 ['v1','village',12,12,6],['v2','village',53,24,7],['v3','village',18,40,8],['v4','village',56,39,6],
 ['f1','forest',53,10,7],['f2','forest',55,36,9],['f3','forest',13,39,6],['f4','ruin',21,15,5],
 ['h1','harbor',44,11,7],['h2','harbor',54,23,8],['h3','warehouse',8,8,7],['h4','tidecellar',19,14,9],
 ['m1','mountain',48,10,10],['m2','mountain',44,39,8],['m3','mountain',13,38,10],['m4','observatory',28,16,12],['d1','dusk',7,32,8],['d2','dusk',54,12,10],['d3','dusk',51,38,10],['d4','watch',19,14,6],['r1','marsh',7,35,10],['r2','marsh',54,38,12],['r3','marsharchive',23,15,8],['r4','echotemple',29,19,15]
].map(([id,scene,x,y,value])=>({id,scene,x,y,value}));
// Stable treasure IDs preserve opened chests across versions.
const hiddenChestLocations={v1:['village',72,12],v2:['village',13,59],v3:['rootvault',5,5],v4:['village',88,34],f1:['forest',87,8],f2:['lensvault',25,5],f3:['forest',16,60],h1:['harbor',72,12],h2:['tidevault',25,5],m1:['skyvault',25,5],m2:['mountain',48,60],m3:['mountain',13,59],d1:['dusk',72,12],d2:['moonvault',25,5],d3:['dusk',88,34],r1:['marsh',72,12],r2:['reedvault',25,5]};
for(const t of treasures){const loc=hiddenChestLocations[t.id];if(loc)[t.scene,t.x,t.y]=loc;}
const items=[
 {id:'f0',scene:'village',x:8,y:14,kind:'flower',quest:'herb'},
 {id:'f1',scene:'village',x:33,y:14,kind:'flower',quest:'herb'},
 {id:'f2',scene:'village',x:30,y:28,kind:'flower',quest:'herb'},
 {id:'w0',scene:'forest',x:6,y:21,kind:'wisp',quest:'forest'},
 {id:'w1',scene:'forest',x:19,y:7,kind:'wisp',quest:'forest'},
 {id:'w2',scene:'forest',x:40,y:11,kind:'wisp',quest:'forest'},
 {id:'w3',scene:'ruin',x:18,y:7,kind:'wisp',quest:'forest'},
 {id:'l0',scene:'harbor',x:7,y:28,kind:'lens',quest:'light'},
 {id:'l1',scene:'harbor',x:28,y:27,kind:'lens',quest:'light'},
 {id:'l2',scene:'lensvault',x:5,y:5,kind:'lens',quest:'light'},
 {id:'a0',scene:'forest',x:12,y:27,kind:'amber',quest:'amber'},
 {id:'a1',scene:'forest',x:30,y:7,kind:'amber',quest:'amber'},
 {id:'a2',scene:'ruin',x:6,y:7,kind:'amber',quest:'amber'},
 {id:'e0',scene:'forest',x:54,y:29,kind:'relic',quest:'echo'},
 {id:'e1',scene:'tidecellar',x:18,y:7,kind:'relic',quest:'echo'},
 {id:'e2',scene:'mountain',x:53,y:16,kind:'relic',quest:'echo'}
];
const runeData=[{x:6,y:7,symbol:'✦',name:'Stern'},{x:29,y:7,symbol:'☾',name:'Mond'},{x:18,y:14,symbol:'◆',name:'Kristall'}];
const questInfo={
 herb:{icon:'✿',title:'Eddas Mondblumen',npc:'Edda',place:'Kräuterhaus, Mondhain',goal:'Sammle 3 Mondblumen in Mondhain.',total:3,kind:'Mondblumen',item:'flower',seal:'Leben'},
 gear:{icon:'⚙',title:'Boriks Mondmaschine',npc:'Borik',place:'Werkstatt, Mondhain',goal:'Repariere die Maschine am Arbeitstisch.',seal:'Handwerk'},
 wisdom:{icon:'✦',title:'Nelas Rätsel',npc:'Nela',place:'Bibliothek, Mondhain',goal:'Beantworte Nelas Wissensrätsel.',seal:'Wissen'},
 forest:{icon:'❋',title:'Lumis Waldlichter',npc:'Lumi',place:'Waldhütte, Flüsterwald',goal:'Folge dem Schimmer zwischen den alten Eichen.',total:4,kind:'Waldlichter',item:'wisp',seal:'Wald'},
 light:{icon:'☼',title:'Das Licht im Hafen',npc:'Sia',place:'Leuchtturm, Silberhafen',goal:'Zwei Linsen wurden im Hafen gesehen; von der dritten erzählen die Waldleute.',total:3,kind:'Linsen',item:'lens',seal:'Licht'},
 stone:{icon:'◆',title:'Die drei Kristallrunen',npc:'Orin',place:'Berghütte, Nebelgrat',goal:'Berühre die Runen in der Kristallhöhle in der richtigen Reihenfolge.',seal:'Stein'},
 letter:{icon:'✉',title:'Ein Brief übers Wasser',npc:'Mira',place:'Gasthaus, Mondhain',goal:'Bringe Miras Brief zu Ivo im Fischerhaus.'},
 amber:{icon:'◇',title:'Bernstein für Taro',npc:'Taro',place:'Rathaus, Mondhain',goal:'Finde 3 Bernsteine im Flüsterwald und in der Eichenruine.',total:3,kind:'Bernsteine',item:'amber'}
};
questInfo.echo={icon:'✧',title:'Die zerbrochene Sternkarte',npc:'Rhea',place:'Kartenhaus, Mondhain',goal:'Die drei Bruchstücke verteilen sich über Wald, Küste und Gebirge.',total:3,kind:'Sternsplitter'};
// Chapter II: independent progression, preserving all Chapter I flags.
const memorySites=[{id:'word',scene:'archive',x:14,y:12,label:'Nelas Erinnerungswort',hint:'Bibliothek in Mondhain'},{id:'tide',scene:'tidevault',x:5,y:5,label:'Gezeiten-Erinnerung',hint:'alte Küstenlegenden von Silberhafen'}];
const shardSites=[{id:'s1',scene:'dusk',x:17,y:22},{id:'s2',scene:'dusk',x:45,y:23},{id:'s3',scene:'moonvault',x:5,y:5},{id:'s4',scene:'dusk',x:12,y:36},{id:'s5',scene:'marsh',x:39,y:36}];
const foes=[
 {id:'d-wisp',scene:'dusk',x:23,y:26,name:'Schattenlicht',hp:2,coins:3},{id:'d-creep',scene:'dusk',x:51,y:23,name:'Nebelwesen',hp:2,coins:3},
 {id:'m-west',scene:'marsh',x:14,y:26,name:'Wächter der Wurzeln',hp:3,coins:5},{id:'m-south',scene:'marsh',x:31,y:35,name:'Wächter der Wellen',hp:3,coins:5},{id:'m-east',scene:'marsh',x:50,y:25,name:'Wächter der Sterne',hp:3,coins:5},
 {id:'echo-keeper',scene:'echotemple',x:18,y:7,name:'Echowächter',hp:5,coins:12}
];
const beaconSites=[{id:'west',foe:'m-west',x:14,y:22,name:'Wurzellicht'},{id:'south',foe:'m-south',x:31,y:31,name:'Wellenlicht'},{id:'east',foe:'m-east',x:50,y:21,name:'Sternlicht'}];
const fresh=()=>({version:5,vaultSwitches:[],secretsOpened:[],notes:[],explored:{},materials:0,resourceTimes:{},starDial:[0,0,0],dawn:'new',memories:[],shards:0,harvested:[],defeated:[],beacons:[],echoRunes:[],health:5,hearts:5,elixirs:0,foxMode:false,coins:0,gearBag:[],opened:[],echo:'new',starHeart:false,scene:'village',...P(25,13),dir:'down',herb:'new',gear:'new',wisdom:'new',forest:'new',light:'new',stone:'new',letter:'new',amber:'new',collected:[],wheels:[0,0,0,0],lantern:[true,false,true,false,false],runes:[],human:false,seconds:0,visited:['village']});
function load(){try{
 const old=JSON.parse(localStorage.getItem(STORE)||'null');if(!old||![1,2,3,4,5].includes(old.version))return null;
 const s={...fresh(),...old,version:5};if(!regions[s.scene]&&!houseBy[s.scene])s.scene='village';
 if(old.version===1){s.collected=Array.isArray(old.flowers)?old.flowers.filter(n=>[0,1,2].includes(n)).map(n=>'f'+n):[];}
 if(old.version<3){s.scene='village';Object.assign(s,P(25,13));s.coins=4*questKeys.filter(q=>s[q]==='done').length;}
 for(const q of [...questKeys,'letter','amber','echo'])if(!['new','active','done'].includes(s[q]))s[q]='new';
 for(const k of ['collected','opened','visited','gearBag','secretsOpened','notes','vaultSwitches'])if(!Array.isArray(s[k]))s[k]=[];else s[k]=[...new Set(s[k].filter(x=>typeof x==='string'))];
 s.coins=Number.isSafeInteger(s.coins)&&s.coins>=0?s.coins:0;s.human=!!s.human;s.starHeart=!!s.starHeart;
 if(!Number.isFinite(s.x)||!Number.isFinite(s.y)||s.x<0||s.y<0||s.x>CW*T||s.y>CH*T){s.scene='village';Object.assign(s,P(25,13));}
 if(!Array.isArray(s.wheels)||s.wheels.length!==4||s.wheels.some(n=>![0,1,2,3].includes(n)))s.wheels=[0,0,0,0];
 if(!Array.isArray(s.lantern)||s.lantern.length!==5)s.lantern=[true,false,true,false,false];else s.lantern=s.lantern.map(Boolean);
 if(!Array.isArray(s.starDial)||s.starDial.length!==3||s.starDial.some(n=>![0,1,2,3].includes(n)))s.starDial=[0,0,0];
 s.vaultSwitches=s.vaultSwitches.filter(k=>['west','east'].includes(k));s.notes=s.notes.filter(k=>Object.hasOwn(clues,k));s.secretsOpened=s.secretsOpened.filter(k=>houseBy[k]?.secret);
 s.materials=Number.isSafeInteger(s.materials)&&s.materials>=0?Math.min(999,s.materials):0;
 if(!s.resourceTimes||typeof s.resourceTimes!=='object'||Array.isArray(s.resourceTimes))s.resourceTimes={};
 if(!s.explored||typeof s.explored!=='object'||Array.isArray(s.explored))s.explored={};
 for(const id of Object.keys(regions))s.explored[id]=Array.isArray(s.explored[id])?[...new Set(s.explored[id].filter(k=>typeof k==='string'&&/^[0-7],[0-6]$/.test(k)))]:[];
 if(old.version<5)for(const id of s.visited.filter(id=>regions[id]))for(let y=0;y<4;y++)for(let x=0;x<5;x++)s.explored[id].push(x+','+y);
 
 if(!Array.isArray(s.runes)||s.runes.length>3||s.runes.some((n,i)=>n!==[1,2,0][i]))s.runes=[];
 if(!Number.isFinite(s.seconds)||s.seconds<0)s.seconds=0;
 if(!['new','active','done'].includes(s.dawn))s.dawn='new';
 for(const [k,allowed] of [['memories',memorySites.map(x=>x.id)],['harvested',shardSites.map(x=>x.id)],['defeated',foes.map(x=>x.id)],['beacons',beaconSites.map(x=>x.id)]])s[k]=Array.isArray(s[k])?[...new Set(s[k].filter(x=>allowed.includes(x)))]:[];
 s.hearts=s.gearBag.includes('heart-charm')?6:5;
 s.health=Number.isInteger(s.health)?Math.max(1,Math.min(s.hearts,s.health)):s.hearts;
 s.shards=Number.isSafeInteger(s.shards)&&s.shards>=0?s.shards:0;
 s.elixirs=Number.isSafeInteger(s.elixirs)&&s.elixirs>=0?Math.min(99,s.elixirs):0;
 s.foxMode=!!s.foxMode;
 if(!Array.isArray(s.echoRunes)||s.echoRunes.length>3||s.echoRunes.some((v,i)=>v!==['root','wave','star'][i]))s.echoRunes=[];
 if(s.dawn==='new'&&['dusk','marsh'].includes(regions[s.scene]?s.scene:houseBy[s.scene]?.area)){s.scene='forest';Object.assign(s,P(53,17));}

 return s;
}catch{return null;}}
let saved=load(),state=saved||fresh(),screen='menu',target=null,last=performance.now(),elapsed=0,stepClock=0,saveClock=0,toastTimer=0,cam={x:0,y:0,w:320,h:200};
function save(){try{localStorage.setItem(STORE,JSON.stringify(state));}catch{}}
const completed=()=>questKeys.filter(k=>state[k]==='done').length,count=q=>items.filter(i=>i.quest===q&&state.collected.includes(i.id)).length,area=()=>regions[state.scene]?state.scene:houseBy[state.scene].area;
const fmtTime=()=>Math.floor(state.seconds/60)+':'+String(Math.floor(state.seconds)%60).padStart(2,'0');
function clearMovement(){keys.clear();held.clear();document.querySelectorAll('[data-dir]').forEach(x=>x.classList.remove('active'));}
function mode(m){screen=m;clearMovement();$('game').dataset.mode=m;}
function closeAll(){$('overlay').hidden=true;$('dialogue').hidden=true;mode('play');}
function setModal(html){mode('modal');$('dialogue').hidden=true;$('modal').innerHTML=html;$('overlay').hidden=false;}
function wire(id,fn){$(id)?.addEventListener('click',fn);}
function toast(msg){$('toast').textContent=msg;$('toast').hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>{$('toast').hidden=true;},3100);}
function talk(name,emoji,text,buttons=[{label:'Weiter',fn:closeAll}]){mode('dialogue');$('overlay').hidden=true;$('speaker').textContent=name;$('speech').textContent=text;$('portrait').innerHTML=emoji==='kavi'?'<img src="assets/kavi.png" alt="Kavi">':emoji;const box=$('choices');box.replaceChildren();buttons.forEach(b=>{const el=document.createElement('button');el.className='choice'+(buttons.length===1?' primaryChoice':'');el.textContent=b.label;el.onclick=()=>{b.fn();save();};box.append(el);});$('dialogue').hidden=false;}
function gain(q){if(state[q]==='done')return;state[q]='done';state.coins+=4;save();toast((questInfo[q].seal?'Siegel '+questInfo[q].seal+' erhalten!':'Aufgabe abgeschlossen!')+' +4 Mondmünzen');}
function startMenu(){setModal(`<img class="hero" src="assets/kavi.png" alt="Kavi, der mintfarbene Fuchs"><h1 id="dialog-title"><span>Kavi</span>Der Fluch von Mondhain</h1><p>Ein alter Mondzauber hat dich in einen Fuchs verwandelt. Erkunde sechs Regionen, öffne neue Wege und finde das Sternenherz. Nach dem Fluch wartet Kapitel II: Der Ruf der Dämmerung.</p><div class="buttons"><button class="primary" id="start">${saved?'Abenteuer fortsetzen':'Abenteuer starten'}</button>${saved?'<button class="secondary" id="restart-menu">Neues Spiel</button>':''}</div><p class="hint">Version 5.0 · Retro-Rollenspiel · Tastatur oder Touch</p>`);mode('menu');wire('start',()=>{closeAll();save();if(!saved)toast('Besuche Edda im Kräuterhaus!');else if(state.human&&state.dawn==='new')toast('Neues Kapitel: Ein Rabe wartet im östlichen Flüsterwald.');});wire('restart-menu',confirmReset);}
function confirmReset(){const wasMenu=screen==='menu';setModal('<div class="emblem">↻</div><h2 id="dialog-title">Neues Abenteuer?</h2><p>Dein bisheriger Spielfortschritt wird auf diesem Gerät zurückgesetzt.</p><div class="buttons"><button id="reset-yes" class="primary">Neues Spiel starten</button><button id="reset-no" class="secondary">Zurück</button></div>');wire('reset-yes',()=>{state=fresh();saved=null;combatants.clear();attackDelay=0;hurtDelay=0;flashTime=0;closeAll();save();toast('Ein neues Abenteuer beginnt.');});wire('reset-no',()=>wasMenu?startMenu():pauseMenu());}
const music=()=>typeof window!=='undefined'&&window.KaviMusic||null;
function pauseMenu(){if(screen==='menu')return;save();setModal('<h2 id="dialog-title">Pause</h2><p>Dein Fortschritt wird automatisch auf diesem Gerät gespeichert.</p><div class="buttons"><button class="primary" id="resume">Weiterspielen</button><button class="secondary" id="pause-new">Neues Spiel</button>'+(music()?'<button class="secondary" id="pause-sound" aria-pressed="'+!music().isMuted()+'">♪ Musik '+(music().isMuted()?'aus':'an')+'</button>':'')+'</div>');wire('resume',closeAll);wire('pause-new',confirmReset);wire('pause-sound',()=>{music().setMuted(!music().isMuted());pauseMenu();});}
function questDescription(q){const a=questInfo[q],s=state[q];if(s==='done')return a.seal?'Siegel '+a.seal+' erhalten':'Abgeschlossen';if(s==='new')return 'Noch keine Spur · '+a.place.split(', ').at(-1);if(a.total){const n=count(q);return n+'/'+a.total+' '+a.kind+' · '+(n===a.total?(q==='light'?'Leuchtfeuer untersuchen':'Mit '+a.npc+' sprechen'):a.goal);}if(q==='stone')return 'Runen '+state.runes.length+'/3 · Achte auf alte Inschriften';return a.goal;}
function showJournal(){if(screen!=='play')return;const row=q=>`<li class="${state[q]==='done'?'done':''}"><span class="icon">${state[q]==='done'?'✓':questInfo[q].icon}</span><div><strong>${questInfo[q].title}</strong><small>${questDescription(q)}</small></div></li>`;setModal(`<h2 id="dialog-title">Aufgabenbuch</h2><p>${completed()}/6 Siegel · ${state.starHeart?'Sternenherz gefunden':state.human?'Fluch gebrochen · Neues Kapitel: Sternenherz':'Mondschrein in Nebelgrat'}</p><ul class="quest-list">${questKeys.map(row).join('')}</ul><h2 style="font-size:18px">Sternenherz</h2><ul class="quest-list">${row('echo')}<li class="${state.starHeart?'done':''}"><span class="icon">✦</span><div><strong>Das Herz der Sternwarte</strong><small>${state.starHeart?'Gefunden':'Sternenschlüssel und sechs Siegel nötig'}</small></div></li></ul><h2 style="font-size:18px">Kapitel II – Der Ruf der Dämmerung</h2><ul class="quest-list"><li class="${state.dawn==='done'?'done':''}"><span class="icon">☾</span><div><strong>Der Ruf des Raben</strong><small>${dawnObjective()}</small></div></li><li><span class="icon">◆</span><div><strong>Reiseausrüstung</strong><small>${state.memories.length}/2 Erinnerungen · ${state.shards} Glanzsplitter · ${state.beacons.length}/3 Lichter · ${state.defeated.length}/6 Schattenwesen</small></div></li></ul><h2 style="font-size:18px">Nebenaufgaben</h2><ul class="quest-list">${['letter','amber'].map(row).join('')}</ul><p class="wallet">● ${state.coins} Mondmünzen · ${state.gearBag.length?[...goods,...toolGoods,{id:'compass',name:'Nachtkompass'},{id:'heart-charm',name:'Herzanhänger'}].filter(g=>state.gearBag.includes(g.id)).map(g=>g.name).join(' · '):'Noch keine Ausrüstung'}</p><h2 style="font-size:18px">Reisenotizen</h2><p class="hint">Nur selbst entdeckte Hinweise werden hier festgehalten.</p><ul class="quest-list">${state.notes.map(k=>clues[k]).filter(Boolean).map(c=>`<li><div><strong>${c.title}</strong><small>${c.text}</small></div></li>`).join('')||'<li>Du hast noch keine Inschriften gelesen.</li>'}</ul><p class="wallet">◆ ${state.materials} Handelsfunde · ${state.secretsOpened.length}/6 Geheimwege geöffnet</p><button class="primary" id="journal-close">Weiterspielen</button>`);wire('journal-close',closeAll);}
function revealMap(){if(!regions[state.scene])return;const id=state.scene,a=state.explored[id]??(state.explored[id]=[]),x=Math.floor(state.x/T/12),y=Math.floor(state.y/T/10);for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){const xx=x+dx,yy=y+dy,k=xx+','+yy;if(xx>=0&&xx<8&&yy>=0&&yy<7&&!a.includes(k))a.push(k);}}
function showMap(){if(screen!=='play')return;setModal(`<h2 id="dialog-title">Weltkarte</h2><p>Die Karte wächst mit deinen Reisen. Unerkundete Gegenden bleiben im Nebel. Gold = Standort, rot = verschlossener Weg.</p><div class="world-map">${Object.entries(regions).map(([id,r])=>`<div class="map-region ${area()===id?'current':''}"><canvas class="map-preview" id="map-preview-${id}" width="144" height="102" aria-label="Karte von ${r.name}"></canvas><div class="map-region-info"><b>${r.name}</b><small>${area()===id?'<span class="map-you">◆ Du bist hier</span>':state.visited.includes(id)?'Erkundet':'Noch nicht besucht'}</small></div></div>`).join('')}</div><button class="primary" id="map-close">Weiterspielen</button>`);for(const id of Object.keys(regions)){const cv=$('map-preview-'+id),c=cv.getContext('2d');c.imageSmoothingEnabled=false;if(!state.visited.includes(id)){rect(c,0,0,144,102,'#20343e');pxText(c,'? Unentdeckt',72,45,'#9badaf',9);continue;}c.drawImage(backgrounds[id],0,0,144,102);const known=state.explored[id]||[];for(let y=0;y<7;y++)for(let x=0;x<8;x++)if(!known.includes(x+','+y))rect(c,x*18,y*102/7,18.1,102/7+.1,'#20343e');for(const l of links[id]){if(!known.includes(Math.floor(l.x/12)+','+Math.floor(l.y/10)))continue;const p=P(l.x,l.y);rect(c,p.x/maps[id].w/T*144-2,p.y/maps[id].h/T*102-2,4,4,gateReason(l)?'#e98479':'#ece3ae');}if(area()===id){const p=regions[state.scene]?state:houseDoor(houseBy[state.scene]);const x=p.x/(maps[id].w*T)*144,y=p.y/(maps[id].h*T)*102;rect(c,x-3,y-3,7,7,'#162a33');rect(c,x-2,y-2,5,5,'#ffde87');rect(c,x-1,y-1,3,3,'#fff5ce');}}wire('map-close',closeAll);}
function arrive(q,msg,emoji){const a=questInfo[q];talk(a.npc,emoji,msg,[{label:'Ich helfe dir!',fn:()=>{state[q]='active';closeAll();toast('Neue Aufgabe: '+a.title);}}]);}
function collectionQuest(q,emoji,intro,end){const a=questInfo[q],s=state[q];if(s==='new')arrive(q,intro,emoji);else if(s==='done')talk(a.npc,emoji,'Danke, Kavi! Deine Hilfe hat viel verändert.');else if(count(q)>=a.total){gain(q);talk(a.npc,emoji,end);}else talk(a.npc,emoji,`Du hast ${count(q)} von ${a.total} ${a.kind}. ${a.goal}`);}
function botanist(){collectionQuest('herb','🌿','Ach, ein verzauberter Fuchs! Mondblumen wachsen dort, wo der Tau bis zum Mittag bleibt. Seit dem Sturm sind sie selten. Drei brauche ich, um das Heilmittel zu brauen.','Wunderschön! Nimm das Siegel des Lebens.');}
function smith(){if(state.gear==='new')arrive('gear','Seit dem Sturm schweigt die Mondmaschine. Großvaters Aufzeichnungen sind in Nelas Bibliothek gelandet. Vielleicht findest du dort heraus, was diese Zeichen bedeuten. Schau dir auch den Arbeitstisch genau an.','⚒️');else talk('Borik','⚒️',state.gear==='done'?'Die Mondmaschine läuft wieder. Ich habe neue Werkzeuge geschmiedet.':'Großvater versteckte sein Wissen in Büchern und in den Dingen, die er gebaut hat.');}
function library(){if(state.wisdom==='done'){talk('Nela','📚','Wissen wächst, wenn wir es teilen. Viel Glück!');return;}talk('Nela','📚','Was kann man teilen, ohne dass es weniger wird?',[{label:'Ein Goldstück',fn:()=>talk('Nela','📚','Ein Goldstück bleibt nicht doppelt vorhanden. Versuch es noch einmal.',[{label:'Noch einmal',fn:library},{label:'Später',fn:closeAll}])},{label:'Wissen',fn:()=>{gain('wisdom');talk('Nela','📚','Richtig! Wissen wird größer, wenn man es teilt. Nimm das Siegel des Wissens.');}},{label:'Ein Stück Brot',fn:()=>talk('Nela','📚','Brot wird beim Teilen weniger.',[{label:'Noch einmal',fn:library},{label:'Später',fn:closeAll}])}]);}
function gearPuzzle(){if(state.gear==='new'){talk('Kavi','kavi','Ich sollte zuerst mit Borik sprechen.');return;}if(state.gear==='done'){talk('Kavi','kavi','Die Mondmaschine summt leise. Sie funktioniert wieder!');return;}const symbols=['☾','✿','✦','≈'];setModal(`<h2 id="dialog-title">Mondmaschine</h2><p>Vier Räder, vier Zeichen. Die alte Maschine wartet auf die richtige Anordnung. Hinweise findest du in Mondhain.</p><div class="hint">Westen ← · · · · → Osten</div><div class="gear-row">${state.wheels.map((s,i)=>`<button class="gear-button" id="wheel-${i}" aria-label="Rad ${i+1} drehen">${symbols[s]}</button>`).join('')}</div><div id="gear-message" class="gear-message" role="status">&nbsp;</div><div class="buttons"><button id="gear-check" class="primary">Maschine starten</button><button id="gear-cancel" class="secondary">Zurück</button></div>`);for(let i=0;i<4;i++)wire('wheel-'+i,()=>{state.wheels[i]=(state.wheels[i]+1)%4;$('wheel-'+i).textContent=symbols[state.wheels[i]];$('gear-message').textContent='';save();});wire('gear-check',()=>{if(state.wheels.join(',')==='0,1,2,3'){gain('gear');talk('Borik','⚒️','Sie läuft wieder! Hier ist dein Siegel des Handwerks.');}else $('gear-message').textContent='Die Räder greifen noch nicht.';});wire('gear-cancel',closeAll);}
function ranger(){collectionQuest('forest','🍃','Die Waldlichter sind aus der alten Eiche geflohen. Im tiefen Osten liegt ein brüchiger Fels, hinter dem es seltsam glitzert. Manchmal höre ich sie zwischen den Stämmen, manchmal unter dem Gemäuer der Eiche. Dann kann der Wald wieder leuchten.','Die Lichter sind zurück! Das Siegel des Waldes gehört dir.');}
function keeper(){if(state.light==='new')arrive('light','Seit die Linsen verschwunden sind, findet kein Boot mehr heim. Zwei glitzerten zuletzt am Ufer. Ein Händler erzählte, er habe im tiefen Eichenwald eine Linse vor dem Sturm in Sicherheit gebracht. Vielleicht weiß Lumi etwas.','🕯️');else if(state.light==='done')talk('Sia','🕯️','Das Licht führt die Boote sicher nach Hause.');else if(count('light')<3)talk('Sia','🕯️',`Zwei der Linsen kamen vom Wasser, die andere wurde landeinwärts gebracht. ${count('light')}/3 sind wieder da.`);else talk('Sia','🕯️','Die fünf Brennkammern teilen sich ihr Licht. Wenn sie gemeinsam brennen, finden die Schiffe heim.');}
function lampPuzzle(){if(state.light==='new'||count('light')<3){talk('Kavi','kavi','Mir fehlen noch Linsen. Sprich mit Sia!');return;}if(state.light==='done'){talk('Kavi','kavi','Das Leuchtfeuer ist erwacht.');return;}setModal(`<h2 id="dialog-title">Das Leuchtfeuer</h2><p>Alle fünf Brennkammern müssen leuchten. Jede Kammer ist mit ihren beiden Nachbarn verbunden – auch über den Rand hinweg.</p><div class="lens-controls">${state.lantern.map((v,i)=>`<button id="lens-${i}" class="${v?'on':''}" aria-label="Linse ${i+1} umschalten">${v?'☼':'○'}</button>`).join('')}</div><p id="lamp-message" class="gear-message">&nbsp;</p><div class="buttons"><button id="lamp-check" class="primary">Leuchtfeuer entzünden</button><button id="lamp-close" class="secondary">Zurück</button></div>`);for(let i=0;i<5;i++)wire('lens-'+i,()=>{for(const j of [(i+4)%5,i,(i+1)%5]){state.lantern[j]=!state.lantern[j];const b=$('lens-'+j);b.textContent=state.lantern[j]?'☼':'○';b.classList.toggle('on',state.lantern[j]);}save();});wire('lamp-check',()=>{if(state.lantern.every(Boolean)){gain('light');talk('Sia','🕯️','Der Hafen leuchtet wieder! Nimm das Siegel des Lichts.');}else $('lamp-message').textContent='Die Linsen sind noch falsch eingestellt.';});wire('lamp-close',closeAll);}
function hermit(){if(state.stone==='new')arrive('stone','Die Kristalle bewahren das Gedächtnis des Himmels. Mein Großvater las darin wie in einem Buch. Irgendwo in der Höhle hat er seine Beobachtung in den Stein geritzt.','⛰️');else talk('Orin','⛰️',state.stone==='done'?'Das Gebirge hat dich akzeptiert.':'Schau den Steinen genau ins Gesicht. Manche tragen Schriftzeichen.');}
function activateRune(i){if(state.stone==='new'){talk('Kavi','kavi','Vielleicht kennt Orin in der Berghütte das Rätsel.');return;}if(state.stone==='done'){toast('Die Rune leuchtet.');return;}const seq=[1,2,0];if(i!==seq[state.runes.length]){state.runes=[];save();toast('Die Runen erlöschen. Denk an Orins Hinweis.');return;}state.runes.push(i);if(state.runes.length===3){gain('stone');talk('Kristallhöhle','◆','Die drei Runen strahlen zusammen! Das Siegel des Steins gehört dir.');}else{save();toast('Rune aktiviert · '+state.runes.length+'/3');}}
function innkeeper(){if(state.letter==='new')arrive('letter','Würdest du einen Brief zu meinem Bruder Ivo bringen? Er wohnt im Fischerhaus am Silberhafen.','✉️');else talk('Mira','✉️',state.letter==='done'?'Danke! Ivo lässt dich herzlich grüßen.':'Ivo wartet auf den Brief. Der Weg zum Hafen führt nach Süden.');}
function fisher(){if(state.letter==='active'){gain('letter');talk('Ivo','🐟','Ein Brief von Mira! Danke, kleiner Fuchs. Du bist ein echter Freund des Hafens.');}else talk('Ivo','🐟',state.letter==='done'?'Die Boote freuen sich über das neue Licht. Der alte Südstrand soll eine verschüttete Treppe bergen.':'Mira im Gasthaus von Mondhain ist meine Schwester. Bei Ebbe sieht man am fernen Südstrand manchmal eine Senke im Sand.');}
function mayor(){collectionQuest('amber','◇','Wenn die Sonne zwischen den Eichen steht, schimmern honigfarbene Steine im Laub und im alten Mauerwerk. Drei davon würden unser Fenster wieder schmücken.','Die Bernsteine sind wunderschön. Du hast dem Dorf geholfen!');}
function openShop(){setModal(`<h2 id="dialog-title">Joris Handelshaus</h2><p class="wallet">● ${state.coins} Mondmünzen</p><div class="shop-list">${goods.map(g=>`<div class="shop-row"><div><strong>${g.name}</strong><small>${g.desc}</small></div><button id="buy-${g.id}" class="secondary" ${state.gearBag.includes(g.id)||state.coins<g.cost?'disabled':''}>${state.gearBag.includes(g.id)?'✓ Besitzt du':g.cost+' ●'}</button></div>`).join('')}</div><div class="shop-row"><div><strong>Handelsfund verkaufen</strong><small>◆ ${state.materials} im Beutel · 3 Münzen pro Fund</small></div><button id="sell-jori" class="secondary" ${!state.materials?'disabled':''}>3 ●</button></div><p class="hint">Handelsfunde wachsen später erneut nach.</p><button id="shop-close" class="primary">Weitergehen</button>`);for(const g of goods)wire('buy-'+g.id,()=>{if(state.gearBag.includes(g.id)||state.coins<g.cost)return;state.coins-=g.cost;state.gearBag.push(g.id);save();toast(g.name+' gekauft!');openShop();});wire('sell-jori',()=>{if(!state.materials)return;state.materials--;state.coins+=3;save();openShop();});wire('shop-close',closeAll);}
function cartographer(){collectionQuest('echo','🗺️','Die Sternkarte ist in drei Splitter zerbrochen. Such im Osten des Flüsterwalds, im Gezeitenkeller von Silberhafen und im Osten von Nebelgrat. Bring sie mir zurück, dann bekommst du den Sternenschlüssel.','Die Karte ist vollständig! Hier ist der Sternenschlüssel. Er öffnet die Sternwarte in Nebelgrat.');}
function starPuzzle(){if(state.starHeart){talk('Kavi','kavi','Das Sternenherz ist sicher.');return;}const symbols=['☼','☾','✦','≈'];setModal(`<h2 id="dialog-title">Die Sternwarte</h2><p>Die Sternkarte gehört in die drei Ringe. Welche Himmelszeichen führen den Reisenden?</p><div class="gear-row">${state.starDial.map((n,i)=>`<button class="gear-button" id="star-dial-${i}" aria-label="Ring ${i+1} drehen">${symbols[n]}</button>`).join('')}</div><p id="star-message" class="gear-message"></p><div class="buttons"><button id="star-check" class="primary">Sternkarte ausrichten</button><button id="star-close" class="secondary">Zurück</button></div>`);for(let i=0;i<3;i++)wire('star-dial-'+i,()=>{state.starDial[i]=(state.starDial[i]+1)%4;$('star-dial-'+i).textContent=symbols[state.starDial[i]];save();});wire('star-check',()=>{if(state.starDial.join(',')!=='0,2,1'){$('star-message').textContent='Der Sternenmechanismus bleibt stumm.';return;}if(!state.starHeart){state.starHeart=true;state.coins+=8;save();}talk('Sternwarte','✦','Du hast das Sternenherz gefunden! Geh mit den sechs Siegeln zum Mondschrein.');});wire('star-close',closeAll);}
function readClue(id){const c=clues[id];if(!state.notes.includes(id)){state.notes.push(id);save();}talk(c.title,'📜',c.text);}
function merchantShop(id){const g=toolGoods.find(g=>g.shop===id),h=houseBy[id];setModal(`<h2 id="dialog-title">${h.npc}s Tauschplatz</h2><p class="wallet">● ${state.coins} Mondmünzen · ◆ ${state.materials} Handelsfunde</p><div class="shop-list"><div class="shop-row"><div><strong>${g.name}</strong><small>${g.desc}</small></div><button id="buy-${g.id}" class="secondary" ${state.gearBag.includes(g.id)||state.coins<g.cost?'disabled':''}>${state.gearBag.includes(g.id)?'✓ Besitzt du':g.cost+' ●'}</button></div><div class="shop-row"><div><strong>Handelsfund verkaufen</strong><small>Beeren, Muscheln oder Glanzsteine · 3 Münzen</small></div><button id="sell-material" class="secondary" ${!state.materials?'disabled':''}>3 ●</button></div></div><button id="tool-close" class="primary">Weitergehen</button>`);wire('buy-'+g.id,()=>{if(state.gearBag.includes(g.id)||state.coins<g.cost)return;state.coins-=g.cost;state.gearBag.push(g.id);save();merchantShop(id);});wire('sell-material',()=>{if(!state.materials)return;state.materials--;state.coins+=3;save();merchantShop(id);});wire('tool-close',closeAll);}
function resourceReady(g){return state.resourceTimes[g.id]==null||state.seconds>=state.resourceTimes[g.id]+90;}
function gatherResource(g){if(!resourceReady(g))return;state.resourceTimes[g.id]=state.seconds;state.materials=Math.min(999,state.materials+1);save();toast('Handelsfund gesammelt · '+state.materials);}
function vaultLever(id){if(state.vaultSwitches.includes(id)){toast('Das Gegengewicht ist eingerastet.');return;}state.vaultSwitches.push(id);save();toast(state.vaultSwitches.length===2?'Das steinerne Tor hebt sich in die Decke.':'Tief im Felsen rattert ein Mechanismus.');}
function secretEntrance(h){if(state.secretsOpened.includes(h.id)){enter(h);return;}const info=secretInfo[h.secret];if(!state.gearBag.includes(h.secret)){talk('Kavi','kavi',info.hint);return;}state.secretsOpened.push(h.id);save();toast(info.action);}
function openChest(t){if(state.opened.includes(t.id))return;state.opened.push(t.id);state.coins+=t.value;save();toast('Schatz gefunden! +'+t.value+' Mondmünzen');}
function shrine(){if(!state.starHeart&&completed()===6){talk('Mondschrein','☾','Die sechs Siegel warten auf das Sternenherz. Rhea im Kartenhaus von Mondhain kennt die Geschichte.');return;}if(state.human&&completed()===6){talk('Mondschrein','☾','Du hast das Sternenherz zurückgebracht. Mondhain und seine Bewohner sind wieder sicher. Danke, Kavi!');return;}if(completed()<6){talk('Mondschrein','☾',`Sechs Symbole leuchten im Stein. Es fehlen noch ${6-completed()} Siegel.`);return;}talk('Mondschrein','☾','Alle sechs Siegel leuchten. Der Bann des Mondes kann endlich gebrochen werden.',[{label:'Fluch aufheben',fn:()=>{state.human=true;save();victory();}}]);}
function victory(){setModal(`<div class="emblem">✦ ☾ ✦</div><h1 id="dialog-title"><span>Der Fluch ist gebrochen</span>Du bist wieder Mensch!</h1><p>Du hast Mondhain, den Flüsterwald, Silberhafen und Nebelgrat erkundet und ihre Bewohner unterstützt. Im östlichen Flüsterwald wartet nun ein geheimnisvoller Rabe auf dich.</p><div class="win-stats"><span>✓ 6/6 Siegel</span><span>⏱ ${fmtTime()}</span></div><div class="buttons"><button class="primary" id="explore-human">Als Mensch weiter erkunden</button><button class="secondary" id="win-restart">Neues Abenteuer</button></div>`);wire('explore-human',closeAll);wire('win-restart',confirmReset);}
function dawnReady(){return completed()===6&&state.human;}
function dawnObjective(){
 if(state.dawn==='new')return dawnReady()?'Der Rabe wartet im östlichen Flüsterwald.':'Brich zuerst den Mondfluch (Kapitel I).';
 if(state.dawn==='done')return 'Der Echotempel ist wieder im Gleichgewicht. Erkunde frei weiter.';
 if(state.memories.length<2)return 'Spuren der Vergangenheit · '+state.memories.length+'/2 Erinnerungen. Nox kennt die Legende.';
 if(!state.gearBag.includes('compass'))return 'Silas im Dämmerhain: Nachtkompass (3 Glanzsplitter + 12 Münzen).';
 if(state.beacons.length<3)return 'Ruinenmoor: Vertreibe die Wächter und entzünde die Lichter ('+state.beacons.length+'/3).';
 if(!state.defeated.includes('echo-keeper'))return 'Betritt den Echotempel und vertreibe den Echowächter.';
 if(state.echoRunes.length<3)return 'Entschlüssle das Echo der drei Lichter im Tempel.';
 return 'Berühre das Echoherz im Echotempel.';
}
function raven(){
 if(!dawnReady()){talk('Rabe','🐦‍⬛','Noch ist der Mondfluch nicht gebrochen. Wir werden uns wiedersehen.');return;}
 if(state.dawn==='new'){
  talk('Rabe','🐦‍⬛','Du hast deine menschliche Gestalt zurück. Doch die Schatten sind nicht verschwunden. Nenne mich Nox. Ich kann dir zeigen, wie du freiwillig in deine Fuchsgestalt wechselst.',[{label:'Ich komme mit.',fn:()=>{state.dawn='active';state.foxMode=true;state.health=state.hearts;state.coins+=6;save();talk('Nox','🐦‍⬛','Dein Lichtstoß vertreibt Schattenwesen (F oder Aktion). Nelas Bücher bewahren eine Erinnerung. Die andere liegt dort, wo die Flut einst eine Kammer unter dem Strand verbarg. Dann besuche Silas im Dämmerhain.');}}]);
 }else talk('Nox','🐦‍⬛',state.dawn==='done'?'Das Echo ist zurückgekehrt. Deine Gestalt gehört nun dir.':'Der Dämmerhain liegt östlich von hier. Folge dem Weg. Du kannst dein Licht nutzen, um Schatten zu vertreiben.',[{label:state.foxMode?'Mensch werden':'Fuchsgestalt annehmen',fn:()=>{state.foxMode=!state.foxMode;closeAll();save();}},{label:'Weiter',fn:closeAll}]);
}
function takeMemory(m){if(state.dawn!=='active'||state.memories.includes(m.id))return;state.memories.push(m.id);save();talk(m.id==='word'?'Nelas Buch':'Gezeitenkeller','✦',m.id==='word'?'Eine Erinnerung kehrt zurück: Vor langer Zeit behüteten Menschen und Waldwesen gemeinsam das Echoherz. Nox war dein Freund.':'Du erinnerst dich an eine Stimme im Wasser: Alles, was wächst, wandert irgendwann zum Meer. Die Erinnerung kommt zurück.');}
function harvest(m){if(state.dawn==='new'||state.harvested.includes(m.id))return;state.harvested.push(m.id);state.shards++;save();toast('Glanzsplitter gefunden! ◆ '+state.shards);}
function rest(){state.health=state.hearts;hurtDelay=0;save();toast('Du bist wieder bei Kräften.');}
function nightwatch(){talk('Mara','☾',state.dawn==='done'?'Das Moor leuchtet wieder! Ruh dich aus, wann immer du möchtest.':'Die Schatten wagen sich nicht in die Nachtwacht. Hier kannst du kostenlos rasten. Bei Gefahr kehrst du hierher zurück.',[{label:'Rasten',fn:()=>{rest();closeAll();}},{label:'Weiter',fn:closeAll}]);}
function compassShop(){setModal(`<h2 id="dialog-title">Silas’ Kompasswerkstatt</h2><p class="wallet">● ${state.coins} Münzen · ◆ ${state.shards} Glanzsplitter</p><p>Der Nachtkompass weist den Weg durchs Moor. Er benötigt zwei Erinnerungen, drei Glanzsplitter und zwölf Mondmünzen.</p><div class="shop-list"><div class="shop-row"><div><strong>Nachtkompass</strong><small>${state.memories.length}/2 Erinnerungen · ${state.shards}/3 Splitter</small></div><button id="craft-compass" class="secondary" ${state.gearBag.includes('compass')||state.memories.length!==2||state.shards<3||state.coins<12?'disabled':''}>${state.gearBag.includes('compass')?'✓ Gefertigt':'12 ●'}</button></div><div class="shop-row"><div><strong>Herzanhänger</strong><small>Ein zusätzliches Herz (dauerhaft)</small></div><button id="craft-heart" class="secondary" ${state.coins<14||state.gearBag.includes('heart-charm')?'disabled':''}>${state.gearBag.includes('heart-charm')?'✓ Besitzt du':'14 ●'}</button></div><div class="shop-row"><div><strong>Heiltrank</strong><small>Heilt 3 Herzen · H zum Trinken · ${state.elixirs} im Beutel</small></div><button id="buy-elixir" class="secondary" ${state.coins<4||state.elixirs>=99?'disabled':''}>4 ●</button></div></div><button id="compass-close" class="primary">Weitergehen</button>`);
 wire('craft-compass',()=>{if(state.gearBag.includes('compass')||state.memories.length!==2||state.shards<3||state.coins<12)return;state.shards-=3;state.coins-=12;state.gearBag.push('compass');save();toast('Nachtkompass gefertigt! Der Moorweg ist offen.');compassShop();});
 wire('craft-heart',()=>{if(state.coins<14||state.gearBag.includes('heart-charm'))return;state.coins-=14;state.gearBag.push('heart-charm');state.hearts=6;state.health=6;save();compassShop();});
 wire('buy-elixir',()=>{if(state.coins<4||state.elixirs>=99)return;state.coins-=4;state.elixirs++;save();compassShop();});wire('compass-close',closeAll);
}
function drink(){if(screen!=='play')return;if(!state.elixirs){toast('Du hast keinen Heiltrank.');return;}if(state.health===state.hearts){toast('Du hast volle Lebensenergie.');return;}state.elixirs--;state.health=Math.min(state.hearts,state.health+3);save();toast('Heiltrank getrunken!');}
function archivist(){talk('Iria','📜','Die drei Lichter schützen den Echotempel. Vertreibe ihre Wächter. Die Steinwände des Archivs erzählen, wie das Echo einst entstand.');}
function lightBeacon(b){if(state.beacons.includes(b.id)){toast(b.name+' leuchtet.');return;}if(!state.defeated.includes(b.foe)){toast('Zuerst musst du den Wächter vertreiben.');return;}state.beacons.push(b.id);state.coins+=2;save();toast(b.name+' entzündet! '+state.beacons.length+'/3');}
function echoRune(id){if(state.dawn==='done'){toast('Die Rune leuchtet.');return;}if(!state.defeated.includes('echo-keeper')){toast('Der Echowächter stört die Runen.');return;}if(state.echoRunes.length===3){toast('Alle Runen leuchten.');return;}if(id!==['root','wave','star'][state.echoRunes.length]){state.echoRunes=[];save();toast('Das Echo verstummt. Denke an Irias Hinweis.');return;}state.echoRunes.push(id);save();toast('Echo-Rune aktiviert · '+state.echoRunes.length+'/3');}
function echoHeart(){if(state.dawn==='done'){talk('Echoherz','✦','Du hast deine eigene Gestalt gefunden. Mondhain und der Dämmerhain bleiben verbunden.');return;}if(!state.defeated.includes('echo-keeper')||state.echoRunes.length<3){toast('Erst müssen der Wächter und die drei Echo-Runen zur Ruhe kommen.');return;}talk('Echoherz','✦','Nox, ich erinnere mich. Ich war nicht nur ein Mensch, sondern ein Hüter beider Welten. Die Fuchsgestalt ist kein Fluch mehr.',[{label:'Das Echo bewahren',fn:()=>{state.dawn='done';state.coins+=20;rest();save();setModal('<div class="emblem">✦ ☾ ✦</div><h1 id="dialog-title"><span>Kapitel II beendet</span>Hüter der zwei Welten</h1><p>Du hast den Dämmerhain und das Ruinenmoor gerettet. Wähle deine Gestalt bei Nox. Die Welt bleibt offen.</p><button id="dawn-end" class="primary">Weiter erkunden</button>');wire('dawn-end',closeAll);}}]);}
const combatants=new Map();let attackDelay=0,hurtDelay=0,flashTime=0;
function livingFoes(){return foes.filter(f=>f.scene===state.scene&&state.dawn==='active'&&!state.defeated.includes(f.id)).map(f=>{if(!combatants.has(f.id))combatants.set(f.id,{...f,...P(f.x,f.y),home:P(f.x,f.y),maxHp:f.hp,phase:(f.x+f.y)/4});return combatants.get(f.id);});}
function attack(){if(screen!=='play'||state.dawn!=='active'||attackDelay>0)return;const enemy=livingFoes().filter(f=>Math.hypot(f.x-state.x,f.y-state.y)<=34).sort((a,b)=>Math.hypot(a.x-state.x,a.y-state.y)-Math.hypot(b.x-state.x,b.y-state.y))[0];if(!enemy){toast('Geh näher an ein Schattenwesen.');return;}attackDelay=.38;flashTime=.20;enemy.hp--;if(enemy.hp<=0){state.defeated.push(enemy.id);state.coins+=enemy.coins;save();toast(enemy.name+' erlöst! +'+enemy.coins+' Mondmünzen');}else{const dx=enemy.x-state.x,dy=enemy.y-state.y,n=Math.hypot(dx,dy)||1;const x=enemy.x+dx/n*10,y=enemy.y+dy/n*10;if(!collision(x,y)){enemy.x=x;enemy.y=y;}}}
function npcTick(dt){for(const n of maps[state.scene].npcs){if(!n.patrol)continue;const p=n.patrol,v=p.origin+Math.sin(elapsed*.18)*p.span,dx=p.axis==='x'?v-n.x:0,dy=p.axis==='y'?v-n.y:0;const len=Math.hypot(dx,dy);if(len<.02)continue;const step=Math.min(len,.85*dt),nx=n.x+dx/len*step,ny=n.y+dy/len*step;const tile=maps[state.scene].tiles[Math.floor(ny)]?.[Math.floor(nx)];const pt=P(nx,ny);if(!blocked.has(tile)&&Math.hypot(pt.x-state.x,pt.y-state.y)>16){n.x=nx;n.y=ny;}}}
function combatTick(dt){
 attackDelay=Math.max(0,attackDelay-dt);hurtDelay=Math.max(0,hurtDelay-dt);flashTime=Math.max(0,flashTime-dt);
 for(const f of livingFoes()){
  const dx=state.x-f.x,dy=state.y-f.y,d=Math.hypot(dx,dy);let vx,vy;
  if(d<95&&Math.hypot(f.home.x-f.x,f.home.y-f.y)<105){vx=dx;vy=dy;}else{const x=f.home.x+Math.sin(elapsed*.8+f.phase)*23,y=f.home.y+Math.cos(elapsed*.7+f.phase)*15;vx=x-f.x;vy=y-f.y;}
  const n=Math.hypot(vx,vy)||1,speed=f.id==='echo-keeper'?36:25;
  if(n>2){let x=f.x+vx/n*speed*dt,y=f.y+vy/n*speed*dt;if(!collision(x,f.y))f.x=x;if(!collision(f.x,y))f.y=y;}
  if(d<13&&hurtDelay===0){state.health--;hurtDelay=1.15;toast('Ein Schatten berührt dich!');if(state.health<=0){state.scene='dusk';Object.assign(state,P(14,15));state.health=state.hearts;combatants.clear();clearMovement();save();talk('Mara','☾','Du bist in der Nachtwacht in Sicherheit. Atme durch. Deine Münzen, Gegenstände und Fortschritte bleiben erhalten.');return;}save();}
 }
}
const npcActions={watch:nightwatch,compass:compassShop,marsharchive:archivist,market:openShop,cartographer:cartographer,garden:botanist,forge:smith,archive:library,ranger: ranger,lighthouse:keeper,lodge:hermit,inn:innkeeper,fish:fisher,hall:mayor};
function collect(i){if(state[i.quest]==='done'||state.collected.includes(i.id))return;state.collected.push(i.id);save();toast(questInfo[i.quest].kind+' · '+count(i.quest)+'/'+questInfo[i.quest].total);}
function highestQuest(){if(state.human&&completed()===6)return null;for(const q of questKeys)if(state[q]!=='done')return q;return null;}
function objective(){if(state.dawn!=='new'||dawnReady())return dawnObjective();if(completed()===6)return state.starHeart?(state.human?'Das Sternenherz ist gerettet!':'Zum Mondschrein in Nebelgrat.'):state.echo==='done'?'Öffne die Sternwarte in Nebelgrat.':questDescription('echo');const q=highestQuest(),a=questInfo[q];if(q==='light'&&!state.gearBag.includes('pass'))return 'Am Südweg wird ein Hafenpass verlangt. Händler könnten helfen.';if(q==='stone'&&!state.gearBag.includes('torch')&&state.stone!=='done')return 'Die Kristallhöhle ist ohne eine Lichtquelle zu dunkel.';if(state[q]==='new')return 'Erkunde die Welt und folge den Spuren der Siegel.';if(a.total){const n=count(q);return n===a.total?(q==='light'?'Aktiviere das Leuchtfeuer.':'Kehre zu '+a.npc+' zurück.'):a.kind+' sammeln ('+n+'/'+a.total+').';}return a.goal;}
const rng=seed=>()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
const makeMap=(id,w,h,base,theme)=>({id,w,h,theme,tiles:Array.from({length:h},()=>Array(w).fill(base)),houses:[],decor:[],interactibles:[],npcs:[]});
const maps={};
function put(m,x,y,v){if(x>=0&&y>=0&&x<m.w&&y<m.h)m.tiles[y][x]=v;}
function fill(m,x,y,w,h,v){for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++)put(m,i,j,v);}
function road(m,x1,y1,x2,y2,wide=3,v='path'){const r=Math.floor(wide/2);if(x1!==x2)fill(m,Math.min(x1,x2),y1-r,Math.abs(x2-x1)+1,wide,v);if(y1!==y2)fill(m,x2-r,Math.min(y1,y2),wide,Math.abs(y2-y1)+1,v);if(x1===x2&&y1===y2)fill(m,x1-r,y1-r,wide,wide,v);}
function margin(m){fill(m,0,0,m.w,2,'tree');fill(m,0,m.h-2,m.w,2,'tree');fill(m,0,0,2,m.h,'tree');fill(m,m.w-2,0,2,m.h,'tree');}
function houseDoor(h){return P(h.x+Math.floor(h.w/2),h.y+h.h);}
function scatter(m,seed,odds,kind,avoid=[]){const rr=rng(seed);for(let y=3;y<m.h-2;y++)for(let x=3;x<m.w-2;x++){if(m.tiles[y][x]!=='grass'||rr()>odds)continue;if(avoid.some(p=>Math.max(Math.abs(x-p[0]),Math.abs(y-p[1]))<3))continue;if(houses.some(h=>h.area===m.id&&x>=h.x-2&&x<h.x+h.w+2&&y>=h.y-2&&y<h.y+h.h+3))continue;put(m,x,y,kind);}}
function expandLandscape(m){
 const id=m.id,wet=id==='marsh'||id==='harbor',rugged=id==='mountain',barrier=wet?'water':rugged?'cliff':'tree',path=wet?'dock':rugged?'stonepath':'path',ground=wet?(id==='harbor'?'sand':'grass'):'grass';
 // The old region is the familiar core. New landscapes have meandering paths, loops,
 // distinct islands/woods/cliffs and blind pockets rather than a larger empty field.
 fill(m,64,2,30,66,barrier);fill(m,2,46,62,22,barrier);
 const route=(pts,w=3)=>{for(let i=1;i<pts.length;i++)road(m,...pts[i-1],...pts[i],w,path);};
 const clear=(x,y,w,h)=>fill(m,x,y,w,h,ground);
 const east=id==='marsh'?[[50,36],[68,36],[68,25]]:[[60,17],[68,17],[68,25]];
 route([...east,[82,25],[82,17],[95,17]],4);
 route([[68,25],[68,12],[72,12],[72,7],[87,7],[87,17],[82,17]]);
 route([[82,25],[82,32],[88,32],[88,38],[76,38],[76,43],[68,43],[68,36]]);
 route([[76,43],[76,54],[85,54],[85,63],[76,63],[59,63],[59,57],[48,57],[48,60]]);
 const sx=id==='dusk'?30:24;
 const start=id==='marsh'?[31,36]:id==='harbor'?[51,39]:[sx,43];
 route([start,[start[0],49],[35,49],[35,58],[24,58],[24,69]],4);
 if(id==='dusk')route([[24,58],[30,58],[30,69]],4);
 route([[35,58],[48,58],[48,60],[59,60],[59,63]]);
 route([[24,58],[16,58],[16,63],[9,63],[9,51],[24,51],[24,58]]);
 for(const [x,y,w,h] of [[69,9,7,7],[83,5,8,7],[84,29,8,8],[73,37,8,8],[73,50,10,8],[81,56,10,9],[45,56,7,8],[11,56,8,8],[5,48,8,7]])clear(x,y,w,h);
 // Each biome has its own secondary loops and recognisable landmarks.
 if(id==='village'){
  clear(39,46,15,10);route([[35,49],[42,49],[42,58]],2);for(let y=47;y<55;y+=3)for(let x=45;x<53;x+=3)put(m,x,y,'tree');
  clear(70,46,17,7);fill(m,72,48,5,3,'garden');fill(m,80,48,5,3,'garden');route([[76,43],[76,54]]);
 }else if(id==='forest'){
  clear(40,47,18,8);fill(m,45,49,6,3,'water');route([[35,49],[40,53],[48,53],[48,58]],2);
  clear(84,42,8,10);route([[88,38],[88,46],[89,51],[85,54]],2);put(m,90,46,'rock');
 }else if(id==='harbor'){
  clear(39,50,11,8);clear(55,46,10,9);route([[35,49],[44,49],[44,58]],2);route([[59,57],[59,51],[68,51],[68,43]],2);
  m.decor.push({x:63,y:48,kind:'boat'},{x:41,y:55,kind:'boat'});
 }else if(id==='mountain'){
  clear(38,46,18,10);fill(m,45,46,3,5,'crystal');route([[35,49],[41,49],[41,54],[48,54],[48,58]],2,'stonepath');
  clear(90,19,3,11);route([[90,17],[90,30],[88,32]],2);put(m,91,23,'crystal');
 }else if(id==='dusk'){
  clear(40,47,15,9);fill(m,43,49,8,4,'water');route([[35,49],[40,49],[40,55],[48,55],[48,58]],2);
  m.decor.push({x:52,y:53,kind:'altar'});clear(66,46,8,8);route([[68,43],[68,50],[76,50],[76,54]],2);
 }else{
  clear(39,46,10,8);route([[35,49],[43,49],[43,58]],2);
  clear(85,44,7,10);route([[88,38],[88,49],[85,54]],2);fill(m,90,45,2,4,'shallow');
 }
 // Pockets have an off-path approach, with an obstructing outcrop or vegetation.
 for(const [x,y] of [[71,11],[86,8],[87,33],[75,39],[84,58],[15,59],[79,53],[47,59]])put(m,x,y,wet?'rock':rugged?'crystal':'tree');
 for(const h of m.houses.filter(h=>h.secret)){clear(h.x-1,h.y,3,4);put(m,h.x,h.y,barrier==='water'?'rock':h.secret==='shears'?'tree':'rock');}
 for(const g of gems.filter(g=>g.scene===id)){put(m,g.x,g.y,ground);}
}
function layoutOutdoor(id){const m=makeMap(id,CW,CH,'grass',regions[id].theme);margin(m);m.houses=houses.filter(h=>h.area===id);
 if(id==='dusk'||id==='marsh'){
  if(id==='dusk'){
   fill(m,4,3,4,9,'tree');fill(m,24,3,7,9,'tree');fill(m,31,20,7,10,'water');fill(m,32,19,5,12,'shallow');fill(m,47,3,4,6,'tree');fill(m,5,24,5,7,'tree');fill(m,19,32,6,9,'tree');fill(m,55,26,6,6,'water');
   scatter(m,173,.16,'tree',[[3,17],[17,22],[23,26],[45,23],[51,23],[54,34],[12,36],[7,32],[54,12],[51,38],[30,42],[14,15]]);
   road(m,0,17,56,17,3);road(m,14,13,14,39,3);road(m,41,14,41,26,3);road(m,14,26,53,26,3);road(m,53,17,53,40,3);road(m,14,39,53,39,3);road(m,30,39,30,45,3);road(m,17,17,17,26,2);road(m,23,26,23,30,3);road(m,45,23,45,26,3);road(m,7,17,7,32,3);road(m,51,26,51,38,3);road(m,54,12,54,17,3);road(m,12,36,14,36,3);
   m.npcs.push({x:31,y:17,name:'Lio',color:'blue',patrol:{axis:'x',origin:31,span:4},fn:()=>talk('Lio','🍄',state.dawn==='done'?'Endlich kann ich wieder nachts wandern!':'Die Glanzsplitter wachsen an den leuchtenden Felsen. Eine Wurzel im abgelegenen Süden verbirgt besonders helle. Silas kann daraus einen Nachtkompass fertigen.')});
   m.interactibles.push({x:14,y:19,kind:'rest',label:'An der Lichtquelle rasten',fn:rest});m.decor.push({x:14,y:19,kind:'altar'});
  }else{
   // Moor islands with navigable raised causeways, not just another meadow.
   fill(m,2,2,60,42,'water');
   for(const [x,y,w,h] of [[6,6,14,13],[25,3,11,11],[43,5,17,13],[7,21,15,15],[24,22,14,17],[44,19,15,20]])fill(m,x,y,w,h,'grass');
   road(m,30,0,30,27,3,'dock');road(m,14,15,30,15,3,'dock');road(m,30,15,52,15,3,'dock');road(m,14,15,14,35,3,'dock');road(m,14,27,50,27,3,'dock');road(m,50,15,50,38,3,'dock');road(m,31,27,31,37,3,'dock');road(m,31,36,54,36,3,'dock');
   for(const [x,y] of [[8,18],[19,19],[27,8],[42,8],[57,17],[18,33],[36,30],[46,35],[58,34]])put(m,x,y,'rock');
   m.npcs.push({x:29,y:9,name:'Eli',color:'purple',patrol:{axis:'y',origin:9,span:3},fn:()=>talk('Eli','☼',state.beacons.length===3?'Alle drei Lichter brennen. Der Tempel ist offen!':'Bleib auf den Bohlenwegen. Die drei Wächter halten die Lichter im Moor gefangen.')});
   for(const b of beaconSites){m.interactibles.push({x:b.x,y:b.y,kind:'beacon',label:b.name+' entzünden',fn:()=>lightBeacon(b),beacon:b.id});m.decor.push({x:b.x,y:b.y,kind:'altar'});}
   m.interactibles.push({x:30,y:7,kind:'rest',label:'An der Lichtquelle rasten',fn:rest});
  }
  for(const a of [...shardSites,...foes].filter(x=>x.scene===id))put(m,a.x,a.y,'grass');
 }else if(id==='village'){
  fill(m,3,23,9,8,'water');fill(m,4,22,7,10,'water');fill(m,4,22,7,1,'shallow');fill(m,4,31,7,1,'shallow');
  road(m,3,17,47,17,3);road(m,24,3,24,33,3);fill(m,20,14,9,7,'stonepath');
  road(m,8,10,8,17,3);road(m,20,10,20,16,3);road(m,33,10,33,17,3);road(m,17,17,17,29,3);road(m,17,29,39,29,3);road(m,39,17,39,28,3);road(m,24,27,34,27,3);
  fill(m,23,16,2,2,'fountain');
  fill(m,4,5,1,13,'hedge');fill(m,11,7,3,2,'garden');fill(m,30,21,5,3,'garden');fill(m,6,19,5,1,'fence');
  for(const [x,y] of [[4,3],[13,3],[28,4],[42,4],[44,10],[13,15],[3,12],[44,28],[29,31],[12,32],[22,23],[31,20],[40,31],[39,13]])put(m,x,y,'tree');
  m.npcs.push({x:26,y:21,name:'Rumo',color:'green',fn:()=>talk('Rumo','🧑‍🌾','Drei Siegel findest du in Mondhain. Der Ostweg führt in den Flüsterwald, der Südweg nach Silberhafen. Der Mondschrein liegt im Gebirge Nebelgrat.')});
  m.npcs.push({x:9,y:20,name:'Pia',color:'purple',fn:()=>talk('Pia','🌼','Manchmal wachsen Mondblumen in den Wiesen abseits der Wege. Im Süden liegt ein von Hecken umgebener Obstgarten. Im fernen Osten soll eine Wurzel einen alten Keller verdecken.')});
 }else if(id==='forest'){
  fill(m,2,3,5,12,'tree');fill(m,21,3,5,10,'tree');fill(m,7,23,4,7,'tree');fill(m,39,23,7,8,'tree');fill(m,28,13,4,7,'tree');fill(m,4,27,3,4,'water');fill(m,33,3,7,4,'tree');fill(m,16,24,4,6,'tree');
  scatter(m,624,.16,'tree',[[6,21],[19,7],[40,11],[12,27],[30,7],[24,32]]);
  road(m,0,17,24,17,3);road(m,24,8,24,33,3);road(m,12,11,12,17,3);road(m,12,12,19,12,3);road(m,19,7,19,17,2);road(m,24,8,40,8,3);road(m,40,8,40,11,2);road(m,24,27,37,27,3);road(m,12,17,12,28,2);road(m,6,17,6,21,2);fill(m,18,14,8,5,'grass');
  road(m,19,17,26,17,3);road(m,24,16,24,23,3);fill(m,30,8,1,1,'grass');
  m.npcs.push({x:22,y:13,name:'Fenn',color:'blue',fn:()=>talk('Fenn','🍄','Waldlichter verstecken sich in Lichtungen. In der tiefen Ostlichtung trägt ein Fels seltsame Risse. Als ein Händler vor dem Regen floh, hörte ich dort Glas klirren.')});
 }else if(id==='harbor'){
  fill(m,0,25,CW,9,'water');fill(m,0,24,CW,1,'sand');fill(m,0,23,CW,1,'sand');
  road(m,24,0,24,24,3);road(m,3,17,47,17,3);road(m,10,13,10,24,3);road(m,36,13,36,17,3);road(m,37,17,37,25,3);road(m,24,23,28,23,3);fill(m,6,24,3,7,'dock');fill(m,27,24,3,6,'dock');fill(m,30,24,14,3,'dock');fill(m,10,26,2,3,'water');
  fill(m,4,5,4,2,'garden');fill(m,15,7,3,5,'fence');fill(m,4,14,2,2,'tree');fill(m,43,5,3,5,'tree');fill(m,16,22,3,1,'sand');
  for(const [x,y] of [[5,5],[29,5],[42,14],[18,10],[3,20],[31,19]])put(m,x,y,'tree');
  m.npcs.push({x:25,y:21,name:'Kora',color:'orange',fn:()=>talk('Kora','⚓','Die Linsen sind irgendwo auf den beiden Holzstegen und in der Eichenruine. Sia im Leuchtturm braucht Hilfe.')});
  m.decor.push({x:12,y:27,kind:'boat'},{x:31,y:29,kind:'boat'},{x:17,y:28,kind:'boat'});
 }else{
  fill(m,3,3,13,3,'cliff');fill(m,3,23,12,7,'cliff');fill(m,18,6,4,7,'cliff');fill(m,28,15,6,6,'cliff');fill(m,40,23,6,7,'cliff');fill(m,35,3,9,2,'cliff');fill(m,17,25,4,4,'cliff');
  scatter(m,145,.13,'rock',[[24,2],[24,17],[34,27],[11,13],[36,11]]);
  road(m,0,17,24,17,3);road(m,24,0,24,28,3);road(m,11,13,11,17,3);road(m,24,11,36,11,3);road(m,36,11,36,14,3);road(m,24,27,36,27,3);fill(m,31,24,7,6,'stonepath');
  m.interactibles.push({x:34,y:26,kind:'shrine',label:'Mondschrein',fn:shrine});
  m.npcs.push({x:19,y:18,name:'Ari',color:'purple',fn:()=>talk('Ari','⛰️','Orin kennt das Runenrätsel. Die Kristallhöhle liegt im Nordosten, der Mondschrein im Südosten.')});
 }
 // Connected expansions outside the original 48 × 34 footprint.
 if(id==='dusk'||id==='marsh'){}else if(id==='village'){
  fill(m,45,4,4,8,'tree');fill(m,56,21,5,7,'garden');fill(m,4,35,8,6,'garden');fill(m,32,36,7,5,'water');fill(m,57,34,4,5,'tree');
  road(m,46,17,63,17,3);road(m,52,15,52,24,3);road(m,24,32,24,45,3);road(m,24,39,46,39,3);road(m,46,38,46,39,3);road(m,24,40,18,40,3);road(m,46,39,56,39,3);road(m,53,24,53,39,3);
  m.npcs.push({x:47,y:19,name:'Sven',color:'blue',fn:()=>talk('Sven','🪙','Jori verkauft Reiseausrüstung im Handelshaus nördlich von hier. Truhen findest du auf der Obstwiese und am südlichen Teich.')});
 }else if(id==='forest'){
  fill(m,47,3,7,4,'tree');fill(m,57,5,5,12,'tree');fill(m,47,20,5,10,'tree');fill(m,59,25,3,12,'tree');fill(m,32,35,9,5,'water');fill(m,5,35,5,7,'tree');fill(m,15,35,4,5,'tree');
  road(m,40,8,53,8,3);road(m,53,8,53,37,3);road(m,53,29,55,29,3);road(m,37,27,53,27,3);road(m,24,32,24,45,3);road(m,13,32,13,40,3);road(m,13,40,24,40,3);road(m,24,41,53,41,3);road(m,53,36,53,41,3);
  scatter(m,229,.04,'tree',[[53,10],[54,29],[55,36],[13,39]]);
  road(m,53,17,63,17,3);fill(m,54,13,4,4,'grass');
  m.npcs.push({x:56,y:15,name:'Nox',color:'blue',raven:true,fn:raven});
 }else if(id==='harbor'){
  fill(m,49,26,15,20,'water');fill(m,0,34,49,12,'water');fill(m,48,24,16,2,'sand');fill(m,51,25,3,13,'dock');fill(m,47,38,11,3,'dock');
  road(m,46,17,63,17,3);road(m,55,14,55,23,3);road(m,55,23,51,23,3);road(m,44,17,44,11,3);road(m,51,23,51,25,3);fill(m,57,3,5,4,'garden');
  m.decor.push({x:57,y:30,kind:'boat'},{x:44,y:39,kind:'boat'});
 }else{
  fill(m,46,4,7,4,'cliff');fill(m,57,10,5,6,'cliff');fill(m,38,34,5,8,'cliff');fill(m,58,39,4,5,'cliff');fill(m,5,35,5,6,'cliff');fill(m,28,34,4,8,'crystal');
  road(m,36,14,53,14,3);road(m,53,10,53,30,3);road(m,53,16,54,16,3);road(m,36,27,55,27,3);road(m,55,27,55,39,3);road(m,24,28,24,41,3);road(m,24,40,13,40,3);road(m,13,35,13,40,3);road(m,24,43,44,43,3);road(m,44,39,44,43,3);road(m,44,39,55,39,3);road(m,48,10,53,10,3);
 }
 expandLandscape(m);
 // Footprints are impassable; door tiles are always reachable from the road.
 for(const h of m.houses){if(h.secret){put(m,h.x,h.y,h.secret==='shears'?'tree':'rock');continue;}fill(m,h.x,h.y,h.w,h.h,'building');const d=h.x+Math.floor(h.w/2);put(m,d,h.y+h.h,'path');put(m,d-1,h.y+h.h,'path');put(m,d+1,h.y+h.h,'path');}
 for(const i of items.filter(i=>i.scene===id)){if(m.tiles[i.y][i.x]!=='dock')put(m,i.x,i.y,m.tiles[i.y][i.x]==='water'?'dock':'grass');}
 for(const t of treasures.filter(t=>t.scene===id)){put(m,t.x,t.y,'grass');}
 for(const l of links[id]){if(l.x<=2)fill(m,0,l.y-1,4,3,'path');else if(l.x>=m.w-3)fill(m,m.w-4,l.y-1,4,3,'path');else if(l.y<=2)fill(m,l.x-1,0,3,4,'path');else fill(m,l.x-1,m.h-4,3,4,'path');}
 return m;
}
function makeSecretInterior(h){
 const m=makeMap(h.id,32,26,'cavefloor','cave'),variant=houses.filter(h=>h.secret).indexOf(h);
 fill(m,0,0,m.w,2,'wall');fill(m,0,m.h-1,m.w,1,'wall');fill(m,0,0,1,m.h,'wall');fill(m,m.w-1,0,1,m.h,'wall');
 // Six different galleries: alternating barriers leave multiple routes around columns.
 const fixtures=[
  [[4,10,8,9,'pillar'],[20,10,8,9,'pillar'],[14,6,4,3,'garden']],
  [[1,10,14,2,'wall'],[17,10,14,2,'wall'],[11,15,10,3,'cliff']],
  [[8,7,15,4,'water'],[8,14,3,9,'water'],[21,14,3,9,'water']],
  [[9,3,3,15,'cliff'],[20,8,3,15,'crystal'],[3,17,4,3,'crystal']],
  [[3,8,7,3,'crystal'],[22,8,7,3,'crystal'],[13,10,6,7,'garden'],[4,20,6,3,'wall'],[22,20,6,3,'wall']],
  [[4,7,24,3,'water'],[4,15,24,3,'water'],[14,10,4,5,'dock']]
 ][variant];
 for(const [x,y,w,hh,t] of fixtures)fill(m,x,y,w,hh,t);
 if(h.id==='lensvault'){
  m.interactibles.push({x:5,y:16,kind:'lever',lever:'west',label:'Linkes Zuggewicht prüfen',fn:()=>vaultLever('west')},{x:27,y:20,kind:'lever',lever:'east',label:'Rechtes Zuggewicht prüfen',fn:()=>vaultLever('east')},{x:16,y:20,kind:'book',label:'Verwitterte Schrift lesen',fn:()=>talk('Eichenkluft','📜','Zwei Hände trugen einst das Tor. Zwischen ihnen ruht die Last. Ein Gewicht allein kann sie nicht heben.')});
 }
 m.decor.push({x:16,y:3,kind:'altar'});
 for(const q of [...items,...treasures,...memorySites,...shardSites].filter(q=>q.scene===h.id))put(m,q.x,q.y,'cavefloor');
 put(m,16,24,'path');return m;
}
function makeInterior(h){if(h.secret)return makeSecretInterior(h);const cave=h.id==='cave',ruin=['ruin','marsharchive','echotemple'].includes(h.id),special=['tidecellar','observatory'].includes(h.id),dimensions={garden:[24,18],forge:[28,20],archive:[30,22],inn:[28,24],hall:[30,22],ranger:[22,18],fish:[24,20],lighthouse:[26,24],warehouse:[30,22],lodge:[24,18],market:[28,20],cartographer:[28,20],tidecellar:[26,22],observatory:[34,24],watch:[26,20],compass:[30,22],marsharchive:[30,22],echotemple:[38,26]},[w,hh]=cave?[36,24]:h.id==='ruin'?[26,20]:dimensions[h.id],m=makeMap(h.id,w,hh,cave||h.id==='tidecellar'?'cavefloor':ruin||h.id==='observatory'?'stonepath':'wood',cave||h.id==='tidecellar'?'cave':ruin||h.id==='observatory'?'ruin':'room');
 fill(m,0,0,m.w,2,'wall');fill(m,0,m.h-1,m.w,1,'wall');fill(m,0,0,1,m.h,'wall');fill(m,m.w-1,0,1,m.h,'wall');
 if(cave){fill(m,3,3,3,2,'crystal');fill(m,30,3,3,2,'crystal');fill(m,2,15,5,3,'cliff');fill(m,29,15,5,3,'crystal');fill(m,12,8,4,3,'cliff');fill(m,21,8,4,3,'cliff');for(let i=0;i<runeData.length;i++)m.interactibles.push({...runeData[i],kind:'rune',index:i,label:runeData[i].name+'-Rune berühren',fn:()=>activateRune(i)});m.decor.push({x:18,y:3,kind:'altar'});}
 else if(h.id==='echotemple'){
  fill(m,4,4,3,7,'pillar');fill(m,30,4,3,7,'pillar');fill(m,4,15,6,3,'crystal');fill(m,28,15,6,3,'crystal');fill(m,12,12,3,2,'water');fill(m,23,12,3,2,'water');m.decor.push({x:19,y:3,kind:'altar'});
  for(const [id,x,y,symbol] of [['root',10,10,'✿'],['wave',27,10,'≈'],['star',19,17,'✦']])m.interactibles.push({kind:'echo-rune',id,x,y,symbol,label:({root:'Wurzel',wave:'Welle',star:'Stern'})[id]+'-Echo berühren',fn:()=>echoRune(id)});
  m.interactibles.push({x:19,y:4,kind:'echo-heart',label:'Echoherz berühren',fn:echoHeart});
 }else if(h.id==='marsharchive'){
  for(const [x,y,w] of [[3,4,7],[20,4,6],[3,12,7],[20,12,6]]){fill(m,x,y,w,2,'furniture');m.decor.push({x,y,w,kind:'shelf'});}
  m.npcs.push({x:15,y:8,name:'Iria',color:'mint',fn:archivist});
 }else if(ruin){fill(m,4,4,1,3,'pillar');fill(m,21,4,1,3,'pillar');fill(m,4,13,1,3,'pillar');fill(m,21,13,1,3,'pillar');fill(m,10,5,6,2,'garden');m.decor.push({x:13,y:4,kind:'altar'});m.interactibles.push({x:13,y:9,kind:'book',label:'Alte Inschrift lesen',fn:()=>talk('Eichenruine','📜','Diese Eiche schützte einst die sechs Siegel des Mondes. Nur Hilfsbereitschaft lässt ihre Lichter wieder erwachen.')});}
 else{
  const fixtures={
   garden:[[3,3,'pots',5],[3,7,'pots',5],[16,3,'pots',5],[16,7,'pots',5],[3,12,'table',4]],
   forge:[[3,3,'crates',5],[3,9,'anvil',4],[18,7,'machine',4],[21,3,'shelf',4]],
   archive:[[3,3,'shelf',7],[19,3,'shelf',7],[3,9,'shelf',7],[19,9,'shelf',7],[3,15,'table',5],[19,15,'table',5]],
   inn:[[3,3,'bed',4],[20,3,'bed',4],[3,11,'table',5],[19,11,'table',5],[3,17,'table',5],[19,17,'table',5]],
   hall:[[3,4,'banner',5],[22,4,'banner',5],[10,3,'table',9],[5,11,'table',4],[21,11,'table',4]],
   ranger:[[3,3,'shelf',4],[15,3,'bed',4],[3,11,'pots',4]],
   fish:[[3,3,'crates',4],[16,3,'bed',4],[3,11,'nets',5],[16,12,'table',4]],
   lighthouse:[[3,3,'crates',4],[18,3,'shelf',4],[18,7,'lamp',4],[3,15,'table',5]],
   warehouse:[[3,3,'crates',4],[23,3,'crates',4],[3,13,'crates',4],[23,13,'crates',4],[12,5,'crates',4],[12,14,'crates',4]],
   lodge:[[3,3,'bed',5],[16,3,'shelf',4],[3,11,'table',5],[16,11,'hearth',4]],
   market:[[3,3,'shelf',6],[19,3,'shelf',6],[3,10,'crates',5],[19,10,'crates',5],[10,5,'table',7]],
   cartographer:[[3,3,'shelf',5],[20,3,'shelf',5],[3,10,'table',5],[19,10,'maptable',5]],
   tidecellar:[[3,3,'crates',5],[3,13,'crates',5],[20,3,'crates',3],[11,10,'altar',3]],
   watch:[[3,3,'bed',5],[18,3,'bed',5],[3,12,'hearth',5],[18,12,'table',5]],
   compass:[[3,3,'shelf',6],[21,3,'crates',5],[3,11,'anvil',5],[20,11,'machine',6]],
   observatory:[[4,4,'pillar',2],[28,4,'pillar',2],[4,15,'pillar',2],[28,10,'pillar',2],[15,3,'altar',3],[24,3,'maptable',5]]
  }[h.id]||[];
  if(!special&&h.id!=='warehouse')fill(m,Math.floor(w/2)-3,hh-7,6,3,'rug');
  for(const [x,y,kind,ww] of fixtures){fill(m,x,y,ww,kind==='pots'||kind==='banner'?1:2,'furniture');m.decor.push({x,y,kind,w:ww});}
  if(h.id==='forge')m.interactibles.push({x:20,y:9,kind:'action',label:'Mondmaschine bedienen',fn:gearPuzzle});
  if(h.id==='archive')m.interactibles.push({x:5,y:6,kind:'book',label:'Bücher lesen',fn:()=>talk('Altes Buch','📖','Wissen ähnelt dem Licht einer Kerze: Wenn man es weitergibt, leuchtet die Welt heller.')});
  if(h.id==='lighthouse')m.interactibles.push({x:20,y:9,kind:'action',label:'Leuchtfeuer bedienen',fn:lampPuzzle});
  if(h.id==='observatory')m.interactibles.push({x:16,y:7,kind:'action',label:'Sternkarte einsetzen',fn:starPuzzle});
  if(h.npc){const nx=Math.floor(w/2),ny=h.id==='market'?8:h.id==='hall'?8:7;put(m,nx,ny,'wood');m.npcs.push({x:nx,y:ny,name:h.npc,color:h.color,fn:npcActions[h.id],quest:h.quest});}
 }
 if(h.id==='forge'){m.interactibles.push({x:10,y:13,kind:'shop',label:'Boriks Werkzeuge ansehen',fn:()=>merchantShop('forge')},{x:22,y:12,kind:'book',label:'Plakette entziffern',fn:()=>readClue('machinePlate')});}
 if(h.id==='archive')m.interactibles.push({x:14,y:5,kind:'book',label:'Mechanikerbuch lesen',fn:()=>readClue('machineBook')});
 if(h.id==='ranger')m.interactibles.push({x:11,y:12,kind:'shop',label:'Lumis Werkzeuge ansehen',fn:()=>merchantShop('ranger')});
 if(h.id==='fish')m.interactibles.push({x:14,y:14,kind:'shop',label:'Ivos Werkzeuge ansehen',fn:()=>merchantShop('fish')});
 if(h.id==='cave')m.interactibles.push({x:18,y:20,kind:'book',label:'Steininschrift lesen',fn:()=>readClue('caveStone')});
 if(h.id==='observatory')m.interactibles.push({x:24,y:7,kind:'book',label:'Randnotiz lesen',fn:()=>readClue('starChart')});
 if(h.id==='marsharchive')m.interactibles.push({x:15,y:16,kind:'book',label:'Echoschrift lesen',fn:()=>readClue('echoStone')});
 for(const i of items.filter(i=>i.scene===h.id))put(m,i.x,i.y,cave||special?'cavefloor':ruin?'stonepath':'wood');
 for(const msite of memorySites.filter(i=>i.scene===h.id))put(m,msite.x,msite.y,'wood');
 for(const t of treasures.filter(t=>t.scene===h.id))put(m,t.x,t.y,cave||special?'cavefloor':ruin?'stonepath':'wood');
 put(m,Math.floor(m.w/2),m.h-2,'path');
 return m;
}
for(const id of Object.keys(regions))maps[id]=layoutOutdoor(id);
for(const h of houses)maps[h.id]=makeInterior(h);
function enter(h){const reason=doorReason(h);if(reason){toast(reason);return;}state.scene=h.id;const m=maps[h.id];Object.assign(state,P(Math.floor(m.w/2),m.h-3));state.dir='up';save();toast(h.name);}
function exit(){const h=houseBy[state.scene];state.scene=h.area;Object.assign(state,P(h.x+Math.floor(h.w/2),h.y+h.h+1));state.dir='down';save();toast(regions[h.area].name);}
function doorReason(h){if(h.secret&&!state.secretsOpened.includes(h.id))return secretInfo[h.secret].hint;if(h.id==='cave'&&!state.gearBag.includes('torch')&&state.stone!=='done')return 'Die Höhle ist dunkel. Kaufe eine Kristalllaterne bei Jori.';if(h.id==='echotemple'&&state.beacons.length!==3)return 'Entzünde die drei Lichter im Ruinenmoor.';if(h.id==='observatory'&&(state.echo!=='done'||completed()!==6))return 'Die Sternwarte benötigt den Sternenschlüssel von Rhea und alle sechs Siegel.';return null;}
let lastGateNotice=0;
function travel(l){const reason=gateReason(l);if(reason){if(Date.now()-lastGateNotice>1500){toast(reason);lastGateNotice=Date.now();}return false;}state.scene=l.to;Object.assign(state,P(l.tx,l.ty));if(!state.visited.includes(l.to))state.visited.push(l.to);save();toast(regions[l.to].name);return true;}
function interactions(){const m=maps[state.scene],a=[];
 for(const h of m.houses){const hidden=h.secret&&!state.secretsOpened.includes(h.id);a.push({...houseDoor(h),r:hidden?20:26,label:hidden?secretInfo[h.secret].inspect:h.name+' betreten',kind:hidden?'secret':'door',quest:h.quest,fn:()=>hidden?secretEntrance(h):enter(h)});}
 for(const n of m.npcs)a.push({...P(n.x,n.y),r:25,label:'Mit '+n.name+' sprechen',kind:'npc',quest:n.quest,fn:n.fn});
 for(const v of m.interactibles)a.push({...P(v.x,v.y),r:v.kind==='shrine'?32:24,label:v.label,kind:v.kind,fn:v.fn,index:v.index});
 if(links[m.id])for(const l of links[m.id])a.push({...P(l.x,l.y),r:25,label:'Nach '+regions[l.to].name,kind:'gate',fn:()=>travel(l),to:l.to});
 else a.push({...P(Math.floor(m.w/2),m.h-2),r:23,label:houseBy[m.id].roof==='stone'?'Verlassen':'Haus verlassen',kind:'exit',fn:exit});
 for(const i of items)if(i.scene===m.id&&!state.collected.includes(i.id)&&state[i.quest]!=='done')a.push({...P(i.x,i.y),r:20,label:({flower:'Mondblume pflücken',wisp:'Waldlicht fangen',lens:'Linse aufheben',amber:'Bernstein aufheben',relic:'Sternsplitter aufnehmen'})[i.kind],kind:i.kind,fn:()=>collect(i)});
 if(state.dawn==='active')for(const v of memorySites)if(v.scene===m.id&&!state.memories.includes(v.id))a.push({...P(v.x,v.y),r:20,label:v.label+' aufnehmen',kind:'memory',fn:()=>takeMemory(v)});
 if(state.dawn!=='new')for(const v of shardSites)if(v.scene===m.id&&!state.harvested.includes(v.id))a.push({...P(v.x,v.y),r:20,label:'Glanzsplitter sammeln',kind:'shard',fn:()=>harvest(v)});
 for(const f of livingFoes())a.push({x:f.x,y:f.y,r:34,label:'Lichtstoß: '+f.name,kind:'enemy',fn:attack});
 for(const g of gems)if(g.scene===m.id&&resourceReady(g))a.push({...P(g.x,g.y),r:17,label:'Handelsfund sammeln',kind:'resource',fn:()=>gatherResource(g)});
 for(const t of treasures)if(t.scene===m.id&&!state.opened.includes(t.id))a.push({...P(t.x,t.y),r:20,label:'Schatztruhe öffnen',kind:'chest',fn:()=>openChest(t)});
 return a;
}
function lineOfSight(x,y){const m=maps[state.scene],n=Math.ceil(Math.hypot(x-state.x,y-state.y)/5);for(let i=1;i<n;i++){const xx=state.x+(x-state.x)*i/n,yy=state.y+(y-state.y)*i/n;if(blocked.has(m.tiles[Math.floor(yy/T)]?.[Math.floor(xx/T)]))return false;}return true;}
function nearest(){let found=null,d=Infinity;for(const it of interactions()){const dist=Math.hypot(state.x-it.x,state.y-it.y);if(dist<it.r&&dist<d&&(!['chest','resource','secret'].includes(it.kind)||lineOfSight(it.x,it.y))){found=it;d=dist;}}return found;}
function interact(){if(screen==='dialogue'){const btn=$('choices').querySelectorAll('button');if(btn.length===1)btn[0].click();return;}if(screen!=='play')return;target=nearest();if(target){if(target.kind!=='enemy')clearMovement();target.fn();save();}else toast('Gehe zu einer Tür, Person oder Aufgabe.');}
const blocked=new Set(['tree','water','shallow','cliff','rock','building','hedge','fence','fountain','wall','furniture','pillar','crystal']);
function collision(x,y){const m=maps[state.scene],r=4;if(m.id==='lensvault'&&state.vaultSwitches.length<2&&x+r>=15*T&&x-r<17*T&&y+r>=10*T&&y-r<12*T)return true;if(x<5||x>m.w*T-5||y<5||y>m.h*T-5)return true;for(const [dx,dy] of [[-r,-r],[r,-r],[-r,r],[r,r]])if(blocked.has(m.tiles[Math.floor((y+dy)/T)]?.[Math.floor((x+dx)/T)]))return true;for(const n of m.npcs){const p=P(n.x,n.y);if(Math.hypot(x-p.x,y-p.y)<9)return true;}for(const v of m.interactibles){if(v.kind==='shrine'||v.kind==='rune'){const p=P(v.x,v.y);if(Math.hypot(x-p.x,y-p.y)<7)return true;}}return false;}
function move(dt){const active=new Set([...keys,...held.values()]);let dx=Number(active.has('right'))-Number(active.has('left')),dy=Number(active.has('down'))-Number(active.has('up'));if(!dx&&!dy)return false;if(dx)state.dir=dx>0?'right':'left';else state.dir=dy>0?'down':'up';const oldX=state.x,oldY=state.y,n=Math.hypot(dx,dy),speed=state.gearBag.includes('boots')?110:88;dx=dx/n*speed*dt;dy=dy/n*speed*dt;if(!collision(state.x+dx,state.y))state.x+=dx;if(!collision(state.x,state.y+dy))state.y+=dy;stepClock+=dt;
 for(const l of links[state.scene]||[]){const p=P(l.x,l.y),out=l.dir==='right'?dx>0:l.dir==='left'?dx<0:l.dir==='up'?dy<0:dy>0;if(out&&((l.dir==='right'||l.dir==='left')?Math.abs(state.y-p.y)<24&&Math.abs(state.x-p.x)<12:Math.abs(state.x-p.x)<24&&Math.abs(state.y-p.y)<12)){if(!travel(l)){state.x=oldX;state.y=oldY;}return true;}}
 const m=maps[state.scene];if(dy<0){for(const h of m.houses){const p=houseDoor(h);if(Math.abs(state.x-p.x)<7&&state.y<=p.y+3&&oldY>p.y+3){const reason=doorReason(h);if(reason){state.x=oldX;state.y=oldY;if(Date.now()-lastGateNotice>1500){toast(reason);lastGateNotice=Date.now();}}else enter(h);return true;}}}if(dy>0&&!regions[state.scene]){const p=P(Math.floor(m.w/2),m.h-2);if(Math.abs(state.x-p.x)<8&&state.y>=p.y&&oldY<p.y){exit();return true;}}
 return true;}
const arrowMap={ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right',w:'up',a:'left',s:'down',d:'right',W:'up',A:'left',S:'down',D:'right'};
window.addEventListener('keydown',e=>{const dir=arrowMap[e.key];if(dir){e.preventDefault();if(screen==='play')keys.add(dir);return;}if(['e','E',' '].includes(e.key)&&(screen==='play'||screen==='dialogue')){e.preventDefault();if(!e.repeat)interact();}if(e.key==='Escape'){e.preventDefault();if(screen==='play')pauseMenu();else if(screen!=='menu')closeAll();}if(e.key.toLowerCase()==='q')showJournal();if(e.key.toLowerCase()==='m')showMap();if(e.key.toLowerCase()==='f'&&!e.repeat)attack();if(e.key.toLowerCase()==='h'&&!e.repeat)drink();});
window.addEventListener('keyup',e=>{const dir=arrowMap[e.key];if(dir)keys.delete(dir);});window.addEventListener('blur',()=>{clearMovement();save();});document.addEventListener('visibilitychange',()=>{if(document.hidden){clearMovement();save();}});
// Bildschirmtasten: Jede gehaltene Richtung gehört zu einem Zeiger (held: pointerId → Richtung).
// Mobile Browser liefern das Loslassen nicht immer am Knopf ab - etwa wenn eine Systemgeste (Wischen
// vom linken Rand, langes Drücken mit Textauswahl) die Berührung übernimmt. Deshalb räumen drei
// Netze auf: das Loslassen irgendwo im Fenster, das Ende der letzten Berührung und der nächste
// erste Finger, der per Definition keine älteren Berührungen neben sich hat.
const dirButtons=[...document.querySelectorAll('[data-dir]')];
function syncDirButtons(){const active=new Set(held.values());for(const b of dirButtons)b.classList.toggle('active',active.has(b.dataset.dir));}
function releasePointer(id){if(held.delete(id))syncDirButtons();}
function releaseAllPointers(){if(held.size){held.clear();syncDirButtons();}}
for(const b of dirButtons){const dir=b.dataset.dir;b.addEventListener('pointerdown',e=>{e.preventDefault();if(e.isPrimary!==false)held.clear();if(screen==='play'){try{b.setPointerCapture(e.pointerId);}catch{}held.set(e.pointerId,dir);}syncDirButtons();});const release=e=>releasePointer(e.pointerId);b.addEventListener('pointerup',release);b.addEventListener('pointercancel',release);b.addEventListener('lostpointercapture',release);
// Verhindert auf Touch-Geräten Textauswahl, Lupe und Kontextmenü bei langem Druck.
b.addEventListener('touchstart',e=>e.preventDefault(),{passive:false});b.addEventListener('selectstart',e=>e.preventDefault());b.addEventListener('contextmenu',e=>e.preventDefault());b.addEventListener('click',e=>e.preventDefault());}
window.addEventListener('pointerup',e=>releasePointer(e.pointerId));window.addEventListener('pointercancel',e=>releasePointer(e.pointerId));
for(const type of ['touchend','touchcancel'])document.addEventListener(type,e=>{if(!e.touches||e.touches.length===0)releaseAllPointers();},{passive:true});
$('action').addEventListener('click',interact);$('heal').addEventListener('click',drink);$('cast').addEventListener('click',attack);$('journal').addEventListener('click',showJournal);$('map').addEventListener('click',showMap);$('pause').addEventListener('click',pauseMenu);
function updateHUD(){if(screen==='play')revealMap();$('vitals').hidden=state.dawn==='new';$('hearts').textContent='♥'.repeat(state.health)+'♡'.repeat(state.hearts-state.health);$('heal').textContent='✚ '+state.elixirs;$('heal').disabled=!state.elixirs||state.health===state.hearts;$('cast').disabled=state.dawn!=='active'||screen!=='play'||attackDelay>0||!livingFoes().some(f=>Math.hypot(f.x-state.x,f.y-state.y)<=34);$('coin-count').textContent=String(state.coins);for(const q of questKeys)$('seal-'+q).classList.toggle('earned',state[q]==='done');$('seal-count').textContent=completed()+'/6';$('place').textContent=regions[state.scene]?.name||houseBy[state.scene].name;$('objective-text').textContent=objective();target=screen==='play'?nearest():null;$('prompt').hidden=!target;$('prompt').querySelector('span').textContent=target?.label||'Interagieren';$('action').classList.toggle('ready',!!target);$('action-label').textContent=target?.label||'In der Nähe von Türen & Personen';}
// Original pixel tiles, modular building art and sprites. Nothing is sampled from another game.
const palettes={
 dusk:{g:['#2d4d57','#304f5a','#2e4a55','#314f57'],low:'#1f3946',hi:'#65878b',path:'#948977',edge:'#6e655f',pathhi:'#b8a892',tree:['#162d42','#28475a','#3e6370','#739891'],water:['#203a57','#304f6a','#77adad'],stone:'#7b898a'},
 marsh:{g:['#5b7567','#60796a','#536f64','#637d6d'],low:'#40584e',hi:'#94ad85',path:'#9b9778',edge:'#716f58',pathhi:'#bcb695',tree:['#2e4646','#45685b','#688a65','#9db58a'],water:['#263e4d','#375b60','#78a9a0'],stone:'#84988b'},
 meadow:{g:['#62965b','#63975c','#60945a','#64985e'],low:'#457d4b',hi:'#84b765',path:'#cca76e',edge:'#ad8758',pathhi:'#dfc18d',tree:['#203f3a','#386d48','#559455','#83bd68'],water:['#376b7a','#4c8f99','#7ab7b7'],stone:'#8c9877'},
 forest:{g:['#356a50','#376c51','#34684e','#386d52'],low:'#285343',hi:'#559865',path:'#a59f68',edge:'#6e8055',pathhi:'#bfbb7d',tree:['#173c35','#285c43','#3b8054','#70a76a'],water:['#2d536d','#427d8c','#83beb6'],stone:'#789182'},
 coast:{g:['#90bd82','#92bf84','#8fbb82','#93c085'],low:'#72a273',hi:'#bfd38e',path:'#dabd8f',edge:'#ad9b73',pathhi:'#ead5aa',tree:['#315549','#477e5c','#6ba36a','#a7ca83'],water:['#285d7d','#367f9c','#7dc0d2'],stone:'#91a99e'},
 mountain:{g:['#7c847d','#7e867f','#7a827b','#808880'],low:'#606d69',hi:'#a1aaa0',path:'#a6a18b',edge:'#818577',pathhi:'#c6bea1',tree:['#303e44','#455f59','#627b6b','#97ac87'],water:['#355c74','#517f95','#9bc9c9'],stone:'#8b9295'},
 cave:{g:['#333b49','#373e4c','#313744','#3b4250'],low:'#252e3d',hi:'#4c5766',path:'#61666f',edge:'#454b58',pathhi:'#81878c',tree:['#1b303a','#304a4c','#45636c','#8ab4bc'],water:['#284358','#345b78','#628fb3'],stone:'#555866'},
 ruin:{g:['#6d8d69','#729369','#658461','#77996d'],low:'#536e56',hi:'#9cad83',path:'#a49d7d',edge:'#747d65',pathhi:'#c7c1a0',tree:['#243f35','#3c6548','#629356','#9bbb70'],water:['#355e70','#568c98','#8cbdc3'],stone:'#919e87'},
 room:{g:['#8c674e','#956e52','#88644c','#9c7558'],low:'#654b39',hi:'#b78f63',path:'#ae926e',edge:'#796247',pathhi:'#d9b786',tree:['#2a4d39','#477753','#6ca15f','#a8ca7c'],water:['#356776','#55959e','#9acbc2'],stone:'#9d9a83'}
};
const roomLooks={
 garden:['#af9365','#887a4d','#d5bc8a','#48744c','#8fb76a'],
 forge:['#786b60','#514e49','#95877b','#985c43','#d19b68'],
 archive:['#8e6e55','#624c3e','#bb9567','#555581','#b0a1cb'],
 inn:['#b68b61','#8b6045','#d8b27e','#923f4a','#d2a35f'],
 hall:['#b1aa8a','#817b67','#d8d0b1','#73598d','#b99ac9'],
 ranger:['#987e56','#6c5a40','#c3a671','#365f4b','#81aa76'],
 fish:['#a68b6c','#6d6453','#d2b999','#3f7484','#83bdc0'],
 lighthouse:['#b6ad98','#817c70','#e0d4b8','#a85651','#e8b28a'],
 warehouse:['#92734e','#6b543b','#bda171','#6a6d54','#9ba67e'],
 lodge:['#8c6854','#654a3e','#c29a73','#9a5945','#e7b276'],
 market:['#9f815d','#735a42','#d4ab77','#a37d3e','#eed39b'],
 cartographer:['#8c7c75','#665750','#b8a398','#364f77','#9bb9d0'],
 observatory:['#66778b','#48566e','#a6b0bd','#495a83','#aabccd']
};
const roofPal={green:['#284f41','#478052','#6ca35a','#a3c078'],orange:['#663e39','#b27146','#d89555','#f2bf75'],blue:['#2e4262','#4c6798','#6d91b9','#a4bdcf'],red:['#6b3b40','#a85552','#d57562','#eea186'],purple:['#443953','#76628a','#a28fb5','#c6b6d5'],stone:['#3c4a4b','#647577','#8a9b97','#bdc8b3']};
const rect=(c,x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));};
const pxText=(c,s,x,y,color='#ede9c6',size=7)=>{if(c===ctx){const m=c.getTransform?.();frameLabels.push({s,x:x+(m?m.e:0),y:y+(m?m.f:0),color,size});return;}const kept=textLists.get(c);if(kept){kept.push({s,x,y,color,size});return;}c.fillStyle='#192e2a';c.font='bold '+size+'px monospace';c.textAlign='center';c.textBaseline='top';c.fillText(s,Math.round(x+1),Math.round(y+1));c.fillStyle=color;c.fillText(s,Math.round(x),Math.round(y));};
function tileHash(x,y,s=0){return (Math.imul(x+41,73856093)^Math.imul(y+71,19349663)^Math.imul(s+9,83492791))>>>0;}
function treeArt(c,x,y,p,seed=0,conifer=false){const a=p.tree;rect(c,x+3,y+11,13,4,'#233c3c66');rect(c,x+6,y+5,4,10,'#4e4738');rect(c,x+7,y+6,1,7,'#ad8b59');if(conifer){for(let i=0;i<3;i++){let yy=y-11+i*6,w=7+i*4;rect(c,x+8-Math.floor(w/2),yy,w,6,a[0]);rect(c,x+9-Math.floor(w/2),yy+1,w-2,4,a[1]);rect(c,x+9-Math.floor(w/2),yy+1,Math.floor(w/2),2,a[2]);}rect(c,x+7,y-14,3,4,a[3]);}
else{rect(c,x+2,y-9,12,4,a[0]);rect(c,x,y-5,16,13,a[0]);rect(c,x+3,y+8,11,3,a[0]);rect(c,x+3,y-9,10,3,a[1]);rect(c,x+2,y-6,13,11,a[1]);rect(c,x+1,y-2,14,7,a[1]);rect(c,x+3,y-6,8,7,a[2]);rect(c,x+8,y-5,5,4,a[2]);rect(c,x+4,y-4,4,2,a[3]);rect(c,x+2,y,3,2,a[2]);rect(c,x+11,y+2,3,2,a[2]);if(seed%7===0){rect(c,x+11,y-1,2,2,'#d7aa69');rect(c,x+5,y+4,2,2,'#d7aa69');}}}
function stone(c,x,y,p,crystal=false){rect(c,x+2,y+12,13,3,'#202e3a55');if(crystal){rect(c,x+6,y+1,5,13,'#334e6b');rect(c,x+7,y,3,2,'#bbf4ee');rect(c,x+6,y+2,6,9,'#73cbd1');rect(c,x+7,y+2,2,8,'#c4f6e5');rect(c,x+4,y+7,3,6,'#5196bb');rect(c,x+11,y+7,3,6,'#4587ac');return;}rect(c,x+3,y+7,10,7,'#495a56');rect(c,x+4,y+5,8,7,p.stone);rect(c,x+5,y+5,5,2,p.hi);rect(c,x+11,y+8,2,3,p.low);}
function drawTile(c,m,x,y){const v=m.tiles[y][x],p=palettes[m.theme],X=x*T,Y=y*T,hash=tileHash(x,y,m.id.length),g=p.g[hash%p.g.length];let base=g;if(v==='path')base=p.path;else if(v==='stonepath')base=m.id==='observatory'?roomLooks.observatory[0]:p.stone;else if(v==='sand')base='#dfc99a';else if(v==='water'||v==='shallow')base=v==='shallow'?p.water[2]:p.water[1];else if(v==='wood'||v==='furniture'||v==='rug')base=roomLooks[m.id]?.[0]||'#a27653';else if(v==='wall')base=m.theme==='cave'?'#272f3a':'#5f4c3e';else if(v==='cavefloor')base=g;else if(v==='cliff')base=m.theme==='cave'?'#333746':'#626e6b';else if(v==='dock')base='#8a694e';else if(v==='garden')base='#786648';else if(v==='building')base=p.path;rect(c,X,Y,T,T,base);
 if(v==='grass'||v==='tree'||v==='rock'||v==='crystal'||v==='cavefloor'){if(hash%3!==0){rect(c,X+2+(hash%7),Y+2+((hash>>>4)%10),2,1,p.low);rect(c,X+5+(hash%5),Y+7,1,2,p.hi);}if(hash%13===0&&v==='grass'){rect(c,X+4,Y+7,1,3,p.low);rect(c,X+6,Y+5,1,5,p.hi);rect(c,X+8,Y+8,1,2,p.low);rect(c,X+6,Y+4,2,1,hash%2?'#ecce82':'#dfabd0');}if(hash%15===0&&m.theme==='forest')rect(c,X+9,Y+6,2,2,'#9cc88c');
 if(v==='grass'&&hash%17===0){rect(c,X+4,Y+10,9,3,p.low);rect(c,X+5,Y+6,7,5,p.tree[1]);rect(c,X+7,Y+4,4,3,p.tree[2]);rect(c,X+4,Y+7,4,3,p.tree[2]);rect(c,X+7,Y+5,2,1,p.tree[3]);}
 if(v==='grass'&&hash%23===0){rect(c,X+3,Y+9,4,3,p.low);rect(c,X+4,Y+8,3,2,p.stone);rect(c,X+11,Y+5,2,2,p.low);}
 if(v==='grass'&&hash%19===0){for(let j=0;j<3;j++){const xx=X+3+j*4,yy=Y+5+(j%2)*3;rect(c,xx,yy+1,1,3,p.low);rect(c,xx-1,yy,3,1,m.theme==='forest'?'#abd0b2':'#efe0a0');rect(c,xx,yy-1,1,3,m.theme==='forest'?'#b4d7b8':'#e4b7a4');}}}
 else if(v==='path'||v==='sand'){if(hash%2===0){rect(c,X+3,Y+6,3,1,p.pathhi);rect(c,X+11,Y+11,2,1,p.edge);}for(const [dx,dy] of [[-1,0],[1,0],[0,-1],[0,1]]){const nv=m.tiles[y+dy]?.[x+dx];if(nv==='grass'||nv==='tree'||nv==='rock'){if(dx===-1)rect(c,X,Y,1,16,p.edge);if(dx===1)rect(c,X+15,Y,1,16,p.edge);if(dy===-1)rect(c,X,Y,16,1,p.edge);if(dy===1)rect(c,X,Y+15,16,1,p.edge);}}}
 else if(v==='stonepath'||v==='fountain'){rect(c,X,Y+7,16,1,p.low);rect(c,X+(y%2?7:11),Y,1,7,p.low);rect(c,X+(y%2?3:6),Y+8,1,8,p.low);rect(c,X+1,Y+1,6,1,p.hi);}
 else if(v==='water'||v==='shallow'){rect(c,X,Y+3+(hash%9),4+(hash%5),1,p.water[2]);rect(c,X+8,Y+11,4,1,p.water[0]);if(m.tiles[y-1]?.[x]!=='water'&&m.tiles[y-1]?.[x]!=='shallow')rect(c,X,Y,16,2,p.water[0]);if(hash%8===0){rect(c,X+7,Y+5,5,3,'#63946c');rect(c,X+8,Y+4,3,1,'#a6c589');}}
 else if(v==='wood'||v==='furniture'||v==='dock'||v==='rug'){const look=roomLooks[m.id]||['#a27653','#6d503d','#bc9469','#4d746b','#a8c19a'];const square=['hall','lighthouse','forge'].includes(m.id);
 if(square){rect(c,X,Y+15,T,1,look[1]);rect(c,X+15,Y,1,T,look[1]);rect(c,X+1,Y+1,13,1,look[2]);rect(c,X+1,Y+2,1,12,look[2]);}
 else{rect(c,X,Y+7,T,1,look[1]);rect(c,X,Y+15,T,1,look[1]);rect(c,X+((x+y)%3)*5,Y+1,1,6,look[1]);rect(c,X+2,Y+2,10,1,look[2]);}
 if(v==='rug'){rect(c,X,Y,16,16,look[3]);rect(c,X+1,Y+1,14,14,look[4]);rect(c,X+3,Y+3,10,10,look[3]);rect(c,X+6,Y+4,4,8,look[4]);rect(c,X+4,Y+6,8,4,look[4]);}}
 else if(v==='wall'){rect(c,X,Y+1,16,1,'#b7a07b');rect(c,X,Y+12,16,3,'#3b3e3a');rect(c,X+7,Y+2,1,10,'#7c795f');}
 else if(v==='cliff'){rect(c,X,Y,16,3,'#929c91');rect(c,X,Y+13,16,3,'#414f53');rect(c,X+2,Y+4,3,8,'#76817b');rect(c,X+10,Y+6,2,7,'#4d5a5a');}
 else if(v==='garden'){for(let i=0;i<3;i++){const xx=X+3+i*5;rect(c,xx,Y+4,2,8,'#4a7b49');rect(c,xx-2,Y+5,6,3,'#83aa55');rect(c,xx,Y+2,2,3,'#e1ab64');}}
 else if(v==='hedge'||v==='fence'){rect(c,X+2,Y+4,12,8,v==='hedge'?p.tree[1]:'#79563f');rect(c,X+1,Y+3,14,3,v==='hedge'?p.tree[2]:'#c29b67');rect(c,X+4,Y+2,3,12,v==='hedge'?p.tree[2]:'#a17951');rect(c,X+11,Y+2,2,12,v==='hedge'?p.tree[0]:'#6c503d');}
 else if(v==='pillar'){rect(c,X+3,Y+2,10,14,'#5e716b');rect(c,X+2,Y+2,12,3,'#c3c6ac');rect(c,X+5,Y+5,3,10,'#a6b0a1');}
}
function drawHouse(c,h){
 const x=h.x*T,y=h.y*T,w=h.w*T,ht=h.h*T,roof=roofPal[h.roof],mid=x+Math.floor(w/2)+8,wall='#d2b88a',wallDark='#937555';
 rect(c,x-3,y+ht-2,w+6,7,'#243d3c66');
 if(h.id==='cave'||h.id==='ruin'){
  rect(c,x,y+12,w,ht-12,'#526662');rect(c,x+4,y+5,w-8,ht-5,'#687c73');rect(c,x+12,y,w-24,9,'#94a29a');for(let i=0;i<5;i++){rect(c,x+7+i*19,y+15+(i%2)*10,11,5,'#85978e');rect(c,x+8+i*19,y+20+(i%2)*10,10,2,'#445954');}
  rect(c,mid-15,y+ht-30,30,30,'#354a4c');rect(c,mid-11,y+ht-24,22,24,'#1b2f3b');rect(c,mid-7,y+ht-30,14,6,'#1b2f3b');rect(c,mid-16,y+ht-29,3,29,'#99a79b');rect(c,mid+13,y+ht-29,3,29,'#99a79b');
  if(h.id==='ruin'){for(let i=0;i<3;i++){rect(c,x+3+i*40,y+ht-36,7,32,'#aeb7a2');rect(c,x+i*40,y+ht-38,13,5,'#d0d5b6');rect(c,x+i*40,y+ht-5,13,5,'#879b88');}}else{stone(c,x+14,y+ht-18,palettes.cave,true);stone(c,x+w-25,y+ht-18,palettes.cave,true);}
 }else if(h.id==='lighthouse'){
  const tx=x+10,tw=w-20;rect(c,tx,y+17,tw,ht-17,'#805f57');rect(c,tx+3,y+17,tw-6,ht-17,'#e7d8b8');for(let yy=y+25;yy<y+ht-8;yy+=20)rect(c,tx+3,yy,tw-6,9,'#bd6258');
  rect(c,tx-3,y+8,tw+6,18,roof[0]);rect(c,tx,y+9,tw,14,'#e7cf91');rect(c,tx+4,y+12,tw-8,7,'#ffe8a8');rect(c,tx+tw/2-2,y+9,4,14,'#815f4c');
  for(let i=0;i<7;i++)rect(c,tx-7+i*4,y+7-i,tw+14-i*8,2,roof[i<2?0:1]);
  rect(c,mid-7,y+ht-18,14,18,'#634b3b');rect(c,mid-5,y+ht-16,9,16,'#997552');rect(c,mid+2,y+ht-9,2,2,'#e5c77a');
 }else{
  const roofH=30;rect(c,x+3,y+roofH-4,w-6,ht-roofH+4,wallDark);rect(c,x+6,y+roofH-4,w-12,ht-roofH,wall);
  rect(c,x+6,y+ht-5,w-12,5,'#ae926c');for(let xx=x+8;xx<x+w-8;xx+=24)rect(c,xx,y+roofH+1,2,ht-roofH-6,'#aa8c66');
  // stepped eaves, overlapping rows of roof shingles
  for(let ry=0;ry<roofH;ry+=3){const inset=Math.max(0,Math.floor((roofH-ry-3)/3)*4);const xx=x-3+inset,ww=w+6-inset*2;rect(c,xx,y+ry,ww,3,ry%6===0?roof[1]:roof[2]);if(ry%6===0){rect(c,xx,y+ry+2,ww,1,roof[0]);for(let k=xx+((ry/3)%2)*6;k<xx+ww-2;k+=12)rect(c,k,y+ry,1,3,roof[0]);}else if(ry%9===3){for(let k=xx+3;k<xx+ww-5;k+=14)rect(c,k,y+ry,5,1,roof[3]);}}
  rect(c,x-4,y+roofH-1,w+8,3,roof[0]);rect(c,x-3,y+roofH-3,w+6,2,roof[3]);rect(c,x+5,y+roofH+2,w-10,2,wallDark);rect(c,x+8,y+roofH+4,3,ht-roofH-8,wallDark);rect(c,x+w-11,y+roofH+4,3,ht-roofH-8,wallDark);
  for(const wx of [x+17,x+w-32]){const wy=y+roofH+10;rect(c,wx-2,wy-2,19,17,'#6d5948');rect(c,wx,wy,15,12,'#547e8b');rect(c,wx+1,wy+1,13,10,'#9cc4bc');rect(c,wx+7,wy,2,12,'#e8cfa2');rect(c,wx,wy+5,15,2,'#e8cfa2');rect(c,wx-3,wy+12,21,3,'#a88e6b');}
  rect(c,mid-9,y+ht-20,18,20,'#5e493d');rect(c,mid-7,y+ht-18,14,18,'#886446');rect(c,mid-5,y+ht-16,2,14,'#bc8f5c');rect(c,mid+3,y+ht-9,2,2,'#efca80');rect(c,mid-11,y+ht,22,2,'#bca77d');
  if(h.id==='forge'||h.id==='inn'){rect(c,x+w-21,y+2,10,23,'#785950');rect(c,x+w-23,y,14,4,'#aa8371');rect(c,x+w-19,y+7,2,14,'#bc9781');}
 }
 // door sign is deliberately a small, sharp wooden placard.
 const label=h.name;const labelW=Math.min(w+8,Math.max(33,label.length*4+6));rect(c,mid-labelW/2,y+ht-26,labelW,9,'#233c3b');rect(c,mid-labelW/2,y+ht-26,labelW,1,'#a4b49a');pxText(c,label,mid,y+ht-24,'#f3e8cb',6);
}
function furniture(c,m,d){const x=d.x*T,y=d.y*T,w=(d.w||3)*T;
 if(d.kind==='bed'){rect(c,x,y,w,28,'#624936');rect(c,x+2,y+2,w-4,24,'#ae805e');rect(c,x+4,y+3,w-8,8,'#eee0bc');rect(c,x+4,y+12,w-8,12,'#547c87');rect(c,x+5,y+14,w-10,3,'#8fb9b4');return;}
 if(d.kind==='banner'){rect(c,x+4,y,Math.min(w-8,45),20,'#785675');rect(c,x+6,y+2,Math.min(w-12,41),16,'#bd8da9');pxText(c,'✦',x+23,y+5,'#fff0b5',10);return;}
 if(d.kind==='hearth'){rect(c,x,y,w,28,'#57565a');rect(c,x+3,y+3,w-6,22,'#84786f');rect(c,x+8,y+7,w-16,16,'#3b3737');rect(c,x+15,y+12,w-30,10,'#da7644');rect(c,x+20,y+10,w-40,11,'#ffd181');return;}
 if(d.kind==='pillar'){rect(c,x+6,y,w-12,28,'#829591');rect(c,x+9,y+2,w-18,23,'#b6c8b7');rect(c,x+3,y,w-6,4,'#d7e0c3');return;}
 if(d.kind==='anvil'){rect(c,x+8,y+8,w-16,13,'#6b5444');rect(c,x+4,y+4,w-8,9,'#51676d');rect(c,x+8,y+3,w-16,3,'#bac8bd');return;}
 if(d.kind==='nets'){rect(c,x+3,y+2,w-6,24,'#6e5945');for(let j=0;j<w-10;j+=5){rect(c,x+5+j,y+3,1,20,'#dcca9c');}for(let j=0;j<20;j+=5)rect(c,x+5,y+3+j,w-10,1,'#dcca9c');return;}
 if(d.kind==='maptable'){rect(c,x,y,w,28,'#68543f');rect(c,x+3,y+3,w-6,20,'#c7ae7d');rect(c,x+6,y+6,w-12,14,'#e5d6a9');for(let j=0;j<4;j++)rect(c,x+9+j*10,y+8+(j%2)*5,8,3,'#659585');return;}
 if(d.kind==='boat'){rect(c,x-9,y+4,30,7,'#293c4b');rect(c,x-6,y+2,24,7,'#c28a50');rect(c,x-3,y,18,8,'#e1b276');rect(c,x+4,y-11,2,13,'#634c44');rect(c,x+6,y-10,9,8,'#e4ddd0');return;}
 if(d.kind==='shelf'){rect(c,x,y,w,23,'#5a4136');rect(c,x+2,y+1,w-4,19,'#9f7854');for(let i=0;i<w-6;i+=5){rect(c,x+3+i,y+4+(i%3),4,13,['#b85c50','#609b80','#d7bd77','#7195b4','#a48cb7'][i%5]);rect(c,x+3+i,y+6,3,1,'#e9dcb0');}rect(c,x+1,y+17,w-2,3,'#644b3b');rect(c,x,y+21,w,3,'#a77c59');return;}
 if(d.kind==='altar'){rect(c,x-10,y+6,36,12,'#576862');rect(c,x-8,y+3,32,12,'#a0b09e');rect(c,x-4,y,24,5,'#c9d0b1');rect(c,x+5,y-7,6,11,'#e2dac7');return;}
 if(d.kind==='pots'){for(let i=0;i<4;i++){rect(c,x+i*15+4,y+8,8,7,'#a47050');rect(c,x+i*15+2,y+7,12,3,'#c28d62');rect(c,x+i*15+6,y+1,4,7,'#6b9f61');rect(c,x+i*15+4,y+2,8,3,'#8dbd77');}return;}
 if(d.kind==='crates'){for(let i=0;i<3;i++){const xx=x+i*15;rect(c,xx,y+2,14,14,'#674c38');rect(c,xx+2,y+3,10,10,'#b88d5b');rect(c,xx+4,y+4,2,8,'#755c3f');rect(c,xx+2,y+7,10,2,'#e0b47a');}return;}
 rect(c,x,y,w,28,'#5e4939');rect(c,x+2,y+2,w-4,21,'#c29565');rect(c,x+3,y+3,w-6,2,'#e6b885');rect(c,x+4,y+24,4,8,'#624b3a');rect(c,x+w-8,y+24,4,8,'#624b3a');
 if(d.kind==='machine'){for(let i=0;i<3;i++){const xx=x+8+i*17;rect(c,xx,y+7,12,12,'#53666a');rect(c,xx+2,y+5,8,16,'#a0b4b1');rect(c,xx,y+9,12,8,'#849b95');rect(c,xx+4,y+10,4,6,'#675c51');}}
 else if(d.kind==='lamp'){rect(c,x+23,y+4,17,14,'#765c42');rect(c,x+26,y+1,11,18,'#e5bd70');rect(c,x+28,y+4,7,11,state.light==='done'?'#fff3b7':'#9a9975');}
 else{rect(c,x+8,y+8,11,8,'#eadcb7');rect(c,x+9,y+9,4,6,'#c6b28b');rect(c,x+w-15,y+6,8,9,'#89ab8c');}
}
function buildBackground(m){const cv=document.createElement('canvas');cv.width=m.w*T;cv.height=m.h*T;const c=cv.getContext('2d',{alpha:false});cv.labels=[];if(c!==ctx)textLists.set(c,cv.labels);c.imageSmoothingEnabled=false;const p=palettes[m.theme];
 for(let y=0;y<m.h;y++)for(let x=0;x<m.w;x++)drawTile(c,m,x,y);
 // Draw trees and rocks with an upper canopy, never hiding the paths with full foliage.
 for(let y=0;y<m.h;y++)for(let x=0;x<m.w;x++){const t=m.tiles[y][x];if(t==='tree')treeArt(c,x*T,y*T,p,tileHash(x,y),m.theme==='mountain');if(t==='rock'||t==='crystal')stone(c,x*T,y*T,p,t==='crystal');}
 for(const h of m.houses)if(!h.secret)drawHouse(c,h);
 if(roomLooks[m.id]){const look=roomLooks[m.id];for(let x=1;x<m.w-1;x++){rect(c,x*T,18,T,3,look[3]);rect(c,x*T,21,T,2,look[4]);}if(m.id==='observatory'){const cx=Math.floor(m.w/2)*T,cy=11*T;c.save();c.strokeStyle='#b8c5c6';c.lineWidth=2;c.strokeRect(cx-39,cy-39,78,78);c.strokeStyle='#d9c99a';for(let i=0;i<4;i++){const xx=i%2?cx+36:cx-36,yy=i<2?cy-36:cy+36;rect(c,xx-3,yy-3,7,7,'#ebd69e');}rect(c,cx-3,cy-14,6,28,'#b4d4d3');rect(c,cx-14,cy-3,28,6,'#b4d4d3');c.restore();}}
 for(const d of m.decor)furniture(c,m,d);
 if(m.id==='village'){const X=23*T,Y=16*T;rect(c,X-3,Y+5,38,26,'#526f68');rect(c,X,Y+3,32,26,'#b0c1a2');rect(c,X+3,Y+6,26,19,'#4f929f');rect(c,X+5,Y+8,22,15,'#7dbdc1');rect(c,X+12,Y+2,8,13,'#d2d7b4');rect(c,X+10,Y+1,12,4,'#94c9cc');rect(c,X+6,Y+13,4,1,'#d6ecdf');rect(c,X+22,Y+18,5,1,'#d6ecdf');}
 for(const l of links[m.id]||[]){const p=P(l.x,l.y),sx=p.x,sy=p.y;rect(c,sx-12,sy-13,24,9,'#695342');rect(c,sx-11,sy-12,22,6,'#b99b68');rect(c,sx-1,sy-4,2,7,'#614f40');const symbol=l.x<3?'◀':l.x>m.w-4?'▶':l.y<3?'▲':'▼';pxText(c,symbol,sx,sy-11,'#fff0c8',6);}
 if(!regions[m.id]){const p=P(Math.floor(m.w/2),m.h-2);rect(c,p.x-13,p.y-4,26,8,'#243c3b');pxText(c,'AUSGANG',p.x,p.y-3,'#e8e5c1',6);}
 for(const i of m.interactibles){if(i.kind==='shrine'){const p=P(i.x,i.y);rect(c,p.x-18,p.y+2,36,9,'#46585d');rect(c,p.x-15,p.y-2,30,7,'#a3b5ab');rect(c,p.x-10,p.y-30,20,28,'#677f81');rect(c,p.x-8,p.y-31,16,24,'#b3c5b9');rect(c,p.x-5,p.y-26,10,14,'#52727b');pxText(c,'☾',p.x,p.y-25,'#f7e3a2',10);for(let n=0;n<6;n++)rect(c,p.x-12+n*4,p.y-2,3,3,'#d4cda0');}if(i.kind==='rune'){const p=P(i.x,i.y);rect(c,p.x-8,p.y-12,16,16,'#2d3f53');rect(c,p.x-6,p.y-14,12,16,'#6896ac');rect(c,p.x-4,p.y-12,8,12,'#84bcc9');pxText(c,i.symbol,p.x,p.y-11,'#e7f7dc',7);}}
 return cv;
}
const backgrounds=Object.fromEntries(Object.values(maps).map(m=>[m.id,buildBackground(m)]));
// Pixel sprites, 1 unit = exactly one logical canvas pixel.
const foxPalette={o:'#193742',d:'#2c5369',b:'#507f96',m:'#a2e3bf',c:'#f0dfb0',w:'#faf0cf',e:'#0f2c3a',h:'#c6fff0',s:'#6c9da1'};
const foxFront=[
'...oo........oo....',
'...obo......obo....',
'...obbo....obbo....',
'...obmo....ombo....',
'...odmo....omdo....',
'...odddoooo ddo....'.replace(' ',''),
'...odbbbbbbbdo....',
'..odbbbbbbbbbdo...',
'..odbbmbmbbbbdo...',
'..odbeembbeedo....',
'..obbehbbhe bdo...'.replace(' ',''),
'..obccbbbbccbo....',
'..obcccccccccbo...',
'...occceccccoo....',
'....occccccdo.....',
'.....odbbdo.......',
'....odccccdo......',
'...odccccccdo.....',
'...odccddd cdo....'.replace(' ',''),
'...ocdo..odco.....',
'...ooo....ooo.....'
];
function sprite(c,rows,pal,x,y,flip=false){for(let j=0;j<rows.length;j++)for(let i=0;i<rows[j].length;i++){const p=pal[rows[j][i]];if(p)rect(c,x+(flip?rows[j].length-1-i:i),y+j,1,1,p);}}
function fox(c,x,y,walking,t){x=Math.round(x);y=Math.round(y);const bob=walking?Math.floor(t*13)%2:0,back=state.dir==='up',flip=state.dir==='left';
 rect(c,x-9,y+1,18,3,'#183b3766');rect(c,x-7,y+4,14,1,'#183b3744');
 if(state.human&&!state.foxMode){person(c,x,y,'mint','',walking,t,back);return;}
 // Tail is a stepped teal/mint shape. Feet and ears shift by a pixel as Kavi walks.
 const tailX=flip?x+7:x-15;rect(c,tailX,y-13+bob,4,3,foxPalette.o);rect(c,tailX,y-15+bob,3,4,foxPalette.m);rect(c,tailX+1,y-12+bob,7,5,foxPalette.d);rect(c,tailX+3,y-8+bob,8,3,foxPalette.o);rect(c,tailX+4,y-11+bob,6,3,foxPalette.b);
 if(back){const pal={...foxPalette,e:foxPalette.b,h:foxPalette.b,c:foxPalette.d,w:foxPalette.b};sprite(c,foxFront,pal,x-9,y-20+bob,flip);}else sprite(c,foxFront,foxPalette,x-9,y-20+bob,flip);
}
const shirts={green:['#325845','#6b9a67'],orange:['#7a4c3f','#c58d58'],purple:['#554768','#927ea8'],blue:['#39556e','#719bb7'],red:['#77454c','#c77570'],mint:['#30676c','#76c9b4']};
function person(c,x,y,color,name='',walk=false,t=0,back=false){x=Math.round(x);y=Math.round(y);const [dark,light]=shirts[color]||shirts.green,step=walk?Math.floor(t*12)%2:0;
 rect(c,x-6,y+2,13,3,'#1d363c66');rect(c,x-5,y-1-step,4,5,'#263b45');rect(c,x+2,y-1+step,4,5,'#263b45');rect(c,x-6,y-10+step,13,10,dark);rect(c,x-4,y-10+step,9,7,light);rect(c,x-1,y-9+step,3,5,'#e8ddb2');rect(c,x-6,y-9+step,2,5,'#c99d78');rect(c,x+5,y-9+step,2,5,'#c99d78');rect(c,x-6,y-20+step,13,11,'#533f3e');rect(c,x-5,y-21+step,11,6,'#5e4941');rect(c,x-4,y-17+step,9,7,back?'#5e4941':'#e9c89d');rect(c,x-6,y-19+step,2,6,'#5e4941');rect(c,x+5,y-19+step,2,6,'#5e4941');if(!back){rect(c,x-3,y-15+step,2,2,'#30434a');rect(c,x+3,y-15+step,2,2,'#30434a');rect(c,x,y-12+step,2,1,'#b37b62');}if(name){rect(c,x-name.length*2-3,y-30,name.length*4+6,8,'#243a39');pxText(c,name,x,y-29,'#f1e7ce',6);}}
function itemArt(c,i,t){const p=P(i.x,i.y),x=p.x,y=p.y,phase=Math.floor(t*3+i.x)%2,glow=phase?1:0;rect(c,x-4,y+2,8,2,'#203d3d55');if(i.kind==='flower'){rect(c,x,y-5,2,8,'#3d8055');rect(c,x-3,y-8,7,5,'#e6f4bc');rect(c,x-1,y-10,3,9,'#e6f4bc');rect(c,x-1,y-7,3,3,'#a5cf78');}
 else if(i.kind==='wisp'){rect(c,x-3,y-6-glow,7,7,'#5eaa8e');rect(c,x-2,y-8-glow,5,8,'#9ee3b8');rect(c,x-1,y-6-glow,3,4,'#e5ffd5');rect(c,x+5,y-9+glow,1,1,'#e0ffcf');}
 else if(i.kind==='lens'){rect(c,x-5,y-6,10,9,'#6b6549');rect(c,x-4,y-7,8,9,'#e4b96c');rect(c,x-3,y-6,6,7,'#6eb6b8');rect(c,x-2,y-6,2,4,'#dbf3ee');}
 else if(i.kind==='relic'){rect(c,x-2,y-9,5,12,'#91d5d3');rect(c,x-5,y-6,11,5,'#b4ebd0');rect(c,x-2,y-6,5,5,'#fff0ae');}
 else{rect(c,x-4,y-3,9,5,'#a2743c');rect(c,x-2,y-6,5,7,'#e5b05c');rect(c,x-1,y-6,2,3,'#ffdea0');}
 if(phase)rect(c,x+5,y-11,2,2,'#f9f2ba');}
function ravenArt(c,x,y,t){
 const b=Math.floor(t*2)%2;rect(c,x-7,y+3,14,2,'#192b3666');rect(c,x-7,y-9+b,12,10,'#202e43');rect(c,x-4,y-15+b,10,9,'#35465c');rect(c,x-2,y-17+b,6,3,'#a4a9b5');rect(c,x+4,y-11+b,6,3,'#aeaa8e');rect(c,x+1,y-12+b,2,2,'#f3bf67');rect(c,x-7,y-6+b,8,7,'#465b73');rect(c,x-10,y-4+b,5,4,'#243849');rect(c,x-2,y+2,2,3,'#bba987');rect(c,x+3,y+2,2,3,'#bba987');
}
function foeArt(c,f,t){
 const x=Math.round(f.x),y=Math.round(f.y),b=Math.floor(t*5+f.phase)%2;rect(c,x-7,y+3,14,3,'#18252d88');rect(c,x-7,y-6-b,15,9,'#25314e');rect(c,x-5,y-11-b,11,15,'#655580');rect(c,x-3,y-14-b,7,9,'#8879a5');rect(c,x-4,y-7-b,2,2,'#f7d8af');rect(c,x+3,y-7-b,2,2,'#f7d8af');rect(c,x-7,y-17-b,14,2,'#233447');rect(c,x-7,y-17-b,Math.round(14*f.hp/f.maxHp),2,'#eeaa94');if(f.id==='echo-keeper'){rect(c,x-9,y-12-b,3,6,'#a1a1c6');rect(c,x+7,y-12-b,3,6,'#a1a1c6');}
}
function marker(c,x,y,symbol,col='#f4dd8a'){x=Math.round(x);y=Math.round(y);rect(c,x-5,y-5,11,11,'#20383b');rect(c,x-4,y-6,9,1,col);rect(c,x-6,y-4,1,9,col);rect(c,x+6,y-4,1,9,col);rect(c,x-4,y+6,9,1,col);pxText(c,symbol,x,y-4,col,8);}
// Querformat am Handy (gleiche Bedingung wie im Stylesheet): Die Spielwelt füllt die Fläche zwischen
// Steuerkreuz und Aktionstaste. Der Bildausschnitt übernimmt deren Seitenverhältnis, damit kein Rand bleibt.
const LANDSCAPE='(orientation:landscape) and (max-height:520px)';
function landscapeCam(){if(!window.matchMedia?.(LANDSCAPE)?.matches)return null;const box=canvas.parentElement?.getBoundingClientRect?.();const ratio=box&&box.height>50?box.width/box.height:window.innerWidth/window.innerHeight;const h=200;return {w:Math.max(200,Math.min(352,Math.round(h*ratio/2)*2)),h};}
function resize(){const m=window.innerWidth<=700,land=landscapeCam();cam.w=land?land.w:m?224:352;cam.h=land?land.h:m?224:220;buf.width=cam.w;buf.height=cam.h;canvas.style.aspectRatio=cam.w+'/'+cam.h;ctx.imageSmoothingEnabled=false;view.w=0;}
window.addEventListener('resize',resize);window.addEventListener('orientationchange',()=>setTimeout(resize,250));resize();
function draw(t,walking){frameLabels.length=0;const m=maps[state.scene],bg=backgrounds[m.id];cam.x=Math.max(0,Math.min(bg.width-cam.w,Math.round(state.x-cam.w/2)));cam.y=Math.max(0,Math.min(bg.height-cam.h,Math.round(state.y-cam.h/2)));ctx.fillStyle='#162b30';ctx.fillRect(0,0,cam.w,cam.h);ctx.save();ctx.translate(-cam.x,-cam.y);ctx.drawImage(bg,0,0);
 // Water glints animate at a native pixel scale without resampling the map.
 if(regions[m.id])for(let y=Math.max(0,Math.floor(cam.y/T));y<Math.min(m.h,Math.ceil((cam.y+cam.h)/T));y++)for(let x=Math.max(0,Math.floor(cam.x/T));x<Math.min(m.w,Math.ceil((cam.x+cam.w)/T));x++)if(m.tiles[y][x]==='water'&&(tileHash(x,y)+Math.floor(t*2))%13===0)rect(ctx,x*T+4,y*T+8,5,1,palettes[m.theme].water[2]);
 for(const i of items)if(i.scene===m.id&&!state.collected.includes(i.id)&&state[i.quest]!=='done')itemArt(ctx,i,t);
 for(const t of treasures.filter(t=>t.scene===m.id)){const p=P(t.x,t.y),opened=state.opened.includes(t.id);if(!opened&&regions[m.id]&&(Math.hypot(p.x-state.x,p.y-state.y)>120||!lineOfSight(p.x,p.y)))continue;rect(ctx,p.x-7,p.y-6,14,10,'#573e35');rect(ctx,p.x-6,p.y-5,12,8,opened?'#695347':'#aa7546');rect(ctx,p.x-7,p.y-6,14,3,opened?'#5e4d44':'#e0ad63');rect(ctx,p.x-1,p.y-4,3,4,opened?'#765b42':'#f8d77d');}
 for(const l of links[m.id]||[]){const p=P(l.x,l.y);if(gateReason(l)){rect(ctx,p.x-12,p.y-5,24,3,'#7a4e42');rect(ctx,p.x-11,p.y-9,3,12,'#d09a68');rect(ctx,p.x+8,p.y-9,3,12,'#d09a68');marker(ctx,p.x,p.y-16,'×','#f3ab8d');}else marker(ctx,p.x,p.y-16,l.dir==='left'?'◀':l.dir==='right'?'▶':l.dir==='up'?'▲':'▼','#bde3b2');}
 for(const h of m.houses){const p=houseDoor(h);if(h.secret){const opened=state.secretsOpened.includes(h.id);if(opened){rect(ctx,p.x-7,p.y-11,14,13,'#17282d');rect(ctx,p.x-5,p.y-9,10,9,'#0c191c');for(let i=0;i<3;i++)rect(ctx,p.x-5+i,p.y-1+i,10-2*i,1,'#6e8276');}else if(h.secret==='spade'){rect(ctx,p.x-6,p.y-2,12,4,'#a08a67');rect(ctx,p.x-3,p.y-3,6,1,'#c5aa7d');}else if(h.secret==='hammer'){rect(ctx,p.x-2,p.y-14,2,4,'#405052');rect(ctx,p.x-4,p.y-10,3,2,'#405052');rect(ctx,p.x-4,p.y-8,1,3,'#405052');}else{for(let j=0;j<4;j++)rect(ctx,p.x-7+j*4,p.y-9-(j%2)*2,2,8,'#497d50');}continue;}if(doorReason(h)){marker(ctx,p.x,p.y-1,'×','#f4ac91');continue;}if(h.quest)marker(ctx,p.x,p.y-1,state[h.quest]==='done'?'✓':state[h.quest]==='new'?'!':'·',state[h.quest]==='done'?'#ace8bd':'#f6d78e');else marker(ctx,p.x,p.y-1,'·','#c2dbcd');}
 for(const g of gems)if(g.scene===m.id&&resourceReady(g)){const p=P(g.x,g.y);rect(ctx,p.x-3,p.y-3,6,5,'#655b77');rect(ctx,p.x-2,p.y-5,4,4,'#b4dba4');rect(ctx,p.x,p.y-5,1,2,'#ebeed2');}
 for(const v of memorySites)if(state.dawn==='active'&&v.scene===m.id&&!state.memories.includes(v.id)){const p=P(v.x,v.y);marker(ctx,p.x,p.y-4,'✧','#b6f0dc');}
 for(const v of shardSites)if(state.dawn!=='new'&&v.scene===m.id&&!state.harvested.includes(v.id)){const p=P(v.x,v.y);rect(ctx,p.x-4,p.y-7,9,10,'#314e65');rect(ctx,p.x-2,p.y-9,5,9,'#a9fff1');rect(ctx,p.x-1,p.y-8,2,5,'#fffada');}
 if(m.id==='lensvault'){for(let i=0;i<2;i++){const X=(15+i)*T,Y=10*T;if(state.vaultSwitches.length<2){rect(ctx,X,Y,T,32,'#46585d');rect(ctx,X+2,Y+2,T-4,28,'#71867f');rect(ctx,X+6,Y+7,2,16,'#3d5153');}else rect(ctx,X,Y,T,2,'#536862');}}
 for(const v of m.interactibles){const p=P(v.x,v.y);if(v.kind==='lever'){rect(ctx,p.x-5,p.y-3,10,6,'#46595c');rect(ctx,p.x-1,p.y-10,3,9,state.vaultSwitches.includes(v.lever)?'#cfe7b5':'#b38b62');}if(v.kind==='beacon'){marker(ctx,p.x,p.y-15,'✦',state.beacons.includes(v.beacon)?'#d5ffe2':'#aa9cba');}if(v.kind==='echo-rune'){marker(ctx,p.x,p.y-4,v.symbol,state.echoRunes.includes(v.id)?'#b1ffd6':'#b0a7c3');}if(v.kind==='echo-heart')marker(ctx,p.x,p.y-8,'♥','#ddf8c3');if(v.kind==='rest')marker(ctx,p.x,p.y-10,'+', '#b3f1cd');if(v.kind==='rune'&&(state.runes.includes(v.index)||state.stone==='done'))marker(ctx,p.x,p.y-18,'✦','#a5f3d9');if(v.kind==='shrine'&&completed()===6)marker(ctx,p.x,p.y-37,'✦','#fceda8');if(v.kind==='action')marker(ctx,p.x,p.y-1,'!','#f9d788');if(v.kind==='shop'){rect(ctx,p.x-7,p.y-4,14,10,'#785840');rect(ctx,p.x-6,p.y-5,12,5,'#a78357');pxText(ctx,'●',p.x,p.y-8,'#f9d788',7);}if(v.kind==='book'&&Math.hypot(p.x-state.x,p.y-state.y)<64){rect(ctx,p.x-3,p.y-5,6,5,'#d7cba0');rect(ctx,p.x,p.y-4,1,4,'#806d55');}}
 const entities=m.npcs.map(n=>({...P(n.x,n.y),n}));entities.push(...livingFoes().map(f=>({x:f.x,y:f.y,foe:f})));entities.push({x:state.x,y:state.y,player:true});entities.sort((a,b)=>a.y-b.y);
 for(const e of entities){if(e.player){if(hurtDelay<=0||Math.floor(t*12)%2===0)fox(ctx,e.x,e.y,walking,t);if(flashTime>0){for(let i=0;i<8;i++){const a=i*Math.PI/4,r=12+(1-flashTime/.2)*22;rect(ctx,e.x+Math.cos(a)*r-2,e.y-5+Math.sin(a)*r-2,4,4,'#b9fff0');}}}else if(e.foe)foeArt(ctx,e.foe,t);else{if(e.n.raven)ravenArt(ctx,e.x,e.y,t);else person(ctx,e.x,e.y,e.n.color,e.n.name,!!e.n.patrol,t);if(e.n.quest&&state[e.n.quest]!=='done')marker(ctx,e.x+11,e.y-16,state[e.n.quest]==='new'?'!':'?','#f2d394');}}
 if(target){rect(ctx,target.x-3,target.y+4,7,1,'#f5e8a7');rect(ctx,target.x-4,target.y+3,1,2,'#f5e8a7');rect(ctx,target.x+4,target.y+3,1,2,'#f5e8a7');}
 if(m.id==='dusk'||m.id==='marsh'){for(let i=0;i<25;i++){const x=(i*173+Math.floor(t*7)+17)%(m.w*T),y=(i*73+Math.floor(6*Math.sin(t+i))+31+m.h*T)%(m.h*T);if(Math.floor(t*2+i)%4!==0)rect(ctx,x,y,1+(i%2),1,'#c7e9ae88');}}
 ctx.restore();
 present(bg);
}
// Kantenglättung für Pixelgrafik (Scale2x/EPX): verdoppelt das Bild und rundet dabei Treppenstufen an
// schrägen Kanten ab; einfarbige Flächen und gerade Kanten bleiben unverändert. Arbeitet auf 32-Bit-Pixeln.
function scale2x(src,w,h,dst){const W=w*2;for(let y=0;y<h;y++){const mid=y*w,up=y>0?mid-w:mid,dn=y<h-1?mid+w:mid;let o=y*2*W;for(let x=0;x<w;x++,o+=2){const E=src[mid+x],B=src[up+x],H=src[dn+x],D=src[x>0?mid+x-1:mid+x],F=src[x<w-1?mid+x+1:mid+x];let a=E,b=E,c=E,d=E;if(B!==H&&D!==F){if(D===B)a=D;if(B===F)b=F;if(D===H)c=D;if(H===F)d=F;}dst[o]=a;dst[o+1]=b;dst[o+W]=c;dst[o+W+1]=d;}}}
function fitView(){const box=canvas.getBoundingClientRect?.(),dpr=Math.min(window.devicePixelRatio||1,3);const scale=box&&box.width>0&&box.height>0?Math.min(box.width/cam.w,box.height/cam.h)*dpr:2,w=Math.max(1,Math.round(cam.w*scale)),h=Math.max(1,Math.round(cam.h*scale));if(w===view.w&&h===view.h)return;view.w=w;view.h=h;view.scale=w/cam.w;canvas.width=w;canvas.height=h;if(canvas.style)canvas.style.imageRendering='auto';view.img1=null;}
function present(bg){fitView();const S=view.scale,w=cam.w,h=cam.h;let done=false;
 if(S>1.2&&typeof ImageData!=='undefined'){const t0=performance.now(),src=ctx.getImageData?.(0,0,w,h);if(src&&src.data){
  if(!view.img1){view.img1=new ImageData(w*2,h*2);view.u1=new Uint32Array(view.img1.data.buffer);view.img2=new ImageData(w*4,h*4);view.u2=new Uint32Array(view.img2.data.buffer);view.hi=view.hi||document.createElement('canvas');view.hctx=view.hi.getContext('2d',{alpha:false});}
  const two=view.passes===2&&S>2.4,img=two?view.img2:view.img1;scale2x(new Uint32Array(src.data.buffer),w,h,view.u1);if(two)scale2x(view.u1,w*2,h*2,view.u2);
  if(view.hi.width!==img.width||view.hi.height!==img.height){view.hi.width=img.width;view.hi.height=img.height;}view.hctx.putImageData(img,0,0);
  vctx.imageSmoothingEnabled=true;vctx.imageSmoothingQuality='high';vctx.drawImage(view.hi,0,0,view.w,view.h);done=true;
  // Langsame Geräte: nach 40 Bildern mit im Schnitt über 9 ms nur noch einmal glätten.
  view.cost+=performance.now()-t0;if(++view.frames===40){if(view.cost/40>9)view.passes=1;view.cost=0;view.frames=0;}}}
 if(!done){vctx.imageSmoothingEnabled=false;vctx.drawImage(buf,0,0,view.w,view.h);}
 // Schrift und Symbole in Geräteauflösung: Beschriftungen des Hintergrunds (Weltkoordinaten) und des aktuellen Bilds.
 vctx.textAlign='center';vctx.textBaseline='top';const o=Math.max(1,Math.round(S*.8));
 const put=(l,x,y)=>{if(x<-60||y<-20||x>w+60||y>h+20)return;vctx.font='bold '+(l.size*S).toFixed(1)+'px ui-monospace,Menlo,Consolas,monospace';const px=Math.round(x*S),py=Math.round(y*S);vctx.fillStyle='#192e2a';vctx.fillText(l.s,px+o,py+o);vctx.fillStyle=l.color;vctx.fillText(l.s,px,py);};
 for(const l of bg?.labels||[])put(l,l.x-cam.x,l.y-cam.y);for(const l of frameLabels)put(l,l.x,l.y);
}
function tick(now){const dt=Math.min(.05,Math.max(0,(now-last)/1000));last=now;elapsed+=dt;let walking=false;if(screen==='play'){state.seconds+=dt;walking=move(dt);npcTick(dt);combatTick(dt);saveClock+=dt;if(saveClock>3){save();saveClock=0;}}updateHUD();draw(elapsed,walking);music()?.set(screen==='menu'?null:regions[area()].theme);requestAnimationFrame(tick);}
if(collision(state.x,state.y)){state.scene='village';Object.assign(state,P(25,13));}
window.KaviGfx={scale2x};
startMenu();updateHUD();requestAnimationFrame(tick);
})();

