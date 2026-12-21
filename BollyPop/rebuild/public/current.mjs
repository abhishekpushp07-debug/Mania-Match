// Percent coordinates keep the large drops outside the active part of the board.
// The final row remains visible on tall phones under the feedback strip.
const drops = [
  [2, 16, 61], [5.8, 12.7, 17], [1.7, 21.4, 9], [13, 3, 33],
  [28, 13, 13], [41, 2, 24], [44, 4, 8], [65, 10, 41],
  [82, 14, 17], [94, 9, 35], [97, 24, 78], [92.6, 28, 17],
  [3, 46, 27], [7, 61, 99], [2.5, 68, 18], [6, 71, 9],
  [98, 52, 46], [95, 70, 23], [97.8, 73, 11], [91, 81, 59],
  [1.5, 86, 39], [13, 95, 82], [19, 93, 20], [21, 91.6, 9],
  [34, 99, 31], [52, 91, 15], [55, 92, 6], [66, 97, 39],
  [73, 94, 12], [85, 97, 105], [94, 92, 25], [98, 94, 12],
];

export function mountCurrent() {
  const surface = document.createElement('div');
  surface.className = 'current-atmosphere';
  surface.setAttribute('aria-hidden', 'true');
  drops.forEach(([x, y, diameter], i) => {
    const bead = document.createElement('i');
    bead.className = 'dew';
    bead.style.cssText = `left:${x}%;top:${y}%;--size:${diameter};--delay:-${i * 1.37}s`;
    surface.append(bead);
  });
  document.querySelector('.current-atmosphere')?.remove();
  document.body.append(surface);
  return () => surface.remove();
}
