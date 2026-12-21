const TAU = 2 * Math.PI;
const WIDTH = 420;
const HEIGHT = 800;
const FIELD_TOP = 100;
const MAX_EFFECTS = 18;
const MAX_VOICES = 32;
const IMPACT_THRESHOLD = 190;
const MUSIC_VOLUME = 0.35;
const RADII = [21, 25, 30, 36, 43, 51, 60];
const PALETTES = [
  ['#ff4886', '#ffd6e6', '#c92c6b'],
  ['#189eff', '#c3edff', '#1875c6'],
  ['#20c878', '#caffde', '#118653'],
  ['#ff8c1e', '#ffe3bd', '#d05c16'],
  ['#9850f9', '#ebd7ff', '#713ccd'],
  ['#ef3446', '#ffdadd', '#c42751'],
  ['#ffc522', '#fff3b8', '#cf820e'],
];
const CONFETTI = [...PALETTES.map(([hue]) => hue), '#fff5be', '#fffafa'];
const PENTATONIC = [55, 57, 59, 62, 64, 67, 69, 71, 74, 76, 79, 81, 83, 86, 88, 91];
const STYLES = {
  rally:{count:20,speed:202,life:.61,radius:1.14,extent:2.3,force:210,ring:5.8,alpha:.90,glow:true,arcs:true},
  pop:{count:5,speed:126,life:.26,radius:.6,extent:1.12,force:115,ring:2.2,alpha:.85},
  boom: { count: 23, speed: 245, life: .6, radius: .75, extent: 2.25, force: 380, ring: 6, alpha: .9, glow: true },
  crack: { count: 18, speed: 226, life: .49, radius: 1.1, extent: 2.42, force: 260, ring: 5, alpha: .86, glow: true, arcs: true },
  drop: { count: 5, speed: 52, life: 0.28, radius: 0.88, extent: 1.28, force: 102, ring: 1.5, alpha: 0.55 },
  impact: { count: 6, speed: 94, life: 0.28, radius: 0.54, extent: 1.48, force: 206, ring: 2.8, alpha: 0.64 },
  merge: { count: 24, speed: 202, life: 0.70, radius: 1.07, extent: 2.12, force: 176, ring: 6.2, alpha: 0.92, glow: true, arcs: true },
  burst: { count: 28, speed: 191, life: 0.88, radius: 1.25, extent: 2.12, force: 220, ring: 6.5, alpha: 0.98, glow: true, arcs: true },
  catch: { count: 12, speed: 121, life: 0.44, radius: 0.96, extent: 1.58, force: 182, ring: 3.9, alpha: 0.88, glow: true },
  miss: { count: 4, speed: 42, life: 0.32, radius: 0.79, extent: 1.23, force: 172, ring: 2.1, alpha: 0.56, quiet: true },
  magnet: { count: 12, speed: 82, life: 0.54, radius: 1.02, extent: 1.82, force: 66, ring: 3.4, alpha: 0.81, glow: true, arcs: true },
  win: { count: 23, speed: 184, life: 0.79, radius: 1.02, extent: 2.04, force: 182, ring: 4.7, alpha: 0.92, glow: true, arcs: true },
  fail: { count: 6, speed: 49, life: 0.4, radius: 1.04, extent: 1.39, force: 111, ring: 2.7, alpha: 0.58, quiet: true },
  undo: { count: 8, speed: 66, life: 0.38, radius: 0.91, extent: 1.45, force: 61, ring: 2.5, alpha: 0.66 },
};

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const lerp = (from, to, progress) => from + (to - from) * progress;
const random = (min, max) => lerp(min, max, Math.random());
const easeOut = (value) => 1 - (1 - value) ** 3;
const hz = (midi) => 440 * 2 ** ((midi - 69) / 12);

function spark(x, y, vx, vy, life, size, color, kind, spin, delay = 0) {
  return { x, y, vx, vy, life, size, color, kind, spin, delay };
}

