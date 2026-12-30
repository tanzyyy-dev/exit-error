import { test } from "node:test";
import assert from "node:assert/strict";
import { course } from "../src/course.js";
import { Game, shot } from "../src/physics.js";
import { solutions, circuit } from "./inputs.js";
for (const [i, [delay, r]] of solutions.entries()) {
  const stage = course(i + 1);
  test(stage.name + " — unassisted chain and off-target failure", () => {
    const m = stage.machines[0],
      a = Math.atan2(m.x, 2 - m.z);
    for (const valid of [true, false]) {
      const g = new Game(undefined, stage);
      for (let j = 0; j < delay * 20; j++) g.step();
      g.launch(
        valid ? shot(r * Math.sin(a), -r * Math.cos(a)) : shot(-1, -0.2),
      );
      g.launch(shot(0, -1));
      for (let j = 0; j < 3000 && !g.failed && !g.won; j++) g.step();
      assert.equal(g.shots, 1);
      assert.equal(g.won, valid);
      assert.equal(!!g.failed, !valid);
      if (valid) assert.equal(g.index, stage.machines.length);
    }
  });
}
test("nine upgrades retain fine control and survive sustained high energy impacts", () => {
  const g = new Game((e) => assert.notEqual(e, "rescue"));
  for (let i = 0; i < 9; i++) {
    const v = g.aim(1.7, 0);
    g.found.add(i);
    assert.ok(g.aim(1.7, 0).length() > v.length());
    assert.deepEqual(g.aim(0.2, 0), shot(0.2, 0));
  }
  for (let i = 0; i < 9000; i++) {
    if (i % 300 === 0) g.launch(g.aim(1.7, 0));
    g.step();
    assert.ok(
      Math.abs(g.p.x) < 34 &&
        g.joints.every((v) => Number.isFinite(v.length())),
    );
  }
});
test("collect all nine rings in one run and aim home at maximum elasticity", () => {
  const g = new Game((e) => assert.notEqual(e, "rescue"));
  for (const [i, [x, z, n]] of circuit.entries()) {
    g.launch(g.aim(x, z));
    for (let j = 0; j < n; j++) g.step();
    assert.equal(g.level, Math.min(i + 1, 9));
  }
  assert.ok(g.won);
});
test("the same launch can miss downstream when the snowball is out of phase", () => {
  const stage = course(9),
    m = stage.machines[0],
    a = Math.atan2(m.x, 2 - m.z);
  const g = new Game(undefined, stage);
  g.launch(shot(1.58 * Math.sin(a), -1.58 * Math.cos(a)));
  for (let j = 0; j < 2500 && !g.failed && !g.won; j++) g.step();
  assert.ok(g.failed && g.index > 0 && !g.won);
});
import { Replay } from "../src/replay.js";
test("replay wraps without moving the live rig or adding awards", () => {
  let events = 0;
  const g = new Game(() => events++);
  const replay = new Replay(g.stage);
  for (let i = 0; i < 2400; i++) {
    if (i % 250 === 0) g.launch(shot(1, 0));
    g.step();
    replay.capture(g);
  }
  assert.ok(replay.total > replay.capacity);
  const point = g.p.clone(),
    count = events;
  for (const best of [false, true]) {
    replay.start(g, best);
    for (let j = 0; j < 650; j++) replay.sample(1 / 60);
    assert.ok(Number.isFinite(replay.copy.p.length()));
  }
  assert.deepEqual(g.p, point);
  assert.equal(events, count);
});
