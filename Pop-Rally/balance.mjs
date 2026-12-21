import {stepRush,createRush} from './rush.mjs';
for(const delay of [.23,.28,.32]){
 let results=[];
 for(let k=0;k<10;k++){
  let wins=0,hearts=0;
  for(let l=10*k+1;l<=10*k+10;l++)for(let seed=1;seed<=8;seed++){
   const g=createRush(l,seed);
   let aim=210,at=0;
   while(g.status==='playing'){
    if(g.time>=at)aim=g.items.find(i=>!i.danger)?.landing??g.x;
    for(const e of stepRush(g,1/60,aim))if(e.type==='catch'||e.type==='miss')at=g.time+delay;
   }
   wins+=g.status==='won'?1:0;hearts+=g.lives;
  }
  results.push([wins,(hearts/80).toFixed(1)]);
 }
 console.log(delay,JSON.stringify(results));
}
