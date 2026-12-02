// The renderer: a follow camera over a pre-painted terrain, the six cars with their own
// silhouettes, tyre marks that linger, drift smoke, and speed lines at full throttle.
// The terrain (grass, volcano, lake, asphalt, kerbs, start line) is painted once per
// track to an offscreen canvas, so the frame stays cheap at 60 fps.
import { VIEW, PALETTE, TRACK_HALF_WIDTH } from './config.js';
import { nearestSample } from './track.js';
import { formatTime, positionOf, playerCar } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

/** Speckle the grass so the terrain reads as land, not flat colour. */
function speckle(ctx, random, x, y, w, h, colour, count, size) {
  ctx.fillStyle = colour;
  for (let i = 0; i < count; i += 1) {
    const px = x + random() * w;
    const py = y + random() * h;
    ctx.fillRect(px, py, size, size);
  }
}

function paintTerrain(track, palette, random) {
  const b = track.bounds;
  const w = Math.ceil(b.maxX - b.minX);
  const h = Math.ceil(b.maxY - b.minY);
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  const ox = -b.minX;
  const oy = -b.minY;
  ctx.fillStyle = palette.grassA;
  ctx.fillRect(0, 0, w, h);
  speckle(ctx, random, 0, 0, w, h, palette.grassB, 5200, 3);
  speckle(ctx, random, 0, 0, w, h, palette.grassC, 3600, 2);
  const def = track.def;
  // The lake beside the hairpin.
  if (track.lake) {
    const lake = track.lake;
    ctx.fillStyle = palette.lakeEdge;
    ctx.beginPath(); ctx.ellipse(lake[0] + ox, lake[1] + oy, 260, 170, 0.4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = palette.lake;
    ctx.beginPath(); ctx.ellipse(lake[0] + ox, lake[1] + oy, 235, 148, 0.4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = palette.sand;
    ctx.beginPath(); ctx.ellipse(lake[0] + ox, lake[1] + oy, 248, 160, 0.4, 0, Math.PI * 2);
    ctx.ellipse(lake[0] + ox, lake[1] + oy, 232, 146, 0.4, 0, Math.PI * 2, true); ctx.fill();
  }
  // The volcano cone in the infield, with a smoking crater.
  if (track.volcano) {
    const [vx, vy] = track.volcano;
    const grad = ctx.createRadialGradient(vx + ox, vy + oy, 20, vx + ox, vy + oy, 320);
    grad.addColorStop(0, palette.volcanoSnow);
    grad.addColorStop(0.35, palette.volcano);
    grad.addColorStop(1, palette.grassB);
    ctx.fillStyle = grad;
    ctx.beginPath(); ctx.arc(vx + ox, vy + oy, 320, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = palette.volcanoSnow;
    ctx.beginPath(); ctx.arc(vx + ox, vy + oy, 70, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(90,70,90,0.9)';
    ctx.beginPath(); ctx.arc(vx + ox, vy + oy, 34, 0, Math.PI * 2); ctx.fill();
  }
  // Trees: seeded clusters on the grass, kept well clear of the road, so the infield
  // reads as land instead of flat colour wherever the camera looks.
  for (let i = 0; i < 130; i += 1) {
    const tx = b.minX + random() * (b.maxX - b.minX);
    const ty = b.minY + random() * (b.maxY - b.minY);
    if (nearestSample(track, tx, ty).distance < TRACK_HALF_WIDTH + 90) continue;
    const r = 14 + random() * 16;
    ctx.fillStyle = 'rgba(20,60,25,0.9)';
    ctx.beginPath(); ctx.arc(tx + ox, ty + oy, r, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(40,100,45,0.9)';
    ctx.beginPath(); ctx.arc(tx + ox - r * 0.25, ty + oy - r * 0.25, r * 0.7, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(90,160,80,0.8)';
    ctx.beginPath(); ctx.arc(tx + ox - r * 0.3, ty + oy - r * 0.3, r * 0.35, 0, Math.PI * 2); ctx.fill();
  }
  // The grandstand beside the start/finish straight, full of spectators.
  const gs = track.samples[0];
  ctx.save();
  ctx.translate(gs.x + ox + gs.nx * (TRACK_HALF_WIDTH + 95), gs.y + oy + gs.ny * (TRACK_HALF_WIDTH + 95));
  ctx.rotate(Math.atan2(gs.ty, gs.tx));
  ctx.fillStyle = '#2a2f3a';
  ctx.fillRect(-150, -46, 300, 92);
  ctx.fillStyle = '#c8ccd4';
  ctx.fillRect(-150, -46, 300, 10);
  for (let row = 0; row < 3; row += 1) {
    for (let c = 0; c < 22; c += 1) {
      ctx.fillStyle = ['#ff6a00', '#2fb7ff', '#e53238', '#ffd23e', '#7ef0c1', '#f4f6f8'][(row * 7 + c) % 6];
      ctx.beginPath();
      ctx.arc(-138 + c * 13, -26 + row * 24, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
  // Runoff sand outside the fast corners.
  ctx.fillStyle = palette.runoff;
  for (const s of track.samples) {
    if (Math.abs(s.curve) > 0.0022) {
      ctx.beginPath();
      ctx.arc(s.x + ox + s.nx * Math.sign(s.curve) * (TRACK_HALF_WIDTH + 26), s.y + oy + s.ny * Math.sign(s.curve) * (TRACK_HALF_WIDTH + 26), 26, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Asphalt: a wide stroke of the centreline, then a darker inner stroke.
  const path = new Path2D();
  const s0 = track.samples[0];
  path.moveTo(s0.x + ox, s0.y + oy);
  for (const s of track.samples) path.lineTo(s.x + ox, s.y + oy);
  path.closePath();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.strokeStyle = palette.asphaltEdge;
  ctx.lineWidth = TRACK_HALF_WIDTH * 2 + 14;
  ctx.stroke(path);
  ctx.strokeStyle = palette.asphalt;
  ctx.lineWidth = TRACK_HALF_WIDTH * 2;
  ctx.stroke(path);
  // Kerbs: red/white dashes on the outside of the corners.
  for (let i = 0; i < track.samples.length; i += 6) {
    const s = track.samples[i];
    if (Math.abs(s.curve) < 0.0016) continue;
    const side = Math.sign(s.curve);
    ctx.strokeStyle = (Math.floor(i / 6) % 2 === 0) ? palette.kerbRed : palette.kerbWhite;
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(s.x + ox + s.nx * side * (TRACK_HALF_WIDTH + 2), s.y + oy + s.ny * side * (TRACK_HALF_WIDTH + 2));
    const n = track.samples[(i + 6) % track.samples.length];
    ctx.lineTo(n.x + ox + n.nx * side * (TRACK_HALF_WIDTH + 2), n.y + oy + n.ny * side * (TRACK_HALF_WIDTH + 2));
    ctx.stroke();
  }
  // Centre dashes down the straights.
  ctx.strokeStyle = palette.centreLine;
  ctx.lineWidth = 3;
  ctx.setLineDash([26, 34]);
  ctx.stroke(path);
  ctx.setLineDash([]);
  // Start/finish: a chequered band across the road at sample 0.
  const s = track.samples[0];
  ctx.save();
  ctx.translate(s.x + ox, s.y + oy);
  ctx.rotate(Math.atan2(s.ty, s.tx));
  for (let r = 0; r < 2; r += 1) {
    for (let c = 0; c < 8; c += 1) {
      ctx.fillStyle = (r + c) % 2 === 0 ? '#f4f4f4' : '#141414';
      ctx.fillRect(-14 + r * 14, -TRACK_HALF_WIDTH + c * (TRACK_HALF_WIDTH * 2 / 8), 14, TRACK_HALF_WIDTH * 2 / 8);
    }
  }
  ctx.restore();
  return { canvas, ox, oy };
}

function drawCar(ctx, car, palette) {
  const def = car.def;
  ctx.save();
  ctx.translate(car.x, car.y);
  ctx.rotate(car.heading);
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(2, 4, 26, 14, 0, 0, Math.PI * 2);
  ctx.fill();
  const L = 46; const W = 22;
  // Body: nose shape differs per car, so the six read apart at a glance.
  ctx.fillStyle = def.colour;
  ctx.beginPath();
  if (def.nose === 'long') {
    ctx.moveTo(L / 2 + 4, 0);
    ctx.lineTo(L / 2 - 8, -W / 2);
    ctx.lineTo(-L / 2 + 6, -W / 2);
    ctx.lineTo(-L / 2, 0);
    ctx.lineTo(-L / 2 + 6, W / 2);
    ctx.lineTo(L / 2 - 8, W / 2);
  } else if (def.nose === 'blunt') {
    ctx.moveTo(L / 2 - 2, -W / 2 + 3);
    ctx.lineTo(L / 2 - 2, W / 2 - 3);
    ctx.lineTo(-L / 2 + 4, W / 2);
    ctx.lineTo(-L / 2, 0);
    ctx.lineTo(-L / 2 + 4, -W / 2);
  } else {
    ctx.moveTo(L / 2 - 2, 0);
    ctx.lineTo(L / 2 - 10, -W / 2);
    ctx.lineTo(-L / 2 + 8, -W / 2);
    ctx.lineTo(-L / 2 + 2, 0);
    ctx.lineTo(-L / 2 + 8, W / 2);
    ctx.lineTo(L / 2 - 10, W / 2);
  }
  ctx.closePath();
  ctx.fill();
  // Cockpit and stripe.
  ctx.fillStyle = '#10151d';
  ctx.beginPath();
  ctx.ellipse(-2, 0, 10, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = def.accent;
  ctx.fillRect(-L / 2 + 8, -2, L - 16, 4);
  // Spoiler: wide, tall or low per car.
  ctx.fillStyle = '#14181f';
  const sw = def.spoiler === 'wide' ? 20 : 12;
  const sh = def.spoiler === 'tall' ? 7 : 4;
  ctx.fillRect(-L / 2 - 3, -sw / 2, 4, sw);
  ctx.fillRect(-L / 2 - 3, -sw / 2, 3, sh);
  ctx.fillRect(-L / 2 - 3, sw / 2 - sh, 3, sh);
  // Number roundel on the roof.
  ctx.fillStyle = '#f4f6f8';
  ctx.beginPath();
  ctx.arc(6, 0, 6.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#14181f';
  ctx.font = 'bold 8px ' + 'system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(def.number), 6, 0.5);
  // Brake lights.
  if (car.braking) {
    ctx.fillStyle = '#ff2d2d';
    ctx.fillRect(-L / 2 - 1, -W / 2 + 2, 3, 5);
    ctx.fillRect(-L / 2 - 1, W / 2 - 7, 3, 5);
  }
  ctx.restore();
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  let terrain = null;
  let terrainTrack = null;
  const tyreMarks = [];
  const smoke = [];
  let seedRandom = null;

  function ensureTerrain(race, random) {
    if (terrainTrack !== race.track) {
      terrain = paintTerrain(race.track, race.track.def.night ? PALETTE.night : PALETTE.day, random);
      terrainTrack = race.track;
    }
  }

  function spawnEffects(race, dt) {
    for (const car of race.cars) {
      if (car.drifting && car.speed > 150) {
        const bx = car.x - Math.cos(car.heading) * 20;
        const by = car.y - Math.sin(car.heading) * 20;
        smoke.push({ x: bx, y: by, vx: (Math.random() - 0.5) * 30, vy: (Math.random() - 0.5) * 30, life: 0.9, size: 10 + Math.random() * 8 });
        if (Math.random() < 0.6) {
          tyreMarks.push({ x1: bx, y1: by, x2: bx + car.vx * 0.05, y2: by + car.vy * 0.05, life: 9 });
        }
      }
      if (car.offTrack && car.speed > 200 && Math.random() < 0.3) {
        smoke.push({ x: car.x, y: car.y, vx: 0, vy: 0, life: 0.5, size: 8, dust: true });
      }
    }
    for (let i = smoke.length - 1; i >= 0; i -= 1) {
      const p = smoke[i];
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.size += 14 * dt;
      if (p.life <= 0) smoke.splice(i, 1);
    }
    for (let i = tyreMarks.length - 1; i >= 0; i -= 1) {
      tyreMarks[i].life -= dt;
      if (tyreMarks[i].life <= 0) tyreMarks.splice(i, 1);
    }
    if (tyreMarks.length > 700) tyreMarks.splice(0, tyreMarks.length - 700);
    if (smoke.length > 240) smoke.splice(0, smoke.length - 240);
  }

  function drawWorld(race, dt) {
    const palette = race.track.def.night ? PALETTE.night : PALETTE.day;
    const player = playerCar(race);
    const camX = player.x - VIEW.width / 2;
    const camY = player.y - VIEW.height / 2;
    ctx.fillStyle = palette.grassA;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.drawImage(terrain.canvas, -terrain.ox - camX, -terrain.oy - camY);
    // Tyre marks.
    ctx.strokeStyle = 'rgba(15,15,18,0.5)';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    for (const m of tyreMarks) {
      ctx.globalAlpha = Math.min(1, m.life / 4);
      ctx.beginPath();
      ctx.moveTo(m.x1 - camX, m.y1 - camY);
      ctx.lineTo(m.x2 - camX, m.y2 - camY);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    // Cars, back to front by position so the leader draws last.
    const order = [...race.positions].reverse();
    for (const i of order) {
      const car = race.cars[i];
      ctx.save();
      ctx.translate(-camX, -camY);
      drawCar(ctx, car, palette);
      ctx.restore();
    }
    // Drift smoke.
    for (const p of smoke) {
      ctx.fillStyle = p.dust ? 'rgba(190,170,120,0.35)' : 'rgba(235,235,240,0.4)';
      ctx.globalAlpha = Math.max(0, p.life);
      ctx.beginPath();
      ctx.arc(p.x - camX, p.y - camY, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    // Speed lines at full throttle.
    if (player.speed > 480) {
      const strength = Math.min(1, (player.speed - 480) / 160);
      ctx.strokeStyle = `rgba(255,255,255,${0.35 * strength})`;
      ctx.lineWidth = 2;
      for (let i = 0; i < 10; i += 1) {
        const y = ((i * 137 + Math.floor(performance.now() / 16) * 7) % 720);
        const x = Math.random() * VIEW.width;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x - 60 * strength, y);
        ctx.stroke();
      }
    }
  }

  return {
    draw(race, screen, best, random, dt) {
      // The canvas is fixed 1280x720 logical; CSS scales it to the window.
      if (canvas.width !== VIEW.width) { canvas.width = VIEW.width; canvas.height = VIEW.height; }
      ensureTerrain(race, random);
      if (screen === SCREEN_PLAY || screen === SCREEN_PAUSED || screen === SCREEN_OVER) {
        spawnEffects(race, dt);
        drawWorld(race, dt);
      }
      return ctx;
    },
    resetEffects() {
      tyreMarks.length = 0;
      smoke.length = 0;
      terrainTrack = null;
    },
  };
}
