import {test} from 'node:test';
import assert from 'node:assert/strict';
import {LEVELS,canStart,unlockedThrough} from './tour.mjs';
import {rating} from './relay.mjs';

test('only the first unfinished level and its predecessors are playable',()=>{
 const records=Array.from({length:LEVELS},()=>({stars:0,score:0}));
 for(let level=1;level<=100;level++){
  assert.equal(unlockedThrough(records),level);
  for(let n=1;n<=100;n++)assert.equal(canStart(records,n),n<=level);
  const current=records[level-1];
  current.stars=rating({status:'lost',lives:0});
  current.score=1000;
  assert.equal(canStart(records,level+1),false);
  current.stars=rating({status:'won',lives:1});
  assert.equal(current.stars,1);
 }
 assert.equal(unlockedThrough(records),100);
 for(const n of [-1,0,101,NaN,Infinity,1.3,'99'])assert.equal(canStart(records,n),false);
});

test('an old win on a later board cannot skip a gap, but counts once reached',()=>{
 const r=Array.from({length:100},()=>({stars:0}));
 r[1].stars=2;r[98].stars=3;
 assert.equal(unlockedThrough(r),1);
 assert.equal(canStart(r,100),false);
 r[0].stars=1;
 assert.equal(unlockedThrough(r),3);
 assert.equal(canStart(r,99),false);
});
