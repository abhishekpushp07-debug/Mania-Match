import test from 'node:test';
import assert from 'node:assert/strict';
import {createMerge,launch,stepMerge,undo,rating,RULES} from './relay.mjs';
import {play} from './demo.mjs';

test('The first pink shot lands, scores two merges and creates a mint',()=>{
 const g=createMerge();
 assert.equal(launch(g,50,0).tier,0);
 assert.equal(launch(g,200,1),false);
 const events=stepMerge(g,1.6).filter(e=>e.type==='merge');
 assert.deepEqual(events.map(e=>[e.tier,e.chain,e.points]),[[1,1,10],[2,2,40]]);
 assert.deepEqual([g.progress,g.score,g.moves,g.bestChain],[2,50,1,2]);
});

test('View refresh frequency does not alter points, choices or physics',()=>{
 const run=hz=>{
  const g=createMerge(1,958);
  for(const [i,x] of play(1).moves){
   launch(g,x,i);
   for(let j=0;j<hz*1.6;j++) stepMerge(g,1/hz);
  }
  return [g.score,g.status,g.moves,g.choices,g.pit];
 };
 const expected=run(60);
 assert.equal(expected[1],'won');
 for(const hz of [30,90,120])assert.deepEqual(run(hz),expected);
});

test('Undo restores the deal, score and shot before replay without unlimited retries',()=>{
 const g=createMerge(1,958);
 let first;
 for(let i=0;i<4;i++){
  launch(g,50,0);stepMerge(g,1.1);
  const snap=[g.pit,g.choices,g.score,g.progress,g.seed];
  if(!i)first=snap;
  assert.deepEqual(snap,first);
  assert.equal(undo(g),i<3);
  assert.equal(undo(g),false);
  if(i<3)assert.deepEqual([g.score,g.moves,g.progress,g.remainingUndos],[0,0,0,2-i]);
 }
});

test('A last shot can settle and win, but a missed goal ends the round',()=>{
 for(const goal of [1,3]){
  const g=createMerge();g.goal=goal;g.budget=1;
  launch(g,50,0);stepMerge(g,.1);
  assert.equal(g.status,'playing');
  assert.equal(launch(g,50,0),false);
  stepMerge(g,8);
  assert.equal(g.status,goal===1?'won':'lost');
  assert.equal(rating(g),goal===1?1:0);
  assert.equal(undo(g),false);
  const final=JSON.stringify(g);
  assert.deepEqual(stepMerge(g,10),[]);
  assert.equal(JSON.stringify(g),final);
 }
});

test('Minimum tier and star cutoffs are applied independently',()=>{
 const g=createMerge();g.minimum=2;
 launch(g,50,0);stepMerge(g,1.6);
 assert.equal(g.progress,1);assert.equal(g.score,50);
 assert.deepEqual([72,73,90,91].map(moves=>rating({status:'won',moves,budget:100})),[3,2,2,1]);
});

for(let level=1;level<=RULES.length;level++){
 test('Merge level '+level+' can be solved from the shipped starting position',()=>{
  const r=play(level);
  assert.equal(r.result,'won');
  assert.equal(r.merges,r.goal);assert.ok(r.used>1&&r.used<=r.budget);
 });
}

test('Double drops require two merges on the same shot and count just once',()=>{
 const g=createMerge(16,16*941+17);
 assert.equal(g.minimum,0);
 for(const [index,x,shotMerges,progress] of [[1,59,1,0],[0,160,1,0],[0,190,2,1]]){
  launch(g,x,index);stepMerge(g,1.6);
  assert.deepEqual([g.shotMerges,g.progress],[shotMerges,progress]);
 }
 assert.ok(undo(g));assert.equal(g.progress,0);
});

test('A chain gives a single bonus drop and undo restores the old budget',()=>{
 const g=createMerge(15,15*941+17);
 const initial=g.budget;
 for(const [index,x] of play(15).moves.slice(0,7)){
  launch(g,x,index);stepMerge(g,1.6);
 }
 assert.deepEqual([g.shotMerges,g.budget,g.bonusDrops],[3,initial+1,1]);
 assert.ok(undo(g));
 assert.deepEqual([g.moves,g.budget,g.bonusDrops],[6,initial,0]);
 launch(g,210,0);
 assert.equal(stepMerge(g,1.6).filter(e=>e.extraDrop).length,1);
 assert.equal(g.budget,initial+1);
});

test('Three Rush stars require all five hearts and Merge stars use the original budget',()=>{
 assert.deepEqual([1,2,3,4,5].map(lives=>rating({status:'won',lives})),[1,1,2,2,3]);
 assert.equal(rating({status:'lost',lives:0}),0);
 assert.equal(rating({status:'won',budget:27,bonusDrops:2,moves:19}),2);
});

test('The 88 new Merge stages each have a different starting row',()=>{
 const rows=new Set();
 for(let l=13;l<=100;l++)rows.add(createMerge(l).pit.bodies.map(b=>b.tier).join(''));
 assert.equal(rows.size,88);
});
