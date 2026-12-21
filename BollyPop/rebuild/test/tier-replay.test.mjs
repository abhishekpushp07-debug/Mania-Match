import assert from 'node:assert/strict';
import {test} from 'node:test';
import {getGroups} from '../public/match-bank.mjs';
import {createMatch, hintMatch, playMatch} from '../public/match-engine.mjs';
import {replayRound} from '../public/round-replay.mjs';
import {recordResult} from '../server/results.mjs';

const player = '78300702-4ca2-4d5a-9bbc-a04c10f31311';

test('the service replays staged family wins under format four and rejects older boards', async () => {
  for (const [topic, offset] of [['bollywood',0],['cricket',1000],['politics',2000]]) {
    for (const number of [20,21,50,51,200,201,1000]) {
      const seed = number + offset;
      const groups = getGroups(topic, number);
      const moves = [];
      let state = createMatch(groups, seed, number);
      while (state.status === 'playing' && moves.length < 256) {
        const action = state.power ? {power:true} : hintMatch(state);
        moves.push(action.power ? 'power' : [action.a, action.b]);
        state = playMatch(state, action).state;
      }
      assert.equal(state.status, 'won');
      const game = {player, mode:'match:'+topic, number, version:4, seed, moves};
      assert.equal(replayRound(groups, number, game).state.score, state.score);
      const store = {saveBest: entry => ({score:entry.score, stars:entry.stars, updated:true})};
      const send = patch => recordResult(JSON.stringify({...game, ...patch}), store);
      const accepted = await send({});
      assert.equal(accepted.status, 200);
      assert.equal(JSON.parse(accepted.body).score, state.score);
      assert.equal((await send({legacyTurns:1})).status,422);
      if (number > 20) assert.equal((await send({version:3})).status,422);
    }
  }
});