function makeEffect(event, delay = 0) {
  const { type, x, y, tier, chain, speed, perfect } = event;
  const style = STYLES[type];
  const extra = Math.min(3, chain - 1) * Number(type === 'merge' || type === 'burst');
  const impact = type === 'impact';
  const strength = impact ? clamp((speed - IMPACT_THRESHOLD) / 850, 0, 1) : 0;
  const accent = type === 'burst' || type === 'win' || perfect || extra > 0;
  const count = style.count + extra * 3 + Math.round(strength * 4) + (perfect ? 6 : 0);
  const palette = type==='boom'?['#ff640d','#fffaae','#ff2235']:type==='crack'?['#23dcff','#ffffff','#2086fa']:style.quiet ? ['#a590af', '#fff1f8', '#856e93'] : PALETTES[tier];
  const [hue, light, shade] = palette;
  const radius = Math.min(62, RADII[tier] * style.radius * (1 + strength * 0.3 + extra * 0.09 + (perfect ? 0.16 : 0)));
  const rotation = random(-Math.PI, Math.PI);
  const upward = impact || type === 'catch';
  const particles = [];

  for (let index = 0; index < count; index++) {
    const angle = upward ? -Math.PI * random(0.1, 0.9) : rotation + (index + random(-0.3, 0.3)) * TAU / count;
    const velocity = style.speed * random(0.56, 1.2) * (1 + strength * 0.4 + extra * 0.12);
    const distance = radius * random(0.2, upward ? 0.52 : 0.86);
    const kind = accent && index % 4 === 0 ? 'ribbon'
      : style.glow && index % 5 === 0 ? 'star'
      : !style.quiet && index % 3 === 0 ? 'dash' : 'bead';
    const color = accent && index % 3 === 0 ? CONFETTI[(index + tier) % CONFETTI.length]
      : [hue, light, '#fffdf5', shade][index % 4];
    const size = random(1.8, style.glow ? 6.3 : 3.1) * (kind === 'star' ? 1.45 : 1);
    particles.push(spark(
      Math.cos(angle) * distance,
      Math.sin(angle) * distance,
      Math.cos(angle) * velocity,
      Math.sin(angle) * velocity * (upward ? 0.75 : 1) - 26,
      style.life * random(0.52, 1), size, color, kind, random(-10, 10),
      kind === 'star' ? random(0.04, 0.11) : 0,
    ));
  }

  return {
    x, y, palette, style, type, extra, radius, rotation, particles, age: -delay,
    life: style.life + 0.14, flatten: upward ? (impact ? 0.44 : 0.68) : 1,
  };
}

function makeConfetti() {
  const particles = [];
  for (let index = 0; index < 83; index++) {
    const x = random(8, WIDTH - 8);
    const fromCenter = (x - WIDTH * 0.5) / (WIDTH * 0.5);
    particles.push(spark(
      x, random(113, 270), random(-36, 36) + fromCenter * 27, random(15, 184),
      random(1.18, 1.90), random(2.2, 5.6), CONFETTI[index % CONFETTI.length],
      index % 11 === 0 ? 'star' : 'ribbon', random(-9, 9), random(0.02, 0.32),
    ));
  }
  return { x: 0, y: 0, style: { force: 178 }, particles, type: 'confetti', age: 0, life: 2.02 };
}

function ring(ctx, x, y, radius, flatten, width, color, alpha) {
  ctx.globalAlpha = alpha;
  ctx.lineWidth = width;
  ctx.strokeStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, radius, radius * flatten, 0, 0, TAU);
  ctx.stroke();
}

