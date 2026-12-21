import {STYLES,available,totalStars,newReward} from './rewards.mjs';
import {getBasketSprite} from './basket.mjs';
import { LEVELS, canStart, unlockedThrough, lesson } from './tour.mjs';
import { objective, RULES, rating } from './relay.mjs';

const node=id=>document.getElementById(id);
export const icon=name=>'<svg aria-hidden="true"><use href="#'+name+'"/></svg>';
const toggles=()=>['sound','note'].map((key,i)=>'<button class="orb '+(i?'lilac':'cyan')+'" data-pref="'+key+'" aria-label="'+(i?'Music':'Sound effects')+'">'+icon(key)+'</button>').join('');
const action=(id,word,style='lime')=>'<button data-run="'+id+'" class="action '+style+'">'+word+'</button>';
const links=items=>'<div class="links">'+items.map(([id,word])=>'<button data-run="'+id+'">'+word+'</button>').join('')+'</div>';
const stars=n=>'<div class="stars" aria-label="'+n+' out of 3 stars">'+[1,2,3].map(i=>'<svg class="'+(n<i?'off':'')+'"><use href="#star"/></svg>').join('')+'</div>';
const key='pop-rally:v5';
const fresh=()=>Array.from({length:LEVELS},()=>({score:0,stars:0}));
const name=m=>m==='merge'?'Merge':'Rush';

function read(){
 const data={skin:0,merge:fresh(),rush:fresh(),sound:true,note:false};
 try{
  const before=[key,'pop-rally:v4','pop-rally:v3','pop-rally:v2'].map(k=>{
   try{return JSON.parse(localStorage.getItem(k))}catch{return null}
  }).find(v=>v&&(Array.isArray(v.rush)||Array.isArray(v.merge)));
  if(!before)return data;
  data.note=before.note===true;data.sound=before.sound!==false;
  for(const m of ['merge','rush'])data[m].forEach((record,index)=>{
   const old=before[m]?.[index];
   if(old&&[0,1,2,3].includes(old.stars)&&Number.isSafeInteger(old.score)&&old.score>=0) Object.assign(record,{stars:old.stars,score:old.score});
  });
  if(available(before.skin,totalStars(data)))data.skin=before.skin;
 }catch{/* In a private session records last until the game closes. */}
 return data;
}

