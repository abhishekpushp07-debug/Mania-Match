import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dragAction, dragOffset, dragSpan, runAction } from '../public/drag.mjs';
import { getGroups } from '../public/match-bank.mjs';
import { createMatch, playMatch } from '../public/match-engine.mjs';

const opening = createMatch(getGroups('bollywood', 1), 5);
const move = (index, x, y, elapsed = 330, touch = true) =>
  dragAction({ index, x, y, elapsed, touch, filled: true });

test('one step, long slides, edge resistance, diagonal intent and short fast flicks are unambiguous', () => {
  assert.deepEqual(move(3, .23, .75), {a:3,b:8});
  assert.deepEqual(move(1, 2.4, .4), {a:1,b:3});
  assert.deepEqual(move(4, 2, 0), null);
  assert.deepEqual(move(1, -5, .2), {a:1,b:0});
  assert.deepEqual(move(4, .88, 1), {a:4,b:9});
  assert.deepEqual(move(1, 2, .1, 86), {a:1,b:3});
  assert.deepEqual(dragAction({index:1,x:1.9,y:0,filled:false}), {direction:'right'});
  assert.deepEqual(move(1, 2, .1, 86, false), {a:1,b:3});
  assert.equal(move(1, .12, .11), null);
});

test('a long drag stops at the first colour collision instead of skipping the match', () => {
  const turn = runAction(opening, {a:0,b:4});
  assert.equal(turn.state.remaining,opening.remaining - 2);
  assert.deepEqual(turn.moves, [[0,1]]);
  assert.equal(turn.events[1].type,'pair');
});

test('an open lane costs one move at any length, stops before a blocker and cannot cross it', () => {
  const cells = Array(25).fill(null);
  cells[0] = opening.cells[0];
  cells[24] = opening.cells[2];
  const start = {...opening,cells,remaining:2};
  const turn = runAction(start, {a:0,b:4});
  assert.deepEqual(turn.moves, [[0,4]]);
  assert.equal(turn.state.cells[4].text,'Lagaan');
  assert.equal(turn.events.length,1);
  assert.deepEqual(turn.events[0].moves,[{from:0,to:4}]);
  assert.deepEqual(turn.moves.reduce((s,[a,b]) => playMatch(s,{a,b}).state,start),turn.state);
  assert.equal(runAction(start,{a:0,b:6}).state,start);
  cells[3] = opening.cells[12];
  assert.deepEqual(runAction(start,{a:0,b:4}).moves,[[0,2]]);
  assert.equal(playMatch(start,{a:0,b:4}).state,start);
  cells[1] = cells[3];
  cells[3] = null;
  assert.deepEqual(runAction(start,{a:0,b:4}).moves,[]);
  assert.equal(playMatch(start,{a:0,b:1}).state,start);
});


test('the tile follows the finger continuously through the release threshold and across cells', () => {
  for (const sign of [-1, 1]) {
    for (const pos of [.03, .11, .12, .21, .315, .32, .38, .9, 1, 1.32, 1.49, 1.5, 1.9, 2]) {
      assert.equal(dragOffset(pos * sign, 2), pos * sign);
    }
    for (const wall of [0,1,2,3,4]) {
      let previous = wall;
      for (let tick = 1; tick <= 100; tick++) {
        const value = Math.abs(dragOffset(sign * (wall + tick * .01), wall));
        assert(value >= previous && value <= previous + .01 && value < wall + .1);
        previous = value;
      }
    }
  }
});

test('drag limits match contacts and walls for every direction on the opening board', () => {
  assert.equal(dragSpan(opening,2,true,-1),1);
  assert.equal(dragSpan(opening,2,true,1),0);
  assert.equal(dragSpan(opening,3,false,1),1);
  assert.equal(dragSpan(opening,14,false,-1),2);
  assert.equal(dragSpan(opening,14,true,1),0);
  for (const [i,tile] of opening.cells.entries()) {
    if (!tile) continue;
    for (const horizontal of [false,true]) for (const sign of [-1,1]) {
      const span = dragSpan(opening,i,horizontal,sign);
      const action = move(i,horizontal ? sign*4 : 0,horizontal ? 0 : sign*4);
      const target = action && runAction(opening,action).moves[0];
      assert.equal(target ? Math.abs(target[1]-i) : 0, span * (horizontal ? 1 : 5));
    }
  }
});
