// Placeholder art, drawn in code. Real art replaces these with PNGs of the same bounds.
// Painting units: x runs out from the center, y runs up, and an upright phone sees about x ±24, y 18 to 96.

export type Cutout = { canvas: HTMLCanvasElement; x0: number; y0: number; x1: number; y1: number };
type Ctx = CanvasRenderingContext2D;

export const EDGE = 108; // how far full-width layers reach, enough for a wide desktop plus camera drift

function paint(x0: number, y0: number, x1: number, y1: number, draw: (c: Ctx) => void, px = 14): Cutout {
  const canvas = document.createElement('canvas');
  canvas.width = Math.round((x1 - x0) * px);
  canvas.height = Math.round((y1 - y0) * px);
  const c = canvas.getContext('2d')!;
  c.setTransform(px, 0, 0, -px, -x0 * px, y1 * px);
  c.lineCap = c.lineJoin = 'round';
  draw(c);
  return { canvas, x0, y0, x1, y1 };
}

function random(seed: number) {
  return () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 2 ** 32;
  };
}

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

function oval(c: Ctx, fill: string, x: number, y: number, rx: number, ry = rx) {
  c.beginPath();
  c.ellipse(x, y, rx, ry, 0, 0, 7);
  c.fillStyle = fill;
  c.fill();
}

/** Ground or hills: fills below height(x) and lights the top edge like cut paper. */
function ridge(c: Ctx, height: (x: number) => number, bottom: number, fill: string | CanvasGradient, rim: string) {
  c.beginPath();
  for (let x = -EDGE; x <= EDGE; x += 0.5) c.lineTo(x, height(x));
  c.strokeStyle = rim;
  c.lineWidth = 0.5;
  c.stroke();
  c.lineTo(EDGE, bottom);
  c.lineTo(-EDGE, bottom);
  c.fillStyle = fill;
  c.fill();
}

function house(c: Ctx, x: number, y: number, w: number, h: number, wall: string, roof: string, lit: () => boolean) {
  const top = y + h;
  const peak = top + w * 0.55;
  poly(c, roof, x + w * 0.66, top, x + w * 0.66, peak + 0.6, x + w * 0.8, peak + 0.6, x + w * 0.8, top); // chimney
  poly(c, wall, x, y, x, top, x + w / 2, peak, x + w, top, x + w, y);
  poly(c, '#2a1f4a38', x + w * 0.72, y, x + w * 0.72, top + w * 0.3, x + w, top, x + w, y); // shaded side
  c.beginPath();
  c.moveTo(x - 0.7, top - 0.5);
  c.lineTo(x + w / 2, peak);
  c.lineTo(x + w + 0.7, top - 0.5);
  c.strokeStyle = roof;
  c.lineWidth = 1.3;
  c.stroke();
  for (let wy = y + 2; wy < top - 1; wy += 3.4)
    for (let wx = x + 1.2; wx < x + w - 1.8; wx += 2.8) {
      const on = lit();
      c.save();
      if (on) {
        c.shadowColor = '#ffb54d';
        c.shadowBlur = 16;
      }
      c.fillStyle = on ? '#ffe396' : '#4a4672';
      c.fillRect(wx, wy, 1.3, 1.9);
      c.restore();
    }
}

function tree(c: Ctx, x: number, y: number, size: number, color: string, light: string) {
  poly(c, '#4b3350', x - 0.4, y, x + 0.4, y, x + 0.25, y + size, x - 0.25, y + size);
  oval(c, color, x, y + size * 1.15, size * 0.62, size * 0.8);
  oval(c, light, x - size * 0.16, y + size * 1.3, size * 0.36, size * 0.48);
}

export const sky = () =>
  paint(-EDGE * 1.2, -10, EDGE * 1.2, 120, (c) => {
    c.fillStyle = fade(c, 112, 54, '#27315f', '#5d5a96', '#c98aa0', '#ffc48f', '#ffe0ac');
    c.fillRect(-200, -10, 400, 200);
  }, 4);