export function menus(fx,choose,resume,home,chooseSkin){
 const save=read(),sheet=node('sheet'),content=node('content');
 const persist=()=>{try{localStorage.setItem(key,JSON.stringify(save));}catch{/* Storage may be disabled. */}};
 const upcoming=m=>unlockedThrough(save[m]);
 let tab='rush',playing=null,stage=1,panel,finished=null,firstWin=false,reward=-1,recordBeaten=false;
 function sync(){
  for(const b of document.querySelectorAll('[data-pref]'))b.setAttribute('aria-pressed',save[b.dataset.pref]);
  const total=totalStars(save),up=STYLES.find(s=>s.stars>total);
  node('total').textContent=total;
  const collection=node('collection');
  preview(collection.querySelector('canvas'),save.skin);
  collection.querySelector('small').textContent=up?(up.stars-total)+' ★ to '+up.name:'All unlocked';
  node('medals').setAttribute('aria-label',total+' stars. View levels');
  for(const m of ['merge','rush'])node(m).querySelector('small').textContent='Level '+upcoming(m)+' / '+LEVELS;
 }
 function preview(canvas,index){
  const ctx=canvas.getContext('2d');
  ctx.clearRect(0,0,canvas.width,canvas.height);
  ctx.drawImage(getBasketSprite(index),0,0,canvas.width,canvas.height);
 }
 function wardrobe(){
  const total=totalStars(save);
  const skins=STYLES.map(({name,stars},index)=>{
   const lock=!available(index,total);
   return '<button class="skin" data-skin="'+index+'" aria-pressed="'+(index===save.skin)+'" '+(lock?'disabled':'')+'>'+
     '<canvas width="342" height="228"></canvas>'+name+'<small>'+
     (lock?icon('lock')+stars+' ★':index===save.skin?icon('check')+'Equipped':'Use')+'</small></button>';
  }).join('');
  show('wardrobe','Baskets','<p>Earn stars in either game to unlock Rush baskets.</p><div class="closet">'+skins+'</div>'+
     '<div class="bank">'+icon('star')+total+' stars</div>'+action('close','Done'));
  content.querySelectorAll('.skin canvas').forEach(preview);
 }
 function close(){
  if(sheet.open)sheet.close();
  panel=null;
 }
 function show(type,heading,html){
  panel=type;sheet.dataset.panel=type;node('heading').textContent=heading;content.innerHTML=html;
  node('closePanel').hidden=type==='result';
  sync();if(!sheet.open)sheet.showModal();
  (content.querySelector('.action')||node('closePanel')).focus({preventScroll:true});
 }
 function guide(tab='rush'){
  const info=tab==='rush'?
    '<p><b>Follow the yellow arrow.</b> Slide to the gold landing ring. Each missed ball or balloon costs a heart. Lose all five and the run ends.</p>'+
    '<p class="rule"><i class="danger">×</i>Dodge bombs and decoys. A bomb breaks an unprotected basket and costs one heart.</p>'+
    '<p class="rule"><i class="bolt">'+icon('lightning')+'</i>Lightning gives 4 seconds of auto-catch, a shield and up to 30 bonus balloons.</p>'+
    '<p class="rule"><i class="shield">'+icon('check')+'</i>Shields last 4 seconds. One hit breaks the shield and ends auto-catch. A gold ×2 doubles points for 8 seconds.</p>'+
    '<p>Four perfect catches earn a magnet. Keep your hearts to get ×2, ×3 and ×4 points after 5, 10 and 15 manual catches.</p>':
    '<p><b>Pick a ball or a balloon.</b> Drag sideways, then release. Two of the same colour merge on contact. A bright green tick predicts a match. The bottom row shows colour upgrades.</p>'+
    '<p>Reach the target before you run out of drops. Keep the pile below the dotted line. Undo takes back your last shot.</p>'+
    '<p>From level 13, three merges on a single drop earn an extra drop, up to twice per round. For Double drops, make at least two merges with the same drop.</p>';
  show('help','How to play',tabs(tab,'help')+info+action('close','Got it'));
 }
 function tabs(selected,kind){
   return '<div class="tabs">'+['rush','merge'].map(m=>'<button data-'+kind+'="'+m+'" aria-pressed="'+(selected===m)+'" class="'+(selected===m?'on':'')+'">'+name(m)+'</button>').join('')+'</div>';
 }
 function map(m){
  tab=m;
  const current=upcoming(m), records=save[m];
  const complete=records.every(v=>v.stars>0);
  const collected=records.reduce((n,r)=>n+r.stars,0);
  const buttons=records.map((r,i)=>{
    const level=i+1,locked=level>current;
    const state=locked?'locked':r.stars?'cleared':'current';
    const detail=locked?'locked':r.stars?r.stars+' stars':'ready to play';
    return '<button aria-label="'+name(m)+' level '+level+', '+detail+'" data-stage="'+level+'" class="stop '+state+'" '+
      (locked?'disabled':level===current?'aria-current="step"':'')+'><span>'+level+'</span>'+
      (locked?icon('lock'):r.stars?stars(r.stars):'<i class="playMark"></i>')+'</button>';
  }).join('');
  const cleared=records.filter(r=>r.stars>0).length;
  const caption=complete?'All 100 won!': 'Win level '+current+' to '+(current===LEVELS?'finish':'unlock '+(current+1));
  const progress='<div class="mileage"><strong>'+cleared+' / '+LEVELS+' won</strong><span>'+icon('star')+collected+' / '+(LEVELS*3)+'</span></div>';
  const track='<div class="routeTrack"><i style="width:'+cleared+'%"></i></div>';
  const road='<div class="road" tabindex="0" role="group" aria-label="'+name(m)+' levels 1 to 100">'+buttons+'</div>';
  show('map','Levels',tabs(tab,'tab')+progress+track+road+'<div class="unlockTip">'+caption+'</div>'+
   action('play',(complete?'Replay':'Play')+' level '+current,tab==='rush'?'mango':'lime'));
  const scroll=content.querySelector('.road');
  // Open on five whole rows, centred on the next playable level.
  const rowStart=Math.max(0,Math.floor((current-1)/5)-2)*5;
  scroll.scrollTop=scroll.children[rowStart].offsetTop-scroll.firstElementChild.offsetTop;
 }
 function begin(m,n){
  if(!['rush','merge'].includes(m)||!canStart(save[m],n))return;
  finished=null;playing=tab=m;stage=n;close();choose(m,n);
 }
 function pause(){
  if(!playing)return;
  const merge=playing==='merge';
  const objectiveTip=RULES[stage-1][0]===0?'Make two merges in one drop.':'Release over the same colour.';
  const tip=merge?objectiveTip+' Use at most '+Math.floor(RULES[stage-1][2]*.72)+' drops for three stars.':lesson(stage)+'. Keep all five hearts for three stars.';
  show('pause','Time out','<p><b>'+name(playing)+' · Level '+stage+'</b></p><p>'+tip+'</p><div class="toggles">'+toggles()+'</div>'+action('resume','Resume')+links([['retry','Restart'],['map','Levels'],['home','Home']]));
 }
 function dismiss(){
  if(panel==='result')return;
  if(panel==='wardrobe'&&finished){finish(finished);return;}
  if(panel==='map'&&playing){if(finished)finish(finished);else pause();return;}
  close();if(playing)resume();
 }
 function record(g){
  const count=rating(g),best=save[playing][stage-1];
  const previous=totalStars(save);
  firstWin=count>0&&best.stars===0;
  recordBeaten=best.score>0&&g.score>best.score;
  reward=newReward(previous,previous+Math.max(0,count-best.stars));
  best.score=Math.max(best.score,g.score);best.stars=Math.max(best.stars,count);
  persist();sync();
 }
 function finish(g){
  finished=g;
  const won=g.status==='won',count=rating(g),best=save[playing][stage-1];
  const reason=playing==='rush'?g.caught+' of '+g.goal+' caught':(g.pit.lost?'Over the line! ': '')+objective(g.minimum)+' '+g.progress+' / '+g.goal;
  const next=won&&stage<LEVELS;
  const caption=won?(stage===LEVELS?'Champion!':'Level clear!'):'Try again';
  const bonus=playing==='merge'?'Best chain ×'+g.bestChain:'Best rally '+g.bestRally+' · '+g.centres+' perfect';
  const gift=reward<0?'':'<button class="gift" data-run="wardrobe"><canvas width="228" height="152"></canvas><strong>'+STYLES[reward].name+' unlocked!</strong>View baskets ›</button>';
  const tip=won?'':playing==='merge'?(g.pit.lost?'Build from the lower side of the jar.':'Look for the green tick before you drop.'):
   (g.items.length&&g.dodged===0&&stage>=4?'Move off the red lane as soon as you catch.':'Aim at the gold ring, even when a balloon sways.');
  const unlock=firstWin&&next?'<div class="unlocked">'+icon('openLock')+'Level '+(stage+1)+' unlocked!</div>':'';
  show('result',caption,stars(count)+'<p><b>'+name(playing)+' · Level '+stage+'</b></p><p>'+reason+'<br>'+bonus+'</p><p class="points">'+g.score+' pts</p><p>'+(recordBeaten?'New best!':'Best '+best.score)+'</p>'+unlock+gift+(tip?'<p>'+tip+'</p>':'')+action(next?'next':'retry',next?'Next level':'Play again')+links([...(next?[['retry','Replay']]:[]),['map','Levels'],['home','Home']]));
  if(reward>=0)preview(content.querySelector('.gift canvas'),reward);
 }
 node('menu').querySelector('.toggles').innerHTML=toggles();
 node('closePanel').onclick=dismiss;
 sheet.addEventListener('cancel',e=>{e.preventDefault();dismiss();});
 document.addEventListener('click',e=>{
  const b=e.target.closest('button');
  if(!b||b.disabled)return;
  const {pref,run,stage:requested,tab:mode}=b.dataset;
  if(pref){
   save[pref]=!save[pref];sync();persist();
   fx.setSound(save.sound);fx.setMusic(save.note);
  }
  if(save.sound||save.note)fx.unlock();
  fx.emit({type:'click'});
  if(b.dataset.skin!=null){
   const i=Number(b.dataset.skin);
   if(panel==='wardrobe'&&available(i,totalStars(save))){
    save.skin=i;persist();wardrobe();chooseSkin(i);
    const selected=content.querySelector('[data-skin="'+i+'"]');
    selected.focus({preventScroll:true});
   }
  }
  else if(b.id==='collection'||run==='wardrobe')wardrobe();
  else if(requested)begin(tab,Number(requested));
  else if(b.dataset.help)guide(b.dataset.help);
  else if(run==='play')begin(tab,upcoming(tab));
  else if(mode)map(mode);
  else if(b.id==='merge'||b.id==='rush')begin(b.id,upcoming(b.id));
  else if(b.id==='map'||b.id==='medals'||run==='map')map(tab);
  else if(b.id==='guide')guide();
  else if(run==='resume'||run==='close')dismiss();
  else if(run==='retry'||(run==='next'&&finished?.status==='won'))begin(playing,stage+Number(run==='next'));
  else if(run==='home'){close();finished=null;playing=null;tab='rush';home();}
 });
 fx.setSound(save.sound);fx.setMusic(save.note);sync();
 return {pause,record,finish,skin:()=>save.skin,map:()=>map(playing||tab),active:()=>sheet.open,unlock:()=>{if(save.sound||save.note)fx.unlock();}};
}
