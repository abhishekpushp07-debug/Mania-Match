import {createMerge,launch,stepMerge,undo,objective,rating} from './relay.mjs';
import {worldIndex,lesson,WORLDS} from './tour.mjs';
import {createRush,stepRush,AUTO_SECONDS,SHIELD_SECONDS,HEARTS} from './rush.mjs';
import {multiplier} from './rewards.mjs';
import {createMotion} from './carnival.mjs';
import {createJuice} from './juice.mjs';
import {celebrate,clamp,mergeField,modeIcon,rushField,sky} from './paint.mjs';
import {menus,icon} from './menus.mjs';

const $=id=>document.getElementById(id), field=$('field'), c=field.getContext('2d');
const motion=matchMedia('(prefers-reduced-motion: reduce)');
const animation=createMotion(),fx=createJuice(),held=new Set(),pulses=new Map();
const aim={which:0,x:50,drag:false};
const ui=menus(fx,select,resume,home,i=>modeIcon($('rush'),'rush',i));
const floaters=[];
let game,mode='home',phase='home',finger=null,clock=0,last=0,kick=0,shake=0;
let endTime=0,request=false,queue=null,muteHint=false;
modeIcon($('merge'),'merge');modeIcon($('rush'),'rush',ui.skin());
c.scale(2,2);

