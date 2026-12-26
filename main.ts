// Wordless standoff: a round robot vacuum duels one stubborn sock on a rug.
// Pure Node, no dependencies, no network. Draws a 1024x1024 PNG by hand
// (supersampled pixel buffer, zlib deflate, manual PNG chunks and CRC).
import { deflateSync } from "node:zlib";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const W = 1024, H = 1024, SS = 2;
const CW = W * SS, CH = H * SS;
const buf = new Uint8Array(CW * CH * 4);

type C = [number, number, number, number];
const rgb = (r: number, g: number, b: number, a = 255): C => [r, g, b, a];

function blend(x: number, y: number, c: C) {
  if (x < 0 || y < 0 || x >= CW || y >= CH) return;
  const i = (y * CW + x) * 4;
  const a = c[3] / 255;
  buf[i] = Math.round(c[0] * a + buf[i] * (1 - a));
  buf[i + 1] = Math.round(c[1] * a + buf[i + 1] * (1 - a));
  buf[i + 2] = Math.round(c[2] * a + buf[i + 2] * (1 - a));
  buf[i + 3] = 255;
}
const S = (v: number) => v * SS;

function rect(x: number, y: number, w: number, h: number, c: C) {
  for (let yy = Math.floor(S(y)); yy < S(y + h); yy++)
    for (let xx = Math.floor(S(x)); xx < S(x + w); xx++) blend(xx, yy, c);
}
function ellipse(cx: number, cy: number, rx: number, ry: number, c: C, rot = 0, clip?: (x: number, y: number) => boolean) {
  const r = Math.max(rx, ry);
  const cos = Math.cos(rot), sin = Math.sin(rot);
  for (let yy = Math.floor(S(cy - r)); yy <= S(cy + r); yy++)
    for (let xx = Math.floor(S(cx - r)); xx <= S(cx + r); xx++) {
      const dx = xx / SS - cx, dy = yy / SS - cy;
      const u = dx * cos + dy * sin, v = -dx * sin + dy * cos;
      if ((u * u) / (rx * rx) + (v * v) / (ry * ry) <= 1) {
        if (clip && !clip(xx / SS, yy / SS)) continue;
        blend(xx, yy, c);
      }
    }
}
function inPoly(x: number, y: number, pts: number[][]) {
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i], [xj, yj] = pts[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}
function poly(pts: number[][], c: C, clip?: (x: number, y: number) => boolean) {
  const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
  for (let yy = Math.floor(S(Math.min(...ys))); yy <= S(Math.max(...ys)); yy++)
    for (let xx = Math.floor(S(Math.min(...xs))); xx <= S(Math.max(...xs)); xx++) {
      const x = xx / SS, y = yy / SS;
      if (inPoly(x, y, pts) && (!clip || clip(x, y))) blend(xx, yy, c);
    }
}
function capsule(x1: number, y1: number, x2: number, y2: number, w: number, c: C, clip?: (x: number, y: number) => boolean) {
  const r = w / 2, dx = x2 - x1, dy = y2 - y1, len2 = dx * dx + dy * dy || 1;
  for (let yy = Math.floor(S(Math.min(y1, y2) - r)); yy <= S(Math.max(y1, y2) + r); yy++)
    for (let xx = Math.floor(S(Math.min(x1, x2) - r)); xx <= S(Math.max(x1, x2) + r); xx++) {
      const x = xx / SS, y = yy / SS;
      let t = ((x - x1) * dx + (y - y1) * dy) / len2;
      t = Math.max(0, Math.min(1, t));
      const px = x1 + t * dx, py = y1 + t * dy;
      if ((x - px) ** 2 + (y - py) ** 2 <= r * r && (!clip || clip(x, y))) blend(xx, yy, c);
    }
}
function ring(cx: number, cy: number, rx: number, ry: number, w: number, c: C, rot = 0) {
  const r = Math.max(rx, ry) + w;
  const cos = Math.cos(rot), sin = Math.sin(rot);
  for (let yy = Math.floor(S(cy - r)); yy <= S(cy + r); yy++)
    for (let xx = Math.floor(S(cx - r)); xx <= S(cx + r); xx++) {
      const dx = xx / SS - cx, dy = yy / SS - cy;
      const u = dx * cos + dy * sin, v = -dx * sin + dy * cos;
      const d = Math.sqrt((u * u) / (rx * rx) + (v * v) / (ry * ry));
      if (Math.abs(d - 1) * Math.min(rx, ry) <= w / 2) blend(xx, yy, c);
    }
}

