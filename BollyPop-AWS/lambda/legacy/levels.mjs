import bollywood, { openingPairs as bollywoodOpening } from "./bollywood.mjs";
import cricket, { openingPairs as cricketOpening } from "./cricket.mjs";
import { PAIR_COUNT } from "./engine.mjs";
import history, { openingPairs as historyOpening } from "./history.mjs";

const catalogs = new Map([
  ["bollywood", { opening: bollywoodOpening, banks: bollywood }],
  ["cricket", { opening: cricketOpening, banks: cricket }],
  ["history", { opening: historyOpening, banks: history }],
]);
const LEVELS_PER_TIER = 333;
const BANKS_PER_TIER = 3;
const PAIRS_PER_BANK = PAIR_COUNT * 2;

function combinationCount(total, size) {
  let count = 1;
  for (let selected = 1; selected <= size; selected += 1) {
    count = (count * (total - selected + 1)) / selected;
  }
  return count;
}

const FIRST_HALF_COMBINATIONS = combinationCount(PAIRS_PER_BANK - 1, PAIR_COUNT - 1);
// A stride coprime with C(23, 11) visits different combinations without replacement.
const COMBINATION_STRIDE = 836_373;

function pickPairs(bank, visit) {
  // Pair zero identifies the first half of a partition. The next visit uses
  // its complement, so returning to a topic introduces 12 different pairs.
  let rank = (Math.floor(visit / 2) * COMBINATION_STRIDE) % FIRST_HALF_COMBINATIONS;
  const selected = new Set([0]);
  for (let index = 1; index < bank.length && selected.size < PAIR_COUNT; index += 1) {
    const remaining = PAIR_COUNT - selected.size;
    const combinationsWithPair = combinationCount(bank.length - index - 1, remaining - 1);
    if (rank >= combinationsWithPair) {
      rank -= combinationsWithPair;
      continue;
    }
    selected.add(index);
  }

  const useFirstHalf = visit % 2 === 0;
  return bank.filter((_, index) => selected.has(index) === useFirstHalf);
}

export function getLevel(mode, number) {
  const catalog = catalogs.get(mode);
  if (!catalog) throw new RangeError("Unknown game mode");
  if (!Number.isInteger(number) || number < 1 || number > 1000) {
    throw new RangeError("Level number must be between 1 and 1000");
  }

  let labels = catalog.opening;
  if (number > 1) {
    const index = number - 2;
    const tier = Math.floor(index / LEVELS_PER_TIER);
    const step = index % LEVELS_PER_TIER;
    const bank = catalog.banks[tier * BANKS_PER_TIER + step % BANKS_PER_TIER];
    labels = pickPairs(bank, Math.floor(step / BANKS_PER_TIER));
  }
  return { mode, number, pairs: labels.map(([left, right]) => ({ left, right })) };
}
