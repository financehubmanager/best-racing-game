// The interface: it stays off the road. Big lap and position, a speed readout you can
// read at a glance, a minimap with the whole track, the position tower, drift score and
// race messages — plus the title screen (pick one of three tracks) and the results table.
import { FONT, KMH, PALETTE, RACE_LAPS, TRACKS, VIEW } from './config.js';
import { formatTime, positionOf, playerCar, standings } from './world.js';
import { SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

function panel(ctx, x, y, w, h, palette) {
  ctx.fillStyle = palette.panel;
  ctx.strokeStyle = palette.panelEdge;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 10);
  ctx.fill();
  ctx.stroke();
}

function text(ctx, str, x, y, size, colour, align = 'left', weight = '600') {
  ctx.fillStyle = colour;
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(str, x, y);
}

/** The minimap: the whole track in a corner, with a dot per car. */
function drawMinimap(ctx, race, palette) {
  const track = race.track;
  const b = track.bounds;
  const mw = 230;
  const mh = 150;
  const x0 = VIEW.width - mw - 16;
  const y0 = 16;
  panel(ctx, x0, y0, mw, mh, palette);
  const scale = Math.min((mw - 24) / (b.maxX - b.minX), (mh - 24) / (b.maxY - b.minY));
  const ox = x0 + 12 + ((mw - 24) - (b.maxX - b.minX) * scale) / 2;
  const oy = y0 + 12 + ((mh - 24) - (b.maxY - b.minY) * scale) / 2;
  const px = (x) => ox + (x - b.minX) * scale;
  const py = (y) => oy + (y - b.minY) * scale;
  ctx.strokeStyle = palette.centreLine;
  ctx.lineWidth = 3;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  const s0 = track.samples[0];
  ctx.moveTo(px(s0.x), py(s0.y));
  for (const s of track.samples) ctx.lineTo(px(s.x), py(s.y));
  ctx.closePath();
  ctx.stroke();
  for (let i = 0; i < race.cars.length; i += 1) {
    const car = race.cars[i];
    ctx.fillStyle = car.def.colour;
    ctx.beginPath();
    ctx.arc(px(car.x), py(car.y), i === race.playerIndex ? 5 : 3.5, 0, Math.PI * 2);
    ctx.fill();
    if (i === race.playerIndex) {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(px(car.x), py(car.y), 7.5, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  text(ctx, track.def.name, x0 + mw / 2, y0 + mh - 8, 11, palette.muted, 'center');
}

function drawPositionTower(ctx, race, palette) {
  const x0 = 16;
  const y0 = 190;
  const rowH = 26;
  panel(ctx, x0, y0, 148, rowH * 6 + 12, palette);
  const order = race.positions;
  for (let rank = 0; rank < 6; rank += 1) {
    const car = race.cars[order[rank]];
    const y = y0 + 8 + rank * rowH;
    const isPlayer = order[rank] === race.playerIndex;
    if (isPlayer) {
      ctx.fillStyle = 'rgba(255,255,255,0.14)';
      ctx.fillRect(x0 + 4, y - 2, 140, rowH - 4);
    }
    ctx.fillStyle = car.def.colour;
    ctx.beginPath();
    ctx.arc(x0 + 20, y + 8, 6, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, 'P' + (rank + 1), x0 + 34, y + 13, 13, isPlayer ? '#ffffff' : palette.text, 'left', '700');
    text(ctx, car.def.driver.toUpperCase(), x0 + 66, y + 13, 12, isPlayer ? '#ffd23e' : palette.muted);
  }
}

function drawCountdown(ctx, race, palette) {
  if (race.phase !== 'countdown') return;
  const left = Math.ceil(race.countdown);
  if (left > 3) return; // never flash GO! (or lights) before the 3 lights start
  const lights = left >= 1 && left <= 3 ? left : 0;
  const cx = VIEW.width / 2;
  const cy = 210;
  for (let i = 0; i < 3; i += 1) {
    const on = i < lights;
    ctx.fillStyle = on ? '#ff2d2d' : 'rgba(255,45,45,0.25)';
    ctx.beginPath();
    ctx.arc(cx - 70 + i * 70, cy, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  text(ctx, lights > 0 ? String(lights) : 'GO!', cx, cy + 84, 44, '#ffffff', 'center', '800');
}

function drawMessages(ctx, race, palette) {
  let y = 210;
  for (const m of race.messages) {
    const alpha = Math.min(1, (m.until - race.time) / 0.8);
    ctx.globalAlpha = alpha;
    ctx.font = `800 30px ${FONT}`;
    const w = ctx.measureText(m.text).width + 44;
    panel(ctx, VIEW.width / 2 - w / 2, y - 34, w, 46, palette);
    text(ctx, m.text, VIEW.width / 2, y, 30, '#ffd23e', 'center', '800');
    ctx.globalAlpha = 1;
    y += 56;
  }
}

function drawHud(ctx, race, best, palette) {
  const player = playerCar(race);
  const pos = positionOf(race, race.playerIndex);
  // Lap + position, top left.
  panel(ctx, 16, 16, 210, 86, palette);
  text(ctx, 'LAP ' + Math.min(player.lap, RACE_LAPS) + '/' + RACE_LAPS, 32, 52, 30, '#ffffff', 'left', '800');
  text(ctx, 'P' + pos + ' / 6', 32, 86, 22, pos === 1 ? '#ffd23e' : palette.text, 'left', '800');
  text(ctx, player.def.name.toUpperCase(), 150, 52, 12, palette.muted, 'left', '700');
  // Speed, top centre: big number, km/h, and a bar.
  const kmh = Math.round(player.speed * KMH);
  panel(ctx, VIEW.width / 2 - 110, 16, 220, 86, palette);
  text(ctx, String(kmh), VIEW.width / 2 - 8, 74, 52, '#ffffff', 'right', '800');
  text(ctx, 'km/h', VIEW.width / 2 + 4, 74, 16, palette.muted, 'left', '700');
  ctx.fillStyle = 'rgba(255,255,255,0.15)';
  ctx.fillRect(VIEW.width / 2 - 94, 88, 188, 6);
  ctx.fillStyle = player.speed > 560 ? '#ff6a00' : '#2fbf71';
  ctx.fillRect(VIEW.width / 2 - 94, 88, 188 * Math.min(1, player.speed / 640), 6);
  // Race clock + laps, bottom left.
  panel(ctx, 16, VIEW.height - 96, 250, 80, palette);
  text(ctx, 'TIME  ' + formatTime(race.time), 32, VIEW.height - 66, 15, palette.text, 'left', '700');
  text(ctx, 'BEST  ' + formatTime(player.bestLap || best), 32, VIEW.height - 42, 15, palette.muted);
  text(ctx, 'LAST  ' + formatTime(player.lastLap), 32, VIEW.height - 22, 15, palette.muted);
  // Drift chain, bottom centre.
  if (player.driftChain > 15 || player.drifting) {
    const w = 200;
    panel(ctx, VIEW.width / 2 - w / 2, VIEW.height - 64, w, 48, palette);
    text(ctx, 'DRIFT +' + Math.round(player.driftChain), VIEW.width / 2, VIEW.height - 34, 20, '#7ef0c1', 'center', '800');
  }
  if (player.driftScore > 0) {
    const label = 'DRIFT PTS ' + player.driftScore;
    ctx.font = `700 13px ${FONT}`;
    const w = ctx.measureText(label).width + 20;
    panel(ctx, VIEW.width / 2 - w / 2, VIEW.height - 92, w, 22, palette);
    text(ctx, label, VIEW.width / 2, VIEW.height - 77, 13, '#7ef0c1', 'center', '700');
  }
  drawMinimap(ctx, race, palette);
  drawPositionTower(ctx, race, palette);
  drawMessages(ctx, race, palette);
  drawCountdown(ctx, race, palette);
  if (player.offTrack) {
    text(ctx, 'OFF TRACK — ease back on', VIEW.width / 2, VIEW.height - 110, 16, '#ffb347', 'center', '700');
  }
}

/** Wrap `str` into at most `maxLines` lines of at most `maxW` px, at the current
 * font; a trailing ellipsis marks text cut by the line cap. */
function wrapLines(ctx, str, maxW, maxLines) {
  const lines = [];
  let line = '';
  for (const word of str.split(' ')) {
    const test = line ? line + ' ' + word : word;
    if (ctx.measureText(test).width <= maxW || !line) line = test;
    else { lines.push(line); line = word; }
  }
  if (line) lines.push(line);
  if (lines.length <= maxLines) return lines;
  const kept = lines.slice(0, maxLines);
  let last = kept[maxLines - 1];
  while (last.length > 1 && ctx.measureText(last + '…').width > maxW) last = last.slice(0, -1);
  kept[maxLines - 1] = last + '…';
  return kept;
}

function drawTitle(ctx, race, trackIndex, palette) {
  const player = playerCar(race);
  ctx.fillStyle = 'rgba(5,8,14,0.55)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  text(ctx, 'KRAKATAU', VIEW.width / 2, 150, 84, '#ffffff', 'center', '800');
  text(ctx, 'GRAND PRIX', VIEW.width / 2, 215, 84, '#ff6a00', 'center', '800');
  text(ctx, 'Six cars. Three laps. One volcano. Brake late, drift the hairpin, win the ring.', VIEW.width / 2, 258, 18, palette.text, 'center');
  // Three track cards.
  const cardW = 330;
  const gap = 24;
  const total = cardW * 3 + gap * 2;
  const x0 = (VIEW.width - total) / 2;
  for (let i = 0; i < TRACKS.length; i += 1) {
    const t = TRACKS[i];
    const x = x0 + i * (cardW + gap);
    const y = 300;
    const selected = i === trackIndex;
    ctx.fillStyle = selected ? 'rgba(255,106,0,0.22)' : palette.panel;
    ctx.strokeStyle = selected ? '#ff6a00' : palette.panelEdge;
    ctx.lineWidth = selected ? 3 : 1;
    ctx.beginPath();
    ctx.roundRect(x, y, cardW, 150, 12);
    ctx.fill();
    ctx.stroke();
    text(ctx, (i + 1) + '. ' + t.name, x + 20, y + 38, 20, '#ffffff', 'left', '800');
    text(ctx, t.place, x + 20, y + 66, 14, palette.muted);
    ctx.font = `600 12px ${FONT}`;
    const descLines = wrapLines(ctx, t.desc, cardW - 40, 2);
    descLines.forEach((ln, li) => text(ctx, ln, x + 20, y + 94 + li * 18, 12, palette.text));
    text(ctx, t.laps + ' LAPS  •  6 CARS' + (t.night ? '  •  NIGHT' : ''), x + 20, y + 136, 12, selected ? '#ffd23e' : palette.muted, 'left', '700');
  }
  text(ctx, 'Press 1 / 2 / 3 to pick a track, then SPACE to race', VIEW.width / 2, 500, 18, '#ffffff', 'center', '700');
  text(ctx, 'Arrows or WASD drive  •  SPACE handbrake-drifts  •  P pauses  •  R restarts', VIEW.width / 2, 534, 14, palette.muted, 'center');
  text(ctx, 'BEST LAP  ' + formatTime(player.bestLap || 0), VIEW.width / 2, 580, 14, palette.muted, 'center');
}

function drawResults(ctx, race, palette) {
  ctx.fillStyle = 'rgba(5,8,14,0.72)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  const player = playerCar(race);
  const pos = positionOf(race, race.playerIndex);
  text(ctx, pos === 1 ? 'YOU WIN THE RING!' : 'RACE COMPLETE — P' + pos, VIEW.width / 2, 110, 44, pos === 1 ? '#ffd23e' : '#ffffff', 'center', '800');
  text(ctx, race.track.def.name + '  •  ' + race.track.def.place, VIEW.width / 2, 142, 16, palette.muted, 'center');
  const rows = standings(race);
  const x0 = VIEW.width / 2 - 320;
  const y0 = 180;
  panel(ctx, x0, y0, 640, 46 + rows.length * 40, palette);
  text(ctx, 'POS', x0 + 24, y0 + 30, 13, palette.muted, 'left', '700');
  text(ctx, 'DRIVER', x0 + 100, y0 + 30, 13, palette.muted, 'left', '700');
  text(ctx, 'CAR', x0 + 320, y0 + 30, 13, palette.muted, 'left', '700');
  text(ctx, 'BEST LAP', x0 + 470, y0 + 30, 13, palette.muted, 'left', '700');
  text(ctx, 'GAP', x0 + 570, y0 + 30, 13, palette.muted, 'left', '700');
  rows.forEach((row, i) => {
    const y = y0 + 46 + i * 40;
    const isPlayer = row.car === player;
    if (isPlayer) {
      ctx.fillStyle = 'rgba(255,210,62,0.14)';
      ctx.fillRect(x0 + 8, y - 16, 624, 34);
    }
    ctx.fillStyle = row.car.def.colour;
    ctx.beginPath();
    ctx.arc(x0 + 30, y + 2, 7, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, 'P' + row.rank, x0 + 48, y + 7, 15, isPlayer ? '#ffd23e' : palette.text, 'left', '800');
    text(ctx, row.car.def.driver.toUpperCase(), x0 + 100, y + 7, 15, isPlayer ? '#ffffff' : palette.text, 'left', '700');
    text(ctx, row.car.def.name, x0 + 320, y + 7, 14, palette.muted);
    text(ctx, formatTime(row.bestLap), x0 + 470, y + 7, 14, palette.text);
    text(ctx, row.gap, x0 + 570, y + 7, 14, palette.muted);
  });
  text(ctx, 'Your best lap ' + formatTime(player.bestLap) + '   •   Drift points ' + player.driftScore, VIEW.width / 2, y0 + 46 + rows.length * 40 + 40, 15, palette.text, 'center');
  text(ctx, 'Press SPACE to race again,  1 / 2 / 3 to change track', VIEW.width / 2, y0 + 46 + rows.length * 40 + 72, 14, palette.muted, 'center');
}

function drawPaused(ctx, palette) {
  ctx.fillStyle = 'rgba(5,8,14,0.6)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  text(ctx, 'PAUSED', VIEW.width / 2, VIEW.height / 2 - 8, 52, '#ffffff', 'center', '800');
  text(ctx, 'Press P or SPACE to keep racing', VIEW.width / 2, VIEW.height / 2 + 32, 16, palette.muted, 'center');
}

export function drawOverlay(ctx, race, screen, best, trackIndex) {
  const palette = race.track.def.night ? PALETTE.night : PALETTE.day;
  if (screen === SCREEN_TITLE) drawTitle(ctx, race, trackIndex, palette);
  else if (screen === SCREEN_PLAY) drawHud(ctx, race, best, palette);
  else if (screen === SCREEN_PAUSED) { drawHud(ctx, race, best, palette); drawPaused(ctx, palette); }
  else if (screen === SCREEN_OVER) drawResults(ctx, race, palette);
}
