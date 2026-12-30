// Hip, shoulder, head, left/right elbows and hands, knees and feet.
// Render-only offsets keep the launch point and trajectory independent of the pose.
const poses = [
  // One hand behind the head, the other on the hip.
  [
    [-0.29, 0.02],
    [0.07, 0.86],
    [0.29, 1.47],
    [-0.66, 0.62],
    [-0.44, 0.12],
    [0.81, 1.18],
    [0.43, 1.53],
    [0.32, -0.37],
    [0.53, -0.95],
    [-0.49, -0.54],
    [-0.75, -0.95],
  ],
  // Crossed legs and a dramatic overhead stretch.
  [
    [0.23, 0],
    [-0.15, 0.85],
    [-0.33, 1.42],
    [-0.78, 1.4],
    [-0.21, 1.92],
    [0.5, 1.51],
    [-0.02, 1.93],
    [0.28, -0.56],
    [-0.22, -0.95],
    [-0.29, -0.45],
    [0.39, -0.95],
  ],
  // Blow a kiss with a heel kicked up.
  [
    [-0.14, 0.02],
    [0.23, 0.89],
    [0.5, 1.44],
    [-0.53, 0.65],
    [-0.35, 0.06],
    [1, 0.96],
    [0.86, 1.31],
    [0.16, -0.51],
    [0.25, -0.95],
    [-0.71, -0.4],
    [-1.25, 0.02],
  ],
  // Side bend with a sweeping arm.
  [
    [0.34, 0],
    [-0.25, 0.74],
    [-0.52, 1.32],
    [-0.99, 0.46],
    [-1.29, 1.02],
    [0.45, 1.41],
    [-0.12, 1.91],
    [0.6, -0.55],
    [0.88, -0.95],
    [-0.19, -0.39],
    [-0.74, -0.95],
  ],
];
export class Idle {
  reset() {
    this.time = 0;
    this.weight = 0;
  }
  constructor() {
    this.reset();
    this.index = -1;
  }
  tick(game, delta, allowed) {
    if (!allowed || !game.rest) {
      this.reset();
      return;
    }
    const growth = game.found.size / 9;
    const wait = game.found.size ? 4.5 - growth * 2 : 6;
    const before = this.time;
    this.time += delta;
    if (before < wait && this.time >= wait) {
      this.index =
        (this.index +
          1 +
          Math.floor(
            Math.random() * (poses.length - (this.index >= 0 ? 1 : 0)),
          )) %
        poses.length;
      this.side = Math.random() < 0.5 ? -1 : 1;
    }
    const t = this.time - wait;
    if (t < 0) return;
    if (t > 2.8) {
      this.reset();
      return;
    }
    const ramp = Math.min(1, t / 0.45, (2.8 - t) / 0.52);
    this.weight = ramp * ramp * (3 - 2 * ramp);
    this.sway = (0.055 + 0.16 * growth) * Math.sin(5 * t);
    this.lift = growth * 0.09 * Math.sin(14 * t) * Math.exp(-1.7 * t);
  }
  apply(joints, game) {
    if (!this.weight) return;
    const shape = poses[this.index],
      root = game.p;
    const [hip, shoulder] = joints;
    // Carry the spring offsets with the posed torso.
    for (let i = game.nodes.length; i < joints.length; i++)
      joints[i].addScaledVector(shoulder, -0.68).addScaledVector(hip, -0.32);
    shape.forEach(([x, y], i) => {
      const joint = joints[i],
        sway = i === 0 ? this.sway : i <= 2 ? -this.sway * 0.38 : 0;
      joint.x += this.weight * (root.x + this.side * (x + sway) - joint.x);
      joint.y += this.weight * (root.y + y - joint.y);
    });
    for (let i = game.nodes.length; i < joints.length; i++) {
      joints[i].addScaledVector(shoulder, 0.68).addScaledVector(hip, 0.32);
      joints[i].y += this.lift * this.weight;
    }
  }
}
