import test from "node:test";
import assert from "node:assert/strict";
import { Vector3 } from "three";
import { Game, dt, shot, tension } from "../src/physics.js";
import { Idle } from "../src/idle.js";

function grown(count) {
  const g = new Game();
  for (let i = 0; i < count; i++) g.found.add(i);
  g.reset();
  return g;
}

test("both attachments follow the posed ribcage through every blend and mirror", () => {
  const peaks = new Map();
  for (const count of [1, 5, 9])
    for (const side of [-1, 1])
      for (let index = 0; index < 4; index++) {
        const g = grown(count),
          idle = new Idle();
        Object.assign(idle, { index, side, time: 4.5 - (count * 2) / 9 });
        let peak = 0;
        for (let frame = 0; frame < 480; frame++) {
          idle.tick(g, dt, true);
          g.step(idle);
          const [hip, shoulder] = g.joints;
          const spine = shoulder.clone().sub(hip).normalize();
          const right = spine
            .clone()
            .cross(new Vector3(0, 0, 1))
            .normalize();
          const anchor = hip.clone().lerp(shoulder, 0.69);
          for (const b of g.bust) {
            const rel = b.p.clone().sub(anchor);
            assert.ok(rel.dot(right) * b.side > g.radius * 0.65);
            assert.ok(Math.abs(rel.dot(spine)) < 0.49 * g.radius);
            assert.ok(rel.z > 0 && rel.length() < 0.262 + g.radius);
            peak = Math.max(peak, b.lag.length());
          }
        }
        const key = side + "/" + index;
        assert.ok(peak > (peaks.get(key) ?? 0));
        peaks.set(key, peak);
        assert.ok(g.bust.every((b) => b.v.length() < 0.01));
      }
});

test("twists and extreme pulls keep both sides finite and attached", () => {
  const g = grown(9);
  const drawn = [...g.nodes, ...g.bust].map((b) => b.p.clone());
  g.nodes[1].p.copy(g.p).y += 1;
  g.stepBust();
  for (let i = 1; i <= 240; i++) {
    const a = (i * Math.PI) / 120;
    g.nodes[1].p.copy(g.p).add(new Vector3(0, Math.cos(a), Math.sin(a)));
    const old = g.chest.right.clone();
    g.stepBust();
    assert.ok(old.dot(g.chest.right) > 0.95);
    const aim = shot(1.7 * Math.sin(a), 1.7 * Math.cos(a));
    for (const j of [0, 1]) tension(drawn[j].copy(g.joints[j]), j, aim);
    g.chest.project(drawn, g.nodes.length);
    const anchor = drawn[0].clone().lerp(drawn[1], 0.69);
    for (const p of drawn.slice(-2))
      assert.ok(p.distanceTo(anchor) < 0.262 + g.radius);
  }
});
