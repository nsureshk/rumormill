// The village, laid out as flat washes. watercolor.ts turns each one into paint.
// Painting units: x runs out from the center, y runs up, and an upright phone sees about x ±24, y 18 to 96.

export type Cutout = {
  canvas: HTMLCanvasElement; x0: number; y0: number; x1: number; y1: number;
  detail: number; // size in units of the smallest brushwork
  bleed: number; // 0 keeps shapes crisp, 1 lets wet patches run together
  halo: number; // 1 leaves a rim of bare paper around the shape
};
type Ctx = CanvasRenderingContext2D;
type Random = () => number;

export const EDGE = 108; // how far full-width layers reach, enough for a wide desktop

function paint(x0: number, y0: number, x1: number, y1: number, draw: (c: Ctx) => void, px = 14, detail = 1, bleed = 0.5, halo = 0): Cutout {
  const canvas = document.createElement('canvas');
  canvas.width = Math.round((x1 - x0) * px);
  canvas.height = Math.round((y1 - y0) * px);
  const c = canvas.getContext('2d')!;
  c.setTransform(px, 0, 0, -px, -x0 * px, y1 * px);
  c.lineCap = c.lineJoin = 'round';
  draw(c);
  return { canvas, x0, y0, x1, y1, detail, bleed, halo };
}

function random(seed: number): Random {
  return () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 2 ** 32;
  };
}
const pick = <T>(r: Random, from: readonly T[]) => from[Math.floor(r() * from.length)];

function fade(c: Ctx, y0: number, y1: number, ...colors: string[]) {
  const g = c.createLinearGradient(0, y0, 0, y1);
  colors.forEach((color, i) => g.addColorStop(i / (colors.length - 1), color));
  return g;
}

function poly(c: Ctx, fill: string | CanvasGradient, ...p: number[]) {
  c.beginPath();
  for (let i = 0; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]);
  c.closePath();
  c.fillStyle = fill;
  c.fill();
}

function oval(c: Ctx, fill: string, x: number, y: number, rx: number, ry = rx, turn = 0) {
  c.beginPath();
  c.ellipse(x, y, rx, ry, turn, 0, 7);
  c.fillStyle = fill;
  c.fill();
}

function strokes(c: Ctx, color: string, width: number, ...lines: number[][]) {
  c.strokeStyle = color;
  c.lineWidth = width;
  for (const p of lines) {
    c.beginPath();
    for (let i = 0; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]);
    c.stroke();
  }
}

/** A soft drop of wet color. `color` must be #rrggbb. */
function drop(c: Ctx, color: string, x: number, y: number, rx: number, ry = rx, strength = 'cc') {
  c.save();
  c.translate(x, y);
  c.scale(rx, ry);
  const g = c.createRadialGradient(0, 0, 0, 0, 0, 1);
  g.addColorStop(0, color + strength);
  g.addColorStop(1, color + '00');
  c.fillStyle = g;
  c.fillRect(-1, -1, 2, 2);
  c.restore();
}

/** Ground or hills: fills below height(x). */
function ridge(c: Ctx, height: (x: number) => number, bottom: number, fill: string | CanvasGradient) {
  c.beginPath();
  for (let x = -EDGE; x <= EDGE; x += 0.5) c.lineTo(x, height(x));
  c.lineTo(EDGE, bottom);
  c.lineTo(-EDGE, bottom);
  c.closePath();
  c.fillStyle = fill;
  c.fill();
}

/** A second, darker wash over what is already painted. */
function glaze(c: Ctx, draw: () => void) {
  c.save();
  c.globalCompositeOperation = 'multiply';
  draw();
  c.restore();
}

/** Leaves as overlapping dabs, dark at the bottom and catching light at the top. */
function foliage(c: Ctx, r: Random, x: number, y: number, rx: number, ry: number, tones: readonly string[], dabs = 34) {
  for (let i = 0; i < dabs; i++) {
    const up = i / dabs;
    const a = r() * Math.PI * 2, d = Math.sqrt(r()) * 0.85;
    const size = (0.2 + r() * 0.2) * Math.min(rx, ry);
    const px = x + Math.cos(a) * d * rx * (1 - up * 0.2), py = y + Math.sin(a) * d * ry * (1 - up * 0.3) + up * ry * 0.3;
    oval(c, tones[Math.floor(up * tones.length)], px, py, size * 1.25, size * 0.9, r() * 3);
  }
}

function tree(c: Ctx, r: Random, x: number, y: number, size: number, tones: readonly string[]) {
  strokes(c, '#7a5b50', size * 0.11, [x, y, x + 0.1, y + size * 0.9]);
  strokes(c, '#7a5b50', size * 0.06, [x, y + size * 0.5, x - size * 0.28, y + size * 0.95], [x, y + size * 0.55, x + size * 0.25, y + size]);
  foliage(c, r, x, y + size * 1.2, size * 0.62, size * 0.7, tones);
}
const GREENS = ['#4f7560', '#66895f', '#86a262', '#b4bf6c'];
const BLOSSOM = ['#b87b8e', '#d797a0', '#eab8b6', '#f7dcd2'];
const RUSTS = ['#9a5f45', '#c07f4b', '#dba358', '#efcb7c'];

