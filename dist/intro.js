// Vorspann im Stil eines 16-Bit-Moduls: „KAAI präsentiert“, kurze Geschichte, Titelbild mit Musik.
// Die Musik entsteht im Browser (Web Audio), es gibt keine Tondateien. Ton braucht eine Berührung,
// deshalb beginnt der Vorspann mit „Tippen zum Starten“. Das Startmenü liegt fertig darunter.
(() => {
'use strict';
const G=typeof window!=='undefined'?window:globalThis;

// ---------- Musik als Daten (ohne Audio prüfbar) ----------
const SEMI={C:0,D:2,E:4,F:5,G:7,A:9,B:11};
const hz=n=>{const m=/^([A-G])(#?)(\d)$/.exec(n);if(!m)throw new Error('Unbekannte Note '+n);return 440*2**((SEMI[m[1]]+(m[2]?1:0)+12*(+m[3]+1)-69)/12);};
// 'E5:1.5 R:.5 C5' → Ereignisse; Länge in Schlägen (ohne Angabe 1), R ist eine Pause.
function seq(v,beat,at,text,g){const out=[];let b=at;for(const tok of text.trim().split(/\s+/)){const[n,l]=tok.split(':'),len=l?+l:1;if(n!=='R')out.push({v,t:b*beat,d:len*beat,f:hz(n),g});b+=len;}out.beats=b-at;return out;}
const hit=(v,beat,b,g,d=.1)=>({v,t:b*beat,d,f:0,g});

const LOGO_LEN=3.8,LOGO_LAND=[.35,.6,.85,1.1],LOGO_CHIME=1.55;
function logoSong(){const ev=[];['G4','C5','E5','G5'].forEach((n,i)=>ev.push({v:'lead',t:LOGO_LAND[i],d:.13,f:hz(n),g:.16}));
 ['C6','E6','G6','C7'].forEach((n,i)=>ev.push({v:'bell',t:LOGO_CHIME+i*.07,d:1.7,f:hz(n),g:.2}));ev.push({v:'bass',t:LOGO_CHIME,d:1.2,f:hz('C3'),g:.25});return ev;}

const STORY_BEAT=.75,STORY_BEATS=16,STORY_LEN=STORY_BEAT*STORY_BEATS;
const STORY_BARS=[
 {pad:'A2 E3 A3 C4',arp:'A3 C4 E4 A4 E4 C4 A3 C4',mel:'E5:1.5 D5:.5 C5 A4'},
 {pad:'F2 C3 A3 C4',arp:'F3 A3 C4 F4 C4 A3 F3 A3',mel:'C5:1.5 B4:.5 A4 F4'},
 {pad:'D3 A3 D4 F4',arp:'D3 F3 A3 D4 F4 D4 A3 F3',mel:'D5:1.5 E5:.5 F5 A5'},
 {pad:'E2 B2 E3 G#3',arp:'E3 G#3 B3 E4 G#4 B4 E5 G#5',mel:'G#5:2 B5 E5:.25 G#5:.25 B5:.25 E6:.25'}];
function storySong(){const ev=[],B=STORY_BEAT;STORY_BARS.forEach((bar,i)=>{const at=i*4;
  bar.pad.split(' ').forEach(n=>ev.push({v:'pad',t:at*B,d:4*B,f:hz(n),g:.05}));
  ev.push(...seq('arp',B,at,bar.arp.split(' ').map(n=>n+':.5').join(' '),.07),...seq('soft',B,at,bar.mel,.13));});
 for(let i=0;i<12;i++)ev.push(hit('snare',B,13+i*.25,.03+i*.012,.07));ev.push(hit('kick',B,12,.5,.3));return ev;}

const TITLE_BEAT=60/138,TITLE_BEATS=32,TITLE_LEN=TITLE_BEAT*TITLE_BEATS;
const TITLE_BARS=[
 {ch:['C'],mel:'G4:.5 C5:.5 E5 G5:1.5 E5:.5'},
 {ch:['G'],mel:'D5:.5 G5:.5 B5 A5:.5 G5:.5 D5'},
 {ch:['A'],mel:'E5:.5 A5:.5 C6 B5:.5 A5:.5 E5'},
 {ch:['F'],mel:'F5 A5:.5 G5:.5 F5 E5:.5 D5:.5'},
 {ch:['C'],mel:'G4:.5 C5:.5 E5 G5:1.5 C6:.5'},
 {ch:['G'],mel:'B5 G5:.5 D5:.5 G5 B5'},
 {ch:['F','G'],mel:'A5:.5 C6:.5 A5:.5 F5:.5 B5:.5 D6:.5 B5:.5 G5:.5'},
 {ch:['C'],mel:'C6:2 G5:.5 E5:.5 C5'}];
const CHORD={C:['C','E','G'],G:['G','B','D'],A:['A','C','E'],F:['F','A','C']};
function titleSong(first){const ev=[],B=TITLE_BEAT;TITLE_BARS.forEach((bar,i)=>{const at=i*4;ev.push(...seq('lead',B,at,bar.mel,.15));
  for(let e=0;e<8;e++){const root=bar.ch[bar.ch.length===2&&e>=4?1:0],tones=CHORD[root];
   ev.push({v:'bass',t:(at+e*.5)*B,d:.42*B,f:hz(root+(e%2?3:2)),g:.3});
   ev.push({v:'arp',t:(at+e*.5)*B,d:.3*B,f:hz(tones[e%3]+4),g:.05});
   ev.push(hit('hat',B,at+e*.5,e%2?.05:.09,.04));}
  ev.push(hit('kick',B,at,.7,.16),hit('kick',B,at+2,.7,.16),hit('kick',B,at+2.5,.4,.16),hit('snare',B,at+1,.22),hit('snare',B,at+3,.22));
  if(i===7)for(let r=0;r<4;r++)ev.push(hit('snare',B,at+3+r*.25,.12+r*.04,.06));});
 if(first)ev.push({v:'crash',t:0,d:1.6,f:0,g:.28});return ev;}

const STORY_LINES=['EIN ALTER MONDZAUBER LIEGT ÜBER MONDHAIN.','ER HAT DICH IN EINEN FUCHS VERWANDELT.','FINDE DIE SECHS SIEGEL UND BRICH DEN FLUCH!'];

// ---------- Pixelschrift 5×7 ----------
const FONT={A:'01110/10001/10001/11111/10001/10001/10001',B:'11110/10001/10001/11110/10001/10001/11110',C:'01110/10001/10000/10000/10000/10001/01110',D:'11100/10010/10001/10001/10001/10010/11100',E:'11111/10000/10000/11110/10000/10000/11111',F:'11111/10000/10000/11110/10000/10000/10000',G:'01110/10001/10000/10111/10001/10001/01111',H:'10001/10001/10001/11111/10001/10001/10001',I:'01110/00100/00100/00100/00100/00100/01110',J:'00111/00010/00010/00010/00010/10010/01100',K:'10001/10010/10100/11000/10100/10010/10001',L:'10000/10000/10000/10000/10000/10000/11111',M:'10001/11011/10101/10101/10001/10001/10001',N:'10001/11001/10101/10011/10001/10001/10001',O:'01110/10001/10001/10001/10001/10001/01110',P:'11110/10001/10001/11110/10000/10000/10000',Q:'01110/10001/10001/10001/10101/10010/01101',R:'11110/10001/10001/11110/10100/10010/10001',S:'01111/10000/10000/01110/00001/00001/11110',T:'11111/00100/00100/00100/00100/00100/00100',U:'10001/10001/10001/10001/10001/10001/01110',V:'10001/10001/10001/10001/10001/01010/00100',W:'10001/10001/10001/10101/10101/11011/10001',X:'10001/10001/01010/00100/01010/10001/10001',Y:'10001/10001/01010/00100/00100/00100/00100',Z:'11111/00001/00010/00100/01000/10000/11111','Ä':'01010/00000/01110/10001/11111/10001/10001','Ö':'01010/00000/01110/10001/10001/10001/01110','Ü':'01010/00000/10001/10001/10001/10001/01110','.':'00000/00000/00000/00000/00000/00110/00110',',':'00000/00000/00000/00000/00110/00100/01000','!':'00100/00100/00100/00100/00100/00000/00100','-':'00000/00000/00000/01110/00000/00000/00000',':':'00000/00110/00110/00000/00110/00110/00000',' ':'00000/00000/00000/00000/00000/00000/00000'};
const GLYPH={};for(const k in FONT)GLYPH[k]=FONT[k].split('/');
const textWidth=(s,sc=1,gap=1)=>s.length*(5+gap)*sc-gap*sc;
function wrap(s,max){const out=[];let line='';for(const w of s.split(' ')){if(line&&(line+' '+w).length>max){out.push(line);line=w;}else line=line?line+' '+w:w;}if(line)out.push(line);return out;}

// Der Hügel verläuft hinter den Häusern (Höhe über der Grundlinie je Spalte). Davor liegt ab FRONT unter der
// Grundlinie der ebene Vordergrund. Die Häuser stehen bei HOUSE_BASE; der Fuchs (7 Pixel hoch) läuft davor auf FOX_FEET.
const hillHeight=x=>Math.round(5*Math.sin(x*.05+2)+3),FOX_H=7,HOUSE_BASE=2,FRONT=8,FOX_FEET=13;
const foxY=gy=>gy+FOX_FEET-FOX_H;
G.KaviIntro={hillHeight,foxY,HOUSE_BASE,FRONT,FOX_FEET,hz,seq,logoSong,storySong,titleSong,wrap,textWidth,GLYPH,STORY_LINES,STORY_BARS,TITLE_BARS,LOGO_LEN,STORY_LEN,TITLE_LEN,STORY_BEAT,TITLE_BEAT};

// ---------- Ab hier Browser ----------
const doc=G.document,root=doc?.getElementById?.('intro'),cv=doc?.getElementById?.('intro-canvas');
if(!root||!cv||!cv.getContext||!G.requestAnimationFrame||!root.getBoundingClientRect)return;
const vctx=cv.getContext('2d',{alpha:false}),low=doc.createElement('canvas'),c=low.getContext('2d',{alpha:false,willReadFrequently:true});
if(!vctx||!c)return;
const soundBtn=doc.getElementById('intro-sound'),skipBtn=doc.getElementById('intro-skip');
const hero=new Image();hero.src='assets/kavi.png';
const calm=G.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const SOUND_KEY='kavi-sound';let muted=false;try{muted=localStorage.getItem(SOUND_KEY)==='off';}catch{}
let W=0,H=0,unit=1,dpr=1,up=null,phase='boot',phaseAt=0,done=false;

// ----- Ton -----
let ac=null,master=null,group=null,noise=null,useAudio=false,audioCheck=0,audioAt=0,loopAt=0,loops=0;
const wall=()=>performance.now()/1000,clock=()=>useAudio?ac.currentTime:wall();
function audioStart(){const AC=G.AudioContext||G.webkitAudioContext;if(!AC)return;try{ac=new AC();ac.resume?.();master=ac.createGain();master.gain.value=muted?0:.6;
  const comp=ac.createDynamicsCompressor();master.connect(comp);comp.connect(ac.destination);
  const len=ac.sampleRate,b=ac.createBuffer(1,len,ac.sampleRate),d=b.getChannelData(0);for(let i=0;i<len;i++)d[i]=Math.random()*2-1;noise=b;
  useAudio=true;audioCheck=wall();audioAt=ac.currentTime;}catch{ac=null;useAudio=false;}}
function newGroup(){const g=ac.createGain();g.connect(master);return g;}
function dropGroup(g,fade=.12){if(!g||!ac)return;try{const t=ac.currentTime;g.gain.cancelScheduledValues(t);g.gain.setValueAtTime(g.gain.value,t);g.gain.linearRampToValueAtTime(0,t+fade);setTimeout(()=>{try{g.disconnect();}catch{}},fade*1000+200);}catch{}}
function tone(type,f,t,d,g,dest,o={}){const osc=ac.createOscillator(),amp=ac.createGain();osc.type=type;osc.frequency.setValueAtTime(f,t);if(o.detune)osc.detune.value=o.detune;
 if(o.drop)osc.frequency.exponentialRampToValueAtTime(o.drop,t+d);
 const a=o.attack??.008,r=o.release??.06;amp.gain.setValueAtTime(0,t);amp.gain.linearRampToValueAtTime(g,t+a);
 if(o.decay)amp.gain.exponentialRampToValueAtTime(.0008,t+d);else{amp.gain.setValueAtTime(g*(o.sustain??.75),t+Math.max(a,d-r));amp.gain.linearRampToValueAtTime(0,t+d);}
 let out=amp;if(o.lp){const lp=ac.createBiquadFilter();lp.type='lowpass';lp.frequency.value=o.lp;amp.connect(lp);out=lp;}
 osc.connect(amp);out.connect(dest);osc.start(t);osc.stop(t+d+.05);}
function burst(t,d,g,dest,hp){const src=ac.createBufferSource(),amp=ac.createGain(),f=ac.createBiquadFilter();src.buffer=noise;src.loop=true;f.type='highpass';f.frequency.value=hp;
 amp.gain.setValueAtTime(g,t);amp.gain.exponentialRampToValueAtTime(.0008,t+d);src.connect(f);f.connect(amp);amp.connect(dest);src.start(t);src.stop(t+d+.05);}
function play(e,at,dest){const t=Math.max(ac.currentTime+.005,at+e.t);
 switch(e.v){
  case'lead':tone('square',e.f,t,e.d,e.g,dest,{lp:3400});break;
  case'soft':tone('square',e.f,t,e.d,e.g*.7,dest,{lp:1700,attack:.03,release:.12});tone('triangle',e.f,t,e.d,e.g,dest,{attack:.03,release:.12});break;
  case'arp':tone('triangle',e.f,t,e.d,e.g*1.6,dest,{release:.04});break;
  case'bass':tone('triangle',e.f,t,e.d,e.g,dest,{release:.03});break;
  case'pad':tone('sawtooth',e.f,t,e.d,e.g,dest,{lp:850,attack:.35,release:.5,detune:-6});tone('sawtooth',e.f,t,e.d,e.g,dest,{lp:850,attack:.35,release:.5,detune:7});break;
  case'bell':tone('sine',e.f,t,e.d,e.g,dest,{decay:true,attack:.004});tone('triangle',e.f*2,t,e.d*.5,e.g*.3,dest,{decay:true,attack:.004});break;
  case'kick':tone('sine',150,t,e.d,e.g,dest,{decay:true,drop:42,attack:.002});break;
  case'snare':burst(t,e.d,e.g,dest,1700);break;
  case'hat':burst(t,e.d,e.g,dest,7000);break;
  case'crash':burst(t,e.d,e.g,dest,3800);break;}}
function schedule(events,at){if(!useAudio)return;try{for(const e of events)play(e,at,group);}catch{}}
function setMuted(m){muted=m;try{localStorage.setItem(SOUND_KEY,m?'off':'on');}catch{}if(G.KaviMusic&&G.KaviMusic.isMuted()!==m)G.KaviMusic.setMuted(m);if(master&&ac)master.gain.setTargetAtTime(m?0:.6,ac.currentTime,.03);if(soundBtn){soundBtn.textContent=m?'♪ Ton aus':'♪ Ton an';soundBtn.setAttribute('aria-pressed',String(!m));}}

// ----- Ablauf -----
function begin(){audioStart();const t=clock()+.08;phase='logo';phaseAt=t;if(useAudio){group=newGroup();schedule(logoSong(),t);schedule(storySong(),t+LOGO_LEN);schedule(titleSong(true),t+LOGO_LEN+STORY_LEN);loopAt=t+LOGO_LEN+STORY_LEN+TITLE_LEN;loops=1;}}
function toTitle(){const t=clock()+.06;if(useAudio){dropGroup(group);group=newGroup();schedule(titleSong(true),t);loopAt=t+TITLE_LEN;loops=1;}phase='title';phaseAt=t;}
function finish(){if(done)return;done=true;phase='out';root.classList.add('leaving');
 if(ac){try{master.gain.setTargetAtTime(0,ac.currentTime,.45);}catch{}setTimeout(()=>{try{ac.close();}catch{}ac=null;useAudio=false;},2200);}
 setTimeout(()=>{root.hidden=true;G.removeEventListener('keydown',onKey,true);G.removeEventListener('resize',fit);doc.removeEventListener('visibilitychange',onVis);},calm?0:520);}
function advance(){if(done)return;if(phase==='boot')begin();else if(phase==='logo'||phase==='story')toTitle();else if(phase==='title'&&clock()-phaseAt>.5)finish();}
function onKey(e){if(done||e.metaKey||e.ctrlKey||e.altKey||e.key==='Tab')return;e.stopPropagation();e.preventDefault();if(e.repeat)return;if(e.key==='Escape')finish();else if(e.key.toLowerCase()==='m')setMuted(!muted);else advance();}
function onVis(){if(!ac)return;try{doc.hidden?ac.suspend():ac.resume();}catch{}}

// ----- Zeichnen -----
const rnd=(()=>{let s=7;return()=>(s=(s*16807)%2147483647)/2147483647;})();
const stars=Array.from({length:90},()=>({x:rnd(),y:rnd()*.78,p:rnd()*6.28,b:rnd()>.82}));
const FOX=['..........##.','#........####','##......#####','.##.########.','..#########..','..########...'],LEGS=[['..#.#..#.#...','..#.#..#.#...'],['.#...#.#...#.','.#....#....#.']];
function text(s,x,y,sc,color,shadow,gap=1){x=Math.round(x);y=Math.round(y);const paint=(ox,oy,col)=>{c.fillStyle=col;let px=x+ox;for(const ch of s){const g=GLYPH[ch]||GLYPH[' '];for(let r=0;r<7;r++)for(let q=0;q<5;q++)if(g[r][q]==='1')c.fillRect(px+q*sc,y+oy+r*sc,sc,sc);px+=(5+gap)*sc;}};if(shadow)paint(sc,sc,shadow);paint(0,0,color);}
const center=(s,y,sc,color,shadow,gap=1)=>text(s,(W-textWidth(s,sc,gap))/2,y,sc,color,shadow,gap);
const ease=x=>x<0?0:x>1?1:1-(1-x)*(1-x);
const ground=()=>H-Math.round(Math.max(44,H*.24));
function sky(t,moonUp){const gy=ground(),bands=['#060915','#080d1f','#0b1329','#0f1b36','#142544','#1b3152','#24405e'];
 bands.forEach((col,i)=>{c.fillStyle=col;const y0=Math.round(gy*i/bands.length);c.fillRect(0,y0,W,Math.round(gy*(i+1)/bands.length)-y0);});
 for(const s of stars){const tw=.5+.5*Math.sin(t*(s.b?2.2:1.3)+s.p);if(tw<.25)continue;c.fillStyle=tw>.8?'#ffffff':'#9fb4d8';const x=Math.round(s.x*W),y=Math.round(s.y*gy);c.fillRect(x,y,1,1);if(s.b&&tw>.7){c.fillRect(x-1,y,3,1);c.fillRect(x,y-1,1,3);}}
 const mx=Math.round(W*.8),r=Math.round(Math.min(26,W*.12)),my=Math.round(gy+r-moonUp*(gy*.62+r));
 c.globalAlpha=.1;c.fillStyle='#cfe9ff';c.beginPath();c.arc(mx,my,r+9,0,7);c.fill();c.globalAlpha=.16;c.beginPath();c.arc(mx,my,r+4,0,7);c.fill();c.globalAlpha=1;
 c.fillStyle='#f3efc9';c.beginPath();c.arc(mx,my,r,0,7);c.fill();c.fillStyle='#d9d3a6';c.beginPath();c.arc(mx-r*.3,my-r*.2,r*.2,0,7);c.arc(mx+r*.32,my+r*.3,r*.15,0,7);c.arc(mx+r*.1,my-r*.45,r*.1,0,7);c.fill();}
function land(t){const gy=ground();
 c.fillStyle='#12233a';for(let x=0;x<W;x++){const h=14+Math.round(9*Math.sin(x*.035+1)+6*Math.sin(x*.09));c.fillRect(x,gy-h,1,h+2);}
 c.fillStyle='#0c1a26';for(let x=0;x<W;x+=9){const h=10+((x*37)%11);c.fillRect(x+3,gy-h,3,h);c.fillRect(x+2,gy-h+3,5,h-3);c.fillRect(x+1,gy-h+7,7,h-7);}
 c.fillStyle='#0b1820';for(let x=0;x<W;x++){const h=hillHeight(x);c.fillRect(x,gy-h,1,H-gy+h);}
 const base=Math.round(W*.5)-46,houses=[[0,13,12],[17,17,16],[38,12,11],[54,15,14],[74,11,10]];
 for(const[i,[hx,hw,hh]]of houses.entries()){const x=base+hx,y=gy-hh+HOUSE_BASE;c.fillStyle='#16242c';c.fillRect(x,y,hw,hh);c.fillStyle='#22343a';for(let k=0;k<Math.ceil(hw/2)+1;k++)c.fillRect(x-1+k,y-k-1,hw+2-2*k,1);
  const lit=Math.sin(t*1.7+i*2.1)>-.75;c.fillStyle=lit?'#ffd98a':'#7c6a3e';c.fillRect(x+3,y+4,2,3);if(hw>12)c.fillRect(x+hw-5,y+4,2,3);}
 c.fillStyle='#08131a';c.fillRect(0,gy+FRONT,W,H-gy);}
function fox(x,y,frame,color){const rows=FOX.concat([LEGS[frame][0]]);rows.forEach((row,r)=>{for(let q=0;q<row.length;q++)if(row[q]==='#'){c.fillStyle=(q<2&&r<3)?'#eafff3':color;c.fillRect(Math.round(x)+q,Math.round(y)+r,1,1);}});}
function drawBoot(t){c.fillStyle='#05070f';c.fillRect(0,0,W,H);const y=Math.round(H/2)-4;if((t*1.3)%1<.7){const s='TIPPEN ZUM STARTEN',w=textWidth(s),x=Math.round((W-w)/2)+5;c.fillStyle='#9ae6bd';for(let i=0;i<4;i++)c.fillRect(x-11+i,y+i,1,7-2*i);text(s,x,y,1,'#f4f6e8','#17302c');}
 center('MIT TON',y+16,1,'#5f7f78',null);}
function drawLogo(t){c.fillStyle='#05070f';c.fillRect(0,0,W,H);const sc=W>=260?5:4,word='KAAI',w=textWidth(word,sc,1),x0=Math.round((W-w)/2),y0=Math.round(H/2-7*sc/2)-8;
 const out=t>LOGO_LEN-.5?Math.max(0,(LOGO_LEN-t)/.5):1;c.globalAlpha=out;
 [...word].forEach((ch,i)=>{const p=ease((t-(LOGO_LAND[i]-.25))/.25);if(p<=0)return;const y=y0-Math.round((1-p)*(y0+8*sc)),x=x0+i*6*sc;
  for(let r=0;r<7;r++)for(let q=0;q<5;q++)if(GLYPH[ch][r][q]==='1'){const gl=t>LOGO_CHIME&&Math.abs((x+q*sc+r*sc)-(x0-30+(t-LOGO_CHIME)*260))<sc*2;c.fillStyle=gl?'#ffffff':r<3?'#c6f5d9':r<5?'#9ae6bd':'#63c79a';c.fillRect(x+q*sc,y+r*sc,sc,sc);}});
 if(t>LOGO_CHIME){c.globalAlpha=out*ease((t-LOGO_CHIME)/.5);center('PRÄSENTIERT',y0+7*sc+10,1,'#ffda8b',null,2);
  for(let i=0;i<6;i++){const a=(t-LOGO_CHIME)*1.4+i*1.05,rr=w*.62+6*Math.sin(t*3+i);if(Math.sin(t*5+i*2)>0){c.fillStyle='#ffffff';c.fillRect(Math.round(W/2+Math.cos(a)*rr),Math.round(y0+3.5*sc+Math.sin(a)*rr*.42),1,1);}}}
 c.globalAlpha=1;}
function drawStory(t){sky(t,ease(t/STORY_LEN)*(H<240?.42:.6));land(t);const gy=ground();
 if(t>4){const p=(t-4)/7,fx=Math.round(-14+p*(W+28));fox(fx,foxY(gy)-(Math.floor(t*9)%2),Math.floor(t*9)%2,'#8fe0b6');}
 const max=Math.max(12,Math.floor((W-14)/6));let y=Math.round(Math.max(27,H*.1));const fadeOut=t>STORY_LEN-.9?Math.max(0,(STORY_LEN-t)/.9):1;
 STORY_LINES.forEach((line,i)=>{const a=ease((t-i*3-.3)/.9)*fadeOut,rows=wrap(line,max);if(a>0){c.globalAlpha=a;rows.forEach((r,k)=>center(r,y+k*10,1,i===2?'#ffda8b':'#f4f6e8','#060915'));c.globalAlpha=1;}y+=rows.length*10+6;});
 if(t<.7){c.globalAlpha=1-t/.7;c.fillStyle='#05070f';c.fillRect(0,0,W,H);c.globalAlpha=1;}
 if(t>STORY_LEN-.35&&!calm){c.globalAlpha=(t-(STORY_LEN-.35))/.35;c.fillStyle='#ffffff';c.fillRect(0,0,W,H);c.globalAlpha=1;}}
function titleLayout(){const sc=W>=300?6:W>=230?5:4,ty=Math.round(H<240?H*.1:H*.16);return{sc,ty,sub:ty+7*sc+7};}
function drawTitle(t){sky(t+20,.8);land(t+20);const{sc,ty,sub}=titleLayout(),word='KAVI',w=textWidth(word,sc,1),x0=Math.round((W-w)/2);
 const sh=(t%7);if(sh<.7&&!calm){const sx=W*.15+sh*W*.5,sy=H*.08+sh*H*.2;c.fillStyle='#ffffff';for(let i=0;i<7;i++){c.globalAlpha=1-i/7;c.fillRect(Math.round(sx-i*2),Math.round(sy-i),1,1);}c.globalAlpha=1;}
 [...word].forEach((ch,i)=>{const p=ease((t-.05-i*.09)/.32);if(p<=0)return;const y=ty-Math.round((1-p)*(ty+8*sc)),x=x0+i*6*sc,cols=['#fff3c4','#ffe9a6','#ffda8b','#ffc96b','#f9b450','#ee9c3c','#d98230'];
  for(let pass=0;pass<2;pass++)for(let r=0;r<7;r++)for(let q=0;q<5;q++)if(GLYPH[ch][r][q]==='1'){if(!pass){c.fillStyle='#3a1d10';c.fillRect(x+q*sc-1,y+r*sc-1,sc+2,sc+3);}else{const gl=Math.abs((x+q*sc+r*sc)-(x0-40+((t*.9)%4)*200))<sc*1.6;c.fillStyle=gl?'#ffffff':cols[r];c.fillRect(x+q*sc,y+r*sc,sc,sc);}}});
 const s='DER FLUCH VON MONDHAIN',n=Math.max(0,Math.min(s.length,Math.floor((t-.7)*22)));if(n>0){const small=textWidth(s,1,1)>W-10,rows=small?['DER FLUCH','VON MONDHAIN']:[s];let left=n;rows.forEach((r,k)=>{const part=r.slice(0,left);left=Math.max(0,left-r.length-1);if(part)text(part,(W-textWidth(r,1,1))/2,sub+k*10,1,'#c6f5d9','#0a1420');});}
 if(t>2.2&&(t*1.3)%1<.7)center('TIPPEN ZUM SPIELEN',H-18,1,'#f4f6e8','#060915');
 if(t<.45&&!calm){c.globalAlpha=1-t/.45;c.fillStyle='#ffffff';c.fillRect(0,0,W,H);c.globalAlpha=1;}}
function heroOverlay(t){if(!hero.complete||!hero.naturalWidth)return;const p=ease((t-1.1)/.7);if(p<=0)return;const S=cv.width/W,{sub}=titleLayout(),gy=ground(),top=sub+(textWidth('DER FLUCH VON MONDHAIN')>W-10?24:14),size=Math.max(40,Math.min(H*.42,W*.5,gy+14-top)),bob=Math.sin(t*2)*1.2;
 const x=(W-size)/2-(1-p)*W*.2,y=gy+12-size+bob;vctx.globalAlpha=p;vctx.imageSmoothingEnabled=true;vctx.imageSmoothingQuality='high';
 vctx.fillStyle='rgba(4,10,16,.45)';vctx.beginPath();vctx.ellipse((x+size/2)*S,(gy+9)*S,size*.3*S,size*.05*S,0,0,7);vctx.fill();vctx.drawImage(hero,x*S,y*S,size*S,size*S);vctx.globalAlpha=1;}

function fit(){const box=root.getBoundingClientRect(),bw=Math.max(1,box.width),bh=Math.max(1,box.height);dpr=Math.min(G.devicePixelRatio||1,3);unit=Math.min(bw/200,bh/180);
 const w=Math.ceil(bw/unit),h=Math.ceil(bh/unit);if(w!==W||h!==H){W=w;H=h;low.width=W;low.height=H;up=null;}
 const pw=Math.round(bw*dpr),ph=Math.round(bh*dpr);if(cv.width!==pw||cv.height!==ph){cv.width=pw;cv.height=ph;}}
function present(){const scale2x=G.KaviGfx?.scale2x,S=cv.width/W;let ok=false;
 if(scale2x&&typeof ImageData!=='undefined'&&S>1.2){try{const src=c.getImageData(0,0,W,H);if(!up){up={i1:new ImageData(W*2,H*2),i2:new ImageData(W*4,H*4),hi:doc.createElement('canvas')};up.u1=new Uint32Array(up.i1.data.buffer);up.u2=new Uint32Array(up.i2.data.buffer);up.hx=up.hi.getContext('2d',{alpha:false});}
   const two=S>2.4,img=two?up.i2:up.i1;scale2x(new Uint32Array(src.data.buffer),W,H,up.u1);if(two)scale2x(up.u1,W*2,H*2,up.u2);
   if(up.hi.width!==img.width||up.hi.height!==img.height){up.hi.width=img.width;up.hi.height=img.height;}up.hx.putImageData(img,0,0);
   vctx.imageSmoothingEnabled=true;vctx.imageSmoothingQuality='high';vctx.drawImage(up.hi,0,0,cv.width,cv.height);ok=true;}catch{}}
 if(!ok){vctx.imageSmoothingEnabled=false;vctx.drawImage(low,0,0,cv.width,cv.height);}}
function frame(){if(root.hidden)return;G.requestAnimationFrame(frame);
 // Ton blockiert (Uhr steht trotz Berührung): ohne Musik mit der Systemuhr weiterlaufen.
 if(useAudio&&audioCheck&&wall()-audioCheck>1.5){if(ac.currentTime-audioAt<.05&&!doc.hidden){const t=clock()-phaseAt;useAudio=false;phaseAt=wall()-Math.max(0,t);}audioCheck=0;}
 let t=clock()-phaseAt;
 if(phase==='logo'&&t>=LOGO_LEN){phase='story';phaseAt+=LOGO_LEN;t-=LOGO_LEN;}
 if(phase==='story'&&t>=STORY_LEN){phase='title';phaseAt+=STORY_LEN;t-=STORY_LEN;}
 if(phase==='title'&&useAudio&&clock()>loopAt-1.2&&!done){schedule(titleSong(false),loopAt);loopAt+=TITLE_LEN;loops++;}
 t=Math.max(0,t);
 if(phase==='boot')drawBoot(wall());else if(phase==='logo')drawLogo(t);else if(phase==='story')drawStory(t);else drawTitle(t);
 present();if(phase==='title'||phase==='out')heroOverlay(phase==='out'?clock()-phaseAt:t);}

root.hidden=false;fit();setMuted(muted);
root.addEventListener('click',e=>{if(e.target?.closest?.('button'))return;advance();});
soundBtn?.addEventListener('click',()=>setMuted(!muted));skipBtn?.addEventListener('click',finish);
G.addEventListener('keydown',onKey,true);G.addEventListener('resize',fit);doc.addEventListener('visibilitychange',onVis);
G.requestAnimationFrame(frame);
})();
