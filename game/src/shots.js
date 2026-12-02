// The screenshot scenes behind ?shot=start|cover|battle|finish. Each one plays the real
// race forward from a fresh grid for a fixed amount of race time, the player steered by
// the same autopilot a careful driver would use (brake for the bend, drift the hairpin),
// so every frame is what a real race looks like and the same seed always gives the
// same frame. No shot is posed by hand: the HUD, the positions and the smoke are the
// race's own.
import { STEP } from './config.js';
import { driveAutopilot } from './ai.js';
import { stepRace, RACE_RUNNING } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY } from './render.js';

/** Seconds of race time the cover plays forward: mid lap 2, in the pack. */
const COVER_SECONDS = 48;
const BATTLE_LAP = 3; // final lap, side by side on the Merapi Straight

function playForward(race, seconds) {
  const steps = Math.round(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    if (race.phase === 'finished') break;
    const player = race.cars[race.playerIndex];
    stepRace(race, driveAutopilot(player, race.track), STEP);
  }
}

function playUntil(race, test, maxSeconds) {
  const steps = Math.round(maxSeconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    if (race.phase === 'finished') break;
    const player = race.cars[race.playerIndex];
    stepRace(race, driveAutopilot(player, race.track), STEP);
    if (test(race, player)) break;
  }
}

/**
 * Set `race` to the named scene and return the screen to draw over it.
 * start: the grid, three red lights, before GO. cover: lap 2, P2, drifting the hairpin.
 * battle: final lap, door to door on the straight. finish: the results table.
 */
export function stageShot(name, race) {
  if (name === 'start') {
    race.phase = 'countdown';
    race.countdown = 2.6; // three red lights lit, "3" on the board
    return { screen: SCREEN_PLAY };
  }
  // The race must be running before any scene can play forward.
  race.phase = 'countdown';
  race.countdown = 0;
  stepRace(race, { throttle: 0, steer: 0, brake: false, drift: false }, STEP);
  if (race.phase !== RACE_RUNNING) {
    race.phase = RACE_RUNNING;
    race.time = 0;
    for (const car of race.cars) car.lapStart = 0;
  }
  if (name === 'battle') {
    // Final lap, mid-lap on the straight (not the start bend the cover already
    // shows), once a rival is close enough to share the frame: the duel.
    playUntil(race, (r, p) => {
      if (p.lap !== BATTLE_LAP) return false;
      if (p.sampleIndex < 120 || p.sampleIndex > 420) return false;
      for (const car of r.cars) {
        if (car === p) continue;
        if (Math.hypot(car.x - p.x, car.y - p.y) < 320) return true;
      }
      return false;
    }, 260);
    playForward(race, 0.8);
    return { screen: SCREEN_PLAY };
  }
  if (name === 'finish') {
    playUntil(race, (r, p) => p.finished, 400);
    playForward(race, 1.5);
    race.phase = 'finished';
    return { screen: SCREEN_OVER };
  }
  // cover (and anything else): lap 2, in a real bend (hairpin, >0.0014), running
  // P1–P3 with a rival close — a duel in the corner, not a lonely straight and
  // not the P6 scrum at the line (the pack sorts itself out ~2 s after the line).
  playUntil(race, (r, p) => {
    if (p.lap !== 2) return false;
    if (r.positions.indexOf(r.playerIndex) + 1 > 3) return false;
    if (Math.abs(r.track.samples[p.sampleIndex].curve) < 0.0014) return false;
    let close = 0;
    for (const car of r.cars) {
      if (car === p) continue;
      if (Math.hypot(car.x - p.x, car.y - p.y) < 700) close += 1;
    }
    return close >= 1;
  }, 120);
  playForward(race, 0.4);
  return { screen: SCREEN_PLAY };
}
