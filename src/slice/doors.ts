// The same clock drives every covered cut. The latch holds long enough to
// present a sealed frame before changing worlds even at the 50 ms frame cap.
const smooth = (t: number) => t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t);
const STRIKE = .39, RELEASE = STRIKE + .17, OPEN = .54;
export class Doors {
  private time = 0;
  private readonly calm: boolean;
  private readonly change: () => void;
  private changed = false;
  constructor(calm: boolean, change: () => void) {
    this.calm = calm;
    this.change = change;
  }
  get finished() { return this.time >= (this.calm ? .32 : RELEASE + OPEN); }
  get closed() {
    const t = this.time;
    if (this.calm) return smooth(t / .10) * (1 - smooth((t - .21) / .11));
    if (t < STRIKE) {
      // Gather speed under the weight of the doors, brake just before contact.
      const k = t / STRIKE;
      return k * k * (2.35 - 1.35 * k);
    }
    const k = Math.max(0, Math.min(1, (t - RELEASE) / OPEN));
    // A small pull at the latch followed by a longer, softer coast.
    return (1 - k) ** 3 * (1 + 3 * k);
  }
  // Clear station labels before the doors reach them. Let the arriving
  // knight appear first, with controls fading in over the final coast.
  get hudOpacity() {
    return this.calm ? 1 : 1 - smooth(this.time / .15) + smooth((this.time - RELEASE - .23) / .31);
  }
  step(dt: number) {
    const before = this.time;
    this.time += dt;
    if (!this.changed && this.time >= (this.calm ? .155 : (STRIKE + RELEASE) / 2)) {
      this.changed = true;
      this.change();
    }
    return !this.calm && before < STRIKE && this.time >= STRIKE;
  }
  // Coverage, time since impact, light caught in the seal, transition type.
  get frame(): [number, number, number, number] {
    if (this.finished) return [0, 0, 0, 0];
    const hit = this.time - STRIKE;
    return [this.closed, hit, smooth((hit + .025) / .075) * (1 - smooth((hit - .06) / .30)), this.calm ? 2 : 1];
  }
}

// Paint the right leaf once. The shader reflects it at the centre joint.
// Alpha is a material mask for moving light on the brass and coloured glass.
export const LEAF_W = 308, LEAF_H = 448;
const IRON = [0x08070e, 0x12111c, 0x1d1e2c, 0x292b3e, 0x414459, 0x62667a, 0x8c8b96];
const BRASS = [0x100b10, 0x2a1817, 0x523126, 0x835134, 0xb77b46, 0xe7b466, 0xffe6a3];
const OAK = [0x090810, 0x100d17, 0x17121c, 0x201824, 0x291e28, 0x392833];
const WINE = [0x170b14, 0x260d19, 0x430f21, 0x651427, 0x92292e, 0xb84433];
const BLUE = [0x0c0c1a, 0x11142e, 0x191f48, 0x252f6e, 0x3e5095, 0x6276bd];
const hash = (x: number, y: number) => {
  let bits = Math.imul(x, 374761393) + Math.imul(y, 668265263);
  bits = Math.imul(bits ^ (bits >>> 13), 1274126177);
  return ((bits ^ (bits >>> 16)) >>> 0) / 4294967296;
};

