// A simple test player. Aim at an exposed matching piece or the lowest empty column.
import { createMerge, launch, stepMerge } from './relay.mjs';
import { RADII,predict } from './pit.mjs';
export function pick(g) {
 let best={value:-Infinity};
 for(const [index,tier] of g.choices.entries()){
  const xs=[...g.pit.bodies.map(b=>b.x), ...Array.from({length:17},(_,i)=>50+20*i)];
  for(const x of xs){
   const hit=predict(g.pit,x,tier);
   const contact=g.pit.bodies.some(b=>b.tier===tier&&Math.hypot(b.x-hit.x,b.y-hit.y)<b.r+RADII[tier]+.01);
   const value=hit.y+(contact?1300:0)+tier*65;
   if(value>best.value)best={value,x:hit.x,index,contact};
  }
 }
 return best;
}
export function play(level){
 const g=createMerge(level,level*941+17);
 const moves=[];
 while(g.status==='playing' && moves.length<g.budget){
  const {x,index}=pick(g);
  const body=launch(g,Math.round(x),index);
  if(!body)throw new Error('Launch rejected');
  moves.push([index,Math.round(x)]);
  stepMerge(g,1.6);
 }
 stepMerge(g,6);
 return {level,result:g.status,score:g.score,merges:g.progress,goal:g.goal,used:g.moves,budget:g.budget,moves};
}
