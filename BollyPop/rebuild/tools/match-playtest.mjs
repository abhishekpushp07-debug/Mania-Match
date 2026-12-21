// Distinct board content, no number-only puzzle pieces, hints, swipe and replay.
// Uses the same pure engine and catalog as the shipped game.
import assert from 'node:assert/strict';
import { deals } from '../public/deals.mjs';
import { mission, tally, newTicket, onTarget } from '../public/tickets.mjs';
import { replayRound } from '../public/round-replay.mjs';
import { createMatch, hintMatch, playMatch } from '../public/match-engine.mjs';
import { getGroups } from '../public/match-bank.mjs';

// Independent check against the rendered board. Adjacency is Manhattan
// distance one. Ends of successive rows and diagonal tiles never touch.
function connected(indices) {
  const reached = new Set(indices.slice(0, 1));
  for (const i of reached) {
    for (const j of indices) {
      const distance = Math.abs(i % 5 - j % 5) + Math.abs(Math.floor(i / 5) - Math.floor(j / 5));
      if (distance === 1) reached.add(j);
    }
  }
  return reached.size === indices.length;
}

const labels = tile => [tile.text, ...(tile.packed ?? [])];

function play(topic, level, seed, actions, merges) {
  const groups = getGroups(topic, level);
  const id = `${topic} ${level} seed ${seed}`;
  let state = createMatch(groups, seed, level, true);
  const initial = state.cells.filter(Boolean).map(t => t.text.trim().normalize().toLowerCase());
  assert.equal(new Set(initial).size, state.initial, id);
  assert.equal(state.cells.length, 25);
  assert.ok(state.initial <= 23 && state.initial >= 19, id);
  assert.equal(initial.some(text => /^\d+$/.test(text)), false, id);
  for (const colour of groups.keys()) {
    const family = state.cells.flatMap((tile, i) => tile?.group === colour ? [i] : []);
    if (!family.length) continue;
    assert.equal(family.length, groups[colour].clues.length + 1, id);
    assert.ok(!connected(family), id);
    if (level > 1 || colour !== 1) {
      for (const i of family) {
        assert.ok(!family.some(j => i !== j && connected([i, j])), id);
      }
    }
  }
  const before = state;
  const moves = [];
  function apply(input) {
    if ('a' in input) {
      const { a, b } = input;
      assert.ok(state.cells[a] && !state.cells[b] && a !== b, id);
      assert.ok(Math.floor(a / 5) === Math.floor(b / 5) || a % 5 === b % 5, id);
      const step = Math.sign(b - a) * (a % 5 === b % 5 ? 5 : 1);
      for (let j = a + step; j !== b; j += step) assert.equal(state.cells[j], null, id);
    }
    const turn = playMatch(state, input);
    if (turn.state.moves === state.moves) return false;
    moves.push(input);
    let previous = state.cells;
    for (const event of turn.events) {
      assert.ok(!['invalid', 'miss'].includes(event.type), id);
      if (event.type === 'merge' || event.type === 'pair' || event.type === 'blast') {
        const [first, ...absorbed] = event.indices;
        const colour = previous[first].group;
        const family = previous.flatMap((t, i) => t?.group === colour ? [i] : []);
        const contents = event.indices.flatMap(i => labels(previous[i])).sort();
        const group = groups[colour];
        assert.equal(event.size, contents.length, id);
        assert.ok(connected(event.indices) && event.indices.every(i => family.includes(i)), id);
        assert.ok(absorbed.length && absorbed.every(i => event.cells[i] === null), id);
        if (event.type === 'merge') {
          assert.ok(event.indices.length < family.length, id);
          assert.deepEqual(labels(event.cells[first]).sort(), contents, id);
          assert.ok(absorbed.every(i => previous[i].kind === 'clue'), id);
          merges[event.size]++;
        } else {
          assert.equal(event.size === 2, event.type === 'pair', id);
          assert.equal(event.cells[first], null, id);
          assert.deepEqual(new Set(event.indices), new Set(family), id);
          assert.deepEqual(contents, [group.answer, ...group.clues].sort(), id);
          actions[event.size]++;
        }
      }
      previous = event.cells;
    }
    state = turn.state;
    assert.equal(state.lives, 5, id);
    assert.equal(state.cells.filter(Boolean).length, state.remaining, id);
    return true;
  }

  while (state.status === 'playing' && moves.length < 256) {
    const input = hintMatch(state);
    assert.ok(input && apply(input), id);
  }
  assert.equal(state.status, 'won', id);
  assert.equal(state.remaining, 0, id);
  assert.equal(state.stars, 3, id);
  assert.equal(before.remaining, initial.length, id);
  const replay = moves.reduce((current, move) => playMatch(current, move).state, createMatch(groups, seed, level, true));
  assert.deepEqual(replay, state, id);
  const plan = deals[topic][level-1];
  const ticket = newTicket();
  let board = before;
  const transcript = [];
  while (board.status === 'playing' && transcript.length < 100) {
    const action = board.power ? {power:true} : hintMatch(board);
    transcript.push(action.power ? 'power' : [action.a,action.b]);
    const next = playMatch(board,action);
    tally(ticket,board.cells,next.events);
    board = next.state;
  }
  assert.equal(board.status,'won',id);
  assert.equal(board.lives,5,id);
  assert.equal(onTarget(mission(level,plan),ticket),true,id);
  assert.deepEqual([seed,ticket.turns,ticket.best,ticket.chain,ticket.first,ticket.powers],plan,id);
  assert.deepEqual(replayRound(groups,level,{version:5,seed,moves:transcript}).state,board);
  return { occupied: state.initial, moves: moves.length, layout: before.cells.map(t => t?.text ?? null).join("|"), key: initial.sort().join('\n') };
}

