import assert from 'node:assert/strict';
import test from 'node:test';
import { createGameSound } from '../public/sound.mjs';

function setup({ suspended = false } = {}) {
  const contexts = [];
  class AudioContext {
    state = suspended ? 'suspended' : 'running';
    currentTime = 0;
    output = { gain: {}, connect() {} };
    started = [];
    stopped = [];

    constructor() { contexts.push(this); }
    createGain() { return this.output; }
    createBuffer(_channels, length, sampleRate) {
      const samples = new Float32Array(length);
      return { samples, sampleRate, getChannelData: () => samples };
    }
    createBufferSource() {
      const source = {
        playbackRate: {},
        connect() {},
        start: () => this.started.push(source),
        stop: () => { this.stopped.push(source); source.onended(); },
      };
      return source;
    }
    resume() {
      return new Promise(resolve => {
        this.wake = () => { this.state = 'running'; resolve(); };
      });
    }
    suspend() {
      this.state = 'suspended';
      return Promise.resolve();
    }
  }
  return { sound: createGameSound(AudioContext), contexts };
}

test('audio waits for activation, keeps the first action, and silences active or pending cues when muted', async () => {
  const { sound, contexts } = setup({ suspended: true });
  sound.setEnabled(true);
  sound.play('start');
  assert.equal(contexts.length, 0);

  sound.unlock();
  const [context] = contexts;
  sound.play({ type: 'tick', step: 1 });
  sound.play({ type: 'merge', size: 3 });
  assert.equal(context.started.length, 0);
  context.wake();
  await Promise.resolve();
  assert.equal(context.started.length, 1);
  assert.equal(context.started[0].buffer.samples.length, .22 * 24_000);

  sound.setEnabled(false);
  assert.equal(context.output.gain.value, 0);
  assert.equal(context.stopped.length, 1);
  sound.play('win');
  assert.equal(context.started.length, 1);

  sound.setEnabled(true);
  sound.unlock();
  sound.play('win');
  sound.sleep();
  context.wake();
  await Promise.resolve();
  assert.equal(context.started.length, 1);
});

test('boundary ticks rise with each reachable step and rapid input is rate-limited', () => {
  const { sound, contexts } = setup();
  sound.setEnabled(true);
  sound.unlock();
  const [context] = contexts;

  sound.play({ type: 'tick', step: 1 });
  context.currentTime = .03;
  sound.play({ type: 'tick', step: 2 });
  assert.equal(context.started.length, 1);

  context.started[0].onended();
  context.currentTime = .06;
  sound.play({ type: 'tick', step: 3 });
  assert.equal(context.started.length, 2);
  assert.ok(context.started[1].playbackRate.value > context.started[0].playbackRate.value);
  assert.equal(context.started[1].buffer, context.started[0].buffer);
});

test('start, blocked and fall cues are short and a six-tile blast has a second lift without clipping', () => {
  function measure(detail, reducedMotion = false) {
    const { sound, contexts } = setup();
    sound.setEnabled(true);
    sound.setReducedMotion(reducedMotion);
    sound.unlock();
    sound.play(detail);
    const [context] = contexts;
    const { samples, sampleRate } = context.started[0].buffer;
    const signal = samples.map(sample => sample * context.output.gain.value);
    assert.ok(signal.every(Number.isFinite));
    return {
      duration: samples.length / sampleRate,
      peak: signal.reduce((peak, sample) => Math.max(peak, Math.abs(sample)), 0),
      tail: signal.slice(.30 * sampleRate).reduce((sum, sample) => sum + sample * sample, 0),
    };
  }

  for (const detail of ['start', 'blocked', { type: 'fall', size: 6 }]) {
    const { duration, peak } = measure(detail);
    assert.ok(duration < .4 && peak > .03 && peak < .15, `${detail} is short and soft`);
  }
  const pair = measure('pair');
  const six = measure({ type: 'blast', size: 6 });
  const reduced = measure({ type: 'blast', size: 6 }, true);
  assert.ok(six.peak > pair.peak * 1.5);
  assert.ok(six.peak * 2 < 1, 'even two aligned cue peaks fit below full scale');
  assert.ok(six.tail > reduced.tail * 3, 'reduced motion removes the loudest secondary flourish');
  assert.ok(reduced.peak < six.peak);
});

test('Background loop waits for a gesture, never layers and respects mute', () => {
  const { sound: audio, contexts } = setup();
  audio.setMusic(true);
  audio.setEnabled(true);
  assert.equal(contexts.length, 0);
  audio.unlock();
  audio.unlock();
  const [context] = contexts;
  assert.equal(context.started.length, 1);
  const loop = context.started[0];
  assert.ok(loop.loop);
  assert.equal(loop.buffer.samples.length, 8 * loop.buffer.sampleRate);
  const peak = loop.buffer.samples.reduce((n, x) => Math.max(n, Math.abs(x)), 0);
  assert.ok(peak > .05 && peak < .35);
  audio.setMusic(false);
  assert.deepEqual(context.stopped, [loop]);
  audio.setMusic(true);
  assert.equal(context.started.length, 2);
  audio.setEnabled(false);
  assert.equal(context.stopped.length, 2);
});