/** `far` houses are pale shapes with plain windows. */
function house(c: Ctx, r: Random, x: number, y: number, w: number, h: number, wall: string, roof: string, shutter: string, far = false) {
  const top = y + h;
  const gable = r() > 0.4;
  const peak = top + w * (gable ? 0.62 : 0.5);
  const chimney = (fill: string) => poly(c, fill, x + w * 0.68, top, x + w * 0.68, peak + 1, x + w * 0.82, peak + 1, x + w * 0.82, top);
  chimney(wall);
  glaze(c, () => chimney('#d0b0a8'));
  if (gable) {
    poly(c, wall, x, y, x, top, x + w / 2, peak, x + w, top, x + w, y);
    strokes(c, roof, w * 0.16, [x - 0.6, top - 0.4, x + w / 2, peak + 0.1, x + w + 0.6, top - 0.4]);
  } else {
    c.fillStyle = wall;
    c.fillRect(x, y, w, h);
    poly(c, roof, x - 0.8, top - 0.3, x + w * 0.16, peak, x + w * 0.84, peak, x + w + 0.8, top - 0.3);
    if (!far) glaze(c, () => {
      for (let i = 0; i < 16; i++) {
        const ty = top + r() * (peak - top) * 0.8, tx = x + w * (0.14 + r() * 0.62);
        strokes(c, '#c9a3a0', 0.26, [tx, ty, tx + 0.7 + r(), ty]);
      }
    });
  }
  glaze(c, () => {
    c.fillStyle = '#cfc1d8';
    c.fillRect(x + w / 2 < 0 ? x : x + w * 0.64, y, w * 0.36, h); // the side away from the sun
    drop(c, '#cbb8a6', x + w / 2, y, w * 0.6, 2.4); // damp at the foot of the wall
    c.fillStyle = '#cdbfd6';
    c.fillRect(x, top - 0.9, w, 0.75); // under the eaves
  });
  if (!far && r() > 0.5) { // timber frame
    strokes(c, '#8a6554', 0.36, [x + 0.2, y, x + 0.2, top], [x + w - 0.2, y, x + w - 0.2, top], [x, y + h * 0.52, x + w, y + h * 0.52], [x, top, x + w, top]);
    if (gable) strokes(c, '#8a6554', 0.32, [x + w / 2, top, x + w / 2, peak - 0.8], [x + w * 0.25, top, x + w / 2, peak - 1.4], [x + w * 0.75, top, x + w / 2, peak - 1.4]);
  }
  const columns = w > 6.6 ? 3 : 2;
  const rows = Math.max(1, Math.floor((h - 1.4) / 3.5));
  const door = Math.floor(r() * columns);
  for (let row = 0; row < rows; row++)
    for (let col = 0; col < columns; col++) {
      const wx = x + (w * (col + 0.5)) / columns, wy = y + 1.3 + row * 3.5;
      if (!far && row === 0 && col === door) {
        c.beginPath();
        c.roundRect(wx - 0.85, y, 1.7, 3.1, [0, 0, 0.85, 0.85]);
        c.fillStyle = shutter;
        c.fill();
        strokes(c, '#5b4650', 0.14, [wx, y + 0.2, wx, y + 2.9]);
        continue;
      }
      const lit = r() > 0.72;
      if (!far) {
        c.fillStyle = shutter;
        c.fillRect(wx - 1.15, wy, 0.45, 1.9);
        c.fillRect(wx + 0.7, wy, 0.45, 1.9);
      }
      c.fillStyle = lit ? '#f6cf7a' : far ? '#8f93ae' : '#66708f';
      c.fillRect(wx - 0.6, wy, 1.2, 1.9);
      if (far) continue;
      strokes(c, '#fdf8ea', 0.15, [wx, wy, wx, wy + 1.9], [wx - 0.6, wy + 1, wx + 0.6, wy + 1]);
      if (r() > 0.45) for (let i = 0; i < 5; i++) oval(c, pick(r, ['#d4605a', '#e79aa0', '#7d9c62', '#f0c15f']), wx - 0.8 + i * 0.4, wy - 0.15 + r() * 0.2, 0.28); // window box
    }
}

export const sky = () =>
  paint(-EDGE * 1.2, -10, EDGE * 1.2, 120, (c) => {
    c.fillStyle = fade(c, 108, 52, '#86a9cf', '#a9c1dc', '#d9d2de', '#f3d5c8', '#fbe2b8', '#fdeecb');
    c.fillRect(-200, -10, 400, 200);
    const r = random(5);
    for (let i = 0; i < 70; i++) drop(c, pick(r, ['#7fa3cd', '#9db4dc', '#c3b3d6']), (r() - 0.5) * 250, 90 + r() * 26, 12 + r() * 18, 3 + r() * 6, '88');
    for (let i = 0; i < 60; i++) drop(c, pick(r, ['#f0b3a8', '#f7c9a0', '#e3b4c6']), (r() - 0.5) * 250, 64 + r() * 22, 12 + r() * 20, 1.5 + r() * 3.5, '88');
  }, 7, 5, 1);

export const sun = () =>
  paint(-34, 38, 46, 118, (c) => {
    drop(c, '#fbd07a', 6, 78, 34, 34, 'bb');
    drop(c, '#ffe9ac', 6, 78, 13, 13, 'ff');
    oval(c, '#fffbe6', 6, 78, 4.6);
  }, 12, 0.7, 0.2);

/** Bare paper showing through the sky, with a little shadow dropped in underneath. */
export const clouds = () =>
  paint(-EDGE, 70, EDGE, 104, (c) => {
    const r = random(31);
    for (let x = -EDGE + 14; x < EDGE - 14; x += 20 + r() * 12) {
      const y = 80 + r() * 15, long = 5 + r() * 5;
      for (let i = 0; i < 16; i++) {
        const t = r() * 2 - 1;
        drop(c, '#fffaf0', x + t * long * 1.3, y + (1 - t * t) * r() * 3.4, 2.4 + r() * 2.6, 1.3 + r() * 1.5, 'f0');
      }
      for (let i = 0; i < 7; i++) drop(c, pick(r, ['#c9bcd6', '#e7c3bf', '#b9c3dc']), x + (r() * 2 - 1) * long, y - 0.6 + r() * 0.7, 2.6 + r() * 2, 0.7 + r() * 0.5, '99');
    }
  }, 9, 2.2, 0.6);

export const mountains = () =>
  paint(-EDGE, 44, EDGE, 86, (c) => {
    const back = (x: number) => 66 + 8 * Math.abs(Math.sin(x * 0.07 + 2.2)) + 3.5 * Math.abs(Math.sin(x * 0.19 + 1)) + 0.6 * Math.sin(x * 1.3);
    const front = (x: number) => 60 + 6 * Math.abs(Math.sin(x * 0.055 + 0.6)) + 3 * Math.abs(Math.sin(x * 0.15 + 2));
    ridge(c, back, 44, fade(c, 77, 52, '#8f9cc9', '#b9b6d6', '#ecd6d4'));
    const r = random(4);
    glaze(c, () => { // shaded flanks
      for (let x = -EDGE; x < EDGE; x += 1.6) if (back(x) > back(x + 1.6)) strokes(c, '#c5c3e2', 1.1, [x, back(x) - 0.6, x + 2 + r() * 2, back(x) - 5 - r() * 6]);
    });
    ridge(c, front, 44, fade(c, 69, 50, '#8497bd', '#a9b5cd', '#e6dcd2'));
  }, 10, 1.6, 0.7);