// Palette
const ink = rgb(43, 30, 32);
const wallTop = rgb(250, 214, 160), wallBot = rgb(244, 178, 116);
const floorC = rgb(166, 102, 58), floorD = rgb(140, 82, 44);
const rugRed = rgb(178, 52, 48), rugDark = rgb(128, 34, 40), rugCream = rgb(246, 214, 160);
const teal = rgb(28, 110, 118), tealLight = rgb(64, 160, 166), tealDark = rgb(18, 62, 72);
const sockRed = rgb(214, 48, 52), sockCream = rgb(252, 240, 214), sockShade = rgb(168, 34, 44);
const brown = rgb(122, 74, 38), brownDark = rgb(84, 48, 24);
const dust = rgb(238, 214, 178, 190);

// Wall with warm vertical gradient
for (let y = 0; y < 620; y++) {
  const t = y / 620;
  rect(0, y, W, 1, rgb(
    Math.round(wallTop[0] + (wallBot[0] - wallTop[0]) * t),
    Math.round(wallTop[1] + (wallBot[1] - wallTop[1]) * t),
    Math.round(wallTop[2] + (wallBot[2] - wallTop[2]) * t)));
}
// Window with blazing noon sun, upper left
rect(70, 60, 300, 360, rgb(255, 236, 180));
rect(70, 60, 300, 360, rgb(255, 255, 255, 0));
ellipse(220, 190, 78, 78, rgb(255, 196, 64));
ellipse(220, 190, 58, 58, rgb(255, 224, 110));
for (const [x1, y1, x2, y2] of [[220, 78, 220, 40], [108, 190, 66, 190], [332, 190, 374, 190], [142, 112, 112, 82], [298, 112, 328, 82]] as const)
  capsule(x1, y1, x2, y2, 13, rgb(255, 196, 64));
rect(70, 60, 300, 18, brownDark); rect(70, 402, 300, 18, brownDark);
rect(70, 60, 18, 360, brownDark); rect(352, 60, 18, 360, brownDark);
rect(211, 60, 18, 360, brownDark); rect(70, 231, 300, 18, brownDark);
// Light shaft across the room
poly([[88, 420], [370, 420], [900, 860], [420, 900]], rgb(255, 226, 150, 70));
// Sofa silhouette, back right
poly([[560, 470], [980, 470], [980, 640], [560, 640]], rgb(96, 74, 96));
poly([[560, 470], [980, 470], [980, 520], [560, 520]], rgb(116, 90, 114));
ellipse(650, 500, 95, 55, rgb(124, 98, 120));
ellipse(860, 500, 95, 55, rgb(124, 98, 120));
rect(540, 520, 60, 130, rgb(82, 62, 84)); rect(940, 520, 60, 130, rgb(82, 62, 84));
// Cactus houseplant, back left, western flavour
poly([[96, 560], [196, 560], [182, 650], [110, 650]], rgb(176, 84, 48));
rect(86, 540, 120, 26, rgb(196, 100, 56));
capsule(146, 545, 146, 400, 52, rgb(58, 128, 72));
capsule(146, 470, 96, 470, 34, rgb(58, 128, 72));
capsule(96, 470, 96, 415, 34, rgb(58, 128, 72));
capsule(146, 445, 198, 445, 34, rgb(66, 142, 80));
capsule(198, 445, 198, 392, 34, rgb(66, 142, 80));
ellipse(146, 382, 17, 17, rgb(238, 110, 140));
// Baseboard and wood floor
rect(0, 600, W, 26, rgb(255, 238, 205));
rect(0, 626, W, H - 626, floorC);
for (let i = 0; i < 7; i++) capsule(0, 668 + i * 52, W, 652 + i * 52, 5, floorD);
for (let i = 0; i < 9; i++) capsule(60 + i * 120, 626, 10 + i * 120, H, 4, rgb(150, 90, 50, 160));

