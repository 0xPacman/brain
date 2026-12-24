import test from 'node:test';
import assert from 'node:assert/strict';
import { createRadio } from '../public/radio.js';

class FakeAudio extends EventTarget {
  src = '';
  paused = true;
  play() { this.paused = false; return Promise.resolve(); }
  pause() { this.paused = true; }
  load() {}
  removeAttribute(key) { if (key === 'src') this.src = ''; }
  emit(type) {
    const event = new Event(type);
    this.dispatchEvent(event);
    this['on' + type]?.(event);
  }
}

function setup(t, play) {
  const players = [];
  const radio = createRadio({
    makeAudio() {
      const audio = new FakeAudio();
      if (play) audio.play = play;
      players.push(audio);
      return audio;
    },
    onChange() {},
  });
  t.after(() => radio.stop());
  return { radio, players };
}

test('radio waits for a user choice and a playing event', async t => {
  const { radio, players } = setup(t);
  assert.equal(radio.getState().station, 'rain');
  assert.equal(radio.getState().status, 'idle');
  radio.setVolume(0.3);
  radio.setTimer(15);
  assert.equal(players.length, 0);
  await radio.play('rain');
  assert.equal(radio.getState().status, 'loading');
  assert.equal(players[0].paused, false);
  assert.ok(players[0].src);
  assert.equal(players[0].volume, 0.3);
  players[0].emit('playing');
  assert.equal(radio.getState().status, 'playing');
  radio.setVolume(0.7);
  assert.equal(players[0].volume, 0.7);
  assert.equal(radio.getState().minutes, 15);
});

test('switching and stopping release the old stream and ignore late events', async t => {
  const { radio, players } = setup(t);
  await radio.play('ocean');
  await radio.play('birds');
  const [old, current] = players;
  assert.equal(old.paused, true);
  assert.equal(old.src, '');
  old.emit('playing');
  assert.equal(radio.getState().status, 'loading');
  current.emit('playing');
  old.emit('error');
  assert.equal(radio.getState().station, 'birds');
  assert.equal(radio.getState().status, 'playing');
  radio.stop();
  assert.equal(current.paused, true);
  assert.equal(current.src, '');
  current.emit('playing');
  assert.equal(radio.getState().status, 'idle');
});

test('a rejected play promise or a stream error leaves the radio retryable', async t => {
  const { radio, players } = setup(t, async function () {
    if (this === players[0]) throw new Error('Playback denied');
  });
  await radio.play('rain');
  assert.equal(radio.getState().status, 'error');
  await radio.play('rain');
  players[1].emit('playing');
  assert.equal(radio.getState().status, 'playing');
  players[1].emit('error');
  assert.equal(radio.getState().status, 'error');
});

test('the four-minute mix loops without network access and the sleep timer shuts it off', async t => {
  t.mock.timers.enable({ apis: ['setTimeout','Date'], now: 10000 });
  const { radio, players } = setup(t);
  radio.setTimer(15);
  await radio.play('mix');
  const [mix] = players;
  assert.equal(mix.loop, true);
  assert.equal(mix.src, './assets/nature-mix.mp3');
  mix.emit('playing');
  t.mock.timers.tick(15 * 60000 - 1);
  assert.equal(radio.getState().status, 'playing');
  t.mock.timers.tick(1);
  assert.equal(radio.getState().status, 'idle');
  assert.equal(mix.paused, true);
});

test('a live timeout falls back once without resetting volume or the sleep deadline', async t => {
  t.mock.timers.enable({ apis: ['setTimeout','Date'], now: 10000 });
  const { radio, players } = setup(t);
  radio.setVolume(0.4);
  radio.setTimer(30);
  radio.setLive(true);
  await radio.play('birds');
  const deadline=radio.getState().stopAt;
  assert.match(players[0].src,/^https:\/\//);
  assert.equal(players[0].loop,false);
  t.mock.timers.tick(8500);
  players[0].emit('error');
  assert.equal(players.length,2);
  assert.equal(players[0].src,'');
  assert.equal(players[1].src,'./assets/birds.mp3');
  assert.equal(players[1].volume,0.4);
  players[1].emit('playing');
  assert.equal(radio.getState().fallback,true);
  assert.equal(radio.getState().stopAt,deadline);
  assert.equal(radio.getState().status,'playing');
});
