// Every tuning number, colour, car and track in one place.
// The world is metres-ish: 1 px = 1 unit. The camera shows a 1280x720 window of it.
export const VIEW = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** A race is this many laps. */
export const RACE_LAPS = 3;

/** Displayed speed: world px/s times this gives km/h. */
export const KMH = 0.34;

/** How far a car may stray from the centreline before it is off the track. */
export const TRACK_HALF_WIDTH = 58;

export const PLAYER = {
  length: 46,
  width: 22,
  accel: 520,
  brake: 900,
  maxSpeed: 640,
  reverseSpeed: 140,
  grip: 6.5,
  driftGrip: 2.2,
  turnRate: 2.9,
};

/** The six cars of the Krakatau Grand Prix. Same engine, different silhouettes and stats:
// top speed, acceleration, cornering grip and how boldly the driver brakes late. */
export const CARS = [
  { id: 'garuda', name: 'Garuda GT', driver: 'YOU', colour: '#ff6a00', accent: '#ffd23e', number: 7,
    topSpeed: 640, accel: 520, grip: 6.5, bold: 0.9, nose: 'long', spoiler: 'wide' },
  { id: 'komodo', name: 'Komodo R', driver: 'Raka', colour: '#e53238', accent: '#ffffff', number: 11,
    topSpeed: 655, accel: 500, grip: 6.1, bold: 1.0, nose: 'short', spoiler: 'tall' },
  { id: 'cendrawasih', name: 'Cendrawasih S', driver: 'Mira', colour: '#2fb7ff', accent: '#ffe14d', number: 23,
    topSpeed: 630, accel: 545, grip: 6.8, bold: 0.8, nose: 'long', spoiler: 'low' },
  { id: 'banteng', name: 'Banteng X', driver: 'Dimas', colour: '#8a5a2b', accent: '#ffb347', number: 44,
    topSpeed: 625, accel: 560, grip: 6.4, bold: 0.95, nose: 'blunt', spoiler: 'wide' },
  { id: 'elang', name: 'Elang Aero', driver: 'Sinta', colour: '#7c3aed', accent: '#7ef0c1', number: 5,
    topSpeed: 650, accel: 505, grip: 6.0, bold: 1.0, nose: 'long', spoiler: 'tall' },
  { id: 'naga', name: 'Naga Drift', driver: 'Budi', colour: '#22c55e', accent: '#111111', number: 88,
    topSpeed: 635, accel: 530, grip: 6.6, bold: 0.85, nose: 'short', spoiler: 'low' },
];

/** The three tracks. Each is a closed loop of control points the spline runs through:
// Krakatau Ring (day, volcano island), Sawah Sprint (day, tight terraces),
// Pelabuhan Night (night harbour, long straights). */
export const TRACKS = [
  {
    id: 'krakatau', name: 'KRAKATAU RING', place: 'Pulau Anak Krakatau', laps: 3,
    night: false, points: [
      [300, 900], [700, 620], [1250, 560], [1850, 600], [2400, 520], [2950, 700],
      [3250, 1050], [3100, 1450], [2650, 1680], [2100, 1560], [1750, 1780], [1250, 1720],
      [800, 1500], [420, 1250],
    ],
    volcano: [1800, 1150], lake: [2850, 1250],
    desc: 'Volcano island loop: Merapi Straight, Asap Hairpin, Sawah Esses',
  },
  {
    id: 'sawah', name: 'SAWAH SPRINT', place: 'Ubud Terraces', laps: 3,
    night: false, points: [
      [500, 800], [1000, 600], [1600, 700], [2100, 560], [2600, 760], [2900, 1100],
      [2500, 1450], [1900, 1300], [1500, 1650], [950, 1500], [600, 1200],
    ],
    volcano: null, lake: [1500, 1050],
    desc: 'Tight terrace twists: brake late, carry speed through the Esses',
  },
  {
    id: 'pelabuhan', name: 'PELABUHAN NIGHT', place: 'Tanjung Perak Harbour', laps: 3,
    night: true, points: [
      [350, 900], [900, 650], [1700, 620], [2500, 700], [3100, 900], [3150, 1400],
      [2500, 1650], [1700, 1500], [1100, 1700], [550, 1400],
    ],
    volcano: null, lake: [1800, 1150],
    desc: 'Floodlit harbour blast: two long straights, one brutal hairpin',
  },
];

export const PALETTE = {
  day: {
    grassA: '#4a7c3a', grassB: '#3f6d33', grassC: '#557f42',
    asphalt: '#3a3d44', asphaltEdge: '#2c2f36', kerbRed: '#d43d2f', kerbWhite: '#f2ede2',
    centreLine: '#e8e4d8', runoff: '#c9a86a', volcano: '#5b4a68', volcanoSnow: '#e8e2f0',
    lake: '#2f7fb8', lakeEdge: '#7fc4e8', sand: '#d8c08a',
    text: '#f4f6f8', muted: '#b9c2cc', panel: 'rgba(12,16,22,0.82)', panelEdge: 'rgba(255,255,255,0.16)',
    sky: '#0e1420',
  },
  night: {
    grassA: '#1d2f22', grassB: '#182619', grassC: '#243a28',
    asphalt: '#262a33', asphaltEdge: '#1b1e26', kerbRed: '#c23a2c', kerbWhite: '#ddd6c2',
    centreLine: '#c9c4ae', runoff: '#8a744a', volcano: '#3a3345', volcanoSnow: '#b9b2c8',
    lake: '#16395c', lakeEdge: '#2f6f9e', sand: '#8a7a52',
    text: '#f4f6f8', muted: '#a8b2bd', panel: 'rgba(8,10,16,0.86)', panelEdge: 'rgba(255,255,255,0.14)',
    sky: '#05070c',
  },
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';
export const BEST_KEY = 'krakatau-ring.best';
