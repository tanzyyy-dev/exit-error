import { Vector3 as V, Quaternion } from "three";

// A two-mass approximation for the elastic pictogram. Inertial loads are
// measured at each attachment, so a torso turn drives the two sides differently.
const axis = new V(),
  target = new V(),
  turn = new Quaternion(),
  relative = new V(),
  velocity = new V(),
  kick = new V(),
  drive = new V();
const up = new V(0, 1, 0);
const clamp = (n, limit) => Math.max(-limit, Math.min(limit, n));

export class Chest {
  constructor(restSpine) {
    this.support = new V(...restSpine).normalize().y;
    this.up = new V();
    this.right = new V();
    this.front = new V();
    this.center = new V();
    this.lastVelocity = new V();
    this.parts = [-1, 1].map((side) => ({
      side,
      p: new V(),
      lag: new V(),
      v: new V(),
      offset: new V(),
      previous: new V(),
      speed: new V(),
    }));
    this.reset();
  }
  reset() {
    this.up.copy(up);
    this.right.set(1, 0, 0);
    this.lastVelocity.setScalar(0);
    this.ready = false;
    for (const b of this.parts) {
      b.v.setScalar(0);
      b.lag.setScalar(0);
      b.speed.setScalar(0);
    }
  }
  frame(hip, shoulder, yaw) {
    this.center.lerpVectors(hip, shoulder, 0.69);
    axis.subVectors(shoulder, hip);
    // Transport the last frame through vertical flips and compressed poses.
    // A cross product alone would swap sides when the spine points at the camera.
    if (axis.lengthSq() > 0.0001) {
      axis.normalize();
      this.right.applyQuaternion(turn.setFromUnitVectors(this.up, axis));
      this.up.copy(axis);
    }
    this.front.crossVectors(this.right, this.up).normalize();
    target.set(Math.sin(yaw), 0, Math.cos(yaw));
    const error = Math.atan2(target.dot(this.right), target.dot(this.front));
    this.right.applyAxisAngle(this.up, clamp(error, 0.12));
    this.front.crossVectors(this.right, this.up).normalize();
    this.right.crossVectors(this.up, this.front).normalize();
  }
  step(game, joints, dt, gravity) {
    const r = game.radius;
    if (!r) {
      this.lastVelocity.copy(game.v);
      return;
    }
    const size = Math.max(0, Math.min(1, (r - 0.12) / 0.235));
    this.frame(joints[0], joints[1], game.yaw);
    kick.subVectors(this.lastVelocity, game.v);
    this.lastVelocity.copy(game.v);
    for (const b of this.parts) {
      const { lag, v, side, offset } = b;
      const arm = relative
        .subVectors(joints[side < 0 ? 3 : 5], joints[1])
        .normalize();
      const lift = Math.max(0, arm.dot(this.up));
      // Skeletal attachment relative to the pelvis. Its finite differences
      // include angular acceleration, even when the pelvis stays still.
      relative
        .subVectors(this.center, game.p)
        .addScaledVector(this.right, side * 0.82 * r)
        .addScaledVector(this.front, 0.17 + 0.28 * r)
        .addScaledVector(this.up, r * (0.1 * lift - 0.08));
      if (!this.ready) b.previous.copy(relative);
      velocity.subVectors(relative, b.previous).multiplyScalar(1 / dt);
      b.previous.copy(relative);
      drive
        .subVectors(b.speed, velocity)
        .clampLength(0, 1.6)
        .multiplyScalar(0.14 + 0.59 * size)
        .addScaledVector(kick, 0.023 + 0.125 * size);
      b.speed.copy(velocity);
      // Local gravity relative to the supported running pose.
      const g = gravity * dt * (0.05 + 0.27 * size);
      v.x += drive.dot(this.right) - g * this.right.y;
      v.y += drive.dot(this.up) + g * (this.support - this.up.y);
      v.z += drive.dot(this.front) - g * this.front.y;

      const travel = r * (0.12 + 0.45 * size);
      const stretch = lag.length() / travel;
      const taut = Math.max(0, stretch - 0.63);
      const omega = (26 - 11 * size) * (1 + side * 0.025);
      const spring = omega * omega * (1 + 3 * taut * taut) * dt;
      const decay = dt * 2 * omega * (0.75 - 0.48 * size + 0.55 * taut);
      v.x = (v.x - 1.75 * spring * lag.x) * Math.exp(-1.45 * decay);
      v.y = (v.y - spring * lag.y) * Math.exp(-decay);
      v.z = (v.z - 2.1 * spring * lag.z) * Math.exp(-1.6 * decay);
      lag.addScaledVector(v, dt);
      if (lag.lengthSq() > travel * travel) {
        lag.setLength(travel);
        v.addScaledVector(lag, -Math.max(0, v.dot(lag)) / (travel * travel));
      }
      // Bound lateral displacement and depth independently. The surface
      // always overlaps the torso, and neither centre crosses the midline.
      offset.set(
        side * 0.82 * r + 0.15 * r * Math.tanh(lag.x / (0.23 * r)),
        r * (0.1 * lift - 0.08) + 0.39 * r * Math.tanh(lag.y / (0.44 * r)),
        0.17 + 0.28 * r + 0.14 * r * Math.tanh(lag.z / (0.25 * r)),
      );
      b.p
        .copy(this.center)
        .addScaledVector(this.right, offset.x)
        .addScaledVector(this.up, offset.y)
        .addScaledVector(this.front, offset.z);
    }
    this.ready = true;
  }
  // Aiming stretches only the displayed joints. Rotate around the new
  // attachment without feeding that artificial velocity into the springs.
  project(joints, start, rotation) {
    const hip = joints[0],
      shoulder = joints[1];
    axis.subVectors(shoulder, hip);
    if (axis.lengthSq() < 0.0001) axis.copy(this.up);
    turn.setFromUnitVectors(this.up, axis.normalize());
    rotation?.copy(turn);
    target.lerpVectors(hip, shoulder, 0.69);
    this.parts.forEach((b, i) =>
      joints[start + i]
        .subVectors(b.p, this.center)
        .applyQuaternion(turn)
        .add(target),
    );
  }
}
