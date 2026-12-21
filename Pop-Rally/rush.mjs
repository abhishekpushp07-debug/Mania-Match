import {multiplier} from './rewards.mjs';
import { LEVELS, clampLevel, worldIndex } from './tour.mjs';

// Flight times, power durations and countdowns use the same active-play clock.
export const RUSH_WIDTH = 420, RUSH_HEIGHT = 800, RUSH_MOUTH = 678;
export const RUSH_HALF_WIDTH = 55, RUSH_LEVELS = LEVELS, HEARTS = 5;
export const SHIELD_SECONDS = 4, AUTO_SECONDS = SHIELD_SECONDS, BONUS_COUNT = 30;
const BASKET_SPEED = 1280;
const PERFECT_RADIUS = 22, MAGNET_REACH = 40;
const EPSILON = 1e-9, TAU = 2 * Math.PI;
const TIER_LIMITS = [0.27, 0.48, 0.66, 0.80, 0.90, 0.97, 1];
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

export function rushRules(level) {
  const world = worldIndex(level);
  const cup = level % 10 === 0;
  const rank = (level - 1) / (LEVELS - 1);
  // Leave a little room to learn the next mechanic after each cup.
  const goal = 25 + Math.floor((level-1)*.32) + (cup ? 5 : 0);
  const tempo = .80 - .235 * rank - (cup ? .035 : 0);
  const hazardGap = level < 4 ? Infinity : Math.max(4, 10 - Math.floor(world*.6) - Number(cup));
  return {world, cup, goal, tempo, hazardGap, rank};
}

function planRound(level, seed, rules) {
  const { rank, cup, tempo, hazardGap, world, goal } = rules;
  const count = goal + HEARTS - 1; // enough real targets even after four misses
  const items = [];
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  const range = (min, max) => min + random() * (max - min);
  function add(kind, tier, start, arrival, startX, startY, landing, gravity, extra={}) {
    const r = kind === 'ball' ? Math.floor(range(23, 26)) : Math.floor(range(27, 31));
    const flight = arrival - start;
    const item = {
      id: items.length+1, x:startX, y:startY, r, kind, tier, angle:0,
      start, arrival, startX, startY, landing, gravity, flight,
      verticalSpeed:(RUSH_MOUTH-startY)/flight-gravity*flight/2,
      phase:range(0,TAU), spin:(landing<startX?-1:1)*range(2.9,5.5), sway:range(23,37),
      ...extra,
    };
    items.push(item);
    return item;
  }
  // Keep the first catch centred. Later openings alternate sides and widths.
  const side=x=>level%2===0 ? RUSH_WIDTH-x : x;
  // A repeatable opening lets players learn a route on retry. Subsequent
  // flights still vary with the seed. Keep the first lesson unchanged.
  const shift=level===1?0:((level*13)%58)-23;
  const sweep=level===1?0:((level*29)%76)-35;
  const swing=level===1?0:((level*37)%91)-46;
  add('ball',0,0,1.16,side(222),378,210,620);
  add('balloon',0,0,1.92,side(110),219,side(94+shift),0);
  add('ball',1,0,2.67,side(348),222,side(287+sweep),340);
  let previous = add('balloon',2,.41,3.42,side(118),42,side(157+swing),0);
  let lastKind='ball', hazards=0;
  const bolt = level===1 ? 6 : 7 + level%4;
  const doubleAt = 12 - Math.floor(rank*5);
  for(let index=4;index<count;index++){
    const before = previous.landing;
    let time = previous.arrival;
    // Danger has a separate crossing. A safe target never shares a deadline
    // with a hazard. Moving straight to the next ring always evades it.
    const danger = level>=4 && (index-5)%hazardGap===0 && index<goal;
    if(danger){
      const decoy=level>=21 && hazards++%2===1;
      const arrival=time+.64-.09*rank;
      const drift=decoy?range(-95,95):range(-35,35);
      add(decoy?'decoy':'bomb',decoy?4:5,arrival-1.68,arrival,
          clamp(before+drift,42,378),50,before,decoy?0:340,{danger:true,r:25});
      time=arrival;
    }
    const beat=(index+level)%doubleAt;
    const quick=!danger && index>=6 && (beat===0 || (world>=5 && beat===1));
    const rhythm=world>=6 ? .044*Math.cos(index*1.45) : 0;
    const gap=danger ? .61 : quick ? .435-.085*rank :
      tempo + range(-.032,.032) + rhythm - .034*index/count;
    const left=before-60, right=360-before;
    const limit=Math.min(Math.max(left,right), (gap-.18)*960,
                          quick?105:170+rank*48);
    const distance=range(danger?105:quick?44:world>=7?95:64,limit);
    const goRight=left<distance || (right>=distance && random()<.5);
    const landing=before+(goRight?distance:-distance);
    const arrival=time+gap;
    const power=index===bolt?'auto':
      level>=11 && index===4?'shield':
      level>=41 && index===goal-11?'double':null;
    let kind=random()<.55?'ball':'balloon';
    if(kind===previous.kind && kind===lastKind)kind=kind==='ball'?'balloon':'ball';
    if(power)kind='balloon';
    // Each level has its own recurring motif, with a little breathing
    // room after the faster volley. Keep the planned crossings intact.
    if(!power&&index>5&&index%6<3){
      const motif=['toss','float','mix','bounce','drift'][level%5];
      if(motif==='toss'||motif==='float')kind=(index%3===1)===(motif==='toss')?'balloon':'ball';
      if(motif==='bounce'||motif==='drift')kind=(index%2===0)===(motif==='bounce')?'ball':'balloon';
    }
    if(kind===previous.kind&&kind===lastKind&&!power)kind=kind==='ball'?'balloon':'ball';
    lastKind=previous.kind;
    const roll=random();
    const tier=power==='auto'?6:power==='shield'?1:power==='double'?3:
      index%5===0?previous.tier:TIER_LIMITS.findIndex(l=>roll<l);
    if(kind==='ball'){
      const flight=range(2.15,2.48)-rank*.42;
      const startX=landing>210?-24:444;
      previous=add(kind,tier,arrival-flight,arrival,startX,range(425,510),landing,range(670,750));
    }else{
      const flight=range(2.58,3.07)-rank*.53;
      const wind=world>=3 && (index%3===0||cup);
      const x=clamp(landing+range(-64,64),51,369);
      previous=add(kind,tier,arrival-flight,arrival,x,range(-22,17),landing,0,
                   {power,wind,...(wind?{sway:65}:{})});
    }
  }
  return items.sort((a,b)=>a.start-b.start||a.id-b.id);
}

