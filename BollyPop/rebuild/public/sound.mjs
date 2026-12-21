const sampleRate = 24_000;
const twoPi = Math.PI * 2;
const cues = {
  select: { duration: .065, gap: .08, priority: 0 },
  tick: { duration: .046, gap: .055, priority: 0 },
  swap: { duration: .10, gap: .10, priority: 0 },
  blocked: { duration: .095, gap: .15, priority: 1 },
  fall: { duration: .19, gap: .15, priority: 1 },
  start: { duration: .34, gap: .55, priority: 1 },
  merge: { duration: .22, gap: .09, priority: 1 },
  miss: { duration: .23, gap: .16, priority: 1 },
  pair: { duration: .30, gap: .10, priority: 2 },
  blast: { duration: .73, gap: .14, priority: 3 },
  power: { duration: .66, gap: .18, priority: 4 },
  win: { duration: .94, gap: .45, priority: 5 },
};

const notes = { d: 587.33, e: 659.25, fSharp: 739.99, a: 880, b: 987.77 };
const tickSteps = [1, notes.e / notes.d, notes.fSharp / notes.d, notes.a / notes.d];

function tone(samples, at, duration, from, to, volume) {
  const start = Math.round(at * sampleRate);
  const frames = Math.min(samples.length - start, Math.round(duration * sampleRate));
  const fade = Math.exp(-5.5 / frames);
  const pitchChange = (to - from) / frames;
  let phase = 0;
  let gain = volume;
  for (let frame = 0; frame < frames; frame++) {
    const edge = Math.min(1, frame / 40, (frames - 1 - frame) / 120);
    samples[start + frame] += Math.sin(phase) * gain * edge;
    phase += twoPi * (from + pitchChange * frame) / sampleRate;
    gain *= fade;
  }
}

function spray(samples, at, duration, from, to, volume) {
  const start = Math.round(at * sampleRate);
  const frames = Math.min(samples.length - start, Math.round(duration * sampleRate));
  const cutoff = 1 - Math.exp(-twoPi * from / sampleRate);
  const cutoffChange = (1 - Math.exp(-twoPi * to / sampleRate) - cutoff) / frames;
  let seed = 17 + start;
  let bright = 0;
  let dark = 0;
  for (let frame = 0; frame < frames; frame++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    bright += (cutoff + frame * cutoffChange) * (seed / 0x80000000 - 1 - bright);
    dark += .075 * (bright - dark);
    const progress = frame / frames;
    const envelope = 7 * progress * (1 - progress) ** 3;
    samples[start + frame] += (bright - dark) * volume * envelope;
  }
}

function glass(samples, at, pitch, volume, duration = .26) {
  tone(samples, at, duration, pitch, pitch, volume);
  tone(samples, at, duration * .56, pitch * 2.72, pitch * 2.70, volume * .43);
  tone(samples, at, duration * .26, pitch * 4.13, pitch * 4.05, volume * .24);
}

function drop(samples, at, pitch, volume, duration) {
  tone(samples, at, duration, pitch, pitch * .47, volume);
  tone(samples, at, duration * .54, pitch * 2.4, pitch * .8, volume * .45);
  tone(samples, at, duration * .22, pitch * 4.4, pitch * 2.3, volume * .18);
}