export const hills = () =>
  paint(-EDGE, 40, EDGE, 80, (c) => {
    const top = (x: number) => 60 + 4 * Math.sin(x * 0.075 + 2.4) + 1.4 * Math.sin(x * 0.21);
    const x = 15, y = top(15) - 0.5; // windmill
    poly(c, '#f1e3cf', x - 1.8, y, x - 1.1, y + 7, x + 1.1, y + 7, x + 1.8, y);
    glaze(c, () => poly(c, '#c8bcd4', x + 0.2, y, x + 0.2, y + 7, x + 1.1, y + 7, x + 1.8, y));
    poly(c, '#b5685c', x - 1.6, y + 6.8, x, y + 9.4, x + 1.6, y + 6.8);
    for (let i = 0; i < 4; i++) {
      c.save();
      c.translate(x, y + 7.2);
      c.rotate(0.5 + (i * Math.PI) / 2);
      poly(c, '#fdf6e6', 1.6, 0, 5.6, 0, 5.6, 1.2, 1.6, 1.2);
      strokes(c, '#7d6470', 0.35, [0, 0, 5.6, 0]);
      c.restore();
    }
    ridge(c, top, 40, fade(c, 65, 46, '#9db3a0', '#b5c3a0', '#dcd8b4'));
    const r = random(9);
    for (let i = 0; i < 26; i++) drop(c, pick(r, ['#8aa58f', '#d6d29a', '#87a0a6']), (r() - 0.5) * EDGE * 2, 48 + r() * 7, 6 + r() * 9, 1 + r() * 1.6);
    for (let i = 0; i < 70; i++) {
      const tx = (r() - 0.5) * EDGE * 2, down = r() * 6, size = 0.7 + r() * 0.9;
      foliage(c, r, tx, top(tx) - down + size, size, size * 1.4, ['#6f8f88', '#7f9d8a', '#a0b48c'], 8);
    }
  }, 12, 0.9, 0.6);

export const backTown = () =>
  paint(-EDGE, 38, EDGE, 84, (c) => {
    const r = random(21);
    const walls = ['#d9cbd6', '#e6d3c8', '#c9c9dc', '#ead9c0'], roofs = ['#a98fa8', '#b98e92', '#8f97b5'];
    for (let x = -EDGE; x < EDGE - 8; ) {
      const w = 5 + r() * 3;
      house(c, r, x, 46, w, 5 + r() * 5, pick(r, walls), pick(r, roofs), '', true);
      x += w - 0.3;
    }
    // church
    poly(c, '#e4d5cf', -12, 46, -12, 59, -8.5, 63, -5, 59, -5, 46);
    strokes(c, '#a5869c', 1, [-12.6, 58.6, -8.5, 63, -4.4, 58.6]);
    poly(c, '#eaddd2', -10.4, 58, -10.4, 69, -6.6, 69, -6.6, 58);
    glaze(c, () => poly(c, '#cbbdd6', -10.4, 46, -10.4, 69, -9, 69, -9, 46));
    poly(c, '#8d86ad', -11.2, 68.8, -8.5, 80, -5.8, 68.8);
    strokes(c, '#8d7a86', 0.3, [-8.5, 80, -8.5, 82.4], [-9.3, 81.5, -7.7, 81.5]);
    oval(c, '#fff6dc', -8.5, 65.8, 1.15);
    strokes(c, '#6a5d78', 0.2, [-8.5, 66.5, -8.5, 65.8, -7.9, 65.6]);
    for (const wx of [-10.4, -7.6]) {
      c.beginPath();
      c.roundRect(wx, 50, 1.1, 4, [0, 0, 0.55, 0.55]);
      c.fillStyle = '#f3cd84';
      c.fill();
    }
    for (let i = 0; i < 40; i++) foliage(c, r, (r() - 0.5) * EDGE * 2, 46.5 + r() * 1.5, 1.6 + r(), 1.4 + r() * 1.4, ['#7f9a92', '#93ab90', '#b7c295'], 12);
    c.fillStyle = fade(c, 48, 38, '#a9bd9a', '#8fb0b4');
    c.fillRect(-EDGE, 38, EDGE * 2, 8.6);
  }, 14, 0.75, 0.6);

const water = (y0: number, y1: number, colors: string[], seed: number) =>
  paint(-EDGE, y0, EDGE, y1, (c) => {
    c.fillStyle = fade(c, y0, y1, ...colors);
    c.fillRect(-EDGE, y0, EDGE * 2, y1 - y0);
    const r = random(seed);
    for (let i = 0; i < 90; i++) drop(c, pick(r, ['#6f9fb5', '#f3cfb0', '#8fb7c4', '#d9b7c0']), (r() - 0.5) * EDGE * 2, y0 + r() * (y1 - y0), 5 + r() * 8, 0.5 + r() * 0.8, '99');
    for (let i = 0; i < 260; i++) {
      const x = (r() - 0.5) * EDGE * 2, y = y0 + r() * (y1 - y0 - 0.4), w = 1 + r() * 3.6;
      strokes(c, pick(r, ['#fffaf0', '#fffaf0', '#5f8fab', '#86a9bd']), 0.12 + r() * 0.2, [x, y, x + w * 0.5, y + 0.12, x + w, y]);
    }
    for (let i = 0; i < 36; i++) { // the sun's path
      const y = y0 + r() * (y1 - y0);
      strokes(c, '#fff5d6', 0.3, [4 + (r() - 0.5) * 7, y, 6 + (r() - 0.5) * 7, y]);
    }
  }, 14, 1, 0.6);
export const backWater = () => water(36, 51, ['#9cc3cf', '#c6d5d6', '#f7dcbe'], 3);
export const frontWater = () => water(28, 46.5, ['#5d92ab', '#86b3c2', '#b9d0d3'], 4);

/** The far bank. It opens in the middle so the river runs back toward the sun. */
export const midTown = () =>
  paint(-EDGE, 34, EDGE, 76, (c) => {
    const r = random(38);
    const bank = (x: number) => 48.5 - 16 * Math.exp(-((x / 8.5) ** 6));
    const walls = ['#f7e3bd', '#f0bf9c', '#f5ead6', '#e9b8a8', '#cfdcdf', '#f3d28f'];
    const roofs = ['#c2644d', '#a9503f', '#7388a6', '#d08455', '#8d6479'];
    const shutters = ['#5f8f8b', '#7f9bb8', '#b4594f', '#6d8a5c', '#8a6c93'];
    for (const side of [-1, 1])
      for (let d = 10.5; d < EDGE - 10; ) {
        const w = 6.6 + r() * 2.8;
        house(c, r, side > 0 ? d : -d - w, 48, w, 6 + r() * 6, pick(r, walls), pick(r, roofs), pick(r, shutters));
        d += w + 0.6 + r() * 1.6;
        if (r() > 0.4) {
          tree(c, r, side * (d + 1.4), 47.5, 4.4 + r() * 2.4, pick(r, [GREENS, GREENS, BLOSSOM, RUSTS]));
          d += 3.8;
        }
      }
    ridge(c, bank, 34, fade(c, 49, 36, '#a9bd72', '#7fa276', '#5d8a80'));
    for (let i = 0; i < 60; i++) {
      const x = (i % 2 ? 1 : -1) * (10 + r() * (EDGE - 12));
      foliage(c, r, x, 48.4, 1 + r() * 1.6, 0.8 + r(), r() > 0.8 ? BLOSSOM : GREENS, 10);
    }
  }, 14, 0.6, 0.35);