function schedule(){
 if(!request&&!document.hidden&&!ui.active()){request=true;requestAnimationFrame(frame);}
}
function clearInput(){
 held.clear();
 if(finger&&field.hasPointerCapture(finger.id))field.releasePointerCapture(finger.id);
 finger=null;aim.drag=false;queue=null;
}
function reset(){
 clearInput();pulses.clear();floaters.length=0;kick=shake=0;
 animation.reset();fx.reset();fx.pause(false);muteHint=false;last=performance.now();
}
function home(){
 reset();phase=mode='home';game=null;
 $('menu').hidden=false;$('hud').hidden=true;
 field.dataset.state='home';document.body.className='home';document.body.style.removeProperty('--sky-tint');
 schedule();
}
function select(m,level) {
 reset();mode=m;
 const merge=m==='merge';
 game=merge?createMerge(level,level*941+17):createRush(level,(Math.random()*2**32)>>>0);
 if(!merge)game.skin=ui.skin();
 $('resource').replaceChildren();
 document.body.style.setProperty('--view',String([47,54,32,66,44,50,70,56,40,50][(level-1)%10])+'%');
 document.body.dataset.sky=String((level-1)%5);
 aim.x=merge&&level===1?50:210;aim.which=0;
 phase=merge?'playing':'ready';
 $('menu').hidden=true;$('hud').hidden=false;document.body.className=m;
 $('evolve').hidden=!merge;$('boost').hidden=merge;$('guard').hidden=true;
 document.body.style.setProperty('--sky-tint',WORLDS[worldIndex(level)][2]+'55');
 $('level').innerHTML=icon('route')+'Lv. '+level;
 $('level').setAttribute('aria-label','Level '+level+'. Choose level');
 field.setAttribute('aria-label',merge?'Drag a ball or balloon and release. Left and right aim, up switches, Space drops.':'Touch or press an arrow key to catch. Slide the basket under falling colours.');
 field.focus({preventScroll:true});updateHud();schedule();
}
function announce(text){$('announce').textContent=text;}
function updateHud(){
 if(!game)return;
 const merge=mode==='merge',done=merge?game.progress:game.caught;
 field.dataset.state=phase;field.dataset.mode=mode;
 $('score').querySelector('strong').textContent=game.score.toLocaleString('en-US');
 $('progress').style.width=(100*done/game.goal)+'%';
 $('task').textContent=(merge?objective(game.minimum):'Caught')+'  '+done+' / '+game.goal;
 const left=game.budget-game.moves;
 const resource=$('resource');
 if(merge){
  resource.textContent=left+(left===1?' drop':' drops');
  resource.removeAttribute('aria-label');
 }else{
  if(resource.childElementCount!==HEARTS)resource.innerHTML=icon('heart').repeat(HEARTS);
  for(let i=0;i<HEARTS;i++)resource.children[i].classList.toggle('lost',i>=game.lives);
  resource.setAttribute('aria-label',game.lives+(game.lives===1?' life':' lives'));
 }
 $('back').disabled=!merge||!game.previous||!game.remainingUndos||phase!=='playing';
 $('back').querySelector('small').textContent=game.remainingUndos??0;
 $('hint').hidden=merge?(game.moves>0||aim.drag||muteHint):(phase!=='ready');
 const tip=game.minimum===0?'Merge twice on the same drop':game.level>12?'Triple merges earn an extra drop':'Release over the same colour';
 const title='Slide to catch';
 $('hint').innerHTML=merge?'Pick one and drag<small>'+tip+'</small>':game.time>0?'Drag to resume':title+'<small>'+(game.level===1?'Gold ring to aim · Green when lined up':lesson(game.level))+'</small>';
 const rally=$('rally');
 rally.hidden=merge||phase==='ending';
 if(!merge){
  const factor=multiplier(game.rally);
  rally.dataset.mult=factor;
  rally.querySelector('strong').textContent='×'+factor;
  rally.querySelector('span').textContent='Rally '+game.rally;
  rally.style.setProperty('--fill',factor===4?1:game.rally%5/5);
  updateBoost();
 }
}
function updateBoost(){
 const bar=$('boost'),n=game.streak%4;
 const shield=Math.max(0,game.shieldUntil-game.time);
 const state=game.auto?'auto':game.shield?'shield':game.double?'double':game.magnet?'magnet':'charge';
 const seconds=value=>Math.ceil(value*10)/10;
 const info=game.auto?['Auto catch + shield  ·  '+seconds(game.auto).toFixed(1)+'s   ·   +'+game.bonus,game.auto/AUTO_SECONDS]:
   game.shield?['Shield  ·  '+seconds(shield).toFixed(1)+'s',shield/SHIELD_SECONDS]:
   game.double?['×2 points   ·   '+seconds(game.double).toFixed(1)+'s',game.double/8]:
   game.magnet?['Magnet   ·   '+seconds(game.magnet).toFixed(1)+'s',game.magnet/3.2]:
   ['Perfect  '+n+' / 4   ·   Magnet',n/4];
 if(bar.textContent!==info[0]){
   bar.textContent=info[0];bar.dataset.state=state;
   bar.style.setProperty('--charge',info[1]);
 }
 if($('guard').hidden===game.shield)$('guard').hidden=!game.shield;
}
function pause(map=false){
 if(!game||phase==='ending'||ui.active())return;
 clearInput();updateHud();
 if(map)ui.map();else ui.pause();
}
function resume(){
 if(mode==='rush'&&phase==='playing'){phase='ready';aim.x=game.x;}
 last=performance.now();field.focus({preventScroll:true});updateHud();schedule();
}
$('pauseGame').onclick=()=>pause();
$('level').onclick=()=>pause(true);
function rollBack(){
 if(mode!=='merge'||phase!=='playing'||!undo(game))return;
 reset();fx.emit({type:'undo',x:210,y:552});announce('Last drop undone');
 updateHud();schedule();
}
$('back').onclick=rollBack;
$('sheet').addEventListener('close',schedule);
function startRush(){
 if(phase==='ready'){phase='playing';last=performance.now();updateHud();schedule();}
}
function toss(x,index) {
 if(phase!=='playing'||game.moves>=game.budget)return;
 if(game.time<game.nextDrop){
   if(!queue)queue={x,index};
   return;
 }
 const b=launch(game,x,index);
 if(!b)return;
 fx.emit({type:'drop',x:b.x,y:b.y,tier:b.tier});
 aim.x=b.x;queue=null;
 updateHud();
}
function position(e){
 const box=field.getBoundingClientRect();
 return {x:clamp((e.clientX-box.left)*420/box.width,0,420),y:(e.clientY-box.top)*800/box.height};
}
field.onpointerdown=e=>{
 if(!game||ui.active()||e.button!==0||finger||phase==='ending'||queue)return;
 e.preventDefault();ui.unlock();field.focus({preventScroll:true});
 const {x,y}=position(e);
 field.setPointerCapture(e.pointerId);finger={id:e.pointerId,x,y,pick:y<254};
 if(mode==='rush'){aim.x=x;startRush();return;}
 if(finger.pick)aim.which=Number(x>210);
 aim.x=x;aim.drag=true;updateHud();
};
field.onpointermove=e=>{if(finger?.id===e.pointerId)aim.x=position(e).x;};
field.onpointerup=e=>{
 if(finger?.id!==e.pointerId)return;
 const {x,y}=position(e),pick=finger.pick&&Math.hypot(x-finger.x,y-finger.y)<10;
 aim.x=x;aim.drag=false;finger=null;
 if(mode==='merge'){
   if(!pick)toss(x,aim.which);
   else{muteHint=true;fx.emit({type:'click'});}
   updateHud();
 }
};
field.onlostpointercapture=field.onpointercancel=e=>{
 if(finger?.id!==e.pointerId)return;
 finger=null;aim.drag=false;updateHud();
};
window.addEventListener('keydown',e=>{
 if(ui.active()||e.ctrlKey||e.metaKey||e.altKey)return;
 if(!game){if(e.key==='Enter'&&e.target.tagName!=='BUTTON')$('rush').click();return;}
 if(phase==='ending')return;
 const key=e.key;
 if(['Escape','p','P'].includes(key)){e.preventDefault();pause();return;}
 if(key==='u'&&!e.repeat){rollBack();return;}
 if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown',' ','Enter'].includes(key))return;
 if((key===' '||key==='Enter')&&e.target.tagName==='BUTTON')return;
 e.preventDefault();ui.unlock();held.add(key);
 if(mode==='rush'){startRush();return;}
 if(e.repeat)return;
 if(key==='ArrowUp'||key==='ArrowDown')aim.which=1-aim.which;
 if(key===' '||key==='Enter')toss(aim.x,aim.which);
 muteHint=true;updateHud();
});
window.addEventListener('keyup',e=>held.delete(e.key));
window.addEventListener('blur',()=>pause());
document.addEventListener('visibilitychange',()=>{
 fx.pause(document.hidden);
 if(document.hidden)pause();
 else{last=performance.now();schedule();}
});
window.addEventListener('pagehide',()=>{pause();fx.pause(true);});
window.addEventListener('pageshow',()=>{last=performance.now();fx.pause(document.hidden);schedule();});
motion.addEventListener('change',schedule);
function feedback(events){
 if(!events.length)return;
 const hits=events.filter(e=>['catch','miss','hit','block','merge','burst'].includes(e.type));
 const cue=events.find(e=>['auto','shield','double','block','hit'].includes(e.type));
 for(const e of events){
  if(e.type==='won'||e.type==='lost')continue;
  if(e.type==='rally'&&!motion.matches){
    $('rally').animate([{transform:'scale(1)'},{transform:'scale(1.22) rotate(-5deg)'},{transform:'scale(1)'}],{duration:440});
  }
  animation.emit(e);
  if(e.type==='bonus'){
    kick=.55;
    $('score').querySelector('strong').textContent=game.score.toLocaleString('en-US');
    fx.emit({...e,type:'pop'});continue;
  }
  const sound={hit:e.kind==='bomb'?'boom':'miss',auto:'burst',shield:'magnet',double:'burst',block:'crack'};
  if(e.type!=='dodge')fx.emit(sound[e.type]?{...e,type:sound[e.type],speed:480}:e);
  if(e.type==='impact'&&e.speed>204)pulses.set(e.id,{age:0});
  if(e.type==='merge'||e.type==='burst'){
    if(e.outputId)pulses.set(e.outputId,{born:true,age:0});
    shake=Math.min(.85,.19+.11*e.chain+.065*e.tier);
  }
  if(e.type==='catch')kick=1;
  if(e.type==='block'){shake=.56;kick=.9;}
  if(e.type==='miss'||e.type==='hit')shake=e.kind==='bomb'?1.18:.56;
 }
 if(!hits.length)return;
 const e=hits.at(-1),points=hits.reduce((sum,h)=>sum+(h.points||0),0);
 let tag=e.type==='catch'?(e.automatic?'':events.some(a=>a.type==='magnet')?'Magnet!':e.same?'Colour bonus!':e.perfect?'Perfect!':''):
  e.type==='miss'?'Miss!':e.type==='burst'?'Gold burst!':e.chain>1?'Chain ×'+e.chain:'Merge!';
 const levelUp=events.find(a=>a.type==='rally');
 if(levelUp)tag='Rally ×'+levelUp.factor+'!';
 if(cue)tag={auto:'Auto catch!',shield:'Shield!',double:'Double!',block:'Shield broke!',hit:cue.kind==='bomb'?'Bomb! −1':'Decoy! −1'}[cue.type];
 if(events.some(a=>a.extraDrop))tag='Extra drop!';
 const text=tag+(points?' +'+points:'');
 // Keep the next catch and its arrow clear of the previous reward.
 const next=mode==='rush'&&game.items.find(item=>!item.danger);
 const hazard=mode==='rush'&&game.items[0]?.danger?game.items[0]:null;
 const avoid=hazard||next;
 const x=avoid?(avoid.landing<210?316:104):clamp(e.x,96,324);
 const impact=cue?.type==='hit'||cue?.type==='block';
 // Prioritise the damage cue over the previous catch while the pieces fly.
 if(impact||hazard)floaters.length=0;
 const y=impact||hazard?555:next?609:Math.max(323,e.y-66);
 for(const older of floaters){
   if(Math.abs(older.x-x)<176&&Math.abs(older.y-y)<36)older.y=y-36;
 }
 floaters.push({text,x,y,age:0,hot:!!levelUp||e.chain>1||e.perfect||cue?.type==='auto'});
 announce(text);updateHud();
 if(!motion.matches&&['hit','miss'].includes(e.type)){
  const heart=$('resource').querySelectorAll('svg')[game.lives];
  heart?.animate([{transform:'scale(1.12)',opacity:1,filter:'none'},
     {transform:'translateY(-6px) scale(1.5) rotate(18deg)',opacity:1,filter:'none',offset:.28},
     {transform:'scale(.45)',opacity:.25},{transform:'scale(1)',opacity:.3}],{duration:430});
 }
 if(points&&!motion.matches)$('score').querySelector('strong').animate(
  [{transform:'scale(1)'},{transform:'scale(1.21)',color:'#fff57c'},{transform:'scale(1)'}],
  {duration:260,easing:'ease-out'}
 );
}
function simulate(dt){
 const dir=Number(held.has('ArrowRight'))-Number(held.has('ArrowLeft'));
 if(dir){aim.x=clamp(aim.x+dir*dt*(mode==='rush'?530:303),30,390);}
 if(mode==='merge'&&queue&&game.time>=game.nextDrop)toss(queue.x,queue.index);
 feedback(mode==='merge'?stepMerge(game,dt):stepRush(game,dt,aim.x));
 if(mode==='rush'){
  updateBoost();
  const hazard=game.items[0];
  if(hazard?.danger&&!hazard.warned&&hazard.arrival-game.time<.77){
   hazard.warned=true;fx.emit({type:'warn'});
  }
 }
 if(game.status!=='playing'){
  phase='ending';endTime=0;clearInput();updateHud();ui.record(game);
  fx.emit({type:game.status==='won'?'win':'fail',x:210,y:339,tier:6});
 }
}
function drawText(dt,still) {
 c.save();c.textAlign='center';c.textBaseline='middle';c.lineJoin='round';c.lineWidth=5;
 for(const f of floaters){
  f.age+=dt;
  const y=f.y-(still?0:f.age*61);
  c.globalAlpha=clamp((.89-f.age)*4,0,1);
  c.font='700 '+(f.hot?24:21)+'px Fredoka,sans-serif';
  c.fillStyle=f.hot?'#fff374':'#fff';c.strokeStyle='#50215e';
  c.strokeText(f.text,f.x,y,190);c.fillText(f.text,f.x,y,190);
 }
 c.restore();while(floaters[0]?.age>.9)floaters.shift();
}
function frame(now){
 request=false;
 if(document.hidden||ui.active())return;
 const still=motion.matches,live=phase==='playing'||phase==='ending';
 if(!live&&!still&&now-last<33){schedule();return;}
 const dt=clamp((now-last)/1000,0,.08);last=now;
 if(!still)clock+=dt;
 if(phase==='playing')simulate(dt);
 c.clearRect(0,0,420,800);c.save();
 shake=Math.max(0,shake-dt*3);kick=Math.max(0,kick-dt*4);
 if(!still&&shake)c.translate(Math.sin(clock*92)*5*shake,Math.cos(clock*130)*4*shake);
 for(const [id,p]of pulses){p.age+=dt;if(p.age>.54)pulses.delete(id);}
 animation.step(live?dt:0,game,still);
 sky(c,clock,!game,game?.level);
 if(mode==='merge')mergeField(c,game,clock,aim,pulses,still);
 if(mode==='rush')rushField(c,game,clock,kick,still,animation);
 animation.accents(c,still);
 if(!still&&phase==='ending'&&game.status==='won')celebrate(c,endTime,rating(game));
 c.restore();fx.draw(c,dt,still);drawText(dt,still);
 if(phase==='ending'){
  endTime+=dt;
  if(endTime>(still?.56:game.status==='won'?1.65:.88)){ui.finish(game);return;}
 }
 if(!still||live)schedule();
}
home();
