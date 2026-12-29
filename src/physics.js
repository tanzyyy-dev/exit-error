import { Vector3 as V } from "three";
import { blocks, hooks, rotors, rings, goal } from "./world.js";
export const dt = 1 / 120,
  gravity = 24;
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const axis = new V(0, 0, 1),
  up = new V(0, 1, 0),
  tmp = new V(),
  n = new V();
export const pose = [
  [0, 0, 0],
  [0.32, 0.88, 0],
  [0.55, 1.49, 0],
  [-0.35, 0.91, 0.08],
  [-0.75, 0.38, 0.1],
  [0.81, 0.48, -0.1],
  [1.19, 0.88, -0.1],
  [0.72, -0.21, 0.06],
  [0.58, -0.96, 0.1],
  [-0.51, -0.75, -0.08],
  [-1.22, -0.52, -0.08],
];
export const edges = [
  [0, 1],
  [1, 2],
  [1, 3],
  [3, 4],
  [1, 5],
  [5, 6],
  [0, 7],
  [7, 8],
  [0, 9],
  [9, 10],
];
const lengths = edges.map(([i, j]) =>
  new V(...pose[i]).distanceTo(new V(...pose[j])),
);
export function shot(dx, dz) {
  const power = Math.min(1, Math.hypot(dx, dz));
  return new V(dx, 0, dz).setLength(16 * power).setY(4 + 12 * power);
}
// Share elastic displacement between aiming and the first frame of flight.
export function tension(point, i, aim) {
  if (!aim) return point;
  const weight =
    i >= 7 ? (i % 2 ? 0.35 : 0) : i === 0 ? 0.68 : i === 2 ? 1.17 : 1;
  point.x -= aim.x * 0.18 * weight;
  point.z -= aim.z * 0.18 * weight;
  point.y -= ((0.15 * aim.length()) / 22) * weight;
  return point;
}
export function surface(p) {
  let h = 0;
  for (const b of blocks)
    if (Math.abs(p.x - b.x) <= b.w / 2 && Math.abs(p.z - b.z) <= b.d / 2)
      h = Math.max(h, b.top);
  return h;
}
const target = new V(...goal);
export class Game {
  constructor(event = () => {}) {
    this.event = event;
    this.time = 0;
    this.shots = 0;
    this.found = new Set();
    this.won = false;
    this.nodes = pose.map(() => ({ p: new V(), v: new V() }));
    this.p = this.nodes[0].p;
    this.v = this.nodes[0].v;
    this.reset();
  }
  reset(x = 0, y = 3.1, z = 2) {
    this.p.set(x, y, z);
    this.nodes.forEach(({ p, v }, i) => {
      if (i) p.copy(this.p).add(tmp.fromArray(pose[i]));
      v.setScalar(0);
    });
    this.spin =
      this.angle =
      this.yaw =
      this.twist =
      this.cool =
      this.impact =
        0;
    this.pin = null;
    this.rest = true;
  }
  launch(v) {
    if (this.won) return;
    this.pin = null;
    this.cool = 0.22;
    this.shots++;
    this.rest = false;
    this.v.copy(v);
    this.spin = -(v.x * 0.32 + Math.sign(v.z || 1) * -3.4);
    this.twist = v.z * 0.27;
    for (let i = 1; i < this.nodes.length; i++) {
      const node = this.nodes[i];
      tension(node.p, i, v);
      node.v.copy(v).multiplyScalar(i === 1 ? 0.84 : 0.35);
    }
    this.event("shot");
  }
  contact(i, b) {
    const { p, v } = this.nodes[i],
      r = i === 0 ? 1.1 : i === 2 ? 0.34 : 0.14;
    const x = p.x - b.x,
      z = p.z - b.z,
      w = b.w / 2,
      d = b.d / 2;
    if (Math.abs(x) >= w + r || Math.abs(z) >= d + r || p.y >= b.top + r)
      return;
    n.set(x - clamp(x, -w, w), Math.max(0, p.y - b.top), z - clamp(z, -d, d));
    let l = n.length();
    if (l < 0.00001) {
      l = p.y - b.top;
      n.set(0, 1, 0);
      if (Math.abs(x) - w > l) {
        l = Math.abs(x) - w;
        n.set(Math.sign(x) || 1, 0, 0);
      }
      if (Math.abs(z) - d > l) {
        l = Math.abs(z) - d;
        n.set(0, 0, Math.sign(z) || 1);
      }
    } else n.divideScalar(l);
    p.addScaledVector(n, r - l);
    const speed = -v.dot(n);
    if (speed <= 0) return;
    const spring = b.type === "bounce" || b.type === "pad";
    v.addScaledVector(n, speed * (spring ? 1.32 : speed > 4 ? 1.39 : 1));
    if (i) {
      if (speed > 6) this.v.addScaledVector(n, Math.min(speed * 0.045, 1));
      return;
    }
    if (spring && this.impact <= 0) {
      v.addScaledVector(
        n,
        Math.max(0, (b.type === "pad" ? 22 : 16) - v.dot(n)),
      );
      v.y = Math.max(10, v.y);
      this.hit("bounce", speed + 10);
    } else if (n.y > 0.7) {
      v.x *= 0.963;
      v.z *= 0.963;
      if (speed > 5) this.hit("hit", speed);
      if (v.length() < 0.9 && !this.pin) {
        v.setScalar(0);
        this.rest = true;
      }
    } else if (speed > 4) this.hit("hit", speed);
  }
  hit(kind, s) {
    if (this.impact > 0 && kind !== "snap") return;
    this.rest = false;
    this.impact = 0.13;
    this.spin = (this.spin > 0 ? -1 : 1) * Math.min(10, s * 0.54);
    this.event(kind, s);
  }
  step() {
    if (this.won) return;
    this.time += dt;
    this.cool -= dt;
    this.impact -= dt;
    const { p, v, nodes } = this;
    if (
      nodes.some(
        (node) => !Number.isFinite(node.p.lengthSq() + node.v.lengthSq()),
      ) ||
      p.y < -6 ||
      p.y > 60 ||
      Math.abs(p.x) > 35 ||
      p.z > 17 ||
      p.z < -69
    ) {
      this.reset();
      this.event("rescue");
      return;
    }
    if (this.pin) {
      const { point, index } = this.pin;
      const delta = tmp.copy(point).sub(p),
        stretch = delta.length();
      this.pin.age += dt;
      v.addScaledVector(delta, dt * 19).multiplyScalar(0.994);
      if (stretch > 5.6 || this.pin.age > 0.52) {
        v.copy(delta).setLength(12 + stretch * 1.8);
        v.y = Math.max(12, v.y + 9);
        this.pin = null;
        this.cool = 0.8;
        this.hit("snap", 22);
      } else nodes[index].p.copy(point);
    }
    if (!this.rest) {
      v.y -= gravity * dt;
      v.clampLength(0, 34);
      p.addScaledVector(v, dt);
      for (const b of blocks) this.contact(0, b);
      for (const [key, min, max] of [
        ["x", -33, 33],
        ["z", -67, 15],
      ])
        if (p[key] < min || p[key] > max) {
          p[key] = clamp(p[key], min, max);
          v[key] *= -0.74;
          this.hit("hit", 12);
        }
    }
    for (const [x, y, z] of rotors) {
      if (Math.abs(p.y - y) > 1.6 || Math.hypot(p.x - x, p.z - z) > 6) continue;
      const a = this.time * 2,
        c = Math.cos(a),
        s = Math.sin(a);
      const t = clamp((p.x - x) * c - (p.z - z) * s, -4.6, 4.6);
      n.set(p.x - x - t * c, 0, p.z - z + t * s);
      if (n.length() < 1.48 && this.impact <= 0) {
        v.set(-s * t, 0, -c * t)
          .setLength(19)
          .setY(13);
        this.hit("bounce", 23);
      }
    }
    if (this.rest) {
      this.angle *= 0.88;
      this.yaw *= 0.88;
      this.spin = this.twist = 0;
    } else {
      this.angle += dt * this.spin;
      this.yaw += dt * this.twist;
      this.angle = Math.atan2(Math.sin(this.angle), Math.cos(this.angle));
      this.yaw = Math.atan2(Math.sin(this.yaw), Math.cos(this.yaw));
    }
    for (let i = 1; i < nodes.length; i++) {
      const node = nodes[i];
      if (this.pin?.index === i) {
        node.v.setScalar(0);
        continue;
      }
      tmp
        .fromArray(pose[i])
        .applyAxisAngle(axis, this.angle)
        .applyAxisAngle(up, this.yaw)
        .add(p)
        .sub(node.p);
      node.v
        .addScaledVector(tmp, dt * (this.rest ? 300 : i <= 2 ? 145 : 48))
        .lerp(v, this.rest ? 0.2 : 0.055);
      node.v.y -= dt * (this.rest ? 0 : 9);
      node.p.addScaledVector(node.v.clampLength(0, 48), dt);
    }
    // Soft distance constraints. The pinned limb may extend until the tether releases.
    for (let k = 0; k < 3; k++)
      edges.forEach(([a, b], j) => {
        const d = tmp.copy(nodes[b].p).sub(nodes[a].p),
          len = d.length() || 1;
        d.multiplyScalar(((len - lengths[j]) / len) * (this.rest ? 0.8 : 0.34));
        if (a && a !== this.pin?.index) nodes[a].p.addScaledVector(d, 0.48);
        if (b !== this.pin?.index)
          nodes[b].p.addScaledVector(d, a ? -0.52 : -1);
      });
    for (let i = 1; i < nodes.length; i++) {
      if (this.pin?.index === i) continue;
      for (const b of blocks) this.contact(i, b);
      if (
        !this.rest &&
        !this.pin &&
        this.cool <= 0 &&
        [4, 6, 8, 10].includes(i)
      ) {
        for (const h of hooks)
          if (tmp.fromArray(h).distanceTo(nodes[i].p) < 1.42) {
            this.pin = { index: i, point: new V(...h), age: 0 };
            this.event("hook");
            break;
          }
      }
    }
    rings.forEach((r, i) => {
      if (!this.found.has(i) && tmp.fromArray(r).distanceTo(p) < 2.65) {
        this.found.add(i);
        this.event("ring");
      }
    });
    if (
      Math.abs(p.x - target.x) < 3.4 &&
      Math.abs(p.z - target.z) < 1.9 &&
      Math.abs(p.y - target.y) < 3.3
    ) {
      this.won = true;
      this.event("win");
    }
  }
}