function render(context, type, size, reducedMotion) {
  const buffer = context.createBuffer(1, Math.ceil(cues[type].duration * sampleRate), sampleRate);
  const samples = buffer.getChannelData(0);
  switch (type) {
    case 'select':
      glass(samples, 0, 1046.5, .12, .064);
      break;
    case 'tick':
      tone(samples, 0, .043, notes.d * 1.9, notes.d * 1.65, .105);
      spray(samples, 0, .033, 3850, 1700, .15);
      break;
    case 'swap':
      spray(samples, 0, .095, 3400, 630, .25);
      drop(samples, .016, 490, .12, .07);
      break;
    case 'blocked':
      drop(samples, 0, 237, .20, .090);
      spray(samples, 0, .054, 1750, 590, .17);
      break;
    case 'fall':
      drop(samples, 0, 255, .15 + size * .012, .115);
      if (!reducedMotion && size > 2) drop(samples, .034, 390, .11, .12);
      if (!reducedMotion && size > 4) drop(samples, .067, 465, .085, .12);
      break;
    case 'start':
      glass(samples, 0, notes.d / 2, .17, .22);
      glass(samples, .052, notes.fSharp, .10, .22);
      glass(samples, .110, notes.a, .14, .23);
      break;
    case 'merge':
      drop(samples, 0, 320 + 22 * size, .27, .135);
      glass(samples, .012, notes.d, .19, .16);
      glass(samples, .052, notes[size >= 4 ? 'a' : 'fSharp'], .20, .164);
      break;
    case 'pair':
      drop(samples, 0, 330, .46, .19);
      glass(samples, .022, notes.d, .25, .27);
      glass(samples, .053, notes.a, .16, .24);
      break;
    case 'blast': {
      const splash = reducedMotion ? .64 : .70 + size * .068;
      tone(samples, 0, .27, 144, 53, .37 + size * .028);
      drop(samples, 0, 326 - size * 15, .52 + size * .045, .35);
      spray(samples, 0, .17 + size * .046, 3100 + size * 590, 860, splash);
      glass(samples, .009, notes.d, .22 + size * .025, .35);
      glass(samples, .028, notes.a, .22, .39);
      const accents = Math.min(size - 2, reducedMotion ? 2 : 4);
      const rising = [notes.d, notes.fSharp, notes.a, notes.b];
      for (let index = 0; index < accents; index++) {
        const at = .075 + index * .055;
        drop(samples, at, 500 + index * 115, .16 + index * .036, .18);
        glass(samples, at + .012, rising[index] * 2, .13 + index * .025, .29);
      }
      if (size === 6 && !reducedMotion) {
        drop(samples, .296, 287, .29, .28);
        glass(samples, .302, notes.d * 4, .27, .41);
        glass(samples, .311, notes.a * 2, .15, .40);
        spray(samples, .292, .41, 6550, 1640, .58);
      }
      break;
    }
    case 'power':
      spray(samples, 0, .38, 590, 6900, .96);
      tone(samples, .009, .27, 151, 590, .37);
      drop(samples, .107, 244, .77, .34);
      spray(samples, .105, .48, 6400, 1400, .84);
      glass(samples, .125, 440, .23, .48);
      glass(samples, .193, notes.d, .23, .46);
      if (!reducedMotion) {
        glass(samples, .264, notes.fSharp, .19, .39);
        glass(samples, .321, notes.d * 2, .18, .33);
      }
      break;
    case 'miss':
      tone(samples, 0, .20, 269, 131, .29);
      drop(samples, .051, 170, .15, .16);
      break;
    case 'win':
      glass(samples, 0, notes.d, .33, .37);
      glass(samples, .11, notes.fSharp, .31, .35);
      glass(samples, .22, notes.a, .29, .38);
      glass(samples, .34, notes.d * 2, .34, .59);
      glass(samples, .34, notes.fSharp, .20, .57);
      drop(samples, .34, 220, .37, .43);
      if (!reducedMotion) spray(samples, .34, .49, 5600, 1800, .39);
      break;
  }
  for (let frame = 0; frame < samples.length; frame++) {
    samples[frame] = .82 * Math.tanh(samples[frame]);
  }
  return buffer;
}

function cueFor(detail) {
  const name = typeof detail === 'string' ? detail : detail?.type;
  const type = name === 'match' ? 'pair' : name;
  if (!Object.hasOwn(cues, type)) return null;
  const tileCount = Number.isFinite(detail?.size) ? Math.trunc(detail.size) : 2;
  const cascade = Number.isFinite(detail?.combo) ? Math.trunc(detail.combo) : 1;
  const size = ['blast', 'merge', 'fall'].includes(type) ? Math.max(type === 'fall' ? 1 : 2, Math.min(6, tileCount)) : 2;
  const step = Number.isFinite(detail?.step) ? Math.max(1, Math.min(4, Math.trunc(detail.step))) : 1;
  return { type, size, step, combo: Math.max(1, Math.min(4, cascade)) };
}

// Four bars at 120 BPM, generated once, looped by the audio device.
// No network requests, scheduled timers or new voices for individual beats.
function groove(context) {
  const buffer = context.createBuffer(1, 8 * sampleRate, sampleRate);
  const samples = buffer.getChannelData(0);
  const bass = [146.83,123.47,98,110];
  const pluck = [587, 740, 880, 988, 880, 740, 659, 494, 392, 494, 587, 740, 659, 494, 440, 554];
  for (let bar = 0; bar < 4; bar++) {
    const start = bar * 2;
    for (const beat of [0,.75,1,1.625]) {
      tone(samples, start + beat, .32, bass[bar], bass[bar], .077);
    }
    for (let step = 0; step < 8; step++) {
      const at = start + step / 4;
      if (step % 4 === 0) tone(samples, at, .16, 120, 49, .085);
      if (step % 4 === 2) drop(samples, at, 346, .065, .14);
      if (step % 2) spray(samples, at, .066, 5000, 4200, .047);
    }
    for (const [index, offset] of [0,.375,.875,1.5].entries()) {
      const pitch = pluck[bar * 4 + index];
      tone(samples, start + offset, .34, pitch, pitch, .04);
      tone(samples, start + offset, .19, pitch * 2, pitch * 2, .011);
    }
  }
  return buffer;
}

