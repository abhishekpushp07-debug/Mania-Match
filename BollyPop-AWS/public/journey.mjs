import { seconds } from './daily.mjs';
import { minimumFamily } from './match-bank.mjs';

const LEVELS = 1000;

const CHAPTER_SIZE = 10;
const CHAPTERS = LEVELS / CHAPTER_SIZE;
const TOPICS = { bollywood: 'Bollywood', cricket: 'Cricket', politics: 'Politics' };
const format = new Intl.NumberFormat();

const wide = [[64, 83], [194, 63], [321, 92], [459, 68], [586, 93], [586, 203], [454, 221], [327, 196], [196, 225], [64, 201]];
const tall = [[61, 55], [170, 46], [278, 59], [276, 134], [170, 148], [62, 133], [61, 220], [172, 206], [277, 225], [173, 294]];

const icons = {
  close: '<path d="m6 6 12 12M6 18 18 6"/>',
  back: '<path d="m14 5-7 7 7 7"/>',
  next: '<path d="m10 5 7 7-7 7"/>',
  down: '<path d="m6 9 6 6 6-6"/>',
  compass: '<circle cx="12" cy="12" r="9"/><path d="m15.5 8.5-2 5-5 2 2-5 5-2ZM12 1v3m0 16v3M1 12h3m16 0h3"/>',
};

function icon(name) {
  return `<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${icons[name]}</svg>`;
}

const star = '<svg viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="m8 1.1 2.1 4.2 4.7.7-3.4 3.3.8 4.7L8 11.8 3.8 14l.8-4.7L1.2 6l4.7-.7L8 1.1Z"/></svg>';
const gem = `<svg class="journey-gem" viewBox="0 0 64 68" aria-hidden="true" focusable="false">
  <path class="journey-gem-base" d="M32 3C37 15 57 25 57 42c0 14-10 21-25 21S7 56 7 42C7 25 27 15 32 3Z"/>
  <path class="journey-gem-facet" d="M32 5c-4 13-15 22-15 38 0 7 5 13 15 18-15 0-23-7-23-19C9 27 27 15 32 5Z"/>
  <path class="journey-gem-deep" d="M32 5c5 13 15 22 15 38 0 7-5 13-15 18 15 0 23-7 23-19C55 27 37 15 32 5Z"/>
  <path class="journey-gem-spark" d="M15 40c0-6 4-12 10-18m-5 31c3 4 7 6 12 6" fill="none" stroke-linecap="round"/>
  <path class="journey-gem-seam" d="m32 6-9 22m9-22 9 22M10 46l8-2m28 0 8 2" fill="none" stroke-linecap="round"/>
</svg>`;

function river(layout, viewBox, path, shore) {
  return `<svg class="journey-river journey-river-${layout}" viewBox="${viewBox}" preserveAspectRatio="none" aria-hidden="true" focusable="false">
    <path class="journey-shore" d="${shore}"/>
    <path class="journey-channel" d="${path}"/>
    <path class="journey-current" d="${path}"/>
    <path class="journey-stream" d="${path}"/>
    <path class="journey-trail" d="${path}"/>
  </svg>`;
}

const artwork = `${river(
  'wide', '0 0 660 292',
  'M-8 107C23 95 44 87 64 83S148 52 194 63 277 104 321 92 414 52 459 68 541 107 586 93C617 84 635 111 635 151S614 204 586 203 497 221 454 221 373 187 327 196 240 238 196 225 108 190 64 201 19 241-8 236',
  'M0 29C46 6 71 26 101 8M0 42C39 20 72 38 113 13M0 55C50 31 88 47 130 18M660 253c-45 5-69 19-96 39m96-27c-33 3-55 15-75 27m75-13c-21 2-38 8-48 13M442 5c29 15 68 19 99 4m-91 14c28 14 66 12 92 0',
)}${river(
  'tall', '0 0 340 344',
  'M-8 71C16 72 43 60 61 55S128 36 170 46 231 72 278 59C307 51 326 71 326 96S309 139 276 134 216 149 170 148 98 123 62 133C30 141 15 157 15 178S34 217 61 220 126 197 172 206 235 228 277 225C313 223 328 249 313 266S253 297 173 294c-29-2-47 8-59 31',
  'M0 22C21 13 38 19 68 0M0 33C26 25 42 32 81 7M0 44C28 37 48 41 89 17M340 288c-41 11-66 32-74 56m74-44c-30 9-48 27-55 44m55-32c-17 6-30 17-36 32',
)}
<span class="journey-bubbles" aria-hidden="true"></span>`;

function range(chapter) {
  const first = chapter * CHAPTER_SIZE + 1;
  return `Levels ${format.format(first)}–${format.format(first + CHAPTER_SIZE - 1)}`;
}

const options = Array.from({ length: CHAPTERS }, (_, chapter) => `<option value="${chapter}">${range(chapter)}</option>`).join('');

function rating(value) {
  return Number.isInteger(value) && value >= 1 && value <= 3 ? value : 0;
}

function levelMarkup(level, index, played) {
  const [wx, wy] = wide[index];
  const [tx, ty] = tall[index];
  const stars = rating(played.stars?.[level]);
  const position = `--wx:${wx / 6.6}%;--wy:${wy / 2.92}%;--tx:${tx / 3.4}%;--ty:${ty / 3.44}%`;
  return `<li class="journey-stop" style="${position}">
    <button type="button" class="journey-node" data-journey-level="${level}" data-ticket-won="${Boolean(played.tickets?.[level])}" data-color="${index % 5}" data-stars="${stars}"
      aria-label="Level ${format.format(level)}, ${stars} of 3 stars${played.tickets?.[level] ? ', gold ticket' : ''}${level % 10 === 0 ? ', finale' : ''}"${level === played.level ? ' aria-current="step"' : ''}>
      ${gem}<span class="journey-number" aria-hidden="true">${format.format(level)}</span>
      <span class="journey-stars" aria-hidden="true">${star.repeat(3)}</span>
    </button>
  </li>`;
}

