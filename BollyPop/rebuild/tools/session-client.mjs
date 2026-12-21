import {
  BONUS_POSITION, PAIR_COUNT, POINTS_PER_MATCH, STARTING_LIVES, createGame, play,
} from '../legacy/engine.mjs';
import { getLevel } from '../legacy/levels.mjs';

const MODES = ['bollywood', 'cricket', 'history'];
const LEVELS_PER_MODE = 1000;
const BOARD_COUNT = MODES.length * LEVELS_PER_MODE;
const PAIR_STRIDES = [1, 5, 7, 11]; // Each stride visits all twelve pairs.
const MAX_POPULATION_SIZE = 0xffffffff;

function playerId(index) {
  return `10000000-0000-4000-8000-${index.toString(16).padStart(12, '0')}`;
}

function levelIdentity(boardIndex) {
  return {
    mode: MODES[Math.floor(boardIndex / LEVELS_PER_MODE)],
    number: boardIndex % LEVELS_PER_MODE + 1,
  };
}

// The first completed round uses this player and board identity.
export function sessionIdentity(index) {
  if (!Number.isInteger(index) || index < 0 || index >= MAX_POPULATION_SIZE) {
    throw new RangeError('Invalid session index');
  }
  return { player: playerId(index), ...levelIdentity(index % BOARD_COUNT) };
}

function createBoard(index) {
  const { mode, number } = levelIdentity(index);
  const initial = createGame(getLevel(mode, number));
  const pairs = Array.from({ length: PAIR_COUNT }, () => []);
  for (const [position, card] of initial.cards.entries()) {
    if (card.pair >= 0) pairs[card.pair].push(position);
  }
  for (const pair of pairs) Object.freeze(pair);
  return { index, initial, pairs };
}

function startRound(client, board) {
  // Mix both values so clients assigned the same board can play in different orders.
  const order = (Math.imul(client.index + 1, 0x9e3779b1) + Math.imul(client.wins, 0x85ebca6b)) >>> 0;
  client.firstPair = order % PAIR_COUNT;
  client.stride = PAIR_STRIDES[Math.floor(order / PAIR_COUNT) % PAIR_STRIDES.length];
  client.board = board;
  client.state = Object.freeze({ ...board.initial });
}

function moveAt(client, turn) {
  return client.board.pairs[(client.firstPair + turn * client.stride) % PAIR_COUNT];
}

function playTurn(client) {
  const [first, second] = moveAt(client, client.state.matchedPairs);
  client.state = play(client.state, first, second);
}

export function createPopulation(size) {
  if (!Number.isInteger(size) || size < 0 || size > MAX_POPULATION_SIZE) {
    throw new RangeError('Invalid population size');
  }

  const clients = new Array(size);
  const boards = new Array(BOARD_COUNT);
  const wonBoards = new Set();
  const boardAt = (index) => (boards[index] ??= createBoard(index));

  for (let index = 0; index < size; index++) {
    // Spread winning turns across batches and rotate the stagger when boards repeat.
    const stagger = ((index % PAIR_COUNT) + Math.floor(index / BOARD_COUNT)) % PAIR_COUNT;
    const client = { index, stagger, turns: 0, wins: 0, board: null, state: null, firstPair: 0, stride: 0 };
    startRound(client, boardAt(index % BOARD_COUNT));
    for (let turn = 0; turn < stagger; turn++) playTurn(client);
    clients[index] = client;
  }

  function stepBatch(start, end) {
    if (!Number.isInteger(start) || !Number.isInteger(end) || start < 0 || start > end || end > size) {
      throw new RangeError('Invalid session batch bounds');
    }

    const results = [];
    for (let index = start; index < end; index++) {
      const client = clients[index];
      playTurn(client);
      client.turns++;
      const { mode, number, status, score, stars } = client.state;
      if (status === 'playing') continue;
      if (status !== 'won' || score !== PAIR_COUNT * POINTS_PER_MATCH || stars !== 3) {
        throw new Error(`Invalid round outcome for session ${index}`);
      }

      const moves = Array.from({ length: PAIR_COUNT }, (_, turn) => moveAt(client, turn));
      results.push({ player: playerId(index), mode, number, moves });
      wonBoards.add(client.board.index);
      client.wins++;
      startRound(client, boardAt((client.board.index + 1) % BOARD_COUNT));
    }
    return results;
  }

  function inspect() {
    let active = 0;
    let wins = 0;
    let moves = 0;
    for (const [index, client] of clients.entries()) {
      const { state, board, stagger, turns } = client;
      const progress = (stagger + turns) % PAIR_COUNT;
      if (client.index !== index || client.wins !== Math.floor((stagger + turns) / PAIR_COUNT)
          || board.index !== (index + client.wins) % BOARD_COUNT
          || state.mode !== board.initial.mode || state.number !== board.initial.number
          || state.status !== 'playing' || state.matchedPairs !== progress || state.freePairs !== 0
          || state.lives !== STARTING_LIVES || state.stars !== 0 || state.score !== progress * POINTS_PER_MATCH
          || state.cards.length !== board.initial.cards.length || state.cards[BONUS_POSITION].cleared) {
        throw new Error(`Invalid retained game state for session ${index}`);
      }
      for (let turn = 0; turn < PAIR_COUNT; turn++) {
        const [first, second] = moveAt(client, turn);
        const cleared = turn < progress;
        if (state.cards[first].cleared !== cleared || state.cards[second].cleared !== cleared) {
          throw new Error(`Invalid retained cards for session ${index}`);
        }
      }
      active++;
      wins += client.wins;
      moves += turns;
    }
    // Each verified index has its own UUID suffix, so counting indices counts players.
    return { active, wins, moves, levels: wonBoards.size, distinctPlayers: active };
  }

  return { size, stepBatch, inspect };
}
