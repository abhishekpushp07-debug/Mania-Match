import test from 'node:test';
import assert from 'node:assert/strict';
import { gravity, createMatch, hintMatch, playMatch, turnLimit } from '../public/match-engine.mjs';
import { getGroups } from '../public/match-bank.mjs';
import { deals } from '../public/deals.mjs';
import { newTicket, tally, mission, onTarget } from '../public/tickets.mjs';

test('Gravity changes only after a successful turn. Each fall follows the indicated lanes.',()=>{
  for(const n of [4,5,6,7,8,9,10,33,90,500,1000]) {
    let g=createMatch(getGroups('bollywood',n),deals.bollywood[n-1][0],n,true);
    const directions = new Set();
    while(g.status==='playing') {
      const next=playMatch(g,hintMatch(g));
      const delta={up:-5,left:-1,down:5,right:1}[gravity(g)];
      for(const event of next.events.filter(e=>e.type==='fall')){
        directions.add(gravity(g));
        for(const {from,to} of event.moves) {
          assert.ok((to-from)/delta > 0);
          assert.equal(Math.abs(delta)===5 ? from%5===to%5 : Math.floor(from/5)===Math.floor(to/5),true);
        }
      }
      assert.equal(next.state.beat-g.beat,Number(g.remaining>next.state.remaining));
      g=next.state;
    }
    assert.ok(directions.size);
    assert.equal(g.lives,5);
    if(n===10) assert.equal(directions.size,4);
  }
});

test('Chapter finales rotate, pressure increases and old transcripts still fall down',()=>{
  assert.deepEqual([1,5,10,40,51,201,1000].map(level=>turnLimit(level,true)),[20,8,7,6,6,5,4]);
  assert.equal(gravity({level:4}),'down');
  assert.equal(gravity({level:4,beat:0}),'left');
  assert.deepEqual([0,1,2,3].map(beat=>gravity({level:10,beat})),['down','left','up','right']);
});

test('Cascades count multiple matches but only one use of a power',()=>{
  const t=newTicket();
  let g=createMatch(getGroups('bollywood',1),1,1,true);
  for(const action of [{a:2,b:1},{a:3,b:8},{power:true}]){
    const next=playMatch(g,action);
    tally(t,g.cells,next.events);
    g=next.state;
  }
  assert.equal(t.powers,1);
  assert.equal(t.best,3);
  assert.ok(t.chain>=2);
  assert.ok(onTarget(mission(1,deals.bollywood[0]),t));
});