/** Ground the two ends of the bridge rest on. */
export const abutments = () =>
  paint(-EDGE, 26, EDGE, 54, (c) => {
    const bank = (x: number) => 47.6 - 22 * Math.exp(-((x / 14.2) ** 10)) + 0.4 * Math.sin(x * 0.7);
    ridge(c, bank, 26, fade(c, 48, 33, '#b7c576', '#8fae6c', '#5f8f74'));
    const r = random(12);
    meadow(c, r, 28, 46, ['#cfd07c', '#7ea36a', '#6c9a80'], 70);
    for (let i = 0; i < 90; i++) {
      const x = (i % 2 ? 1 : -1) * (16.5 + r() * (EDGE - 20));
      foliage(c, r, x, bank(x) + 0.2, 1.1 + r() * 1.5, 0.8 + r() * 1.1, r() > 0.82 ? BLOSSOM : GREENS, 12);
    }
    for (let i = 0; i < 46; i++) { // reeds and stones at the waterline
      const x = (i % 2 ? 1 : -1) * (12.6 + r() * 1.6), y = 35 + r() * 8;
      if (r() > 0.5) oval(c, pick(r, ['#c5b9b4', '#a9a3ad', '#ddd0bd']), x, y, 0.5 + r() * 0.5, 0.35 + r() * 0.2);
      else strokes(c, pick(r, ['#6f8f58', '#93a860']), 0.2, [x, y, x + (r() - 0.5), y + 1.6 + r() * 1.4]);
    }
  }, 14, 0.75, 0.5);

/** Loose color changes across grass that is already painted. */
function meadow(c: Ctx, r: Random, y0: number, y1: number, colors: string[], count: number) {
  c.save();
  c.globalCompositeOperation = 'source-atop';
  for (let i = 0; i < count; i++) drop(c, pick(r, colors), (r() - 0.5) * EDGE * 2, y0 + r() * (y1 - y0), 5 + r() * 10, 0.9 + r() * 1.8, 'bb');
  c.restore();
}

function plants(c: Ctx, seed: number, y0: number, y1: number, grass: string[], count: number) {
  const r = random(seed);
  for (let i = 0; i < count; i++) {
    const x = (r() - 0.5) * EDGE * 2, y = y0 + r() * (y1 - y0);
    const color = pick(r, grass);
    for (let blade = 0; blade < 5; blade++) {
      const lean = (r() - 0.5) * 1.5;
      strokes(c, color, 0.16 + r() * 0.12, [x + lean * 0.3, y, x + lean * 0.55, y + 0.7, x + lean, y + 1.1 + r() * 0.8]);
    }
    const kind = r();
    if (kind > 0.86) { // poppies
      for (let k = 0; k < 4; k++) oval(c, '#d95f4c', x + 0.6 + (r() - 0.5) * 1.6, y + 1 + r() * 0.9, 0.34, 0.28);
    } else if (kind > 0.72) { // daisies
      for (let k = 0; k < 4; k++) {
        const dx = x + (r() - 0.5) * 2.2, dy = y + 0.8 + r();
        oval(c, '#fffaf0', dx, dy, 0.36, 0.3);
        oval(c, '#eeb84a', dx, dy, 0.13);
      }
    } else if (kind > 0.6) { // lavender
      for (let k = 0; k < 9; k++) oval(c, '#9186c4', x + 0.3 + ((k % 2) - 0.5) * 0.3 * (1 - k / 11), y + 1 + k * 0.17, 0.2, 0.15);
    }
  }
}

export const nearBank = () =>
  paint(-EDGE, 4, EDGE, 40, (c) => {
    const top = (x: number) => 36.4 + 0.7 * Math.sin(x * 0.16 + 1) + 0.25 * Math.sin(x * 0.9);
    ridge(c, top, 4, fade(c, 37, 18, '#c5cd7c', '#9fb968', '#6f9c6c'));
    meadow(c, random(17), 20, 37, ['#dcd685', '#86aa66', '#e3c987', '#79a57f'], 90);
    plants(c, 41, 23, 35.4, ['#7f9f57', '#98ad5c', '#5f8a60'], 170);
  }, 14, 0.8, 0.6);

export const frontBank = () =>
  paint(-EDGE, 0, EDGE, 40, (c) => {
    const top = (x: number) => 31.8 - 7 * Math.exp(-((x / 11) ** 4)) + 0.4 * Math.sin(x * 0.5);
    ridge(c, top, 0, fade(c, 33, 12, '#a9c069', '#7da566', '#4f8572'));
    meadow(c, random(19), 8, 32, ['#c7cc72', '#5f9472', '#8fb065', '#4a7f7c'], 110);
    plants(c, 43, 10, 27, ['#5d8a55', '#86a455', '#477a64'], 230);
  }, 14, 0.8, 0.6);

/** Soft haze that sits between layers. */
export const mist = () =>
  paint(-EDGE, 42, EDGE, 62, (c) => {
    c.fillStyle = fade(c, 42, 62, '#fdf0dc00', '#fdf0dcb0', '#fdf0dc00');
    c.fillRect(-EDGE, 42, EDGE * 2, 20);
  }, 4, 5, 0);

/** Leaves hanging close to the eye on the left edge; the scene mirrors them for the right. x = 0 is the screen edge. */
export const foreground = () =>
  paint(-18, 4, 14, 104, (c) => {
    const r = random(77);
    const leaf = (x: number, y: number, long: number, a: number, color: string) => {
      c.save();
      c.translate(x, y);
      c.rotate(a);
      c.beginPath();
      c.moveTo(0, 0);
      c.quadraticCurveTo(long * 0.45, long * 0.34, long, 0);
      c.quadraticCurveTo(long * 0.45, -long * 0.34, 0, 0);
      c.fillStyle = color;
      c.fill();
      strokes(c, '#fdf6e255', 0.14, [long * 0.1, 0, long * 0.85, 0]);
      c.restore();
    };
    const twig = (x: number, y: number, a: number, joints: number, tones: string[]) => {
      for (let i = 0; i < joints; i++) {
        const nx = x + Math.cos(a) * 1.7, ny = y + Math.sin(a) * 1.7;
        strokes(c, '#7b5d52', 0.5 * (1 - i / joints) + 0.14, [x, y, nx, ny]);
        for (const s of [-1, 1]) leaf(nx, ny, 2.6 + r() * 1.6, a + s * (0.6 + r() * 0.5), pick(r, tones));
        a += (r() - 0.55) * 0.3;
        [x, y] = [nx, ny];
      }
      leaf(x, y, 3.4, a, tones[0]);
    };
    const above = ['#5f8a6b', '#7fa267', '#a8b765', '#4f7c78'], below = ['#4f7c6b', '#6d9564', '#90a960'];
    for (const [x, y, a, joints] of [[-9, 103, -0.75, 9], [-10, 98, -0.35, 9], [-4, 104, -1.1, 7], [-10, 91, -0.1, 6], [-12, 86, -0.5, 5]]) twig(x, y, a, joints, above);
    for (const [x, y, a, joints] of [[-7, 6, 1.1, 6], [-10, 8, 0.8, 7], [-3, 5, 1.3, 4], [-11, 12, 1.0, 6]]) twig(x, y, a, joints, below);
  }, 12, 0.9, 0.5);

