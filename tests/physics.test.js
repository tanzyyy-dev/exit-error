import { test } from "node:test";
import assert from "node:assert/strict";
import { Game, shot, edges } from "../src/physics.js";
const advance = (g, n) => {
  for (let i = 0; i < n; i++) g.step();
};
test("straight shot passes a ring, collides and gets swept away", () => {
  const log = [],
    g = new Game((e) => log.push(e));
  g.launch(shot(0, -1));
  advance(g, 480);
  assert.deepEqual(log.slice(0, 4), ["shot", "ring", "hit", "bounce"]);
  assert.equal(g.found.size, 1);
  assert.ok(g.p.x < -5);
});
test("hook stretches a limb then releases with upward impulse", () => {
  let stretch = 0,
    speed = 0;
  const g = new Game((e) => {
    if (e === "snap") speed = g.v.y;
  });
  g.launch(shot(0.34, -0.68));
  for (let i = 0; i < 400; i++) {
    g.step();
    if (g.pin)
      for (const [a, b] of edges)
        stretch = Math.max(stretch, g.nodes[a].p.distanceTo(g.nodes[b].p));
  }
  assert.ok(stretch > 1.5);
  assert.ok(speed >= 12);
});
test("three controlled throws restore the sign, win locks input", () => {
  const g = new Game();
  for (let i = 0; i < 3; i++) {
    g.launch(shot(0.17, -1));
    advance(g, i === 2 ? 240 : 120);
  }
  assert.equal(g.won, true);
  g.launch(shot(0, 1));
  assert.equal(g.shots, 3);
});
test("recovery and repeated extreme inputs", () => {
  const g = new Game();
  g.p.y = NaN;
  g.step();
  assert.equal(g.p.y, 3.1);
  for (let i = 0; i < 200; i++) {
    if (g.won) break;
    g.launch(shot(Math.cos(i * 2.4), Math.sin(i * 2.4)));
    advance(g, 203);
    for (const { p, v } of g.nodes)
      assert.ok(Number.isFinite(p.length() + v.length()) && p.length() < 110);
  }
});
test("a launch pad adds vertical energy and reset preserves the shot counter", () => {
  const g = new Game();
  g.reset(-4, 3, -10);
  g.launch(shot(0, 0));
  let peak = 0;
  for (let i = 0; i < 180; i++) {
    g.step();
    peak = Math.max(peak, g.v.y);
  }
  assert.ok(peak > 20);
  g.reset();
  assert.equal(g.shots, 1);
  assert.equal(g.rest, true);
  assert.equal(g.pin, null);
});

import { generate } from "../src/world.js";
test("generated stages are repeatable and both gold impulses lead to an ace", () => {
  assert.deepEqual(generate(7525), generate(7525));
  assert.notDeepEqual(generate(7525), generate(7526));
  for (let i = 0; i < 64; i++) {
    const stage = generate(i * 1537);
    const events = [],
      g = new Game((kind) => events.push(kind), stage);
    advance(g, i * 2);
    g.launch(shot(stage.rings[0][0] / 14, -1));
    advance(g, 500);
    assert.ok(g.won, "stage " + i * 1537);
    assert.equal(g.shots, 1);
    assert.deepEqual(events, ["shot", "ring", "boost", "ring", "boost", "win"]);
  }
});
test("overdrive reaches beyond the usual landing area and can be redirected", () => {
  const g = new Game();
  g.launch(shot(0, -1.8));
  advance(g, 120);
  assert.ok(g.p.z < -26 && g.p.y > 13);
  g.launch(shot(1, 0));
  advance(g, 30);
  assert.ok(g.p.x > 3 && g.shots === 2);
});