export const sun = () =>
  paint(-34, 44, 46, 124, (c) => {
    const g = c.createRadialGradient(6, 84 - 6, 4, 6, 78, 34);
    g.addColorStop(0, '#fff3cfee');
    g.addColorStop(0.25, '#ffdca066');
    g.addColorStop(1, '#ffcf9a00');
    c.fillStyle = g;
    c.fillRect(-40, 40, 90, 90);
    oval(c, '#fff6dc', 6, 78, 4.6);
  }, 6);

export const clouds = () =>
  paint(-EDGE, 74, EDGE, 96, (c) => {
    const r = random(5);
    for (let x = -EDGE + 8; x < EDGE - 8; x += 17 + r() * 9) {
      const y = 79 + r() * 10;
      for (let i = 0; i < 5; i++) oval(c, '#ffe3d0', x + i * 2.6 - 5, y + Math.sin(i * 1.4) * 0.8, 3 + r() * 1.5, 1 + r() * 0.6);
    }
  }, 8);

export const mountains = () =>
  paint(-EDGE, 44, EDGE, 84, (c) => {
    const peaks = (x: number) => 64 + 7 * Math.abs(Math.sin(x * 0.085 + 2)) + 4 * Math.abs(Math.sin(x * 0.19 + 1)) + 0.5 * Math.sin(x * 1.3);
    ridge(c, peaks, 44, fade(c, 76, 50, '#6d6ba6', '#a58bb4'), '#ffd9c4');
  }, 10);

export const hills = () =>
  paint(-EDGE, 40, EDGE, 80, (c) => {
    const top = (x: number) => 60 + 4 * Math.sin(x * 0.075 + 2.4) + 1.4 * Math.sin(x * 0.21);
    // windmill on the right-hand hill
    const x = 15, y = top(15) - 0.5;
    poly(c, '#565a91', x - 1.6, y, x - 1, y + 7, x + 1, y + 7, x + 1.6, y);
    poly(c, '#43416f', x - 1.4, y + 7, x, y + 9, x + 1.4, y + 7);
    c.strokeStyle = '#f3cdb8';
    c.lineWidth = 0.45;
    for (let i = 0; i < 4; i++) {
      const a = 0.5 + (i * Math.PI) / 2;
      c.beginPath();
      c.moveTo(x, y + 7);
      c.lineTo(x + Math.cos(a) * 5, y + 7 + Math.sin(a) * 5);
      c.stroke();
    }
    ridge(c, top, 40, fade(c, 64, 46, '#55659a', '#7d82ad'), '#f7c9b5');
    const r = random(9);
    for (let i = 0; i < 60; i++) {
      const tx = -EDGE + r() * EDGE * 2;
      oval(c, '#4b5a8e', tx, top(tx) - r() * 5, 0.8 + r(), 1.2 + r());
    }
  }, 12);

export const backTown = () =>
  paint(-EDGE, 38, EDGE, 82, (c) => {
    const r = random(21);
    for (let x = -EDGE; x < EDGE - 8; ) {
      const w = 5 + r() * 3;
      house(c, x, 46, w, 5 + r() * 5, ['#6a5f92', '#7a6898', '#5b5a8d'][Math.floor(r() * 3)], '#453f70', () => r() > 0.5);
      x += w - 0.3;
    }
    // church
    house(c, -12, 46, 7, 12, '#796a9c', '#433c6c', () => r() > 0.3);
    poly(c, '#6b5f94', -10.2, 60, -10.2, 68, -6.8, 68, -6.8, 60);
    poly(c, '#3f3867', -10.9, 68, -8.5, 78, -6.1, 68);
    oval(c, '#ffe396', -8.5, 65.6, 0.9);
    c.fillStyle = fade(c, 50, 38, '#5f7096', '#50608a');
    c.fillRect(-EDGE, 38, EDGE * 2, 10);
  });