const deck = (x: number) => 51.5 - (x / 15) ** 2 * 3.5;

function arch(c: Ctx, base: CanvasGradient, stones: string[], joint: string) {
  const r = random(14);
  c.beginPath();
  for (let x = -16; x <= 16; x += 0.5) c.lineTo(x, deck(x) + 1.6);
  c.lineTo(16, 41);
  c.lineTo(11, 41);
  c.bezierCurveTo(8, 51.5, -8, 51.5, -11, 41);
  c.lineTo(-16, 41);
  c.closePath();
  c.fillStyle = base;
  c.fill();
  c.save();
  c.clip();
  for (let row = 0; row < 8; row++)
    for (let x = -17.4 + (row % 2) * 1.3; x <= 16; x += 2.6) {
      const left = deck(x) + 0.4 - row * 1.6, right = deck(x + 2.6) + 0.4 - row * 1.6;
      if (r() > 0.45) poly(c, pick(r, stones), x, left, x + 2.6, right, x + 2.6, right - 1.6, x, left - 1.6);
      strokes(c, joint, 0.2, [x + 2.6, right, x, left, x, left - 1.6]);
    }
  glaze(c, () => { // the underside of the arch
    c.beginPath();
    c.moveTo(11.2, 41);
    c.bezierCurveTo(8.2, 51.7, -8.2, 51.7, -11.2, 41);
    c.strokeStyle = '#b8a7bd';
    c.lineWidth = 1.2;
    c.stroke();
  });
  c.restore();
  for (const x of [-15, -7.5, 0, 7.5, 15]) {
    c.fillStyle = base;
    c.fillRect(x - 0.8, deck(x) + 1, 1.6, 2.4);
    c.fillStyle = stones[0];
    c.fillRect(x - 1.05, deck(x) + 3.2, 2.1, 0.6);
  }
}

const bridge = (draw: (c: Ctx) => void) => paint(-19, 39, 19, 59, draw, 22, 0.5, 0.25, 0.9);

export const brokenBridge = () =>
  bridge((c) => {
    const r = random(50);
    for (const s of [-1, 1]) {
      poly(c, fade(c, 50, 41, '#cfc4c6', '#948ca6'), s * 16, 49.6, s * 11, 50.4, s * 9.4, 48.6, s * 10.2, 47.4, s * 8.6, 46, s * 11, 44.6, s * 11, 41, s * 16, 41);
      poly(c, '#dccdb6', s * 16, 49.4, s * 13.4, 49.9, s * 13.4, 47.6, s * 16, 47.5);
      poly(c, '#b3a6b8', s * 13.2, 47.4, s * 10.4, 47.4, s * 9, 46, s * 13.2, 45.3);
      strokes(c, '#7c7290', 0.22, [s * 16, 47.5, s * 10.4, 47.6], [s * 16, 45.2, s * 11, 45.2], [s * 13.2, 47.5, s * 13.2, 45.2], [s * 14.6, 45.2, s * 14.6, 42.6], [s * 16, 42.8, s * 11, 42.8]);
      foliage(c, r, s * 12.6, 50.2, 1.5, 0.6, GREENS, 12);
    }
  });

export const bridges = [
  () => bridge((c) => {
    const r = random(8);
    const straw = ['#f3d77e', '#e0b651', '#fbe9a6', '#c8973f', '#f0cd68'];
    for (const s of [-1, 1]) for (let i = 0; i < 60; i++) strokes(c, pick(r, straw), 0.34, [s * 13 + (r() - 0.5) * 4.4, 41, s * 13 + (r() - 0.5) * 2.4, 49]);
    for (let x = -16.4; x <= 16; x += 0.11) {
      const y = deck(x) - 0.4 + r() * 1.8;
      strokes(c, pick(r, straw), 0.26, [x, y, x + (r() - 0.5) * 3.2, y - 1.4 - r() * 2.7]);
    }
    for (let i = 0; i < 46; i++) { // ends sticking out of the top
      const x = -16 + r() * 32;
      strokes(c, pick(r, straw), 0.18, [x, deck(x) + 0.6, x + (r() - 0.5) * 2, deck(x) + 2 + r() * 1.4]);
    }
    for (const x of [-13, -8, -3, 3, 8, 13]) strokes(c, '#b3643f', 0.5, [x, deck(x) + 1.1, x - 0.3, deck(x) - 2.6]);
  }),
  () => bridge((c) => {
    const r = random(6);
    for (const x of [-13, -6.5, 0, 6.5, 13]) strokes(c, '#8d5d43', 0.95, [x, 40.5, x, deck(x)]);
    for (const x of [-13, -6.5, 0, 6.5]) strokes(c, '#a06f4c', 0.5, [x, 43, x + 6.5, deck(x + 6.5) - 0.6], [x + 6.5, 43, x, deck(x) - 0.6]);
    for (let x = -16; x < 16; x += 1.1) poly(c, pick(r, ['#c98d5c', '#b87747', '#d9a673', '#a9683f']), x, deck(x) - 0.9, x, deck(x) + 0.7, x + 0.95, deck(x + 1) + 0.7, x + 0.95, deck(x + 1) - 0.9);
    const rail = (up: number) => Array.from({ length: 33 }, (_, i) => [i - 16, deck(i - 16) + up]).flat();
    for (const x of [-15, -10, -5, 0, 5, 10, 15]) strokes(c, '#8d5a3c', 0.7, [x, deck(x), x, deck(x) + 4.6]);
    strokes(c, '#bd8050', 0.5, rail(4), rail(2.3));
  }),
  () => bridge((c) => {
    arch(c, fade(c, 54, 41, '#cdc5cc', '#a29bb3'), ['#e2d6c6', '#b7b1c4', '#9fa6bb', '#d3c3c2', '#bcb9b0'], '#7f7892');
    const r = random(15);
    for (const x of [-14, -10.5, 11.5, 14.6]) foliage(c, r, x, 46.5 + r() * 3, 0.8, 2, GREENS, 12); // ivy
  }),
  () => bridge((c) => {
    arch(c, fade(c, 54, 41, '#fbd34f', '#eea52c', '#c9772a'), ['#fff0a6', '#f2b233', '#e08f27', '#ffe27a', '#f7c446'], '#b0652a');
    for (const [x, y, s] of [[-11, 53.4, 2], [2, 56, 2.4], [12, 51.4, 1.8], [-4, 50.2, 1.3], [7, 48.5, 1]])
      poly(c, '#fffdf0', x, y + s, x + s * 0.2, y + s * 0.2, x + s, y, x + s * 0.2, y - s * 0.2, x, y - s, x - s * 0.2, y - s * 0.2, x - s, y, x - s * 0.2, y + s * 0.2);
  }),
];

