import { Vector3 as V } from "three";
import { courseStep, miss } from "./course.js";
import { world } from "./world.js";
export const dt = 1 / 120,
  gravity = 24;
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const axis = new V(0, 0, 1),
  up = new V(0, 1, 0),
  tmp = new V(),
  n = new V();
export const levels =
  "通常運転 弾性向上 加速開始 ゴム人間 高反発 暴走予備軍 超弾性 制御困難 物理法則崩壊 完全なる非常事態".split(
    " ",
  );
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
  const length = Math.hypot(dx, dz);
  const power = Math.min(1, length) + clamp((length - 1.16) * 1.6, 0, 0.85);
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
export function surface(p, blocks = world.blocks) {
  let h = 0;
  for (const b of blocks)
    if (Math.abs(p.x - b.x) <= b.w / 2 && Math.abs(p.z - b.z) <= b.d / 2)
      h = Math.max(h, b.top);
  return h;
}

export class Game {
  constructor(event = () => {}, stage = world) {
    this.stage = stage;
    this.target = new V(...stage.goal);
    this.event = event;
    this.time = 0;
    this.shots = 0;
    this.found = new Set();
    this.won = false;
    this.nodes = pose.map(() => ({ p: new V(), v: new V() }));
    this.p = this.nodes[0].p;
    this.v = this.nodes[0].v;
    this.index = 0;
    this.hits = [];
    this.forces = [];
    this.joints = pose.map(() => new V());
    this.reset();
  }
  reset(x = 0, y = 3.1, z = 2) {
    this.wave = 0;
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
    this.relay = 0;
    this.pin = null;
    this.rest = true;
    this.sync();
  }
  launch(v) {
    if (this.won || this.failed || (this.stage.id && this.shots)) return;
    this.fired = this.time;
    this.relay = 0;
    this.pin = null;
    this.cool = 0.22;
    this.shots++;
    this.rest = false;
    this.wave = 0;
    this.v.copy(v);
    this.spin = -(v.x * 0.32 + Math.sign(v.z || 1) * -3.4);
    this.twist = v.z * 0.27;
    if (v.length() > 24) {
      this.spin *= 2.1;
      this.twist *= 1.65;
    }
    for (let i = 1; i < this.nodes.length; i++) {
      const node = this.nodes[i];
      tension(node.p, i, v);
      node.v.copy(v).multiplyScalar(i === 1 ? 0.84 : 0.35);
    }
    this.event("shot");
  }
  // The painted rail and the air above it share one inward normal. Resolve
  // both axes at corners even if the second impact sound is on cooldown.
  perimeter(b) {
    const side = b.w < b.d;
    const axis = side ? "x" : "z";
    const inward = side ? -Math.sign(b.x) : -Math.sign(b.z + 26);
    const edge = b[axis] + inward * ((side ? b.w : b.d) / 2 + 1.1);
    if ((this.p[axis] - edge) * inward >= 0) return;
    this.p[axis] = edge;
    const speed = -this.v[axis] * inward;
    if (speed <= 0) return;
    this.v[axis] =
      inward *
      Math.max(27 + this.level * 3.6, speed * (1 + this.level * 0.045));
    this.v.y = Math.max(this.v.y, this.p.y < 9 ? 14 : 6);
    this.rest = false;
    this.hit("bounce", speed + 12);
  }
  contact(i, b) {
    if (i === 0 && b.type === "wall") return this.perimeter(b);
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
    v.addScaledVector(
      n,
      speed * (spring ? 1.32 : speed > 4 ? 1.39 + this.level * 0.056 : 1),
    );
    if (i) {
      if (speed > 6) this.v.addScaledVector(n, Math.min(speed * 0.045, 1));
      return;
    }
    if (spring && this.impact <= 0) {
      v.addScaledVector(
        n,
        Math.max(
          0,
          (b.type === "pad" ? 28 + this.level * 1.5 : 27 + this.level * 3) -
            v.dot(n),
        ),
      );
      v.y = Math.max(14, v.y);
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
    this.wave = 0;
    this.impact = 0.13;
    this.spin =
      (this.spin > 0 ? -1 : 1) *
      Math.min(19, s * 0.86) *
      (1 + this.level * 0.1);
    if (kind !== "hit") this.twist = this.spin * -0.68;
    this.event(kind, s);
  }
  // Reflect around the actual contact normal, including glancing hits.
  deflect(ball) {
    const n = tmp.copy(this.p).sub(ball);
    const distance = n.length();
    if (distance >= ball.r + 1.1) return;
    if (distance < 1e-6) n.set(0, 0, 1);
    else n.divideScalar(distance);
    this.p.addScaledVector(n, ball.r + 1.1 - distance);
    const speed = -this.v.dot(n);
    if (speed <= 0) return;
    this.v.addScaledVector(n, speed + Math.max(18, speed * 0.96));
    this.hit("deflect", speed + 15);
  }
  // A clean crossing triggers a launch impulse. Free flight, including gravity
  // and all normal collision checks, continues between the two gates.
  boost(to, ticks) {
    const t = ticks * dt;
    this.v.fromArray(to).sub(this.p).divideScalar(t);
    this.v.y += (gravity * (t + dt)) / 2;
    this.spin = -18;
    this.twist = 13;
    this.rest = false;
    this.event("boost");
  }
  get level() {
    return this.found.size;
  }
  // Keep delicate adjustments possible even after the ninth ring.
  aim(x, z) {
    const v = shot(x, z),
      power = clamp((Math.hypot(v.x, v.z) - 6) / 15, 0, 1);
    const gain = power * this.level;
    v.x *= 1 + gain * 0.115;
    v.z *= 1 + gain * 0.115;
    v.y *= 1 + gain * 0.027;
    return v;
  }
  sync(idle) {
    this.nodes.forEach(({ p }, i) => this.joints[i].copy(p));
    if (this.rest) idle?.apply(this.joints, this);
  }
  // After the last launch there is no steering. Only stretch time when
  // the simulated arc crosses the goal before touching the landing deck.
  get approaching() {
    if (
      !this.stage.id ||
      this.hold ||
      this.index !== this.stage.machines.length ||
      this.failed ||
      this.won
    )
      return false;
    const t = (this.target.z + 1.89 - this.p.z) / this.v.z;
    if (t < 0 || t > 0.26) return false;
    const y = this.p.y + this.v.y * t - (gravity * t * (t + dt)) / 2;
    return (
      Math.abs(this.p.x + t * this.v.x - this.target.x) < 2.95 &&
      y > this.target.y - 1.1 &&
      y < this.target.y + 2.85 &&
      this.p.y > this.target.y - 1.1
    );
  }
  step(idle) {
    const { blocks, rotors, hooks, rings } = this.stage,
      target = this.target;
    const previousZ = this.p.z;
    if (this.won || this.failed) return;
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
      p.z < (this.stage.id ? target.z - 4 : -69)
    ) {
      if (this.stage.id) return miss(this, "コースアウト！");
      this.reset();
      this.event("rescue");
      return;
    }
    if (this.pin && !this.stage.id) {
      const { point, index } = this.pin;
      const delta = tmp.copy(point).sub(p),
        stretch = delta.length();
      this.pin.age += dt;
      v.addScaledVector(delta, dt * 12).multiplyScalar(0.994);
      if (stretch > 7.2 || this.pin.age > 0.58) {
        v.copy(delta).setLength(19 + stretch * 3.4 + this.level * 3);
        v.y = Math.max(17, v.y + 13);
        this.relay = 0;
        this.pin = null;
        this.cool = 0.8;
        this.hit("snap", 22);
      } else nodes[index].p.copy(point);
    }
    if (!this.rest && !this.hold) {
      v.y -= gravity * dt;
      v.clampLength(0, this.stage.id ? 84 : 47 + this.level * 3);
      v.y = Math.min(v.y, Math.sqrt(48 * Math.max(0, 57 - p.y)));
      p.addScaledVector(v, dt);
      if (this.stage.bumper) this.deflect(this.stage.bumper);
      for (const b of blocks) this.contact(0, b);
    }
    if (this.stage.id) {
      courseStep(this, previousZ);
      if (this.failed) return;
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
          .setLength(31 + this.level * 3)
          .setY(17);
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
    const flutter = this.rest
      ? 0
      : Math.min(1, v.length() / 18 + Math.abs(this.spin) * 0.025) *
        (1 + this.level * 0.115);
    this.wave += dt * (15 + this.level * 1.4 + Math.min(20, v.length() * 0.52));
    for (let i = 1; i < nodes.length; i++) {
      const node = nodes[i];
      if (this.pin?.index === i) {
        node.v.setScalar(0);
        continue;
      }
      tmp
        .fromArray(pose[i])
        .multiplyScalar(
          1 +
            (this.time - this.pulse > 0 && this.time - this.pulse < 0.48
              ? 0.28 * Math.sin((this.time - this.pulse) * 17 - i * 0.57)
              : 0) +
            flutter * (0.47 + 0.63 * Math.sin(this.wave - i * 0.57)),
        )
        .applyAxisAngle(
          axis,
          this.angle + flutter * 0.82 * Math.sin(this.wave * 0.8 + i),
        )
        .applyAxisAngle(up, this.yaw)
        .add(p)
        .sub(node.p);
      node.v
        .addScaledVector(tmp, dt * (this.rest ? 300 : i <= 2 ? 145 : 48))
        .lerp(v, this.rest ? 0.2 : 0.055 - this.level * 0.002);
      node.v.y -= dt * (this.rest ? 0 : 9);
      node.p.addScaledVector(node.v.clampLength(0, 48), dt);
    }
    // Soft distance constraints. The pinned limb may extend until the tether releases.
    for (let k = 0; k < 3; k++)
      edges.forEach(([a, b], j) => {
        const d = tmp.copy(nodes[b].p).sub(nodes[a].p),
          len = d.length() || 1;
        d.multiplyScalar(
          ((len -
            lengths[j] *
              (1 +
                flutter *
                  (0.68 -
                    Math.max(0, this.impact) * this.level * 0.5 +
                    1.05 * Math.sin(this.wave - j * 0.83)))) /
            len) *
            (this.rest ? 0.8 : v.lengthSq() > 550 ? 0.135 : 0.32),
        );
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
    if (rings.length)
      for (const i of [0, 6]) {
        const [x, y, z] = rings[i];
        if (previousZ > z && p.z <= z && Math.hypot(p.x - x, p.y - y) < 0.67) {
          if (i === 0 && v.z < -14) {
            this.relay = 1;
            this.boost(rings[6], 106);
          } else if (i === 6 && this.relay === 1) {
            this.relay = 2;
            this.boost(this.stage.goal, 187);
          }
        }
      }
    rings.forEach((r, i) => {
      if (!this.found.has(i) && tmp.fromArray(r).distanceTo(p) < 2.65) {
        this.found.add(i);
        this.pulse = this.time;
        this.event("ring");
      }
    });
    this.sync(idle);
    if (
      (!this.stage.id || this.index === this.stage.machines.length) &&
      Math.abs(p.x - target.x) < 3.4 &&
      Math.abs(p.z - target.z) < 1.9 &&
      Math.abs(p.y - target.y) < 3.3
    ) {
      this.won = true;
      this.event("win");
    }
  }
}
