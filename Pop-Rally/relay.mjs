import { LEVELS, clampLevel, worldIndex } from './tour.mjs';
import { RADII, createPit, stepPit, drop } from './pit.mjs';

// Minimum resulting tier, target count, drop budget. Tier 7 is the gold burst.
const opening = [
  [1,6,12], [2,5,14], [3,3,16], [1,14,18],
  [3,5,20], [4,3,23], [1,21,26], [4,4,29],
  [5,3,32], [6,2,41], [5,5,42], [7,1,48]
];
// Each ten-level island revisits the colours with new starting rows,
// combo missions and a final gold challenge. Tier zero counts double drops.
function mission(level){
  if(level<=opening.length)return opening[level-1];
  const w=worldIndex(level);
  const goals=[
    [1,14+2*w,22+2*w], [3,5+w,21+2*w], [4,4+Math.floor(w*.7),25+3*w],
    [5,2+Math.floor(w/2),30+2*w], [2,12+w,23+2*w],
    [0,2+Math.floor(w/3),30+3*w], [4,5+Math.floor(w*.7),27+3*w],
    [5,3+Math.floor(w/2),32+3*w], [6,2+Math.floor(w/3),39+3*w],
    [7,w>=7?2:1,w>=7?77:53-w],
  ];
  return goals[(level-1)%10];
}
export const RULES=Array.from({length:LEVELS},(_,i)=>mission(i+1));
export const NAMES = ['Pink','Blue','Mint','Orange','Purple','Red','Gold','Crown burst'];
export function objective(tier) {
  if(tier===0)return 'Double drops';
  if(tier===1)return 'Merges';
  if(tier===7)return 'Gold pairs';
  return NAMES[tier]+' or higher';
}
export function random(s) {
  s.seed=(Math.imul(s.seed,1664525)+1013904223)>>>0;
  return s.seed/2**32;
}
// Enumerate non-touching arrangements with a small gap between every pair.
// A coprime stride selects distinct, reproducible starting positions.
const rows=[];
function extend(row,used){
  if(row.length===7){
    if(used>=315 && row.includes(0) && row.includes(1) && row.includes(2))rows.push(row);
    return;
  }
  for(let tier=0;tier<=3;tier++){
    const width=used+2*RADII[tier];
    if(width<=358&&tier!==row.at(-1))extend([...row,tier],width);
  }
}
extend([],0);
function initial(level){
  const values = level>12 ? rows[((level-13)*97)%rows.length] : level===1 ? [0,1,2,1,0,2,0] : [
    [1,2,1,0,2,0,1],[2,0,1,2,0,1,0],[0,2,3,1,2,0],[2,1,0,3,0,2],
  ][(level-2)%4];
  const spare=362-values.reduce((a,t)=>a+2*RADII[t],0);
  let start=29;
  return values.map((tier,i)=>{
    const r=RADII[tier],x=start+r;
    start+=2*r+spare/(values.length-1);
    return {tier,kind:tier%2?'balloon':'ball',x,y:689-r};
  });
}

function deal(g){
  const max=g.level>=7?4:3;
  let a=Math.floor(random(g)*max);
  const live=[...new Set(g.pit.bodies.map(b=>b.tier).filter(t=>t<max))];
  if(live.length && !live.includes(a))a=live[Math.floor(random(g)*live.length)];
  const b=(a+1+Math.floor(random(g)*(max-1)))%max;
  return random(g)<.5 ? [a,b] : [b,a];
}

export function createMerge(level=1,seed=1) {
  level=clampLevel(level);
  const [minimum,goal,budget]=RULES[level-1];
  const game={level,seed,minimum,goal,budget,bonusDrops:0,shotMerges:0,progress:0,moves:0,score:0,time:0,chain:0,bestChain:0,
    status:'playing',pit:createPit(initial(level)), choices:[0,1],remainingUndos:3,previous:null,
    nextDrop:0,lastMerge:-10};
  if(level>1)game.choices=deal(game);
  return game;
}
export function launch(game,x,index) {
  if(game.status!=='playing'||game.moves>=game.budget||game.time+1e-6<game.nextDrop||![0,1].includes(index))return false;
  // Save only one move. Never copy a growing chain of prior snapshots.
  if(game.remainingUndos)game.previous=JSON.parse(JSON.stringify({...game,previous:null}));
  const tier=game.choices[index];
  const body=drop(game.pit,x,tier,index?'balloon':'ball');
  game.nextDrop=game.time+.42;
  game.moves++;
  game.shotMerges=0;
  game.choices=deal(game);
  return body;
}
export function undo(game) {
  if(!game.previous||game.remainingUndos<=0||game.status!=='playing')return false;
  const left=game.remainingUndos-1;
  Object.assign(game,game.previous,{remainingUndos:left,previous:null});
  return true;
}
export function stepMerge(game,dt) {
  if(game.status!=='playing'||!Number.isFinite(dt)||dt<=0)return [];
  const events=[];
  // Keep scoring independent of the display rate, including multi-body chain reactions.
  const total=(game.fraction||0)+dt*120;
  const ticks=Math.floor(total+1e-9);
  game.fraction=Math.max(0,total-ticks);
  for(let i=0;i<ticks&&game.status==='playing';i++){
    game.time+=1/120;
    for(const event of stepPit(game.pit,1/120)){
      if(event.type==='merge'||event.type==='burst'){
        game.chain=game.time-game.lastMerge<1.25?game.chain+1:1;
        game.bestChain=Math.max(game.chain,game.bestChain);
        game.lastMerge=game.time;
        event.chain=game.chain;
        const tier=event.type==='burst'?7:event.tier;
        event.points=5*2**tier*Math.min(5,game.chain);
        game.score+=event.points;
        game.shotMerges++;
        if(game.minimum===0?game.shotMerges===2:tier>=game.minimum)
          game.progress=Math.min(game.goal,game.progress+1);
        if(game.level>12&&game.shotMerges===3&&game.bonusDrops<2){
          game.bonusDrops++;
          game.budget++;
          event.extraDrop=true;
        }
      }
      events.push(event);
    }
    if(game.progress>=game.goal)game.status='won';
    else if(game.pit.lost)game.status='lost';
    else if(game.moves===game.budget&&game.time-game.nextDrop>1.6&&game.time-game.lastMerge>1.1&&
      game.pit.bodies.every(b=>Math.abs(b.vx)+Math.abs(b.vy)<12 || game.time-game.nextDrop>5))game.status='lost';
  }
  return events;
}
export function rating(s) {
  if(s.status!=='won')return 0;
  if('lives' in s)return s.lives===5 ? 3 : s.lives>=3 ? 2 : 1;
  const used=s.moves/(s.budget-(s.bonusDrops??0));
  return used<=.72 ? 3 : used<=.90 ? 2 : 1;
}