// Rug: big perspective trapezoid with border and diamonds
const rug = [[120, 700], [904, 700], [990, 985], [34, 985]];
poly(rug, rugDark);
const rugIn = [[152, 722], [872, 722], [946, 962], [78, 962]];
poly(rugIn, rugRed);
const rugClip = (x: number, y: number) => inPoly(x, y, rugIn);
for (let row = 0; row < 3; row++)
  for (let col = 0; col < 7; col++) {
    const cx = 190 + col * 108 + (row % 2) * 40, cy = 762 + row * 78;
    poly([[cx, cy - 26], [cx + 34, cy], [cx, cy + 26], [cx - 34, cy]], rugCream, rugClip);
    poly([[cx, cy - 13], [cx + 17, cy], [cx, cy + 13], [cx - 17, cy]], rugDark, rugClip);
  }
for (let i = 0; i < 26; i++) capsule(58 + i * 36, 982, 48 + i * 36, 1008, 7, rugCream);

// Long dramatic shadows stretching toward each other
ellipse(360, 842, 235, 34, rgb(90, 40, 30, 120));
ellipse(770, 842, 175, 30, rgb(90, 40, 30, 120));
poly([[470, 820], [650, 806], [650, 826], [470, 844]], rgb(90, 40, 30, 70));

// Dust puffs behind the vacuum
for (const [x, y, r] of [[96, 742, 44], [140, 706, 34], [72, 700, 26], [168, 752, 28]] as const) {
  ellipse(x, y, r, r * 0.72, dust);
  ellipse(x - r * 0.3, y - r * 0.25, r * 0.55, r * 0.4, rgb(250, 232, 198, 200));
}

// ---- Robot vacuum, left, the gunslinger ----
const vx = 345, vy = 700;
// body side and top
ellipse(vx, vy + 52, 198, 92, ink);
ellipse(vx, vy + 40, 198, 92, tealDark);
ellipse(vx, vy, 198, 96, ink);
ellipse(vx, vy - 6, 190, 90, teal);
ellipse(vx - 30, vy - 26, 128, 56, tealLight);
ellipse(vx - 52, vy - 40, 74, 30, rgb(140, 205, 205, 170));
// bumper stripe across the front
poly([[vx - 188, vy + 18], [vx + 188, vy + 18], [vx + 176, vy + 58], [vx - 176, vy + 58]], rgb(24, 40, 48));
// sensor turret
ellipse(vx - 66, vy - 78, 58, 34, ink);
ellipse(vx - 66, vy - 86, 54, 32, rgb(240, 244, 244));
ellipse(vx - 66, vy - 92, 34, 20, teal);
ellipse(vx - 42, vy - 92, 12, 10, rgb(255, 84, 84));
// angry eyes on the front, glaring right at the sock
ellipse(vx + 66, vy + 30, 30, 24, rgb(255, 246, 214));
ellipse(vx + 132, vy + 30, 30, 24, rgb(255, 246, 214));
ellipse(vx + 80, vy + 32, 11, 14, ink);
ellipse(vx + 146, vy + 32, 11, 14, ink);
capsule(vx + 34, vy + 2, vx + 94, vy + 18, 13, ink);
capsule(vx + 162, vy + 2, vx + 104, vy + 18, 13, ink);
// gritted vent mouth
rect(vx + 62, vy + 66, 78, 16, ink);
for (let i = 0; i < 5; i++) rect(vx + 70 + i * 15, vy + 66, 5, 16, rgb(240, 244, 244));
// cowboy hat, tilted low and shifted right so the sensor turret still reads
ellipse(vx + 52, vy - 118, 132, 30, brownDark, -0.1);
ellipse(vx + 52, vy - 124, 126, 28, brown, -0.1);
poly([[vx - 16, vy - 122], [vx + 2, vy - 196], [vx + 98, vy - 204], [vx + 120, vy - 124]], brown);
poly([[vx - 12, vy - 140], [vx + 116, vy - 142], [vx + 120, vy - 122], [vx - 16, vy - 120]], rgb(178, 52, 48));
ellipse(vx + 50, vy - 200, 50, 14, brownDark);
// side brush like a gunslinger hand hovering by the holster, front right
const hx = vx + 196, hy = vy + 96;
for (const [ex, ey] of [[hx + 74, hy - 34], [hx + 88, hy + 4], [hx + 72, hy + 42], [hx + 40, hy + 66]] as const) {
  capsule(hx, hy, ex, ey, 15, rgb(246, 170, 52));
  capsule(hx, hy, ex, ey, 7, rgb(255, 206, 96));
}
ellipse(hx, hy, 24, 24, ink);
ellipse(hx, hy, 19, 19, rgb(246, 170, 52));
ellipse(hx, hy, 8, 8, ink);
// sweat drop of tension
poly([[vx + 178, vy - 66], [vx + 196, vy - 30], [vx + 160, vy - 30]], rgb(110, 200, 240));
ellipse(vx + 178, vy - 28, 18, 14, rgb(110, 200, 240));

