import { dailyGoal, seconds } from './daily.mjs';
import { mountArena } from './arena.mjs';
import { clockFace, LIMIT_MS, roundClock, timeGrade } from './round-clock.mjs';
import { mountJourney } from './journey.mjs';
import { getGroups, minimumFamily } from './match-bank.mjs';
import { mountCurrent } from './current.mjs';
import { deals } from './deals.mjs';
import { mission, newTicket, onTarget, tally } from './tickets.mjs';
import { createMatch, gravity, hintMatch, powerLimit, previewSlide, slideTarget, turnLimit } from './match-engine.mjs';
import { dragAction, runAction } from './drag.mjs';
import { MAX_ROUND_MOVES, replayRound } from './round-replay.mjs';
import { createBurstLayer } from './burst.mjs';

const WIDTH = 5;
const CELLS = WIDTH * WIDTH;
const LIVES = 5;
const LEVELS = 1000;
const VERSION = 5;
const ROUNDS = 'mania-match:match:v5';
const STORAGE = 'mania-match:match:v1';
const TOPICS = { bollywood: ['Bollywood', 'film'], politics: ['Politics', 'history'], cricket: ['Cricket', 'cricket'] };
const KEYS = { ArrowLeft: 'left', ArrowUp: 'up', ArrowDown: 'down', ArrowRight: 'right' };
const POWERS = { wave: ['Wave', 'Clear one group'], tide: ['Tide', 'Clear up to two groups'], monsoon: ['Monsoon', 'Clear up to three groups'] };
const number = new Intl.NumberFormat();
const icon = (name) => `<svg aria-hidden="true" focusable="false"><use href="#i-${name}"/></svg>`;
const stars = () => icon('star').repeat(3);
// One visual identity for the whole family, including the answer.
const marks = ['◆', '★', '●', '▲', '✿', '■', '♥', '✚', '☀', '✦', '⬟', '⬢'];
const colours = ['Magenta', 'Turquoise', 'Gold', 'Blue', 'Purple', 'Emerald', 'Red', 'Silver', 'Lime', 'Orange', 'Sky blue', 'Rose'];
const waveIcon = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M2 12c3 0 4-4.4 7.5-4.4 3.2 0 3 3.8 6.4 3.8 2.4 0 3.5-2.6 6.1-2.6M2 17.5c3 0 4-3.1 7.5-3.1 3.2 0 3 3.15 6.4 3.15 2.4 0 3.5-2.1 6.1-2.1" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/></svg>';

const view = `
  <div class="match-shell">
    <div class="match-main">
      <header class="match-heading">
        <h1 id="match-title" class="match-sr"></h1>
        <div class="life-display">
          <p class="match-kicker" data-match-level></p>
          <span class="match-hearts" role="img"></span>
        </div>
        <div class="score-display">
          <span>Score</span>
          <strong data-match-score>0</strong>
          <small>Best <b data-match-best>0</b></small>
        </div>
        <div class="round-clock" role="timer" aria-live="off" data-phase="main">
          <span data-clock-label>Time</span>
          <strong data-clock-seconds>20s</strong>
          <button type="button" class="pause" aria-label="Pause game" title="Pause game" aria-haspopup="dialog"></button>
        </div>
        <div class="turns"><span>Moves</span><strong data-match-moves>20</strong></div>
      </header>
      <div class="reel" data-reel>
        <div class="pull" aria-label="Gravity"><span data-pull></span><b data-pull-name></b></div>
        <div class="ticket"><svg aria-hidden="true" viewBox="0 0 24 20"><path fill="#ffcb4a" stroke="#9e4b0f" stroke-width="1.4" d="M1 3h22v4a3 3 0 0 0 0 6v4H1v-4a3 3 0 0 0 0-6Z"/><path fill="#b14d00" d="m12 5 1.5 3.3 3.5.4-2.6 2.5.6 3.5-3-1.7-3 1.7.6-3.5L7 8.7l3.5-.4Z"/></svg>
          <span data-ticket></span>
        </div>
      </div>
      <div class="match-board" role="group" aria-label="Matching board" aria-describedby="match-board-description">
        <div class="match-grid"></div>
        <div class="match-nudge" hidden aria-hidden="true"><span></span></div>
        <div class="match-fx" aria-hidden="true"></div>
        <div class="match-result" hidden>
          <div class="match-result-card" role="group" aria-labelledby="match-result-title">
            <div class="match-result-stars" role="img">${stars()}</div>
            <h2 class="match-result-title" id="match-result-title"></h2>
            <p class="match-result-detail"></p>
            <button type="button" data-round-trivia aria-haspopup="dialog" hidden>
              <strong>Trivia <span data-round-count></span> ${icon('next')}</strong>
              <span data-round-fact></span>
            </button>
            <div class="match-result-actions">
              <button type="button" class="match-button match-primary" data-match-next>Play next level ${icon('next')}</button>
              <button type="button" class="match-button" data-match-replay hidden>Restart</button>
            </div>
          </div>
        </div>
      </div>
      <p class="match-sr" id="match-board-description">Drag through empty spaces or tap a tile then an open space in its row or column. Swipe from a gap to move the board. Use arrow keys to focus, Shift plus an arrow to slide, Enter or Space to select, and Escape to cancel.</p>
      <div class="match-toolbar">
        <div class="match-reader">
          <span class="match-reader-icon" aria-hidden="true">${icon('spark')}</span>
          <div class="match-reader-copy">
            <strong class="match-reader-title"></strong>
            <p class="match-reader-text"></p>
          </div>
        </div>
        <button type="button" class="match-power" data-match-power data-power="none" hidden disabled>
          <span class="match-power-icon">${waveIcon}</span>
          <span class="match-power-copy"><strong class="match-power-title"></strong><span class="match-power-detail"></span></span>
        </button>
      </div>
      <span class="match-sr" role="status" aria-atomic="true" data-match-announcement></span>
    </div>
    <aside class="match-side" aria-label="Topic, level, and progress">
      <section class="match-topics" aria-labelledby="match-topic-title">
        <h2 id="match-topic-title">Topic</h2>
        <div class="match-topic-list" role="group" aria-label="Topic">
          ${Object.entries(TOPICS).map(([id, [label, image]]) => `
            <button type="button" class="match-topic" data-match-topic="${id}" aria-pressed="false">
              ${icon(image)} <span>${label}</span>
            </button>`).join('')}
        </div>
      </section>
      <section class="match-objectives" aria-label="Round progress">
        <button type="button" class="match-hint orb" data-match-hint title="Hint" aria-label="Hint">${icon('hint')}</button>
        <div class="match-goal">
          <div class="goal-row">
            <span><b data-match-remaining></b> tiles left</span>
            <span class="match-minimum" data-match-minimum hidden></span>
            <span class="match-rating" role="img">${stars()}</span>
          </div>
          <progress aria-label="Tiles cleared" max="25"></progress>
        </div>
        <button type="button" class="match-restart orb" data-match-restart aria-label="Restart level" title="Restart level">${icon('restart')}</button>
        <button type="button" class="orb help-orb" data-help aria-label="How to play" title="How to play">?</button>
      </section>
    </aside>
  </div>
  <dialog class="intermission" aria-labelledby="pause-heading">
    <small data-pause-info></small>
    <h2 id="pause-heading">Intermission</h2>
    <p data-pause-goal></p>
    <div class="beat-option"><span>Background music</span><button type="button" role="switch" aria-checked="false" aria-label="Background music" data-music>Off</button></div>
    <button type="button" data-resume class="match-button match-primary">Resume play ${icon('next')}</button>
  </dialog>
  <dialog class="water-guide" aria-labelledby="rules-title">
    <button type="button" class="orb" aria-label="Close guide" data-guide-close>${icon('close')}</button>
    <h2 id="rules-title">How to play</h2>
    <p class="match-intro"></p>
    <p><b>Slide into a gap.</b> Drag along a row or column. Tiles stop at the first match or obstacle. You can also tap a tile and then a glowing space.</p>
    <p><b>Look for the star.</b> Select a tile. A gold star clears its whole colour, a plus joins a smaller group, and a dot moves the tile. The preview shows the first contact before gravity.</p>
    <p><b>20 seconds to clear the board.</b> Touch the board or use Hint to start. Tap the timer to pause or change the music. The clock pauses during blasts, powers, Help, Map and Trivia.</p>
    <p>Finish under 12 seconds for Brilliant, under 15 for Very good, under 18 for Good or by 20 for Okay. Your stars depend on lives.</p>
    <p><b>Follow the arrow.</b> After a match, tiles slide to fill gaps in the direction shown. Two arrows mean the direction changes. Each tenth level rotates through all four.</p>
    <p><b>Collect gold tickets.</b> Win with the bonus goal shown on the ticket to collect it on your map. A combo is several matches from one move. For a streak, make a match on consecutive moves. A first colour means your first move must match that colour. Powers count too. Missing a ticket never blocks the next level.</p>
    <p><b>Join a colour.</b> Touch matching tiles edge to edge. A partial match travels together. Bring the whole colour together for a blast. <b data-group-rule></b></p>
    <p><b>Shift the board.</b> Swipe from any empty space. On a keyboard, press Shift and an arrow. Tap the bulb for a move.</p>
    <p><b>Earn a power.</b> Four, five or six linked labels unlock Wave, Tide or Monsoon to help you clear colours. <span data-power-rule></span></p>
    <p>Each match refills your moves. This level gives you <b data-limit></b> moves between matches. Running out costs a life and clears up to five tiles for zero points. Keep five lives for three stars.</p>
    <p>Clear three different solo boards on the same day for a daily star. Earn one every day to keep your streak. Open Map to check your progress.</p>
    <p>Tap the current cleared level in Map to play it again. Use Trivia for your discoveries.</p>
    <details class="game-privacy">
      <summary>Privacy policy</summary>
      <p>BollyPop saves your settings, progress, moves, round times, scores and a random player ID on this device. The game has no ads or tracking.</p>
      ${location.protocol === 'file:' ? `
        <p>This offline edition never sends your game data to a server. In connected builds, Challenge a friend opens your browser and a separate online profile. Your device’s backup settings may apply.</p>
        <p>To erase local saves, clear app storage, delete the app or clear this file’s browser data. For help with a mobile copy, use the developer contact on its store page.</p>
      ` : `
        <p>When you win, this site sends your player ID, topic, level, board seed and moves to its results service to verify and save your best score. Offline wins can sync when you reconnect.</p>
        <p>Online challenges use a private browser cookie. The game server stores your eight-character public code, friendships, blocks and online activity. Friends can see that you are in the lobby. Your rival sees your code and score. Match inputs and results are kept for up to a day. Use the friend menu to remove or block players.</p>
        <p>Clearing site data erases local saves and pending results. Previously saved scores stay on the server. Contact the site operator about removing them.</p>
      `}
    </details>
  </dialog>
  <dialog id="trivia" aria-labelledby="trivia-title">
    <header><div><small data-facts-round></small><h2 id="trivia-title">Your trivia</h2></div>
      <button class="icon-button" type="button" data-facts-close aria-label="Close trivia">${icon('close')}</button>
    </header>
    <p data-facts-intro></p><ol></ol>
  </dialog>`;

