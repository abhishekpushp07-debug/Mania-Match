import { DatabaseSync } from 'node:sqlite';
import { getGroups } from '../public/match-bank.mjs';
import { createMatch, hintMatch, playMatch } from '../public/match-engine.mjs';

const TOPICS = ['bollywood', 'cricket', 'politics'];
const DIRECTIONS = ['left', 'up', 'right', 'down'];
const LEVELS_PER_TOPIC = 1_000;
const MAX_MOVES = 256;
export const TEMPLATE_COUNT = TOPICS.length * LEVELS_PER_TOPIC;

export function playerId(index) {
  return `40000000-0000-4000-8000-${index.toString(16).padStart(12, '0')}`;
}

function freezeState(state) {
  for (const tile of state.cells) {
    if (tile) Object.freeze(tile);
  }
  Object.freeze(state.cells);
  Object.freeze(state.best);
  return Object.freeze(state);
}

function createTemplate(index) {
  const topic = TOPICS[Math.floor(index / LEVELS_PER_TOPIC)];
  const number = index % LEVELS_PER_TOPIC + 1;
  const mode = `match:${topic}`;
  const seed = index + 1;
  const states = [freezeState(createMatch(getGroups(topic, number), seed, number))];
  const moves = [];
  while (states.at(-1).status === 'playing' && moves.length < MAX_MOVES) {
    const current = states.at(-1);
    let action = !moves.length ? { direction: DIRECTIONS[index % DIRECTIONS.length] }
      : current.power && index % 2 === 0 ? { power: true } : hintMatch(current);
    if (action?.direction && playMatch(current, action).state === current) {
      const direction = DIRECTIONS.find(d => playMatch(current, { direction: d }).state !== current);
      action = direction ? { direction } : hintMatch(current);
    }
    if (!action) throw new Error(`No move for ${mode} level ${number}`);
    const { state } = playMatch(current, action);
    if (state.moves !== current.moves + 1 || state.lives !== 5) {
      throw new Error(`Invalid template move for ${mode} level ${number} at turn ${state.moves}`);
    }
    moves.push(action.direction ?? (action.power ? 'power' : Object.freeze([action.a, action.b])));
    states.push(freezeState(state));
  }
  const { status, remaining, score, stars } = states.at(-1);
  if (status !== 'won' || remaining !== 0 || stars !== 3) {
    throw new Error(`Template failed to win ${mode} level ${number}`);
  }
  return Object.freeze({
    mode, number, seed, score, stars, moves: Object.freeze(moves), states: Object.freeze(states),
  });
}

export function createPopulation(size) {
  const templates = Object.freeze(Array.from({ length: Math.min(size, TEMPLATE_COUNT) }, (_, index) =>
    createTemplate(index)));
  // The array index identifies a player and its template. Every player owns a
  // mutable cursor into the template's frozen sequence of full board states.
  const cursors = new Uint16Array(size);
  const templateFor = index => templates[index % templates.length];
  const turnCounts = templates.map(template => template.moves.length);
  const directions = templates.flatMap(template => template.moves.filter(move => DIRECTIONS.includes(move)));
  const powers = templates.flatMap(template => template.moves.filter(move => move === 'power'));
  const coverage = {
    templates: templates.length,
    levelsByTopic: Object.fromEntries(TOPICS.map(topic => [topic, 0])),
    minTurns: Math.min(...turnCounts),
    maxTurns: Math.max(...turnCounts),
    templateSwipes: directions.length,
    templatePowers: powers.length,
  };
  for (const { mode } of templates) coverage.levelsByTopic[mode.slice(6)]++;

  function* advanceShard(shard, shardCount) {
    for (let index = shard; index < size; index += shardCount) {
      const states = templateFor(index).states;
      const cursor = cursors[index];
      if (states[cursor].status !== 'playing') continue;
      const next = states[++cursors[index]];
      if (next.status === 'won') yield index;
    }
  }

  function inspect() {
    const state = { retained: size, distinctPlayers: size, playing: 0, won: 0, moves: 0 };
    for (let index = 0; index < size; index++) {
      const cursor = cursors[index];
      const snapshot = templateFor(index).states[cursor];
      if (snapshot.moves !== cursor) throw new Error(`Invalid client state for player ${index}`);
      state[snapshot.status]++;
      state.moves += cursor;
    }
    return state;
  }

  return { coverage, templateFor, advanceShard, inspect };
}

export function auditShard(file, shard, shardCount, size, templateFor) {
  const db = new DatabaseSync(file, { readOnly: true });
  try {
    const check = db.prepare('PRAGMA quick_check').get();
    if (check.quick_check !== 'ok') throw new Error(`SQLite integrity check failed for shard ${shard}`);
    const results = db.prepare('SELECT player, mode, number, score, stars FROM results ORDER BY player, mode, number');
    let index = shard;
    let rows = 0;
    let scoreSum = 0;
    let starSum = 0;
    const levels = new Set();
    for (const row of results.iterate()) {
      const player = playerId(index);
      const { mode, number, score, stars } = templateFor(index);
      if (index >= size || row.player !== player || row.mode !== mode || row.number !== number
          || row.score !== score || row.stars !== stars) {
        throw new Error(`Unexpected row in shard ${shard} for player ${player}: ${JSON.stringify(row)}`);
      }
      index += shardCount;
      rows++;
      scoreSum += row.score;
      starSum += row.stars;
      levels.add(`${mode}/${number}`);
    }
    if (index < size) throw new Error(`Missing rows in shard ${shard} starting at player ${playerId(index)}`);
    return { shard, rows, score: scoreSum, stars: starSum, levels };
  } finally {
    db.close();
  }
}
