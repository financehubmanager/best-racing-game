// Boot and the one loop: input is read every frame, the race advances in fixed 1/60 s
// steps (several in a slow frame, none in a fast one), and the renderer paints what is
// there. The game moves between four screens: title (pick a track), play, paused and
// results. ?seed=N fixes the race. ?shot=start|cover|battle|finish (with &seed=N) stages
// that scene instead of running the loop, paints it twice and sets window.__shotReady.
import { BEST_KEY, STEP, TRACKS } from './config.js';
import { createRandom } from './random.js';
import { createRace, stepRace } from './world.js';
import { ACTION_CONFIRM, ACTION_PAUSE, createInput } from './input.js';
import { createAudio } from './audio.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { drawOverlay } from './hud.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);
const trackParam = Number.parseInt(params.get('track') ?? '', 10);
const startTrack = Number.isInteger(trackParam) && trackParam >= 0 && trackParam < TRACKS.length ? trackParam : 0;

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const random = createRandom(seed);
const renderer = createRenderer(canvas);
const audio = createAudio();

function readBest() {
  try {
    return Number.parseFloat(window.localStorage.getItem(BEST_KEY) ?? '0') || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best lap then lasts this visit only.
  }
}

function runShot(name) {
  const race = createRace(TRACKS[startTrack], seed);
  const scene = stageShot(name, race);
  let painted = 0;
  function paint() {
    const ctx = renderer.draw(race, scene.screen, readBest(), random, STEP);
    drawOverlay(ctx, race, scene.screen, readBest(), startTrack);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let trackIndex = 0;
  let race = createRace(TRACKS[trackIndex], seed);
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();
  let lastCountdown = 4;

  function announce(message) {
    status.textContent = message;
  }

  function startRace() {
    race = createRace(TRACKS[trackIndex], seed);
    renderer.resetEffects();
    screen = SCREEN_PLAY;
    lastCountdown = 4;
    announce(`Racing ${TRACKS[trackIndex].name}. 3 laps, 6 cars.`);
  }

  function endRace() {
    screen = SCREEN_OVER;
    const player = race.cars[race.playerIndex];
    if (player.bestLap && (!best || player.bestLap < best)) {
      best = player.bestLap;
      saveBest(best);
    }
    audio.silence();
    announce(`Race over. Best lap ${player.bestLap.toFixed(3)}.`);
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_CONFIRM) audio.unlock();
    if (screen === SCREEN_TITLE) {
      if (input.held('1')) trackIndex = 0;
      if (input.held('2')) trackIndex = 1;
      if (input.held('3')) trackIndex = 2;
      if (actions & ACTION_CONFIRM) startRace();
    } else if (screen === SCREEN_OVER) {
      if (input.held('1')) trackIndex = 0;
      if (input.held('2')) trackIndex = 1;
      if (input.held('3')) trackIndex = 2;
      if (actions & ACTION_CONFIRM) startRace();
    } else if (screen === SCREEN_PLAY) {
      if (actions & ACTION_PAUSE) {
        screen = SCREEN_PAUSED;
        audio.silence();
        announce('Paused.');
      }
      if (input.held('r')) startRace();
    } else if (screen === SCREEN_PAUSED) {
      if (actions & (ACTION_PAUSE | ACTION_CONFIRM)) {
        screen = SCREEN_PLAY;
        announce('Racing.');
      }
      if (input.held('r')) startRace();
    }
  }

  function step() {
    if (screen !== SCREEN_PLAY) return;
    const player = race.cars[race.playerIndex];
    const wasCountdown = race.phase === 'countdown';
    if (race.phase === 'countdown') {
      const whole = Math.ceil(race.countdown);
      if (whole !== lastCountdown && whole >= 1 && whole <= 3) {
        audio.beep(false);
        lastCountdown = whole;
      }
    }
    const events = stepRace(race, input.drive(), STEP);
    audio.engine(Math.min(1, player.speed / 640), player.drifting);
    if (wasCountdown && race.phase === 'running') audio.beep(true);
    if (events.finished) endRace();
    else if (race.phase === 'finished') endRace();
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    if (screen === SCREEN_PLAY) {
      while (accumulator >= STEP && screen === SCREEN_PLAY) {
        step();
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    const ctx = renderer.draw(race, screen, best, random, STEP);
    drawOverlay(ctx, race, screen, best, trackIndex);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      audio.silence();
      announce('Paused.');
    }
  });

  announce('Krakatau Grand Prix. Pick a track, press Space to race.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