export function createGameSound(AudioContext) {
  const buffers = new Map();
  const voices = new Set();
  const lastCue = new Map();
  let enabled = false;
  let music = false;
  let track, loop;

  function updateMusic() {
    try {
      if (!enabled || !awake || !music) {
        const current = track;
        track = null;
        current?.stop();
      } else if (!track) {
        loop ??= groove(context);
        const next = context.createBufferSource();
        next.buffer = loop;
        next.loop = true;
        next.connect(output);
        next.start();
        track = next;
      }
    } catch {
      // A browser without looping support can still play the short effects.
    }
  }
  let reducedMotion = false;
  let awake = false;
  let context;
  let output;
  let waking;
  let sleeping;
  let queued;
  let lastStart = -Infinity;
  let lastPriority = -1;
  let lastImpact = -Infinity;

  function stop(source, when) {
    voices.delete(source);
    try { source.stop(when); } catch { /* The buffer may have ended. */ }
  }

  function schedule({ type, size, step, combo }) {
    const now = context.currentTime;
    const { gap, priority: tier } = cues[type];
    const impact = tier >= 2;
    if (now - (lastCue.get(type) ?? -Infinity) < gap) return;
    if (now - lastStart < .025 && tier <= lastPriority) return;
    if (!impact && (voices.size >= 2 || now - lastImpact < .08)) return;
    try {
      const key = `${type}/${size}`;
      if (!buffers.has(key)) buffers.set(key, render(context, type, size, reducedMotion));
      const when = context.currentTime + .006;
      if (voices.size >= 2) stop(voices.values().next().value, when);
      const source = context.createBufferSource();
      source.buffer = buffers.get(key);
      source.playbackRate.value = type === 'tick' ? tickSteps[step - 1] : 1 + (combo - 1) * .0625;
      source.connect(output);
      source.onended = () => voices.delete(source);
      source.start(when);
      voices.add(source);
      lastCue.set(type, now);
      lastStart = now;
      lastPriority = tier;
      if (impact) lastImpact = now;
    } catch {
      // Audio initialization and playback can fail in embedded browsers.
    }
  }

  function unlock() {
    if (!enabled || !AudioContext) return;
    try {
      if (!context || context.state === 'closed') {
        const nextContext = new AudioContext();
        const nextOutput = nextContext.createGain();
        nextOutput.connect(nextContext.destination);
        context = nextContext;
        track = loop = null;
        output = nextOutput;
        buffers.clear();
        voices.clear();
        lastCue.clear();
        lastImpact = lastStart = -Infinity;
        waking = sleeping = queued = undefined;
      }
      // Two overlapping buffers remain below full scale, including after resampling.
      if (!awake) output.gain.value = reducedMotion ? .36 : .54;
      awake = true;
      updateMusic();
      if (waking || (!sleeping && context.state === 'running')) return;
      const resume = context.resume();
      waking = resume;
      resume.then(() => {
        if (waking !== resume) return;
        waking = undefined;
        const cue = queued;
        queued = undefined;
        if (enabled && awake && context.state === 'running' && cue) schedule(cue);
      }, () => {
        if (waking !== resume) return;
        waking = undefined;
        queued = undefined;
      });
    } catch {
      // An unavailable audio device should never interrupt a round.
    }
  }

  function sleep() {
    awake = false;
    updateMusic();
    waking = queued = undefined;
    lastCue.clear();
    lastImpact = lastStart = -Infinity;
    if (!context || context.state === 'closed') return;
    output.gain.value = 0;
    for (const source of voices) stop(source, context.currentTime);
    try {
      const suspend = context.suspend();
      sleeping = suspend;
      const settled = () => { if (sleeping === suspend) sleeping = undefined; };
      suspend.then(settled, settled);
    } catch {
      // Older audio contexts may be interrupted while the page is hidden.
    }
  }

  return {
    setMusic(value) { music = value; updateMusic(); },
    setEnabled(value) {
      enabled = value;
      if (!enabled) sleep();
    },
    setReducedMotion(value) {
      if (reducedMotion === value) return;
      reducedMotion = value;
      buffers.clear();
      if (awake) output.gain.value = reducedMotion ? .36 : .54;
    },
    unlock,
    sleep,
    play(detail) {
      if (!enabled || !awake) return;
      const cue = cueFor(detail);
      if (!cue) return;
      if (waking) {
        if (!queued || cues[cue.type].priority >= cues[queued.type].priority) queued = cue;
      } else if (context?.state === 'running') schedule(cue);
    },
  };
}