export function mountJourney(button, getCurrent, chooseLevel) {
  const dialog = document.createElement('dialog');
  dialog.className = 'journey-dialog';
  dialog.id = 'match-journey';
  dialog.setAttribute('aria-labelledby', 'journey-title');
  dialog.innerHTML = `<div class="journey-shell">
    <header class="journey-header">
      <span class="journey-compass">${icon('compass')}</span>
      <div><p class="journey-topic" data-journey-topic></p><h2 id="journey-title">Journey</h2></div>
      <button type="button" class="journey-control journey-close" aria-label="Close Journey" data-journey-close>${icon('close')}</button>
    </header>
    <div class="journey-overall">
      <progress max="${LEVELS}" data-journey-progress aria-label="Levels cleared in this topic"></progress>
      <span data-journey-cleared></span>
    </div>
    <section class="daily-goal" aria-label="Daily goal">
      <div><strong data-journey-daily></strong><small data-journey-streak></small></div>
      <span aria-hidden="true">★★★</span>
    </section>
    <nav class="journey-chapters" aria-label="Journey chapters">
      <button type="button" class="journey-control" aria-label="Previous chapter" data-journey-back>${icon('back')}</button>
      <div class="journey-select">
        <select aria-label="Chapter" data-journey-chapter>${options}</select>${icon('down')}
      </div>
      <button type="button" class="journey-control" aria-label="Next chapter" data-journey-next>${icon('next')}</button>
    </nav>
    <div class="journey-map">${artwork}<ol class="journey-route" data-journey-route aria-label="Levels in this chapter"></ol></div>
    <footer class="journey-footer">
      <span class="journey-chapter-stars">${star}<span data-journey-stars></span></span>
      <span class="journey-key"><span aria-hidden="true"></span>Current level</span>
    </footer>
    <p class="journey-sr" role="status" data-journey-status></p>
  </div>`;
  document.body.append(dialog);
  button.setAttribute('aria-haspopup', 'dialog');
  button.setAttribute('aria-controls', dialog.id);
  button.setAttribute('aria-expanded', 'false');

  const select = (name) => dialog.querySelector(`[data-journey-${name}]`);
  const route = select('route');
  const chapterSelect = select('chapter');
  const back = select('back');
  const next = select('next');
  const close = select('close');
  let played;
  let chapter = 0;
  let chosenLevel = null;
  let backdropPressed = false;

  function showChapter(value) {
    chapter = value;
    const first = chapter * CHAPTER_SIZE + 1;
    let chapterStars = 0, tickets = 0;
    route.innerHTML = wide.map((_, index) => {
      const level = first + index;
      if (played.tickets?.[level]) tickets++;
      chapterStars += rating(played.stars?.[level]);
      return levelMarkup(level, index, played);
    }).join('');
    chapterSelect.value = String(chapter);
    back.disabled = chapter === 0;
    next.disabled = chapter === CHAPTERS - 1;
    select('stars').textContent = `${chapterStars} / ${CHAPTER_SIZE * 3} stars · ${tickets}/10 tickets`;
    const size = minimumFamily(chapter * CHAPTER_SIZE + 1);
    const rule = `${size}+ per colour`;
    select('topic').textContent = `${TOPICS[played.topic]} · ${rule}`;
    select('status').textContent = `${range(chapter)}, ${rule}`;
  }

  button.addEventListener('click', () => {
    if (dialog.open) return;
    played = getCurrent();
    const cleared = Object.entries(played.stars ?? {}).filter(([level, stars]) => (
      Number.isInteger(Number(level)) && Number(level) >= 1 && Number(level) <= LEVELS && rating(stars)
    )).length;
    select('progress').value = cleared;
    select('cleared').textContent = `${format.format(cleared)} / ${format.format(LEVELS)} cleared`;
    const {boards, streak} = played.daily;
    select('daily').textContent = boards.length === 3 ? 'Daily star earned!' : `Daily goal · ${boards.length}/3 boards`;
    const best = played.time === undefined ? '' : ' · Level ' + played.level + ' best ' + seconds(played.time);
    select('streak').textContent = (streak ? streak + ' day streak' : 'Clear three different levels') + best;
    dialog.querySelector('.daily-goal span').style.setProperty('--won', (boards.length * 100 / 3) + '%');
    showChapter(Math.floor((played.level - 1) / CHAPTER_SIZE));
    dialog.showModal();
    dialog.scrollTop = 0;
    close.focus({ preventScroll: true });
    button.setAttribute('aria-expanded', 'true');
  });

  close.addEventListener('click', () => dialog.close());
  back.addEventListener('click', () => {
    showChapter(chapter - 1);
    if (back.disabled) chapterSelect.focus();
  });
  next.addEventListener('click', () => {
    showChapter(chapter + 1);
    if (next.disabled) chapterSelect.focus();
  });
  chapterSelect.addEventListener('change', () => showChapter(Number(chapterSelect.value)));

  route.addEventListener('click', (event) => {
    const node = event.target.closest('[data-journey-level]');
    if (!node) return;
    chosenLevel = Number(node.dataset.journeyLevel);
    dialog.close();
  });

  dialog.addEventListener('pointerdown', (event) => { backdropPressed = event.target === dialog; });
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog && backdropPressed) dialog.close();
    backdropPressed = false;
  });
  dialog.addEventListener('close', () => {
    button.setAttribute('aria-expanded', 'false');
    button.focus({ preventScroll: true });
    const level = chosenLevel;
    chosenLevel = null;
    if (level !== null) chooseLevel(level);
  });
}
