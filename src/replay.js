import { Game } from "./physics.js";
// 30 Hz, 11 joints + velocity, clock, pickup mask and event cursor.
// A challenge ends within 24 seconds; free play keeps a rolling eight seconds.
const stride = 40;
export class Replay {
  constructor(stage) {
    this.capacity = stage.id ? 730 : 240;
    this.data = new Float32Array(this.capacity * stride);
    this.total = 0;
    this.tick = 0;
    this.best = 0;
  }
  capture(g) {
    if (!g.shots || g.rest || g.failed) return;
    if (this.tick++ % 4 && !g.won) return;
    const i = (this.total++ % this.capacity) * stride,
      d = this.data;
    g.joints.forEach((p, j) => p.toArray(d, i + 3 * j));
    g.v.toArray(d, i + 33);
    d[i + 36] = g.time;
    d[i + 37] = g.index;
    d[i + 38] = g.chain || 0;
    d[i + 39] = 0;
    for (const n of g.found) d[i + 39] += 1 << n;
    if (g.stage.id) return;
    const stretch = Math.max(...g.joints.map((v) => v.distanceTo(g.p)));
    const score = Math.floor(
      Math.max(stretch * 11, Math.abs(g.spin) * 2, g.force || 0) +
        (g.chain || 0) * 2,
    );
    g.force = 0;
    // Keep two seconds on each side of the strongest trick, even after the
    // rolling buffer has wrapped. Reuse one bounded clip allocation.
    if (score > this.best) {
      this.best = score;
      this.clip ??= new Float32Array(120 * stride);
      this.size = Math.min(60, this.total);
      for (let n = 0; n < this.size; n++) {
        const j = ((this.total - this.size + n) % this.capacity) * stride;
        this.clip.set(d.subarray(j, j + stride), n * stride);
      }
    } else if (this.size < 120)
      this.clip.set(d.subarray(i, i + stride), this.size++ * stride);
  }
  start(g, highlight = false) {
    this.copy = new Game(undefined, g.stage);
    Object.assign(this.copy, {
      shots: g.shots,
      replay: true,
      hits: g.hits,
      forces: g.forces,
      result: g.result,
      rest: false,
    });
    this.highlight = highlight;
    if (highlight) this.copy.result = null;
    this.cursor = highlight ? 0 : Math.max(0, this.total - this.capacity);
  }
  sample(dt) {
    const g = this.copy,
      d = this.highlight ? this.clip : this.data,
      total = this.highlight ? this.size : this.total;
    this.cursor += dt * (this.highlight ? 20 : 25);
    const i =
      (Math.min(total - 1, Math.floor(this.cursor)) % this.capacity) * stride;
    g.joints.forEach((p, j) => p.fromArray(d, i + 3 * j));
    g.p.copy(g.joints[0]);
    g.v.fromArray(d, i + 33);
    g.time = d[i + 36];
    g.index = d[i + 37];
    g.chain = d[i + 38];
    g.found.clear();
    for (let n = 0; n < 9; n++) if (d[i + 39] & (1 << n)) g.found.add(n);
    return Math.max(0, (this.cursor - total) / 25);
  }
}
