// Car physics: an arcade bicycle model. Each car carries a velocity vector; steering
// turns the heading, grip pulls the velocity back toward the heading, and the handbrake
// (drift) drops the grip so the tail steps out and the tyres smoke. Off the asphalt the
// grass drags hard. Collisions are soft circle pushes between cars.
import { TRACK_HALF_WIDTH } from './config.js';
import { nearestSample } from './track.js';

export function createCar(def, x, y, heading) {
  return {
    def, x, y, heading,
    vx: 0, vy: 0, speed: 0,
    throttle: 0, steer: 0, braking: false, drifting: false,
    offTrack: false, lateral: 0, sampleIndex: 0,
    distance: 0, lap: 1, finished: false, finishTime: 0,
    lapStart: 0, lapTimes: [], bestLap: 0, lastLap: 0,
    checkpoint: false, // passed the mid-lap checkpoint: the lap counts only then
    started: false, // crossed the start line once (lap 1): progress keeps counting past it
    spin: 0, smoke: 0, driftScore: 0, driftChain: 0,
  };
}

/** One fixed step of one car. `drive` is {throttle 0..1, steer -1..1, brake, drift}. */
export function stepCar(car, drive, dt, track) {
  const def = car.def;
  const forwardX = Math.cos(car.heading);
  const forwardY = Math.sin(car.heading);
  // Forward speed along the heading, and sideways (drift) speed across it.
  let forward = car.vx * forwardX + car.vy * forwardY;
  let lateral = car.vx * -forwardY + car.vy * forwardX;

  // Throttle, brake and reverse.
  if (drive.throttle > 0) forward += def.accel * drive.throttle * dt;
  if (drive.brake) {
    if (forward > 20) forward -= 900 * dt;
    else forward -= def.accel * 0.5 * dt; // reversing
  }
  // Drag and rolling resistance, much stronger on grass.
  const near = nearestSample(track, car.x, car.y);
  car.sampleIndex = near.index;
  car.lateral = near.lateral;
  car.offTrack = !near.onTrack;
  const drag = car.offTrack ? 1.9 : 0.35;
  forward -= forward * drag * dt;
  if (forward > def.topSpeed) forward = def.topSpeed;
  if (forward < -140) forward = -140;

  // Steering: sharper when slow, gentler flat out; drift mode turns faster, grips less.
  const speedFactor = 1 / (1 + Math.abs(forward) / 420);
  const turn = drive.steer * 2.9 * speedFactor * (drive.drift ? 1.35 : 1) * (forward >= 0 ? 1 : -1);
  car.heading += turn * dt * Math.min(1, Math.abs(forward) / 60 + 0.25);
  car.drifting = drive.drift && Math.abs(forward) > 180 && Math.abs(drive.steer) > 0.2;

  // Grip: the velocity is pulled toward the heading. Drifting keeps the slide alive.
  const grip = car.drifting ? 2.2 : def.grip;
  lateral -= lateral * Math.min(1, grip * dt);
  if (car.offTrack) lateral -= lateral * Math.min(1, 4 * dt);

  const nx = Math.cos(car.heading);
  const ny = Math.sin(car.heading);
  car.vx = nx * forward + -ny * lateral;
  car.vy = ny * forward + nx * lateral;
  car.x += car.vx * dt;
  car.y += car.vy * dt;
  car.speed = Math.hypot(car.vx, car.vy);
  car.smoke = car.drifting ? Math.min(1, car.smoke + dt * 3) : Math.max(0, car.smoke - dt * 2);
  // Drift score: sliding sideways at speed chains points, and banks on straightening up.
  if (car.drifting && car.speed > 200) {
    car.driftChain += car.speed * dt * 0.05;
  } else if (car.driftChain > 15) {
    car.driftScore += Math.round(car.driftChain);
    car.driftChain = 0;
  } else {
    car.driftChain = 0;
  }
  return near;
}

/** Soft circle push so cars cannot pass through each other. */
export function separateCars(cars) {
  for (let i = 0; i < cars.length; i += 1) {
    for (let j = i + 1; j < cars.length; j += 1) {
      const a = cars[i];
      const b = cars[j];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const d = Math.hypot(dx, dy);
      const min = 48;
      if (d > 0.01 && d < min) {
        const push = (min - d) / 2;
        const nx = dx / d;
        const ny = dy / d;
        a.x -= nx * push; a.y -= ny * push;
        b.x += nx * push; b.y += ny * push;
        // Scrub a little speed off both, as a rub does.
        a.vx *= 0.985; a.vy *= 0.985;
        b.vx *= 0.985; b.vy *= 0.985;
      }
    }
  }
}

/** Where the car sits on the lap: sample index plus lap, for positions.
 * Finished cars sit above the field and sort by finish time (earlier = higher):
 * their frozen sampleIndex at the line is arbitrary, so it must not decide the
 * results. A car that already crossed the line on lap 1 keeps that lap's worth
 * of progress, so the tower does not flip when the leader crosses the line.
 * FINISH_SPAN bounds the finished offset: no race lasts an hour, so
 * FINISH_SPAN - finishTime stays positive. Finished cars are never driven, so
 * the rubber-band in driveAI only ever sees this value as the player's
 * progress after the player has finished — where its gap is clamped to the
 * same +140 band the old frozen-sampleIndex gap could already reach. */
const FINISH_SPAN = 3600; // seconds
export function raceProgress(car, track) {
  const N = track.samples.length;
  if (car.finished) return (car.lap - 1) * N + (FINISH_SPAN - car.finishTime);
  if (car.lap === 1 && car.started) return N + car.sampleIndex;
  return (car.lap - 1) * N + car.sampleIndex;
}
