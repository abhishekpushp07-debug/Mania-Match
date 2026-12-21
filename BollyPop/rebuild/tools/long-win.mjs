// Politics level 65, shipped seed. Reversible detours fill each 20-turn
// allowance. The last slide of each block merges or clears a family.
export function longWin() {
  const moves = [];
  for (const [[a, b, c], ...progress] of [
    [[1, 2, 3], [4, 9]],
    [[1, 2, 3], [5, 8]],
    [[1, 2, 3], [0, 5]],
    [[1, 0, 2], [15, 0]],
    [[1, 0], [14, 9], [13, 14]],
    [[1, 0, 2], [12, 13]],
    [[1, 0, 2], [17, 2]],
    [[1, 0, 2], [16, 17]],
    [[1, 0, 2], [18, 17]],
    [[1, 0, 2], [19, 16]],
    [[11, 1, 6], [16, 18]],
    [[11, 1, 6], [11, 16]],
    [[20, 0, 5], [20, 21]],
    [[22, 2, 7], [22, 23]],
  ]) {
    for (let i = 0; i < 8; i++) moves.push([a, b], [b, a]);
    moves.push([a, b]);
    if (c === undefined) moves.push([b, a]);
    else moves.push([b, c], [c, a]);
    moves.push(...progress);
  }
  return { mode: 'match:politics', number: 65, version: 3, seed: 2065, moves };
}
