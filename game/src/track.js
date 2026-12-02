// The track: a closed Catmull-Rom spline through the control points, sampled into a
// dense centreline. Every sample knows its position, tangent, normal and curvature, so the
// physics, the AI and the minimap all read the same road.
import { TRACK_HALF_WIDTH } from './config.js';

/** Samples per spline segment: 40 gives a smooth road at ~600 samples a lap. */
const SAMPLES_PER_SEGMENT = 40;

function catmullRom(p0, p1, p2, p3, t) {
  const t2 = t * t;
  const t3 = t2 * t;
  return [
    0.5 * (2 * p1[0] + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
    0.5 * (2 * p1[1] + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3),
  ];
}

export function buildTrack(def) {
  // The track is drawn 2x the size its control points name, so a lap takes ~30 s
  // at race speed instead of 13: a three-lap race should feel like a race.
  const SCALE = 2.0;
  let cx = 0; let cy = 0;
  for (const p of def.points) { cx += p[0]; cy += p[1]; }
  cx /= def.points.length;
  cy /= def.points.length;
  const scalePoint = (p) => [cx + (p[0] - cx) * SCALE, cy + (p[1] - cy) * SCALE];
  const points = def.points.map(scalePoint);
  const volcano = def.volcano ? scalePoint(def.volcano) : null;
  const lake = def.lake ? scalePoint(def.lake) : null;
  const n = points.length;
  const samples = [];
  for (let i = 0; i < n; i += 1) {
    const p0 = points[(i - 1 + n) % n];
    const p1 = points[i];
    const p2 = points[(i + 1) % n];
    const p3 = points[(i + 2) % n];
    for (let s = 0; s < SAMPLES_PER_SEGMENT; s += 1) {
      const [x, y] = catmullRom(p0, p1, p2, p3, s / SAMPLES_PER_SEGMENT);
      samples.push({ x, y, tx: 0, ty: 1, nx: 1, ny: 0, curve: 0, dist: 0 });
    }
  }
  // Tangents, normals, curvature and distance along the lap, from the samples themselves.
  let total = 0;
  for (let i = 0; i < samples.length; i += 1) {
    const a = samples[(i - 1 + samples.length) % samples.length];
    const b = samples[i];
    const c = samples[(i + 1) % samples.length];
    const dx = c.x - a.x;
    const dy = c.y - a.y;
    const len = Math.hypot(dx, dy) || 1;
    b.tx = dx / len;
    b.ty = dy / len;
    b.nx = -b.ty;
    b.ny = b.tx;
    // Curvature: how fast the heading turns, signed (positive = left).
    const h1 = Math.atan2(b.y - a.y, b.x - a.x);
    const h2 = Math.atan2(c.y - b.y, c.x - b.x);
    let dh = h2 - h1;
    while (dh > Math.PI) dh -= 2 * Math.PI;
    while (dh < -Math.PI) dh += 2 * Math.PI;
    b.curve = dh / len;
    b.dist = total;
    total += Math.hypot(b.x - a.x, b.y - a.y);
  }
  // Bounding box, for the minimap and the camera.
  let minX = Infinity; let minY = Infinity; let maxX = -Infinity; let maxY = -Infinity;
  for (const s of samples) {
    minX = Math.min(minX, s.x); minY = Math.min(minY, s.y);
    maxX = Math.max(maxX, s.x); maxY = Math.max(maxY, s.y);
  }
  return {
    def, samples, length: total, volcano, lake,
    bounds: { minX: minX - 160, minY: minY - 160, maxX: maxX + 160, maxY: maxY + 160 },
  };
}

/** The sample nearest to (x, y): a coarse scan every 8th sample, then a local refine. */
export function nearestSample(track, x, y) {
  const samples = track.samples;
  let best = 0;
  let bestD = Infinity;
  for (let i = 0; i < samples.length; i += 8) {
    const dx = samples[i].x - x;
    const dy = samples[i].y - y;
    const d = dx * dx + dy * dy;
    if (d < bestD) { bestD = d; best = i; }
  }
  for (let o = -8; o <= 8; o += 1) {
    const i = (best + o + samples.length) % samples.length;
    const dx = samples[i].x - x;
    const dy = samples[i].y - y;
    const d = dx * dx + dy * dy;
    if (d < bestD) { bestD = d; best = i; }
  }
  const s = samples[best];
  const dx = x - s.x;
  const dy = y - s.y;
  return {
    index: best,
    lateral: dx * s.nx + dy * s.ny,
    along: dx * s.tx + dy * s.ty,
    distance: Math.sqrt(bestD),
    onTrack: Math.sqrt(bestD) <= TRACK_HALF_WIDTH,
  };
}

/** The sample `ahead` world units past sample `index`, around the lap. */
export function sampleAhead(track, index, ahead) {
  const samples = track.samples;
  const stepLen = track.length / samples.length;
  const steps = Math.max(1, Math.round(ahead / stepLen));
  return samples[(index + steps) % samples.length];
}

/** The tightest curvature in the next `ahead` world units past sample `index`. */
export function maxCurveAhead(track, index, ahead) {
  const samples = track.samples;
  const stepLen = track.length / samples.length;
  const steps = Math.max(1, Math.round(ahead / stepLen));
  let worst = 0;
  for (let i = 0; i < steps; i += 1) {
    const c = Math.abs(samples[(index + i) % samples.length].curve);
    if (c > worst) worst = c;
  }
  return worst;
}

/** Start/finish line pose: sample 0, cars gridded two abreast behind it. */
export function gridSlot(track, slot) {
  const s = track.samples[0];
  const row = Math.floor(slot / 2);
  const side = slot % 2 === 0 ? -1 : 1;
  const back = 55 + row * 62;
  const x = s.x - s.tx * back + s.nx * side * 30;
  const y = s.y - s.ty * back + s.ny * side * 30;
  return { x, y, heading: Math.atan2(s.ty, s.tx) };
}