const water = (y0: number, y1: number, near: string, far: string, seed: number) =>
  paint(-EDGE, y0, EDGE, y1, (c) => {
    c.fillStyle = fade(c, y0, y1, near, far);
    c.fillRect(-EDGE, y0, EDGE * 2, y1 - y0);
    const r = random(seed);
    for (let i = 0; i < 260; i++) {
      const x = (r() - 0.5) * EDGE * 2, y = y0 + r() * (y1 - y0 - 0.4), w = 1 + r() * 4;
      c.fillStyle = r() > 0.45 ? '#ffe2b055' : '#3c4f8044';
      c.fillRect(x, y, w, 0.22);
    }
  });
export const backWater = () => water(36, 51, '#8f9cc0', '#f6c3a2', 3);
export const frontWater = () => water(28, 46.5, '#3f5f8c', '#93a0c2', 4);

/** The far bank. It opens in the middle so the river runs back toward the sun. */
export const midTown = () =>
  paint(-EDGE, 34, EDGE, 74, (c) => {
    const r = random(33);
    const bank = (x: number) => 48.5 - 16 * Math.exp(-((x / 8.5) ** 6));
    const walls = ['#f0cfa3', '#dd9a76', '#d3b7c4', '#e8b98b'];
    const roofs = ['#8c3f4f', '#5d3a62', '#3f5478'];
    for (const side of [-1, 1])
      for (let d = 10.5; d < EDGE - 10; ) {
        const w = 7 + r() * 2.5;
        house(c, side > 0 ? d : -d - w, 48, w, 6 + r() * 6, walls[Math.floor(r() * 4)], roofs[Math.floor(r() * 3)], () => r() > 0.35);
        d += w + 1 + r() * 2;
        if (r() > 0.45) {
          tree(c, side * (d + 1), 47, 4 + r() * 2, '#3f6b66', '#5d8a72');
          d += 3.5;
        }
      }
    ridge(c, bank, 34, fade(c, 49, 36, '#6b946f', '#416a68'), '#d8d79a');
  });

/** Ground the two ends of the bridge rest on. */
export const abutments = () =>
  paint(-EDGE, 26, EDGE, 54, (c) => {
    const bank = (x: number) => 47.6 - 22 * Math.exp(-((x / 14.2) ** 10)) + 0.4 * Math.sin(x * 0.7);
    ridge(c, bank, 26, fade(c, 48, 34, '#5a8764', '#2f5a5c'), '#cfd48f');
    const r = random(12);
    for (let i = 0; i < 70; i++) {
      const x = (i % 2 ? 1 : -1) * (17 + r() * (EDGE - 20));
      oval(c, r() > 0.5 ? '#467558' : '#6d9a68', x, bank(x) - 0.4 - r() * 0.8, 1 + r() * 1.4, 0.7 + r() * 0.7);
    }
  });

export const nearBank = () =>
  paint(-EDGE, 4, EDGE, 40, (c) => {
    const top = (x: number) => 36.4 + 0.7 * Math.sin(x * 0.16 + 1) + 0.25 * Math.sin(x * 0.9);
    ridge(c, top, 4, fade(c, 37, 20, '#5f9161', '#2c5752'), '#e2dd92');
    tufts(c, 41, 22, 35, '#7fae6c');
  });

export const frontBank = () =>
  paint(-EDGE, 0, EDGE, 40, (c) => {
    const top = (x: number) => 31.8 - 7 * Math.exp(-((x / 11) ** 4)) + 0.4 * Math.sin(x * 0.5);
    ridge(c, top, 0, fade(c, 33, 16, '#47795a', '#1d4046'), '#c4cc80');
    tufts(c, 43, 14, 24, '#5f9160');
  });

