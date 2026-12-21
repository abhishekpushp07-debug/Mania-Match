// Offline export entry point. This file is never bundled into the game.
import {drawPal,PALETTE} from './cast.mjs';
import {getBasketSprite} from './basket.mjs';
import {STYLES} from './rewards.mjs';
import {createJuice,renderMusic} from './juice.mjs';
import {createMotion} from './carnival.mjs';
import {badge,hazard,glass,celebrate,evolution,modeIcon,horizon,lightning} from './paint.mjs';

const colours=['pink','blue','mint','orange','purple','red','gold'];
function canvas(w,h=w){
 const el=document.createElement('canvas');
 el.width=w;el.height=h;return el;
}
function base64(array){
 let s='';
 for(let i=0;i<array.length;i+=8192)s+=String.fromCharCode(...array.subarray(i,i+8192));
 return btoa(s);
}
const save=(file,el)=>window.writeAsset(file,el.toDataURL('image/png').split(',')[1]);
function picture(w,h,draw,scale=1){
 const el=canvas(w*scale,h*scale),c=el.getContext('2d');
 c.scale(scale,scale);draw(c);return el;
}
async function exportArt(){
 for(const kind of ['ball','balloon']){
  for(const mood of ['idle','happy','wow','worry','aim']){
   for(let tier=0;tier<7;tier++){
    const item={x:192,y:192,tier,kind,id:20+tier,r:118};
    await save('characters/'+kind+'-'+colours[tier]+'-'+mood+'.png',
       picture(384,384,c=>drawPal(c,item,0,mood)));
   }
  }
 }
 for(let i=0;i<STYLES.length;i++){
  const sprite=getBasketSprite(i);
  await save('baskets/'+STYLES[i].name.toLowerCase()+'.png',picture(sprite.width,sprite.height,c=>c.drawImage(sprite,0,0)));
 }
 for(const kind of ['bomb','decoy']){
  await save('items/'+kind+'.png',picture(112,128,c=>hazard(c,{kind,x:52,y:86},.2,false),3));
 }
 for(const power of ['shield','auto','double']){
  await save('items/'+power+'.png',picture(124,124,c=>badge(c,{x:62,y:58,r:31,power},.5),3));
 }
 for(const mode of ['rush','merge']){
  const b=document.createElement('button');modeIcon(b,mode);
  await save('interface/'+mode+'.png',b.firstElementChild);
 }
 for(let i=0;i<5;i++)await save('scenery/sky-overlay-'+(i+1)+'.png',picture(420,800,c=>horizon(c,.55,i+1),2));
 await save('interface/glass.png',picture(420,490,c=>{c.translate(0,-242);glass(c,0,.1)},2));
 await save('interface/evolution.png',picture(326,66,c=>{c.translate(-7,-717);evolution(c,.5)},2));
 await save('effects/auto-catch.png',picture(420,800,c=>lightning(c,{x:210,bonus:8,autoUntil:4,time:1.32},1.32,false),2));
 for(let i=1;i<=3;i++)await save('effects/win-'+i+'.png',picture(420,800,c=>celebrate(c,.55,i),2));
 for(const type of ['hit','block','shield','burst','merge','rally','catch','miss','dodge','magnet','double','auto']){
  const g={x:210,items:[],status:'playing',time:0,shield:type==='shield',shieldUntil:4,rally:0};
  const fx=createMotion();
  fx.emit({type,x:210,basketX:210,y:678,kind:type==='hit'?'bomb':'ball',tier:3,perfect:true,chain:2});
  const sheet=canvas(1600,1600),c=sheet.getContext('2d');
  for(let n=0;n<16;n++){
   g.time=n/24;
   fx.step(n?1/24:0,g,false);
   const left=(n%4)*400,top=Math.floor(n/4)*400;
   c.save();c.beginPath();c.rect(left,top,400,400);c.clip();
   c.translate(left-10,top-478);
   if(['hit','block','shield'].includes(type))fx.basket(c,g,g.time,0,false);
   fx.accents(c,false);c.restore();
  }
  await save('sheets/'+type+'.png',sheet);
 }
 return {colours,hex:PALETTE,styles:STYLES};
}
async function exportAudio(){
 const seedRandom=Math.random;
 let seed=715;
 Math.random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
 async function send(key,buffer){
  const x=buffer.getChannelData(0);
  const pcm=new Int16Array(x.length);
  for(let i=0;i<x.length;i++)pcm[i]=Math.round(Math.max(-1,Math.min(1,x[i]))*32767);
  await window.writeAsset('audio/'+key+'.wav',base64(new Uint8Array(pcm.buffer)),buffer.sampleRate);
 }
 await send('carnival-loop',await renderMusic());
 const device=window.AudioContext;
 try{
  for(const type of ['click','drop','impact','merge','catch','burst','win','magnet','boom','crack','miss','fail','undo','warn','pop','rally']){
   let rendered;
   window.AudioContext=function(){
    rendered=new OfflineAudioContext(1,44100*(type==='win'?1.2:1),44100);
    Object.defineProperty(rendered,'state',{get:()=>'running'});
    return rendered;
   };
   const juice=createJuice();
   juice.unlock();
   juice.emit({type,tier:2,speed:540,chain:2,perfect:true});
   await send(type,await rendered.startRendering());
  }
 }finally{window.AudioContext=device;Math.random=seedRandom}
}
window.exportPack=async()=>{await document.fonts.ready;const palette=await exportArt();await exportAudio();return palette};