function place(item,g){
  const age=clamp(g.time-item.start,0,item.flight);
  const p=age/item.flight;
  item.x=item.startX+(item.landing-item.startX)*p;
  if(item.kind==='ball'||item.kind==='bomb'){
    item.y=item.startY+item.verticalSpeed*age+item.gravity*age*age/2;
    item.angle=item.phase+item.spin*age;
  }else{
    const sway=Math.sin((item.wind?1.5:1)*TAU*p+item.phase)*Math.sin(Math.PI*p);
    item.x=clamp(item.x+item.sway*sway,30,390);
    item.y=item.startY+(RUSH_MOUTH-item.startY)*(p+.037*Math.sin(TAU*p));
    item.angle=.17*sway;
  }
  if(item.danger)return;
  const offset=item.landing-g.x;
  if(g.auto>0 && item.arrival<g.autoUntil){
    const pull=clamp((item.y-414)/264,0,1);
    item.x+=(g.x-item.x)*pull*pull*(3-2*pull);
  }else if(g.magnet>0&&Math.abs(offset)<=RUSH_HALF_WIDTH+MAGNET_REACH){
    const pull=clamp((item.y-534)/144,0,1);
    item.x+=(clamp(offset,-46,46)-offset)*pull*pull;
  }
}

function reveal(g){
  const item=g.pending.shift();
  place(item,g);
  g.items.push(item);
  g.items.sort((a,b)=>a.arrival-b.arrival||a.id-b.id);
}

export function createRush(level=1,seed=1){
  level=clampLevel(level);
  seed>>>=0;
  const rules=rushRules(level);
  const g={
    level,seed,time:0,x:210,items:[],score:0,lives:HEARTS,goal:rules.goal,caught:0,
    streak:0,chain:0,rally:0,bestRally:0,centres:0,magnet:0,magnetUntil:0,lastTier:-1,
    shield:false,shieldUntil:0,double:0,doubleUntil:0,auto:0,autoUntil:0,bonus:0,dodged:0,
    status:'playing',pending:planRound(level,seed,rules),
  };
  while(g.pending[0]?.start<=0)reveal(g);
  return g;
}

function damage(g,event,events){
  g.chain=0;g.rally=0;g.streak=0;g.lastTier=-1;
  events.push(event);
  if(--g.lives===0){
    g.status='lost';
    events.push({...event,type:'lost'});
  }
}