function drawRings(ctx, effect, reducedMotion) {
  const { x, y, age, type, style, palette, radius, flatten, rotation, extra } = effect;
  const [hue, light] = palette;
  const duration = style.glow ? 0.43 + extra * 0.025 : 0.28;
  const progress = age / duration;
  if (progress >= 1) return;

  if (reducedMotion) {
    if (type === 'drop' || type === 'impact') return;
    ring(ctx, x, y, radius * 1.03, flatten, style.ring * 0.71, hue, (1 - progress) * style.alpha * 0.61);
    return;
  }

  const inward = type === 'undo' || type === 'magnet';
  const glide = easeOut(progress);
  const distance = radius * (inward ? lerp(style.extent, 0.52, glide) : lerp(0.57, style.extent, glide));
  const opacity = (1 - progress) ** 1.6 * style.alpha;
  const width = Math.max(0.65, style.ring * (1 - glide * 0.67));

  if (style.glow && progress < 0.51) {
    const spread = radius * (1.26 + glide * 0.42);
    const halo = ctx.createRadialGradient(x, y, 0, x, y, spread);
    halo.addColorStop(0, '#fffdf2');
    halo.addColorStop(0.27, light);
    halo.addColorStop(0.66, hue);
    halo.addColorStop(1, `${hue}00`);
    ctx.globalAlpha = 0.47 * (1 - progress / 0.51) ** 1.55;
    ctx.fillStyle = halo;
    ctx.fillRect(x - spread, y - spread, spread * 2, spread * 2);
  }

  ring(ctx, x, y, distance, flatten, width + 1.65, hue, opacity * (style.glow ? 0.69 : 0.48));
  ring(ctx, x, y, distance - 0.8, flatten, width, style.glow ? '#fffefa' : light, opacity * 0.91);
  if (!style.arcs) return;

  if (progress > 0.10) {
    const second = (progress - 0.10) / 0.90;
    const distance = radius * lerp(0.55, style.extent * (0.78 + extra * 0.035), easeOut(second));
    ring(ctx, x, y, distance, flatten, width * 0.8, hue, (1 - second) ** 2 * 0.56);
  }

  ctx.globalAlpha = opacity * 0.88;
  ctx.lineWidth = width * 0.75 + 0.65;
  ctx.strokeStyle = light;
  ctx.beginPath();
  for (let index = 0; index < 3; index++) {
    const theta = rotation + index * TAU / 3 + progress * (inward ? -2 : 0.54);
    const outer = distance + 6 + glide * 8;
    ctx.moveTo(x + Math.cos(theta) * outer, y + Math.sin(theta) * outer);
    ctx.arc(x, y, outer, theta, theta + (0.33 + 0.28 * glide));
  }
  ctx.stroke();
}

