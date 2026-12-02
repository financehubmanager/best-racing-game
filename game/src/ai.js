// The five AI drivers. Each follows the racing line a little ahead of its nose, brakes
// for the corner it can see coming, and carries its own boldness: how late it brakes and
// how wide it runs. Rubber-banding keeps the field close for a whole race: a car far
// behind the player gains a little top speed, one far ahead loses a little, so no race
// is decided on lap one and the pack is always in the frame.
import { maxCurveAhead, sampleAhead } from './track.js';

/** What one AI driver wants this step: throttle, steer, brake, drift. */
export function driveAI(car, track, playerProgress, myProgress) {
  const def = car.def;
  const look = 120 + car.speed * 0.7;
  const target = sampleAhead(track, car.sampleIndex, look);
  // Aim at the inside of the bend ahead: the racing line, not the centreline.
  const curveSign = Math.sign(target.curve || 0);
  const aimX = target.x - target.nx * curveSign * 22;
  const aimY = target.y - target.ny * curveSign * 22;
  const dx = aimX - car.x;
  const dy = aimY - car.y;
  const wantHeading = Math.atan2(dy, dx);
  let diff = wantHeading - car.heading;
  while (diff > Math.PI) diff -= 2 * Math.PI;
  while (diff < -Math.PI) diff += 2 * Math.PI;
  const steer = Math.max(-1, Math.min(1, diff * 2.2));

  // Corner speed: slow for the bend ahead, flat out on the straight.
  const curveAhead = maxCurveAhead(track, car.sampleIndex, 380);
  const cornerSpeed = curveAhead > 0.0001 ? Math.min(def.topSpeed, 340 + (0.004 - Math.min(curveAhead, 0.004)) * 95000) : def.topSpeed;
  // Rubber-band, measured in pixels, not samples: a car a few seconds back gains
  // speed, one a few seconds ahead eases off, so the pack stays in the frame.
  const pxPerSample = track.length / track.samples.length;
  const gapPx = (playerProgress - myProgress) * pxPerSample;
  const band = Math.max(-120, Math.min(140, gapPx * 0.12));
  const targetSpeed = Math.max(240, Math.min(def.topSpeed + band, cornerSpeed + band));
  const throttle = car.speed < targetSpeed ? 1 : 0;
  const brake = car.speed > targetSpeed + 90;
  // The bold ones drift the hairpins.
  const drift = def.bold > 0.9 && curveAhead > 0.0013 && car.speed > 380 && Math.abs(steer) > 0.5;
  return { throttle, steer, brake, drift };
}

/** The player's autopilot for staged screenshots: same road sense, no rubber-band. */
export function driveAutopilot(car, track) {
  const target = sampleAhead(track, car.sampleIndex, 110 + car.speed * 0.5);
  const dx = target.x - car.x;
  const dy = target.y - car.y;
  const wantHeading = Math.atan2(dy, dx);
  let diff = wantHeading - car.heading;
  while (diff > Math.PI) diff -= 2 * Math.PI;
  while (diff < -Math.PI) diff += 2 * Math.PI;
  const steer = Math.max(-1, Math.min(1, diff * 2.4));
  const curveAhead = maxCurveAhead(track, car.sampleIndex, 280);
  const cornerSpeed = curveAhead > 0.0001 ? Math.min(640, 320 + (0.004 - Math.min(curveAhead, 0.004)) * 95000) : 640;
  const throttle = car.speed < cornerSpeed ? 1 : 0;
  const brake = car.speed > cornerSpeed + 50;
  const drift = curveAhead > 0.0013 && car.speed > 360 && Math.abs(steer) > 0.45;
  return { throttle, steer, brake, drift };
}