// ---- The sock, right, standing its ground ----
const sockPts = [
  [742, 318], [852, 300], [866, 430], [862, 600], [858, 700],
  [838, 772], [760, 792], [668, 788], [626, 758], [632, 716],
  [676, 688], [742, 676], [742, 560], [736, 430],
];
const sockClip = (x: number, y: number) => inPoly(x, y, sockPts);
// outline pass: fat capsules along the silhouette, then fill
for (let i = 0; i < sockPts.length; i++) {
  const a = sockPts[i], b = sockPts[(i + 1) % sockPts.length];
  capsule(a[0], a[1], b[0], b[1], 17, ink);
}
poly(sockPts, sockCream);
// red stripes on the leg, clipped to the sock silhouette
for (const y of [384, 516, 580])
  poly([[716, y], [884, y], [884, y + 32], [716, y + 32]], sockRed, sockClip);
// heel and toe in red
ellipse(846, 716, 42, 66, sockRed, 0.25, sockClip);
ellipse(656, 742, 52, 44, sockRed, 0, sockClip);
// soft shading down the right edge, clipped to the sock
poly([[822, 296], [884, 296], [884, 810], [822, 810]], rgb(190, 120, 110, 80), sockClip);
// cuff at the top, folded over
poly([[730, 306], [864, 288], [868, 362], [734, 380]], ink);
poly([[738, 312], [856, 296], [859, 354], [741, 370]], sockRed);
for (let i = 0; i < 6; i++) capsule(758 + i * 18, 310 - i * 2, 760 + i * 18, 362 - i * 2, 6, sockShade);
// determined eye and brow, staring left, clear of the stripes
ellipse(788, 468, 28, 33, rgb(255, 255, 255));
ellipse(775, 470, 11, 15, ink);
ellipse(771, 462, 4, 5, rgb(255, 255, 255));
capsule(750, 428, 824, 450, 14, ink);
// flat unimpressed mouth, sitting on a stripe so it reads at a glance
capsule(754, 564, 814, 556, 11, ink);
// tiny cowboy hat on the cuff corner
ellipse(846, 282, 62, 15, brownDark, 0.16);
ellipse(846, 278, 58, 14, brown, 0.16);
poly([[816, 276], [824, 236], [866, 232], [876, 274]], brown);
poly([[818, 258], [874, 256], [876, 274], [816, 276]], rgb(28, 110, 118));
// arms akimbo: one thin arm bent to its hip
capsule(852, 500, 922, 556, 15, ink);
capsule(922, 556, 862, 616, 15, ink);
ellipse(860, 618, 13, 13, ink);
// sweat drop
poly([[712, 386], [728, 416], [696, 416]], rgb(110, 200, 240));
ellipse(712, 418, 16, 12, rgb(110, 200, 240));

