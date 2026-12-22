// Leise Hintergrundmusik im Spiel: je Region eine ruhige, kurze Melodie mit Pausen, erzeugt über Web Audio.
// Bewusst zurückhaltend: zwei Stimmen, geringe Lautstärke, keine Trommeln. Der Ton-Schalter gilt
// gemeinsam mit dem Vorspann (Schlüssel „kavi-sound“).
(() => {
'use strict';
const G=typeof window!=='undefined'?window:globalThis,I=G.KaviIntro;
if(!I)return;
const BARS=8,BEATS=4;
// mel: acht Takte mit je vier Schlägen; bass: ein Grundton je Takt.
const TUNES={
 meadow:{beat:.6,mel:['E5 G5 A5:2','G5 E5 D5:2','C5 D5 E5 G5','E5:2 R:2','A5 G5 E5:2','D5 E5 G5:2','E5 D5 C5 D5','C5:2 R:2'],bass:['C3','G2','A2','C3','F2','G2','A2','C3']},
 forest:{beat:.72,mel:['A4:2 C5 E5','D5:3 R','E5 D5 C5 A4','B4:2 R:2','A4:2 E5 G5','F5:3 R','E5 C5 D5 B4','A4:2 R:2'],bass:['A2','D3','A2','E2','F2','D3','E2','A2']},
 coast:{beat:.64,mel:['D5 G5 B5:2','A5 G5 E5:2','D5 E5 G5 A5','G5:2 R:2','B5 A5 G5:2','E5 G5 A5:2','B5 A5 G5 E5','G5:2 R:2'],bass:['G2','E2','C3','G2','E2','C3','D3','G2']},
 mountain:{beat:.8,mel:['D5:2 A5:2','G5:3 R','F5 E5 D5:2','A4:2 R:2','D5:2 F5 A5','C6:3 R','A5 G5 F5 E5','D5:2 R:2'],bass:['D3','G2','A#2','A2','D3','F2','A2','D3']},
 dusk:{beat:.74,mel:['E5:2 G5 B5','A5:3 R','G5 F#5 E5 D5','B4:2 R:2','E5:2 B5 D6','C6:3 R','B5 G5 A5 F#5','E5:2 R:2'],bass:['E2','A2','C3','B2','E2','C3','B2','E2']},
 marsh:{beat:.82,mel:['B4:2 D5 F#5','E5:3 R','D5 C#5 B4:2','F#4:2 R:2','B4:2 F#5 A5','G5:3 R','F#5 D5 E5 C#5','B4:2 R:2'],bass:['B2','E2','G2','F#2','B2','G2','F#2','B2']}};
// Ein Takt als Ereignisliste (Zeiten relativ zum Taktanfang).
function bar(theme,i){const t=TUNES[theme],ev=I.seq('mel',t.beat,0,t.mel[i],.05);ev.push({v:'bass',t:0,d:t.beat*BEATS*.95,f:I.hz(t.bass[i]),g:.05});return ev;}
const barLen=theme=>TUNES[theme].beat*BEATS;
const SOUND_KEY='kavi-sound',LEVEL=.32;
let muted=false;try{muted=localStorage.getItem(SOUND_KEY)==='off';}catch{}
let ac=null,master=null,group=null,want=null,now=null,next=0,index=0,timer=null,unlocked=false;
const api={TUNES,bar,barLen,BARS,isMuted:()=>muted,
 // theme: Stimmung der Region oder null für Stille (Startmenü).
 set(theme){want=TUNES[theme]?theme:null;sync();},
 setMuted(m){muted=!!m;try{localStorage.setItem(SOUND_KEY,muted?'off':'on');}catch{}if(master&&ac)master.gain.setTargetAtTime(muted?0:LEVEL,ac.currentTime,.05);sync();}};
G.KaviMusic=api;
const doc=G.document,AC=G.AudioContext||G.webkitAudioContext;
if(!doc?.addEventListener||!AC||!G.setInterval)return;

function note(e,at){const osc=ac.createOscillator(),amp=ac.createGain(),t=at+e.t,soft=e.v==='mel';osc.type=soft?'triangle':'sine';osc.frequency.value=e.f;
 const a=soft?.04:.12,r=Math.min(e.d*.6,soft?.35:.6);amp.gain.setValueAtTime(0,t);amp.gain.linearRampToValueAtTime(e.g,t+a);amp.gain.setValueAtTime(e.g*.8,t+Math.max(a,e.d-r));amp.gain.linearRampToValueAtTime(0,t+e.d);
 osc.connect(amp);amp.connect(group);osc.start(t);osc.stop(t+e.d+.05);}
function stopGroup(){if(!group)return;const g=group;group=null;try{g.gain.setTargetAtTime(0,ac.currentTime,.25);}catch{}setTimeout(()=>{try{g.disconnect();}catch{}},1500);}
function pump(){if(!ac||!now||!group)return;try{while(next<ac.currentTime+.6){for(const e of bar(now,index))note(e,Math.max(next,ac.currentTime+.02));next+=barLen(now);index=(index+1)%BARS;}}catch{}}
function sync(){const target=muted?null:want;
 if(!unlocked)return;
 if(!ac){if(!target)return;try{ac=new AC();master=ac.createGain();master.gain.value=LEVEL;master.connect(ac.destination);}catch{ac=null;return;}}
 if(target===now)return;
 stopGroup();now=target;
 if(!now){clearInterval(timer);timer=null;return;}
 try{ac.resume?.();group=ac.createGain();group.gain.value=1;group.connect(master);}catch{now=null;return;}
 next=ac.currentTime+.7;index=0;if(!timer)timer=setInterval(pump,200);pump();}
// Browser erlauben Ton erst nach einer Berührung oder Taste.
const unlock=()=>{unlocked=true;sync();if(ac&&ac.state==='suspended'&&!doc.hidden)try{ac.resume();}catch{}};
for(const k of['pointerup','click','keydown','touchend'])G.addEventListener(k,unlock,{passive:true});
doc.addEventListener('visibilitychange',()=>{if(!ac)return;try{doc.hidden?ac.suspend():ac.resume();}catch{}});
})();
