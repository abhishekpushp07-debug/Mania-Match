import test from 'node:test';
import assert from 'node:assert/strict';
import {createRush,stepRush} from './rush.mjs';
import {multiplier,available,totalStars,newReward,STYLES} from './rewards.mjs';
import {createPit,aimContact} from './pit.mjs';

function take(g,dodge=false){
 const b=g.items[0],x=dodge?(b.landing>210?55:365):b.landing;
 return stepRush(g,b.arrival-g.time,x);
}
test('Each Rush level has a distinct learnable opening with a central first catch',()=>{
 const routes=new Set();
 for(let n=1;n<=100;n++){
  const opening=seed=>{
   const g=createRush(n,seed);
   return [...g.items,...g.pending].sort((a,b)=>a.arrival-b.arrival).slice(0,4).map(b=>b.landing);
  };
  const route=opening(8);
  assert.deepEqual(route,opening(120));assert.equal(route[0],210);
  routes.add(route.join(','));
 }
 assert.equal(routes.size,100);
});
test('Manual catch multipliers pay the exact score on catches 5, 10 and 15 and cap at four',()=>{
 const g=createRush(1,334);
 const boosts=[];
 while(g.status==='playing'){
  const prior=g.score,perfects=g.streak;
  const events=take(g);
  for(const e of events){
   if(e.type==='rally')boosts.push([g.rally,e.factor]);
  }
  const e=events.find(e=>e.type==='catch');
  const raw=100+25*e.tier+5*(g.chain-1)+(e.same?50:0)+(e.perfect?25+15*perfects:0);
  const factor=g.rally>=15?4:g.rally>=10?3:g.rally>=5?2:1;
  assert.equal(e.points,raw*factor);
  assert.equal(g.score-prior,e.points+events.filter(e=>e.type==='bonus').length*30);
 }
 assert.deepEqual(boosts,[[5,2],[10,3],[15,4]]);
 assert.equal(multiplier(100),4);
});
test('Lightning and bonus catches cannot build the manual streak',()=>{
 const g=createRush();
 while(!g.auto)take(g);
 const previous=g.rally;
 stepRush(g,4);
 assert.equal(g.bonus,30);assert.ok(g.caught>previous);assert.equal(g.rally,previous);
});
test('A miss ends the active streak but preserves the best rally',()=>{
 const g=createRush(1);
 for(let n=0;n<5;n++)take(g);
 assert.equal(take(g,true)[0].type,'miss');
 assert.deepEqual([g.rally,g.bestRally,g.lives],[0,5,4]);
});
test('Dodging, absorbing and taking a bomb have distinct effects on the rally',()=>{
 for(const n of [4,11]){
  const g=createRush(n);
  for(let i=0;i<5;i++)take(g);
  const away=structuredClone(g);
  assert.equal(take(away,true)[0].type,'dodge');
  assert.equal(away.rally,5);
  take(g);assert.equal(g.rally,n===4?0:5);
 }
});
test('A higher obstacle blocks the Merge prediction even above a matching piece',()=>{
 const p=createPit([{tier:0,x:50,y:660},{tier:1,x:54,y:603}]);
 const hit=aimContact(p,50,0);
 assert.equal(hit.id,2);assert.equal(hit.match,false);
 assert.equal(aimContact(p,50,1).match,true);
});
test('An empty lane or blank bottom never produces a false match',()=>{
 const p=createPit([{tier:0,x:50,y:662}]);
 assert.equal(aimContact(p,700,0).match,false);
 assert.equal(aimContact(p,-10,0).id,1);
 assert.equal(aimContact(createPit(),210,0).id,null);
});
test('Basket eligibility uses earned stars and rejects invalid indices',()=>{
 for(let i=0;i<STYLES.length;i++){
  const n=STYLES[i].stars;
  assert.equal(available(i,n),true);
  assert.equal(available(i,n-1),false);
 }
 for(const i of [NaN,Infinity,1.5,'1',-1,6])assert.equal(available(i,600),false);
});
test('Stars in either mode unlock the same basket without paying twice for a replay',()=>{
 const s={rush:[{stars:3}],merge:[{stars:2}]};
 const start=totalStars(s);
 s.merge[0].stars=3;
 const end=totalStars(s);
 assert.equal(newReward(start,end),2);
 assert.equal(newReward(end,end),-1);
 assert.equal(newReward(0,3),1);
});
test('Cosmetic baskets leave the exact score, life count and collisions unchanged',()=>{
 const states=STYLES.map((_,skin)=>{
  const g=createRush(41,322);g.skin=skin;
  while(g.status==='playing')take(g,g.items[0].danger);
  delete g.skin;return g;
 });
 for(const g of states)assert.deepEqual(g,states[0]);
});