/** A paper note with a tiny copy of the bridge being talked about. Centered on 0, 0. */
export const notes = bridges.map((make) => () =>
  paint(-3.8, -3.6, 3.8, 3.2, (c) => {
    poly(c, '#fffaf0', -3.1, -1.9, -0.8, -2, 0.1, -3.2, 0.8, -1.95, 3.15, -2, 3.05, 2.45, -3.2, 2.4);
    c.strokeStyle = '#6f6480';
    c.lineWidth = 0.17;
    c.stroke();
    drop(c, '#bcd6de', 0, 0.2, 2.9, 1.9, 'aa');
    c.scale(1, -1); // images draw y-down
    c.drawImage(make().canvas, -3, -2.05, 6, 3.16);
  }, 44, 0.13, 0));

type Build = { skin: string; coat: string; width: number; height: number };
type Detail = (c: Ctx, head: number) => void;

/** Feet at 0, 0. Each has a different outline, so nobody is told apart by color alone. */
const person = ({ skin, coat, width, height }: Build, behind: Detail, inFront: Detail) => () =>
  paint(-7, -1.6, 7, 19, (c) => {
    const head = height - 2.4;
    oval(c, '#6b4a45', -1.5, 0.1, 1.1, 0.6);
    oval(c, '#6b4a45', 1.5, 0.1, 1.1, 0.6);
    behind(c, head);
    const body = new Path2D();
    body.moveTo(-width, 0.5);
    body.bezierCurveTo(-width, height * 0.45, -1.9, height * 0.5, -1.5, head - 1);
    body.lineTo(1.5, head - 1);
    body.bezierCurveTo(1.9, height * 0.5, width, height * 0.45, width, 0.5);
    body.quadraticCurveTo(0, -0.3, -width, 0.5);
    body.closePath();
    c.fillStyle = coat;
    c.fill(body);
    c.save();
    c.clip(body);
    glaze(c, () => { // the shaded side and the folds
      poly(c, '#c3a9c0', width * 0.25, 0, 1, head, width + 1, head, width + 1, -1);
      for (const x of [-0.62, -0.3, 0.05, 0.4, 0.72]) strokes(c, '#cfb4be', 0.34, [width * x, 0.2, width * x * 0.75, height * 0.22 + Math.abs(x) * 1.5]);
    });
    c.restore();
    oval(c, skin, 0, head - 1.9, 0.9, 1.1); // neck
    oval(c, skin, 0, head, 2.35, 2.45);
    glaze(c, () => {
      c.beginPath();
      c.arc(0, head, 2.3, -1.2, 1.1);
      c.quadraticCurveTo(1.1, head, 0.8, head + 2.1);
      c.fillStyle = '#e6cbd0';
      c.fill();
    });
    for (const s of [-1, 1]) drop(c, '#dd6f62', s * 1.35, head - 0.75, 0.85, 0.7, 'bb');
    inFront(c, head);
    for (const s of [-1, 1]) {
      oval(c, '#3a2b3c', s * 0.85, head + 0.1, 0.27, 0.36);
      oval(c, '#fffdf5', s * 0.85 + 0.08, head + 0.22, 0.09);
    }
  }, 36, 0.24, 0.12, 1);

const smile = (c: Ctx, head: number, color: string) =>
  strokes(c, color, 0.18, [-0.55, head - 1.15, -0.2, head - 1.35, 0.25, head - 1.33, 0.6, head - 1.1]);

const ADA = { skin: '#f6d3b3', coat: '#cf5f55', width: 4.3, height: 12 };
const BRAM = { skin: '#c98f68', coat: '#5a7fae', width: 3.2, height: 14.6 };
const CLEO = { skin: '#a06b4c', coat: '#eab04d', width: 3.8, height: 12.6 };
const EDDA = { skin: '#eebd98', coat: '#9a8fca', width: 4.1, height: 12.2 };
const FINN = { skin: '#d9a27c', coat: '#5fa09a', width: 3.5, height: 13.4 };
const DOV = { skin: '#f5cba6', coat: '#8fae70', width: 4.8, height: 11.4 };