function read(key) {
  try {
    return JSON.parse(localStorage.getItem(key));
  } catch {
    return null;
  }
}

function save(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // The current session can still play when local storage is unavailable.
  }
}

function validLevel(level) {
  return Number.isInteger(level) && level >= 1 && level <= LEVELS;
}

function validIndex(index) {
  return Number.isInteger(index) && index >= 0 && index < CELLS;
}

function readProgress() {
  const value = read(STORAGE);
  const progress = { topic: Object.hasOwn(TOPICS, value?.topic) ? value.topic : 'bollywood', levels: {}, stars: {}, best: {}, tickets: {} };
  for (const topic of Object.keys(TOPICS)) {
    const level = value?.levels?.[topic];
    const best = value?.best?.[topic];
    progress.levels[topic] = validLevel(level) ? level : 1;
    progress.best[topic] = Number.isSafeInteger(best) && best >= 0 ? best : 0;
    progress.tickets[topic] = {};
    for (const [key, earned] of Object.entries(value?.tickets?.[topic] ?? {})) {
      if (earned === true && validLevel(Number(key))) progress.tickets[topic][Number(key)] = true;
    }
    progress.stars[topic] = {};
    for (const [key, rating] of Object.entries(value?.stars?.[topic] ?? {})) {
      if (validLevel(Number(key)) && Number.isInteger(rating) && rating >= 1 && rating <= 3) {
        progress.stars[topic][Number(key)] = rating;
      }
    }
  }
  progress.daily = dailyGoal(value?.daily);
  progress.times = {};
  for (const [id, time] of Object.entries(value?.times ?? {})) {
    if (/^(bollywood|cricket|politics):([1-9]\d{0,2}|1000)$/.test(id) &&
        Number.isFinite(time) && time >= 0 && time <= LIMIT_MS) progress.times[id] = time;
  }
  return progress;
}

function restorePlaythrough(groups, level, saved, migrating) {
  if (!saved || ![4, VERSION].includes(saved.version)) return null;
  const facts = [], ticket = newTicket();
  try {
    const game = replayRound(groups, level, saved, (before, events) => {
      facts.push(...collectFacts(groups, before, events));
      tally(ticket, before, events);
    });
    // Do not grade a 90-second win on the new scale. Give unfinished
    // classic boards one fresh clock when moved to the shorter format.
    const clock = roundClock(migrating ? null : saved.elapsedMs);
    if (game.state.status === 'playing' && clock.elapsed() > LIMIT_MS) game.state.status = 'lost';
    return { ...game, facts, clock, ticket, rules:saved.version };
  } catch {
    return null;
  }
}

function openPlaythrough(topic, level, key, reset) {
  const groups = getGroups(topic, level);
  const relation = groups[0].relation;
  const route = deals[topic][level-1];
  const task = mission(level, route);
  if (!reset) {
    const current = read(key);
    const prior = !current && (read(`mania-match:match:v4:${topic}:${level}`) ||
      (level <= 20 && read(`mania-match:match:v3:${topic}:${level}`)));
    const old = prior?.version === 3 ? { ...prior, version:4 } : prior;
    const saved = current ?? (old?.moves?.length ? old : null);
    const restored = restorePlaythrough(groups, level, saved, !current);
    if (restored) return { ...restored, relation, groups, task };
  }
  const seed = route[0];
  return { state:createMatch(groups, seed, level, true), seed, moves:[], relation, groups, facts:[],
    clock:roundClock(), ticket:newTicket(), rules:VERSION, task };
}

// Only scored groups unlock facts. Read before each clear, including
// cascades. Moves are the only persisted record, so a replay restores trivia.
function collectFacts(groups, before, events) {
  const facts = [];
  for (const event of events) {
    if (event.type === 'miss') break;
    if (event.type === 'pair' || event.type === 'blast') {
      // Stable book order within a group, independent of the board shape.
      const id = before[event.indices[0]].group;
      const group = groups[id];
      const labels = new Set(event.indices.flatMap(i => [before[i].text, ...(before[i].packed ?? [])]));
      for (const [slot, label] of group.clues.entries()) {
        if (!labels.has(label)) continue;
        facts.push({ text: group.facts[slot], page: group.sources[slot].page, group: id });
      }
    }
    before = event.cells;
  }
  return facts;
}

function sound(detail) {
  window.dispatchEvent(new CustomEvent('arcade-sound', { detail }));
}

function adjacent(a, b) {
  return validIndex(a) && validIndex(b) &&
    Math.abs(Math.floor(a / WIDTH) - Math.floor(b / WIDTH)) + Math.abs(a % WIDTH - b % WIDTH) === 1;
}

function cardName(tile) {
  const held = tile?.packed ? `, ${tile.packed.length + 1} joined` : '';
  return tile ? `${tile.text}, ${colours[tile.group]}, ${tile.kind}${held}` : 'Empty';
}

function tint(tile) {
  return tile.group;
}

function piece(tile) {
  const element = document.createElement('span');
  element.className = 'match-piece';
  element.dataset.kind = tile.kind;
  element.dataset.tint = tint(tile);
  element.setAttribute('aria-hidden', 'true');

  const marker = document.createElement('span');
  marker.className = 'match-tile-icon';
  const glyph = document.createElement('span');
  glyph.className = 'match-glyph';
  glyph.textContent = marks[tile.group];
  marker.append(glyph);
  const label = document.createElement('span');
  label.className = 'match-tile-label';
  label.textContent = tile.text;
  if (/[^\s-]{8,}/u.test(tile.text) || tile.text.length > 15) label.dataset.longWord = 'true';
  if (/[^\s-]{12,}/u.test(tile.text) || tile.text.length > 24) label.dataset.extraLongWord = 'true';
  element.append(marker, label);
  if (tile.packed?.length) {
    const badge = document.createElement('span');
    badge.className = 'match-stack';
    element.dataset.packed = tile.packed.length + 1;
    badge.textContent = `×${element.dataset.packed}`;
    element.append(badge);
  }

  return element;
}

function tileKey(tile) {
  return tile ? [tile.id, tile.group, tile.kind, tile.text, ...(tile.packed ?? [])].join('|') : '';
}

function cellFrom(node) {
  return node?.closest?.('button.match-cell');
}

function starRating(node, count) {
  node.setAttribute('aria-label', `${count} of 3 stars`);
  Array.from(node.children, (star, index) => star.classList.toggle('is-empty', index >= count));
}