function tufts(c: Ctx, seed: number, y0: number, y1: number, color: string) {
  const r = random(seed);
  c.strokeStyle = color;
  c.lineWidth = 0.22;
  for (let i = 0; i < 200; i++) {
    const x = (r() - 0.5) * EDGE * 2, y = y0 + r() * (y1 - y0);
    c.beginPath();
    for (const lean of [-0.5, 0, 0.5]) {
      c.moveTo(x, y);
      c.lineTo(x + lean, y + 1 + r() * 0.5);
    }
    c.stroke();
    if (r() > 0.75) oval(c, r() > 0.5 ? '#ffd98a' : '#f3a9a0', x + 1, y + 0.8, 0.28);
  }
}

/** Soft horizontal haze that sits between layers. */
export const mist = () =>
  paint(-EDGE, 42, EDGE, 62, (c) => {
    c.fillStyle = fade(c, 42, 62, '#ffd2ac00', '#ffd2ac99', '#ffd2ac00');
    c.fillRect(-EDGE, 42, EDGE * 2, 20);
  }, 2);

/** Out-of-focus leaves for the left edge; the scene mirrors them for the right. x = 0 is the screen edge. */
export const foreground = () =>
  paint(-18, 4, 12, 104, (c) => {
    const px = 8;
    const r = random(77);
    // Safari has no canvas blur filter, so draw off-canvas and keep only the blurred shadow.
    c.shadowColor = '#16203af2';
    c.shadowBlur = 11;
    c.shadowOffsetX = 1000 * px;
    const leaf = (x: number, y: number, len: number, a: number) => {
      c.beginPath();
      c.ellipse(x + Math.cos(a) * len * 0.5 - 1000, y + Math.sin(a) * len * 0.5, len * 0.5, len * 0.17, a, 0, 7);
      c.fill();
    };
    for (let i = 0; i < 26; i++) leaf(-11 + r() * 8, 8 + r() * 9, 6 + r() * 5, 0.6 + r() * 1.7); // bush
    for (let i = 0; i < 34; i++) leaf(-11 + r() * 11, 89 + r() * 15, 4 + r() * 4, -0.2 - r() * 1.9); // branch
  }, 8);

const deck = (x: number) => 51.5 - (x / 15) ** 2 * 3.5;