function starPath(ctx, x, y, size, angle) {
  for (let index = 0; index < 8; index++) {
    const theta = angle + index * TAU / 8;
    const radius = size * (index % 2 ? 0.28 : index % 4 === 0 ? 1.15 : 0.8);
    const px = x + Math.cos(theta) * radius;
    const py = y + Math.sin(theta) * radius;
    if (index === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

function drawParticles(ctx, effect) {
  const { age, style } = effect;
  for (const particle of effect.particles) {
    const time = age - particle.delay;
    if (time < 0 || time >= particle.life) continue;
    const progress = time / particle.life;
    const x = effect.x + particle.x + particle.vx * time * (1 - time * 0.14);
    const y = effect.y + particle.y + particle.vy * time + style.force * time * time * 0.5;
    const size = particle.size * (1 - progress * 0.50);
    if (x < -12 || x > WIDTH + 12 || y < FIELD_TOP - 12 || y > HEIGHT + 12) continue;
    ctx.globalAlpha = Math.min(1, (1 - progress) * 2.4) * (particle.delay ? Math.min(1, time * 36) : 1);
    ctx.fillStyle = particle.color;
    ctx.beginPath();

    switch (particle.kind) {
      case 'ribbon': {
        const angle = time * particle.spin + particle.y;
        const turn = 0.18 + 0.82 * Math.abs(Math.cos(time * particle.spin * 1.38 + particle.x));
        const dx = Math.cos(angle) * size * 1.17;
        const dy = Math.sin(angle) * size * 1.17;
        const wx = -Math.sin(angle) * size * 0.68 * turn;
        const wy = Math.cos(angle) * size * 0.68 * turn;
        ctx.moveTo(x - dx + wx, y - dy + wy);
        ctx.lineTo(x + dx + wx, y + dy + wy);
        ctx.lineTo(x + dx - wx, y + dy - wy);
        ctx.lineTo(x - dx - wx, y - dy - wy);
        ctx.closePath();
        break;
      }
      case 'star':
        starPath(ctx, x, y, size, Math.PI / 2 + time * particle.spin * 0.34);
        break;
      case 'dash':
        ctx.strokeStyle = particle.color;
        ctx.lineWidth = size * 0.52 + 0.5;
        ctx.moveTo(x - particle.vx * (0.016 + progress * 0.02), y - (particle.vy + style.force * time) * 0.022);
        ctx.lineTo(x, y);
        ctx.stroke();
        continue;
      default:
        ctx.arc(x, y, size * 0.58, 0, TAU);
    }
    ctx.fill();
  }
}

function envelopeGain(context, destination, time, length, level, attack) {
  const envelope = context.createGain();
  const gain = envelope.gain;
  gain.setValueAtTime(0, time);
  gain.linearRampToValueAtTime(level, time + attack);
  gain.exponentialRampToValueAtTime(0.0001, time + length - 0.008);
  gain.linearRampToValueAtTime(0, time + length);
  envelope.connect(destination);
  return envelope;
}

function oscillator(context, output, time, length, from, to, level, type = 'sine', attack = 0.008) {
  const node = context.createOscillator();
  const envelope = envelopeGain(context, output, time, length, level, attack);
  node.type = type;
  node.frequency.setValueAtTime(from, time);
  if (from !== to) node.frequency.exponentialRampToValueAtTime(to, time + length * 0.59);
  node.connect(envelope);
  node.start(time);
  node.stop(time + length + 0.006);
  return { node, envelope };
}

function noiseBuffer(context) {
  const buffer = context.createBuffer(1, Math.ceil(context.sampleRate * 0.22), context.sampleRate);
  const samples = buffer.getChannelData(0);
  let state = 67159;
  for (let index = 0; index < samples.length; index++) {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    samples[index] = state / 2147483648 - 1;
  }
  return buffer;
}

function fizz(context, output, noise, time, length, from, to, level, type = 'bandpass') {
  const node = context.createBufferSource();
  const filter = context.createBiquadFilter();
  const envelope = envelopeGain(context, output, time, length, level, 0.009);
  node.buffer = noise;
  filter.type = type;
  filter.Q.value = 0.65;
  filter.frequency.setValueAtTime(from, time);
  filter.frequency.exponentialRampToValueAtTime(to, time + length * 0.78);
  node.connect(filter);
  filter.connect(envelope);
  node.start(time);
  node.stop(time + length + 0.006);
  return { node, envelope, filter };
}

// Slow eight-bar G-major phrase. Notes are offsets in beats, MIDI pitch, and optional emphasis.
const MUSIC_BARS = [
  { bass: 43, chord: [55, 62, 69, 71], melody: [[0.5, 74], [1.5, 71, 0.75], [2.5, 69], [3.25, 67, 0.67]] },
  { bass: 40, chord: [55, 59, 64, 71], melody: [[0.5, 67], [1.75, 71], [2.5, 74, 0.78]] },
  { bass: 36, chord: [55, 60, 64, 71], melody: [[0.5, 76], [1.5, 74, 0.72], [2.5, 71], [3.25, 67, 0.66]] },
  { bass: 38, chord: [54, 57, 62, 69], melody: [[0.5, 69], [1.5, 71, 0.84], [2.25, 69, 0.67], [3, 66, 0.75]] },
  { bass: 43, chord: [55, 62, 67, 71], melody: [[0.5, 74], [1.25, 76, 0.79], [2.5, 79], [3.25, 76, 0.68]] },
  { bass: 40, chord: [52, 59, 67, 74], melody: [[0.5, 74], [1.75, 71], [2.5, 67, 0.75], [3.25, 69, 0.63]] },
  { bass: 36, chord: [55, 62, 64, 72], melody: [[0.5, 72], [1.5, 76], [2.5, 74, 0.72]] },
  { bass: 38, chord: [54, 57, 62, 67], melody: [[0.5, 71], [1.5, 69], [2.5, 67, 0.86]] },
];

function pluck(context, output, time, midi, level, length = 0.45) {
  const note = hz(midi);
  oscillator(context, output, time, length, note, note, level, 'sine', 0.011);
  oscillator(context, output, time, length * 0.58, note * 2, note * 2, level * 0.22, 'sine', 0.009);
}

export function renderMusic() {
  const OfflineAudio = globalThis.OfflineAudioContext ?? globalThis.webkitOfflineAudioContext;
  if (!OfflineAudio) return;

  const beat = 60 / 94;
  const sampleRate = 22050;
  const duration = MUSIC_BARS.length * 4 * beat;
  const context = new OfflineAudio(1, Math.round(duration * sampleRate), sampleRate);
  const blend = context.createGain();
  blend.gain.value = 0.76;
  blend.connect(context.destination);
  const noise = noiseBuffer(context);

  for (const [index, bar] of MUSIC_BARS.entries()) {
    const origin = index * 4 * beat;
    pluck(context, blend, origin + 0.012, bar.bass, 0.16, 0.72);
    pluck(context, blend, origin + 2 * beat, bar.bass + (index % 2 ? 7 : 12), 0.1, 0.57);
    for (const [step, note] of bar.chord.entries()) {
      const time = origin + (0.18 + step * 0.91) * beat;
      pluck(context, blend, time, note, 0.076 - step * 0.008, 0.5 - step * 0.035);
    }
    for (const [offset, note, accent = 1] of bar.melody) {
      const time = origin + offset * beat;
      pluck(context, blend, time, note, 0.13 * accent, 0.53);
      if (index < 7 || offset < 2) pluck(context, blend, time + beat * 0.75, note, 0.019 * accent, 0.31);
    }

    oscillator(context, blend, origin + 0.008, 0.16, 84, 42, 0.14, 'sine', 0.012);
    if (index % 2 === 0) oscillator(context, blend, origin + 2.48 * beat, 0.12, 74, 42, 0.08);
    for (const offset of [0.75, 1.48, 2.75, 3.55]) {
      fizz(context, blend, noise, origin + offset * beat, 0.09, 4500, 3150, 0.034, 'highpass');
    }
    fizz(context, blend, noise, origin + 3.014 * beat, 0.10, 1850, 1180, 0.064);
  }
  return context.startRendering();
}

export function createJuice() {
  const effects = [];
  const voices = new Set();
  const pending = [];
  let sound = true;
  let music = false;
  let paused = false;
  let audio, master, soundBus, musicBus, noise, unlocking;
  let musicBuffer, musicRendering, playingMusic;
  let musicOffset = 0;
  let lastImpact = -Infinity;
  let lastAccent = -Infinity;
  let lastMerge = -Infinity;
  let lastClick = -Infinity;

  function smooth(parameter, value, time, rate = 0.013) {
    parameter.cancelScheduledValues(time);
    parameter.setTargetAtTime(value, time, rate);
  }

  function stopMusic() {
    if (!playingMusic) return;
    const { source, envelope, started } = playingMusic;
    const now = audio.currentTime;
    musicOffset = (musicOffset + Math.max(0, now - started)) % musicBuffer.duration;
    smooth(envelope.gain, 0, now, 0.012);
    source.stop(now + 0.075);
    playingMusic = undefined;
  }

  function syncMusic() {
    if (!music || paused || audio?.state !== 'running') return;
    if (!musicBuffer) {
      if (!musicRendering) {
        try {
          musicRendering = Promise.resolve(renderMusic()).then((buffer) => {
            musicBuffer = buffer;
            if (buffer) syncMusic();
          }).catch(() => {});
        } catch {
          musicRendering = Promise.resolve();
        }
      }
      return;
    }
    if (playingMusic) return;
    const source = audio.createBufferSource();
    const envelope = audio.createGain();
    const started = audio.currentTime + 0.012;
    source.buffer = musicBuffer;
    source.loop = true;
    envelope.gain.value = 0;
    envelope.gain.setTargetAtTime(1, started, 0.075);
    source.connect(envelope);
    envelope.connect(musicBus);
    source.onended = () => {
      source.disconnect();
      envelope.disconnect();
    };
    source.start(started, musicOffset);
    playingMusic = { source, envelope, started };
  }

  function unlock() {
    const Audio = globalThis.AudioContext ?? globalThis.webkitAudioContext;
    if (!Audio || paused || (!sound && !music)) return;

    if (!audio) {
      try {
        const context = new Audio();
        const compressor = context.createDynamicsCompressor();
        master = context.createGain();
        soundBus = context.createGain();
        musicBus = context.createGain();
        noise = noiseBuffer(context);
        compressor.threshold.value = -16;
        compressor.knee.value = 16;
        compressor.ratio.value = 4;
        compressor.attack.value = 0.009;
        compressor.release.value = 0.15;
        master.gain.value = 0.68;
        soundBus.gain.value = sound ? 0.8 : 0;
        musicBus.gain.value = MUSIC_VOLUME;
        musicBus.connect(master);
        soundBus.connect(master);
        master.connect(compressor);
        compressor.connect(context.destination);
        audio = context;
        audio.onstatechange = syncMusic;
      } catch {
        return;
      }
    }
    if (audio.state === 'running') {
      syncMusic();
      return;
    }
    if (unlocking) return unlocking;

    try {
      unlocking = Promise.resolve(audio.resume()).then(() => {
        syncMusic();
        for (const event of pending) play(event);
      }).catch(() => {}).finally(() => {
        pending.length = 0;
        unlocking = undefined;
      });
      return unlocking;
    } catch {
      return;
    }
  }

  function rememberVoice({ node, envelope, filter }) {
    const voice = { node, envelope };
    voices.add(voice);
    node.onended = () => {
      voices.delete(voice);
      node.disconnect();
      envelope.disconnect();
      filter?.disconnect();
    };
  }

  function stopVoices() {
    if (!audio) return;
    const now = audio.currentTime;
    for (const { node, envelope } of voices) {
      smooth(envelope.gain, 0, now, 0.005);
      node.stop(now + 0.026);
    }
    voices.clear();
    pending.length = 0;
  }

  function setSound(enabled) {
    sound = Boolean(enabled);
    if (audio) smooth(soundBus.gain, sound ? 0.8 : 0, audio.currentTime);
    if (!sound) stopVoices();
  }

  function setMusic(enabled) {
    music = Boolean(enabled);
    if (music) syncMusic();
    else stopMusic();
  }

  function pause(value) {
    paused = Boolean(value);
    if (!audio) return;
    smooth(master.gain, paused ? 0 : 0.68, audio.currentTime);
    if (paused) {
      stopMusic();
      stopVoices();
    } else {
      syncMusic();
    }
  }

  function play(event) {
    if (!sound || paused || audio?.state !== 'running') return;
    const { type, tier, chain, speed, perfect } = event;
    const now = audio.currentTime;
    const start = now + 0.008;
    const degree = clamp(tier + 5 + Math.min(3, chain - 1), 5, 13);
    const base = hz(PENTATONIC[degree]);
    const next = hz(PENTATONIC[degree + 1]);
    const top = hz(PENTATONIC[degree + 2]);
    const tone = (time, from, to, duration, level, kind = 'sine', attack) => {
      if (voices.size < MAX_VOICES) rememberVoice(oscillator(audio, soundBus, time, duration, from, to, level, kind, attack));
    };
    const air = (time, duration, from, to, level) => {
      if (voices.size < MAX_VOICES) rememberVoice(fizz(audio, soundBus, noise, time, duration, from, to, level));
    };

    switch (type) {
      case 'warn':
        tone(start,230,175,.10,.097,'triangle');
        tone(start+.12,220,151,.14,.09,'triangle');
        break;
      case 'rally':
        [72,76,79,84].forEach((n,i)=>tone(start+.049*i,hz(n-2),hz(n),.16,.105));
        break;
      case 'pop':
        tone(start,base*.8,top,.101,.095);
        break;
      case 'drop':
        lastClick = now;
        tone(start, 315, 193, 0.119, 0.19);
        tone(start, 530, 294, 0.074, 0.07);
        air(start, 0.083, 1770, 710, 0.068);
        break;
      case 'impact': {
        if (now - lastImpact < 0.083 || now - lastAccent < 0.13) return;
        lastImpact = now;
        const strength = clamp((speed - IMPACT_THRESHOLD) / 850, 0, 1);
        tone(start, 144 + strength * 44, 77, 0.107, 0.095 + strength * 0.12);
        air(start, 0.068, 1260, 360, 0.04 + strength * 0.06);
        break;
      }
      case 'merge': {
        const time = Math.max(start, Math.min(lastMerge + 0.039, start + 0.12));
        lastMerge = time;
        lastAccent = now;
        tone(time, 213, 97, 0.132, 0.20);
        air(time, 0.121, 2630, 760, 0.10);
        tone(time + 0.014, base * 0.86, base, 0.16, 0.19, 'triangle', 0.016);
        tone(time + 0.057, next * 0.94, next, 0.22, 0.15);
        if (chain > 1 || tier >= 4) tone(time + 0.105, top * 0.98, top, 0.25, 0.11, 'sine', 0.013);
        break;
      }
      case 'catch':
        if (now - lastAccent < 0.056 && !perfect) return;
        lastAccent = now;
        tone(start, base * 0.68, base, 0.14, 0.16, 'triangle');
        tone(start + 0.038, base, next, 0.175, perfect ? 0.16 : 0.105);
        air(start, 0.078, 2340, 780, 0.072);
        if (perfect) tone(start + 0.10, top, top, 0.27, 0.13, 'sine', 0.015);
        break;
      case 'burst':
      case 'win': {
        lastAccent = now;
        const notes = type === 'win' ? [67, 71, 74, 79, 83, 86] : [71, 74, 76, 79, 83];
        tone(start, 166, 58, 0.21, 0.18);
        air(start, 0.185, 3450, 590, 0.17);
        for (const [index, midi] of notes.entries()) {
          const note = hz(midi);
          const time = start + index * (type === 'win' ? 0.087 : 0.061);
          tone(time, note * 0.92, note, 0.29 + index * 0.021, 0.15 - index * 0.01, 'sine', 0.015);
          tone(time, note * 2, note * 2, 0.118, 0.046, 'sine', 0.013);
        }
        break;
      }
      case 'magnet':
        lastAccent = now;
        tone(start, 215, 392, 0.27, 0.11, 'triangle', 0.018);
        tone(start + 0.10, 329, 587, 0.23, 0.11, 'sine', 0.019);
        air(start, 0.172, 610, 2370, 0.082);
        break;
      case 'boom':
        lastAccent = now;
        tone(start, 175, 39, .33, .26, 'triangle', .003);
        tone(start, 95, 31, .41, .21, 'sine', .003);
        air(start, .26, 3200, 95, .17);
        for (let i=0;i<4;i++) air(start+.06*i, .066, 1850-i*230, 390, .05);
        break;
      case 'crack':
        lastAccent = now;
        air(start, .12, 5300, 1750, .105);
        [1661,2093,1245,987].forEach((note,i)=>tone(start+i*.025,note,note*.81,.17,.063));
        break;
      case 'miss':
        if (now - lastAccent < 0.065) return;
        lastAccent = now;
        tone(start, 215, 133, 0.185, 0.15, 'sine', 0.015);
        air(start, 0.075, 840, 370, 0.042);
        break;
      case 'fail':
        lastAccent = now;
        tone(start, 294, 262, 0.22, 0.12, 'triangle', 0.02);
        tone(start + 0.108, 247, 196, 0.38, 0.14, 'sine', 0.025);
        break;
      case 'undo':
        lastAccent = now;
        air(start, 0.132, 490, 2050, 0.061);
        tone(start, 245, 369, 0.15, 0.12, 'sine', 0.014);
        tone(start + 0.045, 309, 440, 0.16, 0.103);
        break;
      case 'click':
        if (now - lastClick < 0.069) return;
        lastClick = now;
        tone(start, 522, 379, 0.098, 0.12, 'sine', 0.009);
        break;
    }

    if (playingMusic && lastAccent === now) {
      smooth(musicBus.gain, MUSIC_VOLUME * 0.72, now, 0.026);
      musicBus.gain.setTargetAtTime(MUSIC_VOLUME, now + 0.16, 0.10);
    }
  }

  function add(effect) {
    effects.push(effect);
    if (effects.length > MAX_EFFECTS) {
      const oldestOrdinary = effects.findIndex(({ type }) => type !== 'win' && type !== 'confetti');
      effects.splice(Math.max(0, oldestOrdinary), 1);
    }
  }

  function emit(event) {
    if (!event || (!Object.hasOwn(STYLES, event.type) && !['click','warn'].includes(event.type))) return;
    const type = event.type;
    const speed = Number.isFinite(event.speed) ? Math.abs(event.speed) : 0;
    if (type === 'impact' && speed < IMPACT_THRESHOLD) return;
    const normalized = {
      type, speed,
      x: Number.isFinite(event.x) ? clamp(event.x, 0, WIDTH) : WIDTH * 0.5,
      y: Number.isFinite(event.y) ? clamp(event.y, FIELD_TOP, HEIGHT) : 430,
      tier: Number.isFinite(event.tier) ? clamp(Math.trunc(event.tier), 0, PALETTES.length - 1) : 0,
      chain: Number.isFinite(event.chain) ? clamp(Math.trunc(event.chain), 1, 9) : 1,
      perfect: Boolean(event.perfect),
    };

    if (type === 'win') {
      const y = clamp(normalized.y, 205, 376);
      add(makeEffect({ ...normalized, x: 89, y: y - 35, tier: 0 }));
      add(makeEffect({ ...normalized, x: 326, y: y - 70, tier: 1 }, 0.14));
      add(makeEffect({ ...normalized, x: WIDTH / 2, y, tier: 6 }, 0.31));
      add(makeEffect({ ...normalized, x: 105, y: y - 104, tier: 4 }, 0.48));
      add(makeConfetti());
    } else if (type !== 'click' && type !== 'warn') {
      add(makeEffect(normalized));
    }
    if (sound && !paused && unlocking && audio?.state !== 'running') {
      if (pending.length === 8) pending.shift();
      pending.push(normalized);
    } else {
      play(normalized);
    }
  }

  function draw(ctx, dtSeconds, reducedMotion = false) {
    if (effects.length === 0) return;
    const delta = !paused && Number.isFinite(dtSeconds) ? Math.max(0, dtSeconds) : 0;
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, FIELD_TOP, WIDTH, HEIGHT - FIELD_TOP);
    ctx.clip();
    ctx.lineCap = 'round';

    let alive = 0;
    for (const effect of effects) {
      if (effect.age >= effect.life) continue;
      if (effect.age >= 0) {
        if (effect.type !== 'confetti') drawRings(ctx, effect, reducedMotion);
        if (!reducedMotion) drawParticles(ctx, effect);
      }
      effect.age += delta;
      effects[alive++] = effect;
    }
    effects.length = alive;
    ctx.restore();
  }

  function reset() {
    effects.length = 0;
    pending.length = 0;
    lastImpact = lastAccent = lastMerge = lastClick = -Infinity;
    stopVoices();
  }

  return { unlock, setSound, setMusic, pause, reset, emit, draw };
}