export function paintDoor() {
  const pixels = new Uint8Array(LEAF_W * LEAF_H * 4);
  const mark = (x: number, y: number, p: number[], tone: number, light = 0) => {
    if (x < 0 || x >= LEAF_W || y < -LEAF_H / 2 || y >= LEAF_H / 2) return;
    const i = ((y + LEAF_H / 2) * LEAF_W + x) * 4;
    const col = p[Math.min(p.length - 1, Math.max(0, Math.floor(tone)))];
    pixels[i] = col >> 16; pixels[i + 1] = col >> 8; pixels[i + 2] = col; pixels[i + 3] = light;
  };
  const boss = (x: number, y: number, r: number, p: number[]) => {
    for (let b = -r; b <= r; ++b) for (let a = -r; a <= r; ++a) {
      const d = a * a + b * b;
      if (d <= r * r) mark(x + a, y + b, p, d > (r - 1) ** 2 ? 0 : 3.8 - (a + 2 * b) / r * 1.65, 36);
    }
  };
  // Recessed paired lancets below a small wheel of glass. Each arch is
  // struck from two centres, with stepped stone ribs and lead came.
  const profile = [0, 5, 3, 3, 2, 1, 0, 3, 2, 1, 0];
  const stem = [0, 1, 3, 4, 3, 2, 2, 2, 1, 4, 3, 1, 0];
  const rail = [3, 3, 2, 2, 1, 1, 0, 4, 3, 2, 1, 0];
  for (let y = -LEAF_H / 2; y < LEAF_H / 2; ++y) for (let x = 0; x < LEAF_W; ++x) {
    const grain = hash(x, y), pit = hash(x >> 2, y >> 2), wear = grain < .055 || pit < .035 ? -1 : grain > .973 ? 1 : 0;
    const bay = Math.floor((x - 20) / 96), u = (x - 20 + 96) % 96 - 48, a = Math.abs(u);
    const panel = Math.abs(y), plank = (x + 5) % 14;
    const bark = hash(x, y >> 4) + hash(x, y >> 2) * .32;
    mark(x, y, OAK, plank === 0 ? 0 : plank === 1 ? 3 : 1.1 + bark * 1.47 + wear);
    if (x >= 20) {
      const head = Math.max(0, -y - 97);
      const arch = Math.floor(Math.sqrt((a + 31) ** 2 + head * head)) - 62;
      const small = Math.floor(Math.sqrt((Math.abs(a - 15) + 10) ** 2 + Math.max(0, -y - 89) ** 2)) - 21;
      const dy = Math.abs(y + 119), wheel = Math.round(Math.hypot(u, dy));
      if (arch < 0 && y < 116) {
        mark(x, y, IRON, 1 + wear);
        if (wheel <= 14) {
          // Four lobes of cobalt glass, a gilt lozenge and a leaded rim.
          const petal = Math.hypot(Math.max(a, dy) - 6, Math.min(a, dy));
          if (a + dy <= 4) mark(x, y, BRASS, 5 - (a + dy >> 1) + wear, 119);
          else if (petal < 5) mark(x, y, BLUE, 5 - petal * .6 + wear, 66);
          else mark(x, y, IRON, (wheel === 13 ? 4 : wheel === 14 ? 2 : 0) + wear);
        } else if (small < 0) {
          const s = (u + y + 288) % 16, t = (u - y + 288) % 16;
          const pane = hash(Math.floor((u + y) / 16) + bay, Math.floor((u - y) / 16));
          const p = (bay % 2 === 0) !== (pane < .19) ? WINE : BLUE;
          const shade = Math.abs(y + 29) * .012 + Math.max(0, small + 5) * .25;
          const tint = 2.45 + pane * 2.5 - shade + wear + (s === 1 ? 1 : 0);
          const lead = !s || !t || pane < .055;
          mark(x, y, p, lead ? 0 : tint, lead ? 0 : 48);
        } else if (small < 4) mark(x, y, IRON, [0, 3, 2, 0][small] + wear);
      }
      if (arch >= 0 && arch < profile.length && y < 127)
        mark(x, y, IRON, profile[arch] + wear + (y < -100 && arch === 1 ? 1 : 0), 16);
      if (a >= 42) mark(x, y, IRON, stem[6 - (u < 0 ? 48 + u : u - 48)] + wear, 18);
    }
    // Strap hinges, studs and the heavy, notched centre stile.
    const band = Math.min(panel, Math.abs(y + 169), Math.abs(y - 119));
    if (band < rail.length) mark(x, y, IRON, rail[band] + wear + (y < 0 && band === 7 ? 1 : 0), 17);
    if (x < 25) {
      const edge = [0, 3, 5, 2, 0, 3, 2, 2, 1, 1, 4, 3, 2, 2, 2, 1, 0, 4, 2, 1, 0, 3, 2, 1, 0];
      const gilt = x <= 3 || x === 17;
      mark(x, y, gilt ? BRASS : IRON, edge[x] + wear, gilt ? 105 : 17);
    }
    // Rust collects along seams and runs down from the studs. Sparse
    // diagonal nicks break the long straight edges of the wrought iron.
    const drip = Math.abs((x + 4) % 48 - 24);
    if (band < 10 || x < 23 || a >= 42) {
      const rust = hash(x >> 2, y >> 3) * .48 + hash(x >> 1, y >> 1) * .22 + grain * .3;
      if (rust > .79 - (drip < 4 ? .12 : 0)) mark(x, y, BRASS, 1 + grain * 2, 25);
      if (hash(x + (y >> 1), y >> 3) < .016 && grain > .22)
        mark(x, y, IRON, 2 + grain * 3, 65);
    }
  }
  for (let j = -6; j <= 6; j++) boss(11, j * 36, 4, BRASS);
  for (let i = 20; i <= LEAF_W; i += 48) for (const y of [-169, 0, 119]) {
    boss(i, y, 7, IRON); boss(i, y, 4, BRASS);
  }

  // A split reliquary. Hammered concentric bands, an eight-pointed sun
  // between them, garnets in the cardinal sockets and a sword down the joint.
  for (let y = -91; y <= 91; ++y) for (let x = 0; x < 82; ++x) {
    const a = x + .5, b = Math.abs(y), r = Math.hypot(a, b), d = Math.floor(r);
    const theta = Math.atan2(a, b), grain = hash(x, y);
    const light = (-y - a * .35) / (r + 1);
    const chip = grain < .08 || hash(x >> 1, y >> 1) < .045 ? -1 : grain > .95 ? 1 : 0;
    const point = Math.min(2.9 * a + b * .91, a + 3.4 * b, .825 * (a + b) + Math.abs(a - b) * 1.9);
    const ray = r + Math.abs(Math.sin(theta * 8)) * 20;
    if (point < 75 || ray < 65) {
      const rim = Math.min(point - 75, ray - 65);
      mark(x, y, IRON, rim > -1.5 ? 0 : rim > -3.2 ? 4 + light : 2 + chip);
      if (point < 66) mark(x, y, BRASS, 2.8 + light + chip, 80);
    }
    if (d < 56) {
      const ring = [0, 1, 4, 3, 2, 1, 0, 4, 3, 2, 1, 0, 3, 2, 1, 0];
      if (d >= 40) {
        const j = 55 - d, gold = j >= 7 && j <= 10 || j === 12;
        mark(x, y, gold ? BRASS : IRON, ring[j] + light * (j === 2 || j === 7 ? 1.6 : .75) + chip, gold ? 89 : 26);
      } else {
        const ray = Math.floor(theta * 32 / Math.PI);
        const t = (ray % 2 ? 1.2 : 0) + (hash(ray, 23) * 1.1);
        mark(x, y, WINE, 1 + t + chip + (.8 - d / 42), 42);
        if (r > 33 && r < 35 || r > 20 && r < 32 && Math.abs(Math.sin(theta * 12)) * r < 5)
          mark(x, y, BRASS, 2.2 + light + chip, 130);
      }
      if (x === 0) mark(x, y, IRON, 0);
    }
    // Crossguard, leather grip, pommel and two facets of the blade.
    const guard = Math.abs(y + 13 - Math.floor(a * a / 91));
    const blade = y >= -10 && y <= 31 && a <= (y < 17 ? 4.5 : 4.5 * (31 - y) / 14);
    if (blade) mark(x, y, BRASS, x === 0 ? 5 : x < 3 ? 4 : 6, 250);
    if (y >= -28 && y < -13 && x < 3) mark(x, y, BRASS, y % 3 === 0 ? 5 : 2, 122);
    if (a <= 24 && guard < 3) mark(x, y, BRASS, guard > 1 ? 2 : 5 + light, 200);
  }
  for (let i = 0; i <= 12; i++) {
    const a = i * Math.PI / 12;
    boss(Math.round(51 * Math.sin(a)), Math.round(51 * Math.cos(a)), i % 3 ? 2 : 4, BRASS);
  }
  boss(0, -28, 5, BRASS); boss(21, -9, 3, BRASS); boss(0, -12, 6, BRASS); boss(0, -12, 4, WINE);
  return pixels;
}
