import { getLevel } from '../legacy/levels.mjs';
import { createGame, PAIR_COUNT, play } from '../legacy/engine.mjs';
import { getGroups, getLegacyGroups } from '../public/match-bank.mjs';
import { MAX_ROUND_MOVES, replayRound } from '../public/round-replay.mjs';

export const MAX_REQUEST_BYTES = 16 * 1024;
const BOARD_CELLS = PAIR_COUNT * 2 + 1;
const MAX_LEGACY_MATCH_MOVES = 256;
const matchFields = new Set(['player', 'mode', 'number', 'version', 'legacyTurns', 'seed', 'moves', 'score', 'stars']);
const playerId = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const LEVEL_COUNT = 1000;
const topics = ['bollywood', 'cricket', 'history'];
const matchTopics = new Map(['bollywood', 'cricket', 'politics'].map(topic => ['match:' + topic, topic]));
// Each process lazily retains at most 3,000 frozen, unplayed boards. The
// seeded Match board is generated afresh for each submission.
const initialBoards = new Map(
  topics.map(mode => [mode, new Array(LEVEL_COUNT)]),
);

export function isJson(contentType) {
  return typeof contentType === 'string' && /^application\/json\s*(?:;|$)/i.test(contentType.trim());
}

export function jsonResponse(status, body, headers = {}) {
  return {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
      'x-content-type-options': 'nosniff',
      ...headers,
    },
    body: JSON.stringify(body),
  };
}

export async function recordResult(body, store) {
  if (typeof body !== 'string') return jsonResponse(400, { error: 'Malformed JSON.' });
  if (Buffer.byteLength(body) > MAX_REQUEST_BYTES) return jsonResponse(413, { error: 'Request body is too large.' });
  let input;
  try {
    input = JSON.parse(body);
  } catch (error) {
    if (!(error instanceof SyntaxError)) throw error;
    return jsonResponse(400, { error: 'Malformed JSON.' });
  }

  const { player, mode, number, moves } = input ?? {};
  const boards = initialBoards.get(mode);
  const topic = matchTopics.get(mode);
  if (
    typeof player !== 'string' || !playerId.test(player) || (!boards && !topic)
    || !Number.isInteger(number) || number < 1 || number > LEVEL_COUNT || !Array.isArray(moves)
    || (topic ? !isMatchTranscript(input) : moves.length > PAIR_COUNT || !moves.every(isMove))
  ) {
    return jsonResponse(400, { error: 'Expected a valid player, mode, level number, and move list.' });
  }

  let outcome;
  try {
    if (topic) {
      outcome = replayMatch(topic, input);
    } else {
      boards[number - 1] ??= createGame(getLevel(mode, number));
      outcome = boards[number - 1];
      for (const [a, b] of moves) outcome = play(outcome, a, b);
    }
  } catch (error) {
    if (!(error instanceof RangeError || error instanceof TypeError)) throw error;
    return jsonResponse(422, { error: 'The move list is invalid for this level.' });
  }
  if (outcome.status !== 'won') {
    return jsonResponse(422, { error: 'The move list did not complete the level.' });
  }

  const key = { player: player.toLowerCase(), mode, number };
  const best = await store.saveBest({ ...key, score: outcome.score, stars: outcome.stars });
  return jsonResponse(200, { ...key, ...best });
}

function isMove(move) {
  return Array.isArray(move) && move.length === 2
    && move.every(isPosition);
}

function isPosition(index) {
  return Number.isInteger(index) && index >= 0 && index < BOARD_CELLS;
}

function isMatchTranscript(input) {
  const limit = input.version >= 3 ? MAX_ROUND_MOVES : MAX_LEGACY_MATCH_MOVES;
  return [1, 2, 3, 4, 5].includes(input.version) && Number.isInteger(input.seed) && input.seed >= 1 && input.seed <= 0xfffffffe
    && Object.keys(input).every(key => matchFields.has(key))
    && input.moves.length <= limit && input.moves.every(isMatchAction);
}

function isMatchAction(move) {
  return isMove(move) || ['power', 'left', 'right', 'up', 'down'].includes(move);
}

function replayMatch(topic, input) {
  const deal = input.version >= 4 ? getGroups : getLegacyGroups;
  return replayRound(deal(topic, input.number), input.number, input).state;
}