const campaigns = ['bollywood', 'cricket', 'politics'].map((topic) => {
  const turnCounts = [];
  const clearsBySize = { 2: 0, 3: 0, 4: 0, 5: 0, 6: 0 };
  const mergesBySize = { 2: 0, 3: 0, 4: 0, 5: 0 };
  const layouts = new Set();
  const decks = new Set();
  const volumes = [];
  const bands = [];
  for (let level = 1; level <= 1000; level++) {
    const { moves, key, occupied, layout } = play(topic, level, deals[topic][level-1][0], clearsBySize, mergesBySize);
    layouts.add(layout);
    decks.add(key);
    volumes.push(occupied);
    turnCounts.push(moves);
  }
  const cleared = Object.entries(clearsBySize).reduce((sum, [size, count]) => sum + Number(size) * count, 0);
  assert.equal(cleared, volumes.reduce((n,m)=>n+m,0));
  for (let i=0; i<1000; i+=250) {
    const values = turnCounts.slice(i, i+250);
    const gaps = volumes.slice(i, i+250).map(n => 25-n);
    bands.push({ from:i+1, to:i+250, fewestGaps:Math.min(...gaps), mostGaps:Math.max(...gaps),
      meanTurns:values.reduce((n,m)=>n+m,0)/250 });
  }
  assert.equal(layouts.size, 1000, topic);
  const assisted = deals[topic].map(plan=>plan[1]);
  const difficulty = [[1,10],[11,20],[21,50],[51,200],[201,500],[501,750],[751,1000]].map(([from,to])=>{
    const values = assisted.slice(from-1,to);
    return {from,to,mean:+(values.reduce((a,b)=>a+b,0)/values.length).toFixed(2),min:Math.min(...values),max:Math.max(...values)};
  });
  return { topic, difficulty, ticketsEarned:assisted.length, solvedAndReplayed: turnCounts.length, distinctLayouts: layouts.size, distinctLabelSets: decks.size, bands,
    minTurns: Math.min(...turnCounts), maxTurns: Math.max(...turnCounts), clearsBySize, mergesBySize };
});
console.log(JSON.stringify({
  runtime: process.version, campaigns,
  method: 'Selected campaign deals using hints only, then hints and powers to win every ticket. Assisted counts are reference routes and do not predict human completion times. No starting contacts outside the tutorial. Every merge and clear independently checked for side connectivity and preservation of original labels. Every hint checked for a straight, unobstructed path to a gap. Each win replayed from the original seed.',
  scope: 'Playtest boards adapted from the supplied printed facts. No human review, phone play or original Game Kit level claims.',
}, null, 2));
