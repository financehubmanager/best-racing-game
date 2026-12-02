// The race itself: countdown, laps, positions, timers and the finish. A lap counts only
// after the car passes the mid-lap checkpoint and then the start/finish line, so cutting
// the track cannot steal a lap.
import { CARS, RACE_LAPS, STEP } from './config.js';
import { buildTrack, gridSlot, nearestSample } from './track.js';
import { createCar, raceProgress, separateCars, stepCar } from './physics.js';
import { driveAI } from './ai.js';

export const RACE_COUNTDOWN = 'countdown';
export const RACE_RUNNING = 'running';
export const RACE_FINISHED = 'finished';

const MID_CHECKPOINT = 0.5; // fraction of the lap where the checkpoint sits

export function createRace(trackDef, seed) {
  const track = buildTrack(trackDef);
  const cars = CARS.map((def, i) => {
    const slot = gridSlot(track, i);
    return createCar(def, slot.x, slot.y, slot.heading);
  });
  return {
    track, cars, seed,
    phase: RACE_COUNTDOWN,
    countdown: 3.0, // seconds of lights before GO
    time: 0,
    playerIndex: 0,
    positions: cars.map((_, i) => i),
    messages: [],
    bestLapOverall: 0,
    finishedCount: 0,
  };
}

/** The player's car. */
export function playerCar(race) {
  return race.cars[race.playerIndex];
}

/** Order the cars by progress: lap first, then distance along it. */
export function updatePositions(race) {
  const order = race.cars
    .map((car, i) => ({ i, p: raceProgress(car, race.track) }))
    .sort((a, b) => b.p - a.p);
  race.positions = order.map((o) => o.i);
  return order;
}

/** Position of car `i`, 1-based. */
export function positionOf(race, i) {
  return race.positions.indexOf(i) + 1;
}

function pushMessage(race, text, seconds) {
  race.messages.push({ text, until: race.time + seconds });
  if (race.messages.length > 3) race.messages.shift();
}

/** Cross the line: count the lap if the checkpoint was passed, else ignore the cut. */
function crossLine(race, car, prevIndex) {
  const total = race.track.samples.length;
  const wrapped = prevIndex > total * 0.85 && car.sampleIndex < total * 0.15;
  if (!wrapped) return;
  // Crossed the line: remember it even when the lap does not count (no
  // checkpoint yet — this is the grid crossing at the start of lap 1), so
  // raceProgress keeps counting past the line instead of dropping to ~0.
  car.started = true;
  if (!car.checkpoint) return; // cut the track: no lap for you
  car.checkpoint = false;
  const lapTime = race.time - car.lapStart;
  car.lapStart = race.time;
  car.lastLap = lapTime;
  if (!car.bestLap || lapTime < car.bestLap) car.bestLap = lapTime;
  car.lapTimes.push(lapTime);
  car.lap += 1;
  if (car.lap > RACE_LAPS) {
    car.finished = true;
    car.finishTime = race.time;
    race.finishedCount += 1;
    if (car === playerCar(race)) pushMessage(race, 'FINISH! P' + positionOf(race, race.playerIndex), 6);
  } else if (car === playerCar(race)) {
    if (car.lap === RACE_LAPS) pushMessage(race, 'FINAL LAP — make it count', 4);
    else pushMessage(race, 'LAP ' + car.lap + '/' + RACE_LAPS, 3);
    if (car.bestLap === lapTime && car.lapTimes.length > 1) pushMessage(race, 'BEST LAP ' + formatTime(lapTime), 3);
  }
}

export function formatTime(seconds) {
  if (!seconds || seconds <= 0) return '--:--.---';
  const m = Math.floor(seconds / 60);
  const s = seconds - m * 60;
  return m + ':' + s.toFixed(3).padStart(6, '0');
}

/**
 * Advance the race one fixed step. `playerDrive` is the player's input; the AI drives
 * the other five. Returns events: { finished } when the player crosses the line.
 */
export function stepRace(race, playerDrive, dt) {
  if (race.phase === RACE_COUNTDOWN) {
    race.countdown -= dt;
    if (race.countdown <= 0) {
      race.phase = RACE_RUNNING;
      for (const car of race.cars) car.lapStart = 0;
      race.time = 0;
    }
    return {};
  }
  if (race.phase === RACE_FINISHED) return {};
  race.time += dt;
  const player = playerCar(race);
  const playerProgress = raceProgress(player, race.track);
  for (let i = 0; i < race.cars.length; i += 1) {
    const car = race.cars[i];
    if (car.finished) continue;
    const prevIndex = car.sampleIndex;
    const drive = i === race.playerIndex
      ? playerDrive
      : driveAI(car, race.track, playerProgress, raceProgress(car, race.track));
    stepCar(car, drive, dt, race.track);
    // Mid-lap checkpoint.
    const frac = car.sampleIndex / race.track.samples.length;
    if (frac > MID_CHECKPOINT - 0.02 && frac < MID_CHECKPOINT + 0.02) car.checkpoint = true;
    crossLine(race, car, prevIndex);
  }
  separateCars(race.cars);
  updatePositions(race);
  race.messages = race.messages.filter((m) => m.until > race.time);
  if (player.finished && race.finishedCount >= race.cars.length) {
    race.phase = RACE_FINISHED;
    return { finished: true };
  }
  if (player.finished && race.time - player.finishTime > 12) {
    race.phase = RACE_FINISHED;
    return { finished: true };
  }
  return {};
}

/** Standings rows for the results screen: position, car, laps, best lap, gap. */
export function standings(race) {
  const order = updatePositions(race);
  const leader = race.cars[order[0].i];
  return order.map((o, rank) => {
    const car = race.cars[o.i];
    const gap = car.finished && leader.finished
      ? '+' + (car.finishTime - leader.finishTime).toFixed(3)
      : 'ON TRACK';
    return { rank: rank + 1, car, gap, bestLap: car.bestLap, laps: car.lapTimes.length };
  });
}