function arch(c: Ctx, fill: CanvasGradient, joint: string) {
  c.beginPath();
  for (let x = -16; x <= 16; x += 0.5) c.lineTo(x, deck(x) + 1.6);
  c.lineTo(16, 41);
  c.lineTo(11, 41);
  c.bezierCurveTo(8, 51.5, -8, 51.5, -11, 41);
  c.lineTo(-16, 41);
  c.closePath();
  c.fillStyle = fill;
  c.fill();
  c.save();
  c.clip();
  c.strokeStyle = joint;
  c.lineWidth = 0.22;
  for (let row = 0; row < 8; row++) {
    c.beginPath();
    for (let x = -16; x <= 16; x++) c.lineTo(x, deck(x) + 0.4 - row * 1.6);
    c.stroke();
    for (let x = -16 + (row % 2) * 1.4; x <= 16; x += 2.8) {
      c.beginPath();
      c.moveTo(x, deck(x) + 0.4 - row * 1.6);
      c.lineTo(x, deck(x) - 1.2 - row * 1.6);
      c.stroke();
    }
  }
  c.restore();
  for (const x of [-15, -7.5, 0, 7.5, 15]) {
    c.fillStyle = fill;
    c.fillRect(x - 0.8, deck(x) + 1, 1.6, 2.6);
  }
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

const bridge = (draw: (c: Ctx) => void) => paint(-19, 39, 19, 59, draw, 20);

export const brokenBridge = () =>
  bridge((c) => {
    for (const s of [-1, 1]) {
      poly(c, fade(c, 50, 41, '#9d93a8', '#5f5c80'), s * 16, 49.6, s * 11, 50.4, s * 9.4, 48.6, s * 10.2, 47.4, s * 8.6, 46, s * 11, 44.6, s * 11, 41, s * 16, 41);
      strokes(c, '#5a5478', 0.25, [s * 16, 47.5, s * 10.4, 47.6], [s * 16, 45.2, s * 11, 45.2], [s * 13.2, 47.5, s * 13.2, 45.2]);
    }
  });

export const bridges = [
  () => bridge((c) => {
    const r = random(8);
    for (let x = -16; x <= 16; x += 0.16) {
      const y = deck(x) - 0.6 + r() * 1.6;
      strokes(c, ['#f2cf6b', '#d9a843', '#ffe596', '#b98532'][Math.floor(r() * 4)], 0.24, [x, y, x + (r() - 0.5) * 3, y - 1.5 - r() * 2.6]);
    }
    for (const x of [-13, -8, -3, 3, 8, 13]) strokes(c, '#a3562f', 0.5, [x, deck(x) + 1, x - 0.3, deck(x) - 2.4]);
    for (const s of [-1, 1]) for (let i = 0; i < 26; i++) strokes(c, i % 2 ? '#e3b650' : '#c2903a', 0.3, [s * 13 + (r() - 0.5) * 3, 41, s * 13 + (r() - 0.5) * 2, 48.6]);
  }),
  () => bridge((c) => {
    for (const x of [-13, -6.5, 0, 6.5, 13]) strokes(c, '#6d3f2c', 0.9, [x, 40.5, x, deck(x)]);
    for (const x of [-13, -6.5, 0, 6.5]) strokes(c, '#7d4a32', 0.5, [x, 43, x + 6.5, deck(x + 6.5) - 0.6], [x + 6.5, 43, x, deck(x) - 0.6]);
    for (let x = -16; x < 16; x += 1.1) poly(c, Math.round(x * 10) % 3 ? '#c07f4c' : '#a96a3f', x, deck(x) - 0.8, x, deck(x) + 0.7, x + 0.95, deck(x + 1) + 0.7, x + 0.95, deck(x + 1) - 0.8);
    const rail = (up: number) => Array.from({ length: 33 }, (_, i) => [i - 16, deck(i - 16) + up]).flat();
    for (const x of [-15, -10, -5, 0, 5, 10, 15]) strokes(c, '#8a5335', 0.65, [x, deck(x), x, deck(x) + 4.6]);
    strokes(c, '#d3935b', 0.5, rail(4), rail(2.3));
  }),
  () => bridge((c) => arch(c, fade(c, 54, 41, '#d5cbd0', '#77728f'), '#6a648466')),
  () => bridge((c) => {
    c.save();
    c.shadowColor = '#ffd45a';
    c.shadowBlur = 34;
    arch(c, fade(c, 54, 41, '#fff0a0', '#f2b63a', '#b9711f'), '#a8641c77');
    c.restore();
    for (const [x, y, s] of [[-11, 53, 1.8], [2, 55.4, 2.2], [12, 50, 1.6], [-4, 50.5, 1.2]]) {
      poly(c, '#fffbe0', x, y + s, x + s * 0.2, y + s * 0.2, x + s, y, x + s * 0.2, y - s * 0.2, x, y - s, x - s * 0.2, y - s * 0.2, x - s, y, x - s * 0.2, y + s * 0.2);
    }
  }),
];

/** A paper note with a tiny copy of the bridge being talked about. Centered on 0, 0. */
export const notes = bridges.map((make) => () =>
  paint(-3.6, -3.4, 3.6, 3, (c) => {
    c.shadowColor = '#1b224088';
    c.shadowBlur = 8;
    c.beginPath();
    c.roundRect(-3.1, -2, 6.2, 4.4, 1.1);
    c.moveTo(-0.8, -1.9);
    c.lineTo(0, -3.1);
    c.lineTo(0.8, -1.9);
    c.fillStyle = '#fff7e4';
    c.fill();
    c.shadowColor = 'transparent';
    c.scale(1, -1); // images draw y-down
    c.drawImage(make().canvas, -3.2, -1.9, 6.4, 3.4);
  }, 24));

/** Feet at 0, 0. Each has a different outline, so nobody is told apart by color alone. */
const person = (skin: string, coat: string, shade: string, width: number, height: number, details: (c: Ctx, head: number) => void) => () =>
  paint(-6, -1.5, 6, 18, (c) => {
    oval(c, '#14273a66', 0.4, 0, width + 1, 0.9);
    const head = height - 2.4;
    const body = new Path2D();
    body.moveTo(-width, 0);
    body.bezierCurveTo(-width, height * 0.45, -1.9, height * 0.5, -1.5, head - 1);
    body.lineTo(1.5, head - 1);
    body.bezierCurveTo(1.9, height * 0.5, width, height * 0.45, width, 0);
    body.closePath();
    c.fillStyle = coat;
    c.fill(body);
    c.save();
    c.clip(body);
    c.fillStyle = shade;
    c.fillRect(width * 0.3, 0, width, height);
    c.restore();
    oval(c, skin, 0, head, 2.3, 2.4);
    details(c, head);
    oval(c, '#2a2036', -0.85, head, 0.27, 0.36);
    oval(c, '#2a2036', 0.85, head, 0.27, 0.36);
    oval(c, '#e8776a55', -1.4, head - 0.8, 0.5, 0.35);
    oval(c, '#e8776a55', 1.4, head - 0.8, 0.5, 0.35);
  }, 22);

export const people = [
  person('#f2c9a4', '#c9504f', '#9c3a49', 4.3, 12, (c, h) => {
    c.beginPath(); // gray hair and bun
    c.arc(0, h + 0.3, 2.5, 0, Math.PI);
    c.fillStyle = '#d8d2dc';
    c.fill();
    oval(c, '#d8d2dc', 0, h + 3.1, 1.2);
    poly(c, '#f6e3b8', -2.6, h - 2, 2.6, h - 2, 0, h - 5.4); // shawl
  }),
  person('#b97a52', '#3f5f96', '#2f4575', 3.2, 14.6, (c, h) => {
    poly(c, '#3b2a30', -2, h - 0.8, 2, h - 0.8, 1.2, h - 3.4, 0, h - 4, -1.2, h - 3.4); // beard
    oval(c, '#e0b75e', 0, h + 1.4, 4.2, 0.7); // straw hat
    poly(c, '#e0b75e', -2, h + 1.4, -1.6, h + 3.6, 1.6, h + 3.6, 2, h + 1.4);
  }),
  person('#8a5638', '#e0a13c', '#b97b2c', 3.8, 12.6, (c, h) => {
    c.beginPath(); // pointed hood
    c.moveTo(-2.9, h - 1.8);
    c.quadraticCurveTo(-3, h + 3, 1.4, h + 5);
    c.quadraticCurveTo(1.8, h + 2.6, 2.9, h - 1.8);
    c.quadraticCurveTo(1.9, h + 2.2, 0, h + 2);
    c.quadraticCurveTo(-1.9, h + 2.2, -2.9, h - 1.8);
    c.fillStyle = '#7d3f6e';
    c.fill();
  }),
  person('#f0bd95', '#7a9a5a', '#587a4c', 4.8, 11.4, (c, h) => {
    poly(c, '#4a3d5c', -2.5, h + 0.9, -2.2, h + 2.5, 1.6, h + 2.9, 3.6, h + 1, 2.4, h + 0.9); // flat cap
    strokes(c, '#8a4b2c', 0.7, [-1.4, h - 1.3, 0, h - 0.9, 1.4, h - 1.3]); // mustache
    poly(c, '#f4e7cf', -2.2, 0.6, -1.5, h - 3.4, 1.5, h - 3.4, 2.2, 0.6); // apron
  }),
];

export const dot = () =>
  paint(-1, -1, 1, 1, (c) => {
    const g = c.createRadialGradient(0, 0, 0, 0, 0, 1);
    g.addColorStop(0, '#fff');
    g.addColorStop(0.35, '#ffffffcc');
    g.addColorStop(1, '#ffffff00');
    c.fillStyle = g;
    c.fillRect(-1, -1, 2, 2);
  }, 32);