function resolve(g,item,events){
  place(item,g);
  const distance=Math.abs(item.landing-g.x);
  const event={type:'miss',x:item.x,y:RUSH_MOUTH,points:0,perfect:false,
               tier:item.tier,kind:item.kind,same:false};
  if(item.danger){
    if(distance>RUSH_HALF_WIDTH){
      g.dodged++;
      events.push({...event,type:'dodge'});
    }else if(g.shield){
      // Both pickups use one shield. A real collision breaks it immediately,
      // including the automatic catches and any unearned lightning bonuses.
      g.shield=false;
      g.shieldUntil=g.auto=g.autoUntil=0;
      events.push({...event,type:'block',basketX:g.x});
    }else damage(g,{...event,type:'hit',basketX:g.x},events);
    return;
  }
  if(!g.auto && distance>RUSH_HALF_WIDTH+(g.magnet?MAGNET_REACH:0)){
    damage(g,event,events);
    return;
  }
  event.type='catch';
  event.perfect=!g.auto && distance<=PERFECT_RADIUS;
  event.same=g.lastTier===item.tier;
  if(g.auto)event.automatic=true;
  else g.streak=event.perfect?g.streak+1:0;
  const was=multiplier(g.rally);
  if(!g.auto)g.rally++;
  if(event.perfect)g.centres++;
  g.bestRally=Math.max(g.bestRally,g.rally);
  const factor=multiplier(g.rally);
  g.chain++;g.caught++;
  g.lastTier=item.tier;
  const bonus=event.perfect?25+15*(g.streak-1):0;
  event.points=(100+25*item.tier+5*(g.chain-1)+bonus+(event.same?50:0))*factor*(g.double?2:1);
  g.score+=event.points;
  events.push(event);
  if(factor>was)events.push({...event,type:'rally',factor,points:0});
  if(event.perfect && g.streak%4===0){
    g.magnetUntil=g.time+3.2;g.magnet=3.2;
    events.push({...event,type:'magnet',points:0});
  }
  if(item.power){
    if(item.power==='auto'){
      g.autoUntil=g.time+AUTO_SECONDS;g.auto=AUTO_SECONDS;
      g.streak=0;g.magnet=g.magnetUntil=0;
    }
    if(item.power==='shield'||item.power==='auto'){
      g.shield=true;
      g.shieldUntil=g.time+SHIELD_SECONDS;
    }
    if(item.power==='double'){g.doubleUntil=g.time+8;g.double=8;}
    events.push({...event,type:item.power,points:0});
  }
  if(g.caught===g.goal){
    g.status='won';
    events.push({...event,type:'won',points:0});
  }
}

// A separate bonus stream accelerates the score without skipping the rest of
// the level. Every burst is resolved even when several arrive in one frame.
export function bonusArrival(g,i){
  return g.autoUntil-AUTO_SECONDS+.44+i*(AUTO_SECONDS-.52)/(BONUS_COUNT-1);
}
function advance(g,time,target){
  const travel=(time-g.time)*BASKET_SPEED;
  g.x+=clamp(target-g.x,-travel,travel);
  g.time=time;
  g.magnet=Math.max(0,g.magnetUntil-time);
  g.auto=Math.max(0,g.autoUntil-time);
  g.shield=time<g.shieldUntil;
  g.double=Math.max(0,g.doubleUntil-time);
}

export function stepRush(g,dt,target=g.x){
  const events=[];
  if(g.status!=='playing'||!Number.isFinite(dt)||dt<=0)return events;
  const end=g.time+dt;
  target=clamp(Number.isFinite(target)?target:g.x,RUSH_HALF_WIDTH,RUSH_WIDTH-RUSH_HALF_WIDTH);
  while(g.status==='playing'){
    const arrival=g.items[0]?.arrival??Infinity;
    const spawn=g.pending[0]?.start??Infinity;
    const bonus=g.auto && g.bonus<BONUS_COUNT?bonusArrival(g,g.bonus):Infinity;
    const next=Math.min(arrival,spawn,bonus);
    if(next>end+EPSILON){
      if(g.time<end)advance(g,end,target);
      break;
    }
    advance(g,next,target);
    if(next===bonus){
      const points=g.double?60:30;
      events.push({type:'bonus',points,x:g.x,y:RUSH_MOUTH,tier:g.bonus%7});
      g.bonus++;g.score+=points;
    }else if(arrival<=spawn)resolve(g,g.items.shift(),events);
    else reveal(g);
  }
  for(const item of g.items)place(item,g);
  return events;
}