export const people = [
  // Ada: gray bun, round glasses, shawl, egg basket
  person(ADA, (c, h) => {
    oval(c, '#d9d5df', 0, h + 3, 1.35);
    oval(c, '#e3dfe6', 0, h + 0.5, 2.75, 2.5);
  }, (c, h) => {
    c.beginPath(); // parted hair
    c.moveTo(-2.5, h + 0.1);
    c.quadraticCurveTo(-2.2, h + 2.9, 0, h + 2.75);
    c.quadraticCurveTo(2.2, h + 2.9, 2.5, h + 0.1);
    c.quadraticCurveTo(1.7, h + 1.7, 0.1, h + 1.9);
    c.quadraticCurveTo(-1.7, h + 1.7, -2.5, h + 0.1);
    c.fillStyle = '#dcd7e0';
    c.fill();
    strokes(c, '#b4acc0', 0.14, [-1.9, h + 1.4, -0.4, h + 2.4], [1.9, h + 1.4, 0.5, h + 2.4], [-0.7, h + 3.4, 0.6, h + 3]);
    poly(c, '#f7e6bd', -2.9, h - 2.5, -1.2, h - 1.9, 1.2, h - 1.9, 2.9, h - 2.5, 3.1, h - 4.1, 0, h - 6.2, -3.1, h - 4.1); // shawl
    strokes(c, '#d7a860', 0.18, [-3, h - 3.9, 0, h - 5.8, 3, h - 3.9], [0, h - 2, 0, h - 5.6]);
    for (let i = -5; i <= 5; i++) strokes(c, '#e8c88a', 0.16, [i * 0.56, h - 6 + Math.abs(i) * 0.38, i * 0.58, h - 6.8 + Math.abs(i) * 0.38]);
    strokes(c, '#8f5d3d', 0.28, [2.2, 3.6, 2.6, 5.4, 4.2, 5.6, 4.9, 3.6]); // basket
    oval(c, ADA.skin, 3.4, 5.4, 0.62);
    poly(c, '#c98f55', 1.9, 3.8, 5.2, 3.8, 4.7, 1.6, 2.4, 1.6);
    strokes(c, '#9c653b', 0.16, [2.1, 3, 5, 3], [2.3, 2.3, 4.8, 2.3]);
    for (const x of [2.6, 3.5, 4.4]) oval(c, '#fdf6e8', x, 4, 0.55, 0.5);
    c.strokeStyle = '#6e5a63';
    c.lineWidth = 0.15;
    for (const s of [-1, 1]) {
      c.beginPath();
      c.arc(s * 0.88, h + 0.1, 0.72, 0, 7);
      c.stroke();
    }
    smile(c, h, '#9c4a46');
  }),
  // Bram: straw hat, beard, pitchfork
  person(BRAM, (c) => {
    strokes(c, '#96694a', 0.34, [4.3, 0.2, 4.5, 13.4]);
    strokes(c, '#7f7d8c', 0.24, [3.5, 15.6, 3.6, 13.6, 4.5, 13.2, 5.4, 13.6, 5.5, 15.6], [4.5, 13.2, 4.5, 15.9]);
  }, (c, h) => {
    strokes(c, '#4f719e', 1.5, [1.7, h - 2.8, 3, h - 5, 4, h - 4.6]);
    oval(c, BRAM.skin, 4.4, h - 4.4, 0.62);
    poly(c, '#d3604c', -1.8, h - 1.7, 1.8, h - 1.7, 0.4, h - 3.5, -0.4, h - 3.5); // neckerchief
    poly(c, '#5b4038', -2.25, h - 0.4, -1.1, h - 0.75, 0, h - 0.55, 1.1, h - 0.75, 2.25, h - 0.4, 1.5, h - 3, 0.1, h - 4, -1.4, h - 3); // beard
    strokes(c, '#7d5a4b', 0.16, [-1, h - 1.4, -0.7, h - 2.8], [0.1, h - 1.6, 0.1, h - 3.3], [1.1, h - 1.4, 0.8, h - 2.8]);
    strokes(c, '#c9796a', 0.2, [-0.4, h - 1.15, 0.4, h - 1.15]);
    oval(c, '#ecc771', 0, h + 1.5, 4.4, 0.85);
    poly(c, '#f2d489', -2.1, h + 1.5, -1.7, h + 3.7, -0.6, h + 4.1, 0.9, h + 4, 1.8, h + 3.6, 2.1, h + 1.5);
    strokes(c, '#a85442', 0.5, [-2, h + 1.9, 0, h + 1.65, 2, h + 1.9]);
    strokes(c, '#c99b45', 0.13, [-3.8, h + 1.5, -2.3, h + 1.2], [3.8, h + 1.5, 2.3, h + 1.2], [-1.2, h + 3.4, 1, h + 3.5], [-1.4, h + 2.8, 1.5, h + 2.8]);
    for (const y of [4.2, 6, 7.8]) oval(c, '#f2ddb0', 0, y, 0.24); // buttons
  }),
  // Cleo: pointed hood, armful of flowers
  person(CLEO, (c, h) => poly(c, '#80506f', -3.2, h - 4, -2.6, h + 1, 2.6, h + 1, 3.2, h - 4), (c, h) => {
    c.beginPath();
    c.moveTo(-3.3, h - 3.4);
    c.quadraticCurveTo(-3.3, h + 3, 1.6, h + 5.3);
    c.quadraticCurveTo(2, h + 2.8, 3.3, h - 3.4);
    c.quadraticCurveTo(2.7, h - 2.6, 2, h - 2.3);
    c.quadraticCurveTo(2.7, h + 2.1, 0, h + 2.3);
    c.quadraticCurveTo(-2.7, h + 2.1, -2, h - 2.3);
    c.quadraticCurveTo(-2.7, h - 2.6, -3.3, h - 3.4);
    c.fillStyle = '#96608a';
    c.fill();
    c.beginPath(); // hair under the hood
    c.arc(0, h + 0.2, 2.05, 0.35, Math.PI - 0.35);
    c.quadraticCurveTo(0, h + 1.7, 1.9, h + 0.9);
    c.fillStyle = '#4b3440';
    c.fill();
    strokes(c, '#744868', 0.2, [-2.5, h + 0.8, -1, h + 3.2, 0.9, h + 4.4], [2.5, h + 0.2, 1.9, h + 2.6]);
    strokes(c, '#d99f3f', 1.3, [-2, h - 4, -2.6, h - 6.2, -0.9, h - 6.8], [2, h - 4, 2.6, h - 6.2, 0.9, h - 6.8]);
    const r = random(3);
    for (let i = 0; i < 7; i++) strokes(c, '#6d8f58', 0.2, [(r() - 0.5) * 0.8, h - 8.6, (i - 3) * 0.55, h - 4.6 + r()]);
    foliage(c, r, 0, h - 5, 1.7, 1, GREENS, 12);
    for (let i = 0; i < 11; i++) oval(c, pick(r, ['#e2665c', '#fdf4e0', '#8c86c6', '#f0a3a0']), (r() - 0.5) * 3.2, h - 4.8 + r() * 1.5, 0.44, 0.38);
    for (const x of [-0.5, 0.6]) oval(c, CLEO.skin, x, h - 6.9, 0.62);
    smile(c, h, '#6e3436');
  }),
  // Dov: flat cap, mustache, apron, fresh loaves
  person(DOV, (c, h) => oval(c, '#8a5a3f', 0, h + 0.4, 2.55, 2.2), (c, h) => {
    poly(c, '#fbf3e0', -2.6, 0.5, -2.2, h - 4, -1.3, h - 2.6, 1.3, h - 2.6, 2.2, h - 4, 2.6, 0.5); // apron
    glaze(c, () => strokes(c, '#d9cfdb', 0.3, [-1.2, 0.7, -1, 3], [0.4, 0.6, 0.4, 2.4], [1.7, 0.7, 1.5, 3]));
    strokes(c, '#7d9c60', 1.5, [-2, h - 3.2, -3.5, h - 5, -2.6, h - 5.8], [2, h - 3.2, 3.5, h - 5, 2.6, h - 5.8]);
    for (const [x, y, a] of [[-1.3, h - 4.9, 0.5], [0.2, h - 4.5, 0.2], [1.5, h - 4.9, -0.4]]) {
      oval(c, '#d8934d', x, y, 1.8, 0.7, a);
      strokes(c, '#f6dca6', 0.17, [x - 0.7, y - 0.15, x - 0.4, y + 0.35], [x, y - 0.15, x + 0.3, y + 0.4], [x + 0.6, y - 0.1, x + 0.9, y + 0.35]);
    }
    poly(c, '#b98552', -3, h - 5.3, 3, h - 5.3, 2.6, h - 6.5, -2.6, h - 6.5);
    strokes(c, '#8f5d3d', 0.15, [-2.8, h - 5.9, 2.8, h - 5.9]);
    for (const x of [-2.9, 2.9]) oval(c, DOV.skin, x, h - 5.9, 0.62);
    poly(c, '#6f6788', -2.6, h + 0.95, -2.4, h + 2.6, -0.6, h + 3.3, 1.8, h + 3, 3.7, h + 1.2, 2.4, h + 0.9); // cap
    strokes(c, '#544d6c', 0.2, [-2.3, h + 1.2, 0.2, h + 1.35, 3.4, h + 1.15], [0.2, h + 3, 0.5, h + 1.5]);
    strokes(c, '#96573a', 0.75, [-1.6, h - 1.3, -0.7, h - 0.9, 0, h - 1.05, 0.7, h - 0.9, 1.6, h - 1.3]);
  }),
  // Edda: a cloud of curls, and the cat
  person(EDDA, (c, h) => {
    const r = random(23);
    for (let i = 0; i < 46; i++) {
      const a = r() * Math.PI * 2, d = 2 + r() * 1.5;
      oval(c, pick(r, ['#a8552f', '#c06a3a', '#d98a4e']), Math.cos(a) * d * 1.1, h + 0.5 + Math.sin(a) * d, 0.95);
    }
  }, (c, h) => {
    const r = random(29);
    for (let i = 0; i < 17; i++) { // curls over the forehead
      const a = 0.25 + (i / 16) * (Math.PI - 0.5);
      oval(c, pick(r, ['#b25f34', '#cc7841', '#dc9256']), Math.cos(a) * 2.3, h + 0.35 + Math.sin(a) * 2, 0.72);
    }
    poly(c, '#f6ead0', -1.9, h - 2.2, 1.9, h - 2.2, 1.3, h - 3.3, 0, h - 3.7, -1.3, h - 3.3); // collar
    strokes(c, '#857ab8', 1.3, [-1.9, h - 3.6, -3.1, h - 5.8, -1.6, h - 7.4], [1.9, h - 3.6, 3.1, h - 5.8, 1.4, h - 7.4]);
    strokes(c, '#e0924c', 0.75, [1.6, h - 7, 3.2, h - 6.6, 3.5, h - 4.6]); // cat, tail first
    oval(c, '#fff8ea', 0.4, h - 6.3, 2, 1.35);
    oval(c, '#e0924c', 1.1, h - 5.7, 1.1, 0.7);
    for (const s of [-1, 1]) poly(c, '#d9843f', -0.7 + s * 1.5, h - 4.6, -0.7 + s * 1.35, h - 2.7, -0.7 + s * 0.35, h - 3.6);
    oval(c, '#fff8ea', -0.7, h - 4.7, 1.55, 1.25);
    oval(c, '#e0924c', -0.1, h - 4.1, 0.75, 0.55);
    for (const s of [-1, 1]) {
      oval(c, '#3a2b3c', -0.7 + s * 0.6, h - 4.65, 0.2, 0.26);
      strokes(c, '#8d7a78', 0.1, [-0.7 + s * 0.7, h - 5.15, -0.7 + s * 1.9, h - 5]);
    }
    oval(c, '#d9706c', -0.7, h - 5.1, 0.22, 0.16);
    for (const x of [-1.1, 0.9]) oval(c, EDDA.skin, x, h - 7.5, 0.6);
    smile(c, h, '#a04a44');
  }),
  // Finn: yellow rain hat, gray beard, today's catch
  person(FINN, (c, h) => poly(c, '#d8a52e', -3.4, h - 1.6, -2.4, h + 1.6, 2.4, h + 1.6, 3.4, h - 1.6), (c, h) => {
    poly(c, '#d9d7dc', -2.25, h - 0.2, -1.2, h - 0.7, 0, h - 0.5, 1.2, h - 0.7, 2.25, h - 0.2, 1.8, h - 2.4, 0, h - 3.1, -1.8, h - 2.4); // beard
    strokes(c, '#b3b0bd', 0.15, [-1.1, h - 1.3, -0.9, h - 2.3], [0, h - 1.5, 0, h - 2.7], [1.1, h - 1.3, 0.9, h - 2.3]);
    strokes(c, '#b5665a', 0.2, [-0.45, h - 1.1, 0, h - 1.2, 0.45, h - 1.1]);
    c.beginPath(); // hat
    c.moveTo(-3.9, h + 0.6);
    c.quadraticCurveTo(-2.6, h + 1.4, -2.2, h + 2);
    c.quadraticCurveTo(-1.8, h + 4.1, 0, h + 4.1);
    c.quadraticCurveTo(1.8, h + 4.1, 2.2, h + 2);
    c.quadraticCurveTo(2.6, h + 1.4, 3.9, h + 0.6);
    c.quadraticCurveTo(0, h + 1.7, -3.9, h + 0.6);
    c.fillStyle = '#f3c544';
    c.fill();
    strokes(c, '#c8932c', 0.22, [-2.2, h + 2, 0, h + 2.25, 2.2, h + 2], [0, h + 4, 0.1, h + 2.4]);
    for (const y of [3.6, 5.3, 7]) oval(c, '#f3e3b6', -0.5, y, 0.26); // buttons
    strokes(c, '#4f8f8a', 1.4, [1.7, h - 3, 3, h - 4.9, 4, h - 5.2]);
    oval(c, FINN.skin, 4.3, h - 5.1, 0.6);
    strokes(c, '#8a7a72', 0.14, [4.4, h - 5.2, 4.5, h - 6.4]);
    oval(c, '#8fb0c9', 4.5, h - 8, 0.85, 1.7); // fish
    poly(c, '#7597b6', 4.5, h - 9.4, 3.7, h - 10.7, 5.3, h - 10.7);
    oval(c, '#e6eef0', 4.25, h - 8.1, 0.4, 1.1);
    oval(c, '#3a2b3c', 4.7, h - 7, 0.16);
  }),
];

/** The shade each villager stands in. */
export const shadow = () =>
  paint(-7, -1.8, 7, 1.8, (c) => drop(c, '#3f6a66', 0.5, 0, 6.2, 1.5, 'cc'), 16, 0.6, 0.3);

/** Trodden earth between villagers who talk to each other. */
export const footpath = (seats: readonly { x: number; y: number }[], links: readonly (readonly [number, number])[]) =>
  paint(-24, 12, 24, 44, (c) => {
    for (const [color, width] of [['#b99a63', 2.3], ['#ecd9a8', 1.6]] as const) {
      c.strokeStyle = color;
      c.lineWidth = width;
      for (const [a, b] of links) {
        const A = seats[a], B = seats[b];
        const bend = Math.abs(A.x - B.x) > 20 ? 8 : 1; // long paths swing out in front of whoever is between
        c.beginPath();
        c.moveTo(A.x, A.y);
        c.quadraticCurveTo((A.x + B.x) / 2, (A.y + B.y) / 2 - bend, B.x, B.y);
        c.stroke();
      }
      for (const { x, y } of seats) oval(c, color, x, y, 3.4 + width / 2, 0.7 + width / 2);
    }
  }, 20, 0.5, 0.2);