function activateButton(button, action) {
  let touch = null;
  let used = null;
  button.addEventListener('pointerdown', (event) => {
    if (event.isPrimary) used = null;
    if (event.isPrimary && event.pointerType === 'touch') touch = event.pointerId;
  });
  button.addEventListener('pointercancel', (event) => {
    if (touch === event.pointerId) touch = null;
  });
  button.addEventListener('pointerup', (event) => {
    if (touch !== event.pointerId) return;
    touch = null;
    if (button.disabled || !button.contains(document.elementFromPoint(event.clientX, event.clientY))) return;
    used = { id: event.pointerId, until: performance.now() + 500 };
    action();
  });
  button.addEventListener('click', (event) => {
    if (used && event.detail > 0 && performance.now() < used.until &&
        (event.pointerId === undefined || event.pointerId === used.id)) {
      event.preventDefault();
      used = null;
      return;
    }
    if (!button.disabled) action(event);
  });
}

export function mountMatch(host, onWin) {
  host.innerHTML = view;
  mountCurrent();
  host.setAttribute('aria-labelledby', 'match-title');
  const get = (selector) => host.querySelector(selector);
  const board = get('.match-board');
  const grid = get('.match-grid');
  const nudge = get('.match-nudge');
  const factsButton = document.querySelector('.match-facts');
  const trivia = get('#trivia');
  const roundTrivia = get('[data-round-trivia]');
  const fx = get('.match-fx');
  const bursts = createBurstLayer(fx);
  const result = get('.match-result');
  const next = get('[data-match-next]');
  const replay = get('[data-match-replay]');
  const hint = get('[data-match-hint]');
  const powerButton = get('[data-match-power]');
  const powerTitle = get('.match-power-title');
  const powerDetail = get('.match-power-detail');
  const guide = get('.water-guide');
  const intermission = get('.intermission');
  const pause = get('.pause');
  const hearts = get('.match-hearts');
  const readerTitle = get('.match-reader-title');
  const readerText = get('.match-reader-text');
  const readerIcon = get('.match-reader-icon');
  const announcement = get('[data-match-announcement]');
  const topicButtons = Array.from(host.querySelectorAll('[data-match-topic]'));
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const progress = readProgress();
  const rounds = new Map();
  const animations = new Set();
  const entrances = new Set();
  const sparks = new Set();

  const cells = Array.from({ length: CELLS }, (_, index) => {
    const cell = document.createElement('button');
    cell.type = 'button';
    cell.className = 'match-cell';
    cell.dataset.index = index;
    return cell;
  });
  grid.append(...cells);
  const heartNodes = Array.from({ length: LIVES }, () => {
    const heart = document.createElement('span');
    heart.innerHTML = icon('heart');
    hearts.append(heart);
    return heart;
  });

  let topic = progress.topic;
  let level = progress.levels[topic];
  let playthrough;
  let painted = [];
  let cursor = 0;
  let selected = -1;
  let hinted = null;
  let preview = -1;
  let gesture = null;
  let ghost = null;
  let suppression = null;
  let busy = false;
  let pending = null;
  let version = 0;
  const timer = get('.round-clock');
  const timerLabel = get('[data-clock-label]');
  const timerValue = get('[data-clock-seconds]');
  let clockTick;
  let away = false;

  function hiddenBoard() {
    return arena.visible() || document.body.classList.contains('opening') || away || document.hidden || intermission.open || guide.open || trivia.open || journey.open;
  }

  function paintClock(ms) {
    const face = clockFace(ms ?? 0);
    timer.dataset.phase = face.phase;
    timerLabel.textContent = 'Time';
    timerValue.textContent = face.seconds + 's';
    timer.style.setProperty('--time-left', face.fraction * 100 + '%');
    timer.setAttribute('aria-label', face.phase === 'expired' ? 'Time is up' :
      'Time, ' + face.seconds + ' seconds left');
    return face;
  }

  function expire() {
    clearTimeout(clockTick);
    playthrough.clock.pause(LIMIT_MS + 1);
    playthrough.state.status = 'lost';
    cancelGesture();
    stopAnimations();
    clearSelection();
    paint(playthrough.state.cells);
    paintClock(LIMIT_MS + 1);
    stats();
    persist();
    sound('miss');
    updateResult(!hiddenBoard());
  }

  function tick() {
    clearTimeout(clockTick);
    const { clock } = playthrough;
    const ms = clock.elapsed();
    if (ms > LIMIT_MS) return expire();
    const previous = timer.dataset.phase;
    const face = paintClock(ms);
    if (!clock.running) return;
    if (face.phase === 'urgent' && face.seconds && previous !== 'expired') {
      if (previous !== 'urgent') announcement.textContent = 'Final 5 seconds!';
      if (timer.dataset.beep !== String(face.seconds)) {
        timer.dataset.beep = String(face.seconds);
        sound('tick');
      }
    } else delete timer.dataset.beep;
    clockTick = setTimeout(tick, face.delay);
  }

  function pauseClock() {
    if (!playthrough?.clock.running) return;
    clearTimeout(clockTick);
    playthrough.clock.pause();
    if (playthrough.clock.elapsed() > LIMIT_MS) return expire();
    persist();
  }

  function syncClock() {
    if (arena.live()) return;
    if (busy || hiddenBoard()) return pauseClock();
    const { clock, state } = playthrough;
    if (state.status === 'playing' && clock.elapsed() !== null && !clock.running) {
      clock.start();
      tick();
    }
  }

  function startClock() {
    if (hiddenBoard() || playthrough.state.status !== 'playing') return false;
    if (arena.live()) return arena.canMove();
    const { clock } = playthrough;
    if (busy) return true;
    if (!clock.running) {
      clock.start();
      tick();
    }
    if (clock.elapsed() > LIMIT_MS) {
      expire();
      return false;
    }
    return true;
  }

  function report(title, detail, image = 'spark') {
    readerTitle.textContent = title;
    readerText.textContent = detail;
    if (readerIcon.dataset.icon !== image) {
      readerIcon.dataset.icon = image;
      readerIcon.innerHTML = icon(image);
    }
    const message = detail ? `${title}. ${detail}` : title;
    if (announcement.textContent !== message) announcement.textContent = message;
  }

  function showNeighbours(values) {
    const sides = [['north', -WIDTH], ['south', WIDTH], ['west', -1], ['east', 1]];
    for (const [i, cell] of cells.entries()) {
      const tile = values[i];
      for (const [side, step] of sides) {
        const j = i + step;
        cell.classList.toggle(`is-${side}`, Boolean(tile && adjacent(i, j) && values[j]?.group === tile.group));
      }
    }
  }

  function highlight() {
    const source = gesture?.moved ? gesture.index : selected;
    const picking = !busy && painted[source];
    grid.classList.toggle('picking', Boolean(picking));
    nudge.hidden = !hinted || Boolean(gesture?.moved) || Boolean(picking);
    if (!nudge.hidden) {
      const { a, b } = hinted;
      const x = b % WIDTH + .5;
      const y = Math.floor(b / WIDTH) + .5;
      const pointer = nudge.firstElementChild;
      pointer.style.left = `${x * 100 / WIDTH}%`;
      pointer.style.top = `${y * 100 / WIDTH}%`;
      const vertical = Math.abs(b - a) >= WIDTH;
      pointer.textContent = vertical ? (b > a ? '↓' : '↑') : (b > a ? '→' : '←');
    }
    for (const [index, cell] of cells.entries()) {
      if (hinted?.a === index) cell.dataset.route = 'start';
      else if (hinted?.b === index) cell.dataset.route = 'end';
      else if (cell.dataset.route) delete cell.dataset.route;
      const effect = picking && !painted[index] ? previewSlide(playthrough.state, source, index) : null;
      if (effect) {
        cell.dataset.landing = effect;
        cell.setAttribute('aria-description', { slide:'Move here', join:'Join tiles here', blast:'Clear colour here' }[effect]);
      } else if (cell.dataset.landing) {
        delete cell.dataset.landing;
        cell.removeAttribute('aria-description');
      }
      cell.classList.toggle('is-open', Boolean(effect));
      cell.classList.toggle('is-selected', selected === index);
      cell.classList.toggle('is-related', Boolean(picking && painted[index]?.group === painted[source].group));
      cell.classList.toggle('is-preview', preview === index);
      cell.classList.toggle('is-hinted', hinted?.a === index || hinted?.b === index);
      cell.classList.toggle('is-dragging', gesture?.moved === true && gesture.index === index);
      cell.tabIndex = index === cursor ? 0 : -1;
      cell.setAttribute('aria-pressed', String(selected === index));
    }
  }

  function paint(values) {
    for (const [index, tile] of values.entries()) {
      const cell = cells[index];
      if (tileKey(tile) === tileKey(painted[index]) && cell.dataset.kind !== undefined) continue;
      cell.dataset.kind = tile?.kind ?? 'empty';
      if (tile) cell.dataset.tint = tint(tile);
      else delete cell.dataset.tint;
      cell.setAttribute('aria-label', `${cardName(tile)}, row ${Math.floor(index / WIDTH) + 1}, column ${index % WIDTH + 1}`);
      if (tile) cell.title = tile.text;
      else cell.removeAttribute('title');
      cell.replaceChildren(...(tile ? [piece(tile)] : []));
    }
    painted = values;
    showNeighbours(values);
    highlight();
  }

  function clearSelection() {
    selected = -1;
    hinted = null;
    preview = -1;
    highlight();
  }

  function focusCell(index = cursor) {
    cursor = index;
    highlight();
    cells[index].focus({ preventScroll: true });
  }

  function showTicket() {
    const { state, ticket, task, rules } = playthrough;
    const { type, goal } = task;
    const now = gravity(state);
    const after = gravity(state, 1);
    const arrow = { left:'←', up:'↑', right:'→', down:'↓' };
    const fixed = now === after;
    get('[data-pull]').textContent = arrow[now];
    get('[data-pull-name]').textContent = fixed ? 'Gravity' : 'Next ' + arrow[after];
    get('.pull').setAttribute('aria-label', 'Gravity ' + now + (fixed ? '' : ', then ' + after));
    const reel = get('[data-reel]');
    const earned = rules === VERSION && state.status === 'won' && onTarget(task,ticket);
    const achieved = rules === VERSION && type !== 'par' && type !== 'finale' && onTarget(task,ticket);
    reel.dataset.done = String(earned || achieved);
    const names = {
      power: goal === 1 ? 'Use a power' : 'Use ' + goal + ' powers',
      first: 'Match ' + marks[goal] + ' ' + colours[goal] + ' first',
      run: 'Match ' + goal + ' turns in a row',
      chain: goal + ' matches in one move',
      par: 'Win in ' + goal + ' moves',
      finale: 'Finale · Win in ' + goal + ' moves',
    };
    const count = { power:ticket.powers, run:ticket.run, chain:ticket.chain, par:state.moves, finale:state.moves };
    const missed = type === 'first' ? state.moves && !achieved :
      (type === 'par' || type === 'finale') && state.moves >= goal && !earned;
    const text = rules !== VERSION ? 'Classic board' :
      earned ? 'Gold ticket won!' : state.status !== 'playing' ? 'Ticket missed' :
      achieved ? 'Clear to claim ticket' : missed ? 'Ticket missed · Keep going' :
      names[type] + (state.moves && type !== 'first' ? ' · ' + count[type] + '/' + goal : '');
    get('[data-ticket]').textContent = text;
    reel.dataset.finale = String(level % 10 === 0);
  }

  function stats() {
    showTicket();
    const { state } = playthrough;
    get('#match-title').textContent = TOPICS[topic][0];
    get('[data-match-level]').textContent = `Level ${number.format(level)}`;
    get('.match-intro').textContent = playthrough.relation;
    const size = minimumFamily(level);
    const minimum = get('[data-match-minimum]');
    minimum.hidden = size === 2;
    minimum.textContent = `${size}+`;
    minimum.setAttribute('aria-label', `At least ${size} labels per colour`);
    get('[data-group-rule]').textContent = `Each colour starts with at least ${size} labels, including the answer.`;
    const cap = powerLimit(state);
    get('[data-power-rule]').textContent = cap === 1 ? 'A power helps with one colour at this level.' :
      `A power helps with up to ${cap} colours at this level.`;
    get('[data-match-score]').textContent = number.format(state.score);
    arena.score(state.score);
    get('[data-match-best]').textContent = number.format(progress.best[topic]);
    get('[data-match-remaining]').textContent = number.format(state.remaining);
    const turns = get('[data-match-moves]');
    turns.textContent = state.movesLeft;
    get('[data-limit]').textContent = turnLimit(level, state.beat !== undefined);
    turns.parentNode.style.setProperty('--reserve', (100 * state.movesLeft / turnLimit(level, state.beat !== undefined)) + '%');
    turns.parentNode.classList.toggle('is-low', state.movesLeft <= Math.min(5, turnLimit(level, state.beat !== undefined) / 2));
    factsButton.querySelector('b').textContent = playthrough.facts.length || '';
    factsButton.setAttribute('aria-label', `Review trivia, ${playthrough.facts.length} collected`);
    const bar = get('.match-goal progress');
    bar.max = state.initial;
    bar.value = state.initial - state.remaining;
    bar.setAttribute('aria-valuetext', `${bar.value} of ${bar.max} tiles cleared`);
    hearts.setAttribute('aria-label', `${state.lives} of ${LIVES} lives`);
    heartNodes.forEach((heart, index) => heart.classList.toggle('is-empty', index >= state.lives));
    starRating(get('.match-rating'), progress.stars[topic][level] ?? 0);
    const power = POWERS[state.power];
    const powerDetailText = cap === 1 ? 'Clear one group' : cap === 2 && state.power === 'monsoon'
      ? 'Clear up to two groups' : power?.[1];
    powerButton.dataset.power = state.power ?? 'none';
    powerButton.disabled = !power || state.status !== 'playing';
    powerButton.hidden = powerButton.disabled;
    powerButton.classList.toggle('is-ready', !powerButton.disabled);
    powerTitle.textContent = power?.[0] ?? 'Water power';
    powerDetail.textContent = power ? powerDetailText : 'Join 4+ tiles';
    powerButton.setAttribute('aria-label', power ? `Use ${power[0]}. ${powerDetailText}.` : 'Water power. Join 4+ tiles.');
  }

  function persist() {
    if (arena.live()) return;
    const { state, seed, moves, clock } = playthrough;
    const key = `${ROUNDS}:${topic}:${level}`;
    rounds.set(key, playthrough);
    progress.levels[topic] = level;
    progress.best[topic] = Math.max(progress.best[topic], state.score);
    if (state.stars) progress.stars[topic][level] = Math.max(progress.stars[topic][level] ?? 0, state.stars);
    if (state.status === 'won' && playthrough.rules === VERSION && onTarget(playthrough.task, playthrough.ticket)) {
      progress.tickets[topic][level] = true;
    }
    save(key, { version: playthrough.rules, seed, moves, legacyTurns: playthrough.legacyTurns, elapsedMs: clock.elapsed() });
    save(STORAGE, progress);
  }

  function updateResult(shouldFocus = false) {
    const { state } = playthrough;
    host.dataset.finished = String(state.status !== 'playing');
    pause.hidden = state.status !== 'playing' || arena.live();
    if (arena.live()) {
      result.hidden = true;
      grid.inert = state.status !== 'playing';
      return;
    }
    const finished = state.status !== 'playing';
    const won = state.status === 'won';
    result.hidden = !finished;
    get('[data-match-restart]').style.visibility = finished ? 'hidden' : '';
    result.classList.toggle('is-won', won);
    grid.inert = finished;
    hint.disabled = finished;
    roundTrivia.hidden = !finished || !playthrough.facts.length;
    const endFact = get('[data-round-fact]');
    endFact.textContent = '';
    if (!finished) return;
    if (playthrough.facts.length) {
      // Feature one fact from the biggest group, with the whole collection
      // available by choice. Nothing interrupts the next level.
      const sizes = new Map();
      for (const { group } of playthrough.facts) sizes.set(group, (sizes.get(group) ?? 0) + 1);
      const biggest = Math.max(...sizes.values());
      endFact.textContent = playthrough.facts.find(fact => sizes.get(fact.group) === biggest).text;
      get('[data-round-count]').textContent = `· ${playthrough.facts.length} collected`;
    }
    const elapsed = playthrough.clock.elapsed();
    const grade = won ? timeGrade(elapsed) : null;
    const title = won ? (grade ? grade + '!' : 'Level cleared') : elapsed > LIMIT_MS ? 'Time’s up!' : 'Out of lives';
    // Truncate to avoid rounding a finish up to the next grade boundary.
    const duration = elapsed === null ? '' : (Math.floor(Math.min(elapsed, LIMIT_MS) / 100) / 10).toFixed(1) + 's · ';
    get('.match-result-title').textContent = title;
    get('.match-result-detail').textContent = `${duration}${number.format(state.score)} points · ${number.format(state.moves)} ${state.moves === 1 ? 'move' : 'moves'}`;
    get('.match-result-stars').hidden = !won;
    starRating(get('.match-result-stars'), state.stars);
    next.hidden = !won || level >= LEVELS;
    replay.hidden = !next.hidden;
    replay.classList.toggle('match-primary', next.hidden);
    const time = progress.times[topic + ':' + level];
    const daily = dailyGoal(progress.daily);
    const target = daily.boards.length === 3 ? `Daily star · ${daily.streak} day streak` : `Daily goal · ${daily.boards.length}/3 boards`;
    if (won && time !== undefined) report(playthrough.faster ? 'New best time!' : 'Level best · ' + seconds(time),
      playthrough.faster ? seconds(time) + ' · ' + target : target, 'star');
    else report(title, won ? `You earned ${state.stars} stars.` : `${state.remaining} tiles left. Try a power or swipe from a gap.`, won ? 'star' : 'heart');
    if (shouldFocus) {
      (next.hidden ? replay : next).focus({ preventScroll: true });
      if (won && !reducedMotion.matches) confetti();
    }
  }

  function confetti() {
    for (let i = 0; i < 26; i++) {
      const spark = document.createElement('i');
      spark.className = 'confetti';
      spark.setAttribute('aria-hidden', 'true');
      spark.style.left = (i * 39 % 100) + '%';
      spark.style.backgroundColor = ['#ffb121','#fb4d93','#22dadf','#b881ff','#ffe875'][i % 5];
      result.append(spark);
      void animate(spark, [
        { transform:'translateY(-12px) rotate(0deg)' },
        { opacity:1, offset:.55 },
        { transform:`translate(${i % 2 ? -30 : 30}px, min(90vw,540px)) rotate(${340 + i * 17}deg)`, opacity:0 },
      ], 760 + i % 7 * 105, 'ease-in').then(() => spark.remove());
    }
  }

  function moveText({ a, b }) {
    const tile = playthrough.state.cells[a];
    if (!tile) return 'Slide a tile into a gap.';
    const vertical = Math.abs(b - a) >= WIDTH;
    const direction = vertical ? (a < b ? 'down' : 'up') : (a < b ? 'right' : 'left');
    const n = Math.abs(b - a) / (vertical ? WIDTH : 1);
    return `Slide ${tile.text} ${n === 1 ? 'one space' : n + ' spaces'} ${direction}.`;
  }

  function showHint(move, title = 'Hint') {
    if (!move) return false;
    selected = -1;
    hinted = move;
    highlight();
    report(title, moveText(move), 'hint');
    return true;
  }

  function starterHint() {
    const { state } = playthrough;
    return level === 1 && state.moves < 2 ? hintMatch(state) : null;
  }

  function idle() {
    if (!showHint(starterHint(), 'Slide into the glow')) {
      const size = minimumFamily(level);
      if (size > 2) report(`${size}+ per colour`, 'Bring every label of a colour together to blast.', 'spark');
      else report('Find a clear path', 'Slide one tile or swipe from a gap.', 'clue');
    }
  }

  function finishEntrance() {
    for (const effect of entrances) effect.cancel();
    entrances.clear();
  }

  // The first touch takes over immediately, even during the deal.
  function deal() {
    if (reducedMotion.matches) return;
    cells.forEach((cell, index) => {
      const piece = cell.firstElementChild;
      if (!piece?.animate) return;
      const delay = 22 * Math.floor(index / WIDTH) + 15 * (index % WIDTH);
      const effect = piece.animate([
        { transform: 'translateY(-28%) scale(.56)', opacity: 0 },
        { transform: 'translateY(4%) scale(1.04,.96)', opacity: 1, offset: .7 },
        { transform: 'translateY(0) scale(1)', opacity: 1 },
      ], { duration: 310, delay, easing: 'cubic-bezier(.15,.56,.38,1)', fill: 'backwards' });
      entrances.add(effect);
      effect.finished.then(() => entrances.delete(effect), () => entrances.delete(effect));
    });
  }

  function stopAnimations() {
    finishEntrance();
    for (const spark of sparks) spark.remove();
    sparks.clear();
    version += 1;
    for (const animation of animations) animation.cancel();
    animations.clear();
    pending = null;
    bursts.reset();
    fx.replaceChildren();
    grid.classList.remove('in-motion');
    busy = false;
    board.removeAttribute('aria-busy');
  }

  function cancelGesture(swallowClick = true) {
    const tracking = gesture;
    gesture = null;
    if (ghost) {
      ghost.node.remove();
      ghost.original.style.visibility = '';
      ghost = null;
    }
    if (tracking) {
      for (const i of tracking.offsets.keys()) cells[i].firstElementChild.style.transform = '';
    }
    preview = -1;
    if (tracking && swallowClick) suppression = { id: tracking.id, until: performance.now() + 500 };
    if (tracking?.cell.hasPointerCapture(tracking.id)) tracking.cell.releasePointerCapture(tracking.id);
    highlight();
  }

  function showRound(newTopic, newLevel, reset = false, live = null) {
    pauseClock();
    const fromResult = result.contains(document.activeElement);
    const newDeal = playthrough && (newTopic !== topic || newLevel !== level || reset);
    if (newDeal) sound('start');
    cancelGesture();
    stopAnimations();
    topic = newTopic;
    level = newLevel;
    if (!live) progress.topic = topic;
    host.dataset.topic = topic;
    const key = `${ROUNDS}:${topic}:${level}`;
    if (live) {
      const groups = getGroups(topic,level);
      const route = deals[topic][level-1];
      const saved = {version:VERSION, moves:live.moves.slice(), seed:route[0]};
      playthrough = { ...restorePlaythrough(groups,level,saved,false), groups,
        relation:groups[0].relation, task:mission(level,route) };
    } else playthrough = (!reset && rounds.get(key)) || openPlaythrough(topic, level, key, reset);
    persist();
    const { state } = playthrough;
    cursor = Math.max(0, state.cells.findIndex(Boolean));
    clearSelection();
    paint(state.cells);
    stats();
    for (const button of topicButtons) button.setAttribute('aria-pressed', String(button.dataset.matchTopic === topic));
    paintClock(playthrough.clock.elapsed());
    syncClock();
    updateResult(fromResult);
    if (state.status === 'playing') {
      idle();
      if (state.moves === 0) deal();
      if (fromResult) focusCell();
    }
  }

  function animate(node, keyframes, duration, easing = 'ease-out') {
    if (!node || reducedMotion.matches || !node.animate) return Promise.resolve();
    const animation = node.animate(keyframes, { duration, easing, fill: 'both' });
    animations.add(animation);
    return animation.finished.catch(() => {}).finally(() => {
      if (animations.delete(animation)) animation.cancel();
    });
  }

  function layout() {
    const area = fx.getBoundingClientRect();
    return cells.map((cell) => {
      const box = cell.getBoundingClientRect();
      return { x: box.left - area.left, y: box.top - area.top, width: box.width, height: box.height };
    });
  }

  function place(node, bounds) {
    node.style.left = `${bounds.x}px`;
    node.style.top = `${bounds.y}px`;
    node.style.width = `${bounds.width}px`;
    node.style.height = `${bounds.height}px`;
    fx.append(node);
  }

  // Keep each tile in its own compositor layer until the paint that commits
  // the turn. All movers land together so none reappear at their old slot.
  async function moveCards(event, bounds, offsets, power, pace) {
    if (reducedMotion.matches || !bounds[0].width || !event.moves.length) return;
    const moves = event.moves;
    const fall = event.type === 'fall';
    const drop = fall ? Math.max(...moves.map(m => Math.abs(m.to - m.from) / (m.to % WIDTH === m.from % WIDTH ? WIDTH : 1))) : 0;
    const duration = fall ? 119 + 30 * drop : power ? 86 : offsets.size ? 90 : 141;
    const motion = [];
    const at = (x, y, scale = '') => `translate3d(${x}px,${y}px,0) ${scale}`;
    for (const { from, to } of moves) {
      const original = cells[from].firstElementChild;
      if (!original) continue;
      const origin = offsets.get(from) ?? { x: 0, y: 0 };
      const start = bounds[from], end = bounds[to];
      const x = end.x - start.x, y = end.y - start.y;
      const ease = fall ? 'linear' : 'cubic-bezier(.2,.68,.26,1)';
      const frames = [{ transform: at(origin.x, origin.y) }];
      if (fall) {
        frames[0].easing = 'cubic-bezier(.32,0,.77,.48)';
        frames.push(
          { transform: at(x + 2 * Math.sign(x), y + 2 * Math.sign(y), x ? 'scale(.91,1.06)' : 'scale(1.06,.91)'), offset: .72, easing: 'ease-out' },
          { transform: at(x - 2 * Math.sign(x), y - 2 * Math.sign(y), x ? 'scale(1.03,.98)' : 'scale(.98,1.03)'), offset: .88 },
        );
      }
      frames.push({ transform: at(x, y) });
      motion.push(animate(original, frames, duration * pace, ease));
    }
    await Promise.all(motion);
    if (fall) sound({ type: 'fall', size: moves.length });
  }

  async function celebrate(bounds, index, chain, points, tag) {
    if (reducedMotion.matches || !points) return;
    const area = bounds[index];
    const label = document.createElement('span');
    label.className = 'match-pop';
    label.dataset.tint = painted[index]?.group;
    label.textContent = '+' + points;
    if (tag || chain > 1) {
      const caption = document.createElement('b');
      caption.textContent = chain > 1 ? 'Combo ×' + chain : tag;
      label.prepend(caption);
    }
    const left = Math.min(bounds[4].x + area.width - 48, Math.max(52, area.x + area.width * .5));
    const top = Math.max(55, area.y + area.height * .43);
    label.style.left = `${left}px`;
    label.style.top = `${top}px`;
    fx.append(label);
    await animate(label, [
      { transform: 'translate(-50%, 5%) scale(.5)', opacity: 0, offset: .12 },
      { transform: 'translate(-50%, -42%) scale(1.16)', opacity: 1, offset: .32 },
      { transform: 'translate(-50%, -78%) scale(1)', opacity: 1, offset: .73 },
      { transform: 'translate(-50%, -132%) scale(.93)', opacity: 0 },
    ], 650, 'linear');
    label.remove();
  }

  // A short arc from the colour that cleared into the score counter.
  // These are outside the board's clip and never participate in hit tests.
  function collectStars(bounds, count) {
    const boardBox = fx.getBoundingClientRect();
    const score = get('[data-match-score]').getBoundingClientRect();
    const x = boardBox.left + bounds.x + bounds.width / 2;
    const y = boardBox.top + bounds.y + bounds.height / 2;
    const dx = score.left + score.width / 2 - x, dy = score.top + score.height / 2 - y;
    for (let i = 0; i < count; i++) {
      const star = document.createElement('span');
      star.className = 'flying-star';
      star.innerHTML = icon('star');
      star.style.left = `${x}px`;
      star.style.top = `${y}px`;
      document.body.append(star);
      sparks.add(star);
      const arc = (i - (count - 1) / 2) * 55;
      void animate(star, [
        { transform: 'scale(0)', opacity: 0, offset: .15 },
        { transform: `translate(${arc}px,-34px) rotate(65deg) scale(1.08)`, opacity: 1, offset: .39 },
        { transform: `translate(${dx * .5 + arc}px,${dy * .56 - 35}px) rotate(148deg) scale(.88)`, opacity: 1, offset: .76 },
        { transform: `translate(${dx}px,${dy}px) rotate(255deg) scale(.4)`, opacity: 0 },
      ], 560 + i * 68, 'linear').then(() => {
        star.remove();
        sparks.delete(star);
      });
    }
  }

  async function detonate(event, bounds, combo, power, pace) {
    const { indices, size, type, points } = event;
    const [anchor] = indices;
    const merge = type === 'merge';
    const group = painted[anchor].group;
    sound({ type, size, combo });
    if (reducedMotion.matches) return;
    // The particle tail and floating points may outlive the turn. Only
    // the contraction of the actual pieces should hold up gravity.
    bursts.burst({ bounds, indices, group, size, combo, merge, power });
    void celebrate(bounds, anchor, combo, points, !merge && size > 2 ? size + ' blast!' : '');
    if (!merge) collectStars(bounds[anchor], size >= 5 ? 3 : size >= 3 ? 2 : 1);
    if (size >= 4 && !merge) {
      void animate(board, [
        { transform: 'scale(1)' },
        { transform: 'scale(.991)', offset: .21 },
        { transform: 'scale(1.013)', offset: .55 },
        { transform: 'scale(1)' },
      ], 275);
    }
    const duration = type === 'pair' ? 148 : merge ? 178 : 204;
    await Promise.all(indices.map(i => {
      const x = bounds[anchor].x - bounds[i].x;
      const y = bounds[anchor].y - bounds[i].y;
      const travel = i === anchor && merge ? 1 : .13;
      return animate(cells[i].firstElementChild, [
        { transform: 'scale(1)', opacity: 1, filter: 'brightness(1)' },
        { transform: 'scale(1.105)', filter: 'brightness(1.55)', opacity: 1, offset: .27 },
        { transform: `translate(${x * .75}px, ${y * .75}px) scale(.62)`, filter: 'brightness(2.4)', opacity: .95, offset: .76 },
        { transform: `translate(${x}px, ${y}px) scale(${travel})`, opacity: travel === 1 ? 1 : 0, filter: 'brightness(1.3)' },
      ], duration * pace, 'linear');
    }));
  }

  async function powerWash(area, power, combo) {
    if (reducedMotion.matches) return;
    const wash = document.createElement('span');
    wash.className = 'match-power-wash';
    wash.dataset.power = power;
    place(wash, area);
    await animate(wash, [
      { transform: 'scale(.7) rotate(-9deg)', opacity: 0 },
      { transform: 'scale(1.6) rotate(0)', opacity: .84, offset: .33 },
      { transform: `scale(${2.3 + combo * .45}) rotate(8deg)`, opacity: 0 },
    ], 310);
    wash.remove();
  }

  const bump = (indices) => Promise.all(indices.map((index) => animate(cells[index]?.firstElementChild, [
    { transform: 'translateX(0)', filter: 'brightness(1)' },
    { transform: 'translateX(-4px)', filter: 'brightness(1.22)' },
    { transform: 'translateX(4px)', filter: 'brightness(1.22)' },
    { transform: 'translateX(0)', filter: 'brightness(1)' },
  ], 150)));

  async function resolve(events, action, token, offsets) {
    const bounds = reducedMotion.matches ? [] : layout();
    // Keep the exact event order and the particle tails. Shorten blocking
    // motion on long chains so an earned power doesn't eat a live race.
    const duration = events.reduce((sum, e) => sum + (
      e.type === 'slide' ? (action.power ? 86 : 141) :
      e.type === 'fall' ? 239 : e.type === 'power' ? 0 : 204
    ), 0);
    const pace = Math.min(1, (arena.live() ? 530 : 890) / Math.max(1, duration));
    let joined = 0;
    let groups = 0;
    let cleared = 0;
    let missed = false;
    let earnedPower = null;
    let powerCombo = 0;
    let visibleScore = playthrough.state.score - events.reduce((sum, event) => sum + (event.points ?? 0), 0);
    for (const event of events) {
      if (token !== version) break;
      const indices = event.indices ?? [];
      if (event.type === 'fall' || event.type === 'slide') {
        await moveCards(event, bounds, offsets, action.power, pace);
      } else if (event.type === 'power') {
        powerCombo = event.combo ?? 1;
        const label = POWERS[event.power]?.[0] ?? 'Water power';
        report(powerCombo > 1 ? `${label} ×${powerCombo}` : label, 'Clearing a group.', 'spark');
        sound({ type: 'power', combo: powerCombo, size: indices.length });
        void powerWash(bounds[indices[0]], event.power, powerCombo);
      } else if (['merge', 'pair', 'blast'].includes(event.type)) {
        groups += 1;
        const colour = colours[painted[indices[0]].group];
        if (event.type === 'merge') joined = event.size;
        const title = groups > 1 ? `Cascade ×${groups}` : { merge: 'Joined', pair: 'Pair', blast: 'Colour blast' }[event.type];
        report(title, `${event.size} ${colour.toLowerCase()} tiles · +${event.points}`, 'spark');
        if (event.power) earnedPower = event.power;
        await detonate(event, bounds, groups, Boolean(powerCombo || event.power), pace);
      } else if (event.type === 'miss') {
        missed = true;
        cleared = indices.length;
        sound('miss');
        await Promise.all([bump([action.a, action.b]), ...indices.map(i => animate(cells[i].firstElementChild, [
          { transform: 'scale(1)', opacity: 1 }, { transform: 'scale(.65)', opacity: 0 },
        ], 170))]);
      }
      if (token !== version) break;
      paint(event.cells);
      if (event.points) {
        visibleScore += event.points;
        const score = get('[data-match-score]');
        score.textContent = number.format(visibleScore);
        arena.score(visibleScore);
        void animate(score, [
          { transform: 'scale(1)' }, { transform: 'scale(1.29)', color: '#fff' }, { transform: 'scale(1)' },
        ], 285);
      }
      if (['merge', 'pair', 'blast', 'miss'].includes(event.type)) {
        const remaining = event.cells.filter(Boolean).length;
        get('[data-match-remaining]').textContent = remaining;
        get('.match-goal progress').value = playthrough.state.initial - remaining;
      }
      offsets = new Map();
    }
    return { missed, cleared, groups, earnedPower, joined };
  }

  function reportMove(previous, action, effects) {
    const { state } = playthrough;
    if (effects.missed) {
      report('Life lost', `${effects.cleared} tiles cleared · no points.`, 'heart');
    } else if (effects.groups) {
      const extra = effects.earnedPower ? `${POWERS[effects.earnedPower][0]} ready` :
        effects.groups > 1 ? `Cascade ×${effects.groups}` : effects.joined ? `${effects.joined} joined` : 'Matched';
      const title = `${extra} · +${number.format(state.score - previous.score)}`;
      const nextMove = starterHint();
      hinted = nextMove;
      highlight();
      const followUp = state.power ? `Tap ${POWERS[state.power][0]} or keep matching.` :
        effects.joined ? 'Move the glowing tile to the same colour.' : 'Find your next colour.';
      report(title, nextMove ? moveText(nextMove) : followUp, 'star');
    } else if (state.movesLeft <= Math.min(5, turnLimit(level, state.beat !== undefined) / 2)) {
      report(`${state.movesLeft} moves left`, 'Grow a group or clear a colour to keep your life.', 'heart');
    } else {
      report(action.direction ? 'Board slid' : 'Tile moved', 'Bring matching colours side to side.', 'clue');
    }
  }

  async function perform(action, offsets = new Map()) {
    if (!startClock()) return;
    // Judge the input at acceptance, before resolution or celebration animations.
    const acceptedAt = playthrough.clock.elapsed();
    if (acceptedAt > LIMIT_MS) return expire();
    if (busy) {
      if (action.direction || action.power) pending = { action };
      return;
    }
    finishEntrance();
    if (gesture) cancelGesture();
    const previous = playthrough.state;
    const focused = cellFrom(document.activeElement);
    const focusedId = focused ? previous.cells[action.a ?? Number(focused.dataset.index)]?.id : null;
    const { state, events, moves } = runAction(previous, action);
    clearSelection();
    if (!moves.length) {
      sound('blocked');
      void bump([action.a]);
      report('Path blocked', 'Slide along open spaces only.', 'hint');
      return;
    }
    playthrough.facts.push(...collectFacts(playthrough.groups, previous.cells, events));
    playthrough.state = state;
    // A player gets all 20 seconds of input time, independent of animation
    // settings, power duration or the number of gravity cascades.
    clearTimeout(clockTick);
    playthrough.clock.pause(acceptedAt);
    if (!arena.live()) paintClock(acceptedAt);
    tally(playthrough.ticket, previous.cells, events);
    playthrough.moves.push(...moves);
    if (arena.live()) arena.submit(playthrough.moves);
    if (action.power) {
      powerButton.disabled = true;
      powerButton.classList.remove('is-ready');
    }
    if (state.status === 'won' && !arena.live() && playthrough.rules === VERSION) {
      const id = topic + ':' + level;
      progress.daily = dailyGoal(progress.daily, undefined, id);
      const best = progress.times[id] ?? Infinity;
      playthrough.faster = Math.floor(acceptedAt / 100) < Math.floor(best / 100) && best < Infinity;
      progress.times[id] = Math.min(best, acceptedAt);
    }
    persist();
    if (!action.power) sound({ type: 'swap' });
    if (!arena.live() && state.status === 'won' && playthrough.moves.length <= MAX_ROUND_MOVES) {
      onWin?.({ mode: `match:${topic}`, number: level, seed: playthrough.seed, version: playthrough.rules, legacyTurns: playthrough.legacyTurns, moves: playthrough.moves.slice() });
    }
    busy = true;
    const token = ++version;
    board.setAttribute('aria-busy', 'true');
    grid.classList.add('in-motion');
    const effects = await resolve(events, action, token, offsets);
    if (token !== version) return;
    grid.classList.remove('in-motion');
    paint(playthrough.state.cells);
    busy = false;
    board.removeAttribute('aria-busy');
    syncClock();
    if (!playthrough.state.cells[cursor] || focusedId) {
      const replacement = playthrough.state.cells.findIndex((tile) => tile?.id === focusedId);
      cursor = replacement >= 0 ? replacement : Math.max(0, playthrough.state.cells.findIndex(Boolean));
    }
    highlight();
    stats();
    if (state.status === 'playing') {
      reportMove(previous, action, effects);
      if (focused && grid.contains(document.activeElement)) focusCell();
    } else if (state.status === 'won') sound('win');
    updateResult(state.status !== 'playing');
    const buffered = pending;
    pending = null;
    if (state.status !== 'playing' || hiddenBoard()) return;
    if (gesture?.waiting) {
      const now = state.cells.findIndex(tile => tile?.id === gesture.tileId);
      if (now < 0) cancelGesture();
      else {
        gesture.index = now;
        gesture.waiting = false;
      }
    }
    if (buffered && !gesture) {
      if (buffered.action) void perform(buffered.action);
      else {
        const a = state.cells.findIndex(tile => tile?.id === buffered.tileId);
        if (a < 0) return;
        if (!buffered.drag) {
          choose(a);
          if (grid.contains(document.activeElement)) focusCell();
        } else {
          const action = dragAction({ ...buffered.drag, index: a });
          if (action) void perform(action);
        }
      }
    }
  }

  function choose(index) {
    if (!startClock()) return;
    if (busy) {
      if (painted[index]) pending = { tileId: painted[index].id };
      return;
    }
    const { cells: values } = playthrough.state;
    const tile = values[index];
    cursor = index;
    if (selected === index) {
      clearSelection();
      idle();
      return;
    }
    const first = values[selected];
    if (first && !tile) {
      const b = slideTarget(playthrough.state, selected, index);
      if (b === index) void perform({ a: selected, b });
      else {
        sound('blocked');
        void bump([selected]);
        report('Path blocked', 'Choose a glowing space in the same row or column.', 'hint');
      }
      return;
    }
    if (!tile) {
      report('Shift the board', 'Swipe from a gap to move all the tiles.', 'hint');
      return;
    }
    selected = index;
    if (hinted?.a !== index && hinted?.b !== index) hinted = null;
    highlight();
    sound('select');
    const n = values.filter(other => other?.group === tile.group).length;
    const moves = cells.map(c => c.dataset.landing);
    const message = moves.includes('blast') && moves.includes('join') ? 'Star clears · plus joins.' :
      moves.includes('blast') ? 'Gold star · clear this colour!' :
      moves.includes('join') ? 'Plus sign · join matching tiles.' :
      moves.includes('slide') ? `${tile.packed ? (tile.packed.length + 1) + ' joined · ' : ''}${n - 1} more ${colours[tile.group].toLowerCase()} to blast.` :
      'Boxed in. Open a path with another tile.';
    report(tile.text, message, tile.kind);
  }

  function pointerMove(tracking, event) {
    const x = (event.clientX - tracking.x) / tracking.pitch;
    const y = (event.clientY - tracking.y) / tracking.pitch;
    if (!tracking.moved && Math.hypot(x, y) < .12) return null;
    tracking.moved = true;
    const input = {
      index: tracking.index, x, y, touch: event.pointerType === 'touch',
      axis: tracking.axis, elapsed: performance.now() - tracking.started, filled: Boolean(tracking.tileId),
    };
    const action = dragAction(input);
    const horizontal = action?.a !== undefined ? Math.abs(action.a - action.b) < WIDTH : Math.abs(x) >= Math.abs(y);
    tracking.axis = horizontal ? 'x' : 'y';
    if (tracking.waiting) return { action, input };
    const key = action?.direction ?? action?.b ?? -1;
    const changed = key !== tracking.key;
    if (changed) {
      tracking.key = key;
      // Compute the path only on a boundary crossing. Release at the first
      // collision, even if the cursor has already crossed another square.
      const next = action && !action.direction ? slideTarget(playthrough.state, action.a, action.b) : -1;
      const distance = Math.abs(next - tracking.index);
      tracking.travel = next < 0 ? 0 : distance / (horizontal ? 1 : WIDTH);
      if (next >= 0 && preview !== next) sound({ type: 'tick', step: tracking.travel });
      preview = next;
      highlight();
      tracking.landing = cells[next]?.dataset.landing;
    }
    return { action, horizontal, delta: horizontal ? x : y, changed };
  }

  function drawDrag(tracking, { action, horizontal, delta, changed }) {
    const offsets = new Map();
    const shift = (i, d) => {
      const node = cells[i]?.firstElementChild;
      if (!node) return;
      const x = horizontal ? d : 0, y = horizontal ? 0 : d;
      node.style.transform = `translate3d(${x}px, ${y}px, 0)`;
      offsets.set(i, { x, y });
    };
    if (tracking.tileId && !action?.direction) {
      if (!ghost) {
        const node = document.createElement('span');
        node.className = 'match-ghost';
        node.append(piece(painted[tracking.index]));
        place(node, tracking.bounds[tracking.index]);
        const original = cells[tracking.index].firstElementChild;
        original.style.visibility = 'hidden';
        ghost = { node, original };
      }
      if (changed) {
        const effect = tracking.landing;
        ghost.node.classList.toggle('is-contact', effect === 'join' || effect === 'blast');
        ghost.node.dataset.caption = effect === 'blast' ? 'Blast!' : effect === 'join' ? 'Join!' : '';
        ghost.node.classList.toggle('below', preview < WIDTH);
      }
      const steps = tracking.travel;
      const length = Math.abs(delta);
      const limit = steps || .12;
      const distance = Math.sign(delta) * tracking.pitch * (Math.min(length, limit) + Math.min(.1, Math.max(0, length - limit) * .17));
      const x = horizontal ? distance : 0, y = horizontal ? 0 : distance;
      ghost.node.style.transform = `translate3d(${x}px, ${y}px, 0)`;
      offsets.set(tracking.index, { x, y });
    } else {
      if (ghost) {
        ghost.original.style.visibility = '';
        ghost.node.remove();
        ghost = null;
      }
      if (action?.direction) {
        const d = Math.sign(delta) * tracking.pitch * .23;
        cells.forEach((_, i) => shift(i, d));
      }
    }
    for (const i of tracking.offsets.keys()) {
      if (!offsets.has(i) || (ghost && i === tracking.index)) cells[i].firstElementChild.style.transform = '';
    }
    tracking.offsets = offsets;
    return offsets;
  }

  board.addEventListener('pointerdown', (event) => {
    if (playthrough.state.status !== 'playing' || event.button !== 0 || !event.isPrimary || gesture ||
        event.target.closest('.match-result') || !startClock()) return;
    const cell = cellFrom(event.target);
    const index = cell ? Number(cell.dataset.index) : -1;
    finishEntrance();
    const holder = cell ?? board;
    const bounds = layout();
    suppression = null;
    gesture = {
      id: event.pointerId,
      index,
      cell: holder,
      tileId: painted[index]?.id,
      waiting: busy,
      offsets: new Map(),
      bounds,
      pitch: bounds[1].x - bounds[0].x,
      x: event.clientX,
      y: event.clientY,
      started: performance.now(),
      moved: false,
    };
    holder.setPointerCapture(event.pointerId);
  });
  board.addEventListener('pointermove', (event) => {
    if (gesture?.id !== event.pointerId) return;
    const movement = pointerMove(gesture, event);
    if (movement && !gesture.waiting) drawDrag(gesture, movement);
  });
  board.addEventListener('pointerup', (event) => {
    if (gesture?.id !== event.pointerId) return;
    const movement = pointerMove(gesture, event);
    const tracking = gesture;
    if (tracking.waiting) {
      if (movement?.action?.direction) pending = { action: movement.action };
      else if (tracking.tileId) pending = { tileId: tracking.tileId, drag: movement?.input };
      cancelGesture();
      return;
    }
    const offsets = movement ? drawDrag(tracking, movement) : undefined;
    cancelGesture();
    if (movement?.action) void perform(movement.action, offsets);
    else if (tracking.moved && tracking.tileId && Math.hypot(event.clientX - tracking.x, event.clientY - tracking.y) > tracking.pitch * .33) {
      sound('blocked');
      void bump([tracking.index]);
    }
    else if (!tracking.moved && validIndex(tracking.index)) choose(tracking.index);
  });
  board.addEventListener('pointercancel', (event) => {
    if (gesture?.id === event.pointerId) cancelGesture();
  });
  board.addEventListener('lostpointercapture', (event) => {
    if (gesture?.id === event.pointerId) cancelGesture();
  });
  board.addEventListener('dragstart', (event) => event.preventDefault());
  grid.addEventListener('click', (event) => {
    if (suppression && event.detail > 0 && performance.now() < suppression.until &&
        (event.pointerId === undefined || event.pointerId === suppression.id)) {
      suppression = null;
      return;
    }
    const cell = cellFrom(event.target);
    if (cell) choose(Number(cell.dataset.index));
  });
  grid.addEventListener('focusin', (event) => {
    const cell = cellFrom(event.target);
    if (!cell) return;
    cursor = Number(cell.dataset.index);
    highlight();
  });
  grid.addEventListener('keydown', (event) => {
    if (playthrough.state.status !== 'playing' || event.altKey || event.ctrlKey || event.metaKey) return;
    const cell = cellFrom(event.target);
    if (!cell) return;
    if (event.key === 'Escape') {
      pending = null;
      cancelGesture();
      clearSelection();
      idle();
      return;
    }
    const direction = KEYS[event.key];
    if (!direction) return;
    event.preventDefault();
    if (event.shiftKey) {
      void perform({ direction });
      return;
    }
    const initial = Number(cell.dataset.index);
    const delta = { left: -1, up: -WIDTH, right: 1, down: WIDTH }[direction];
    if (adjacent(initial, initial + delta)) focusCell(initial + delta);
  });

  for (const button of topicButtons) {
    activateButton(button, () => {
      const to = button.dataset.matchTopic;
      if (to !== topic) showRound(to, progress.levels[to]);
    });
  }
  activateButton(pause, () => {
    if (arena.live() || playthrough.state.status !== 'playing') return;
    pending = null;
    if (gesture) cancelGesture();
    const best = progress.times[topic + ':' + level];
    get('[data-pause-info]').textContent = TOPICS[topic][0] + ' · Level ' + level;
    get('[data-pause-goal]').textContent = best !== undefined ? 'Best time on this board · ' + seconds(best) :
      'Tap a tile, then follow the gold star to clear its colour.';
    intermission.showModal();
    get('[data-resume]').focus({preventScroll:true});
  });
  get('[data-resume]').onclick = () => intermission.close();
  activateButton(get('[data-help]'), () => {
    pending = null;
    if (gesture) cancelGesture();
    guide.showModal();
  });
  get('[data-guide-close]').addEventListener('click', () => guide.close());
  activateButton(powerButton, () => void perform({ power: true }));
  activateButton(hint, () => {
    if (!busy && startClock() && showHint(hintMatch(playthrough.state, selected) ?? hintMatch(playthrough.state))) sound('select');
  });
  activateButton(get('[data-match-restart]'), () => showRound(topic, level, true));
  // Close the overlay on click. Closing on touch-up can send the following
  // compatibility click to a tile on the new board.
  replay.addEventListener('click', () => showRound(topic, level, true));
  next.addEventListener('click', () => showRound(topic, level + 1));
  function openTrivia() {
    if (trivia.open) return;
    pending = null;
    if (gesture) cancelGesture();
    const { facts } = playthrough;
    get('[data-facts-round]').textContent = `${TOPICS[topic][0]} · Level ${level}`;
    get('[data-facts-intro]').textContent = facts.length
      ? 'Collected from your matches. Page numbers refer to the Build Book.'
      : 'Join every tile of a colour to reveal the connection. Your discoveries will appear here.';
    get('#trivia ol').replaceChildren(...facts.slice().reverse().map(({ text, page, group }) => {
      const item = document.createElement('li');
      const tag = document.createElement('small');
      tag.textContent = `${marks[group]}  ${colours[group]}  ·  p. ${page}`;
      item.append(tag, document.createTextNode(text));
      return item;
    }));
    trivia.showModal();
    trivia.scrollTop = 0;
  }
  activateButton(factsButton, openTrivia);
  activateButton(roundTrivia, openTrivia);
  get('[data-facts-close]').addEventListener('click', () => trivia.close());
  trivia.addEventListener('close', () => get('#trivia ol').replaceChildren());
  mountJourney(document.getElementById('journey'),
    () => ({ topic, level, stars: progress.stars[topic], tickets: progress.tickets[topic], daily: dailyGoal(progress.daily), time:progress.times[topic + ':' + level] }),
    destination => showRound(topic, destination, destination === level && playthrough.state.status === 'won'));
  const journey = document.getElementById('match-journey');
  const panels = new MutationObserver(syncClock);
  for (const panel of [journey, guide, trivia, intermission]) panels.observe(panel, { attributeFilter: ['open'] });
  document.addEventListener('visibilitychange', syncClock);
  window.addEventListener('pagehide', () => { away = true; pauseClock(); });
  window.addEventListener('bolly-ready', syncClock);
  window.addEventListener('pageshow', () => { away = false; syncClock(); });
  window.addEventListener('blur', () => cancelGesture());
  let solo;
  const arena = mountArena(host, {
    level: () => ({topic,level}),
    timer: paintClock,
    pause: pauseClock,
    resume: syncClock,
    start(room) {
      solo ??= {topic,level};
      document.body.classList.add('duelling');
      showRound(room.topic,room.level,true,room);
    },
    restore() {
      document.body.classList.remove('duelling');
      if (solo) showRound(solo.topic,solo.level);
      solo = null;
    },
  });
  showRound(topic, level);
}