// Dust puffs at the sock toe, dug in
for (const [x, y, r] of [[612, 792, 30], [884, 796, 34], [920, 762, 24]] as const) {
  ellipse(x, y, r, r * 0.66, dust);
  ellipse(x - r * 0.3, y - r * 0.25, r * 0.5, r * 0.36, rgb(250, 232, 198, 200));
}
// A dust bunny tumbleweed rolls through the foreground between the rivals,
// with a little dust trail, the classic duel beat nobody asked for.
for (const [x, y, r] of [[392, 918, 20], [438, 930, 15], [356, 932, 12]] as const)
  ellipse(x, y, r, r * 0.62, dust);
ellipse(512, 912, 46, 40, rgb(150, 128, 112));
ellipse(496, 894, 30, 24, rgb(172, 150, 130));
ellipse(530, 896, 28, 22, rgb(172, 150, 130));
for (const [x1, y1, x2, y2] of [
  [476, 888, 548, 934], [548, 886, 478, 936], [512, 874, 512, 948],
  [470, 912, 554, 912], [488, 880, 540, 944], [540, 880, 486, 944],
] as const) capsule(x1, y1, x2, y2, 6, rgb(112, 94, 80));
// two tiny ears, because this tumbleweed is also a dust bunny
capsule(494, 884, 482, 846, 13, rgb(150, 128, 112));
capsule(526, 882, 538, 846, 13, rgb(150, 128, 112));
capsule(493, 878, 486, 854, 6, rgb(238, 170, 180));
capsule(527, 876, 534, 854, 6, rgb(238, 170, 180));
// nervous eyes glancing back and forth between the duelists
ellipse(496, 908, 9, 11, rgb(255, 255, 255));
ellipse(524, 908, 9, 11, rgb(255, 255, 255));
ellipse(493, 910, 4, 5, ink);
ellipse(527, 910, 4, 5, ink);

// Downsample 2x to 1024 and encode PNG
const out = new Uint8Array(W * H * 4);
for (let y = 0; y < H; y++)
  for (let x = 0; x < W; x++) {
    let r = 0, g = 0, b = 0;
    for (let dy = 0; dy < SS; dy++)
      for (let dx = 0; dx < SS; dx++) {
        const i = ((y * SS + dy) * CW + x * SS + dx) * 4;
        r += buf[i]; g += buf[i + 1]; b += buf[i + 2];
      }
    const o = (y * W + x) * 4, n = SS * SS;
    out[o] = r / n; out[o + 1] = g / n; out[o + 2] = b / n; out[o + 3] = 255;
  }
const raw = Buffer.alloc(H * (1 + W * 4));
for (let y = 0; y < H; y++) {
  raw[y * (1 + W * 4)] = 0;
  Buffer.from(out.buffer, y * W * 4, W * 4).copy(raw, y * (1 + W * 4) + 1);
}
const crcTable = new Int32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  crcTable[n] = c;
}
function crc32(b: Buffer) {
  let c = 0xffffffff;
  for (const byte of b) c = crcTable[(c ^ byte) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type: string, data: Buffer) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}
const ihdr = Buffer.alloc(13);
ihdr.writeUInt32BE(W, 0); ihdr.writeUInt32BE(H, 4);
ihdr[8] = 8; ihdr[9] = 6; // 8-bit RGBA
const png = Buffer.concat([
  Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
  chunk("IHDR", ihdr),
  chunk("IDAT", deflateSync(raw, { level: 9 })),
  chunk("IEND", Buffer.alloc(0)),
]);
const outDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";
mkdirSync(outDir, { recursive: true });
writeFileSync(join(outDir, "entry.png"), png);
console.log("wrote entry.png", png.length, "bytes to", outDir);
