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

test("new goals sit on their own roof and high straight shots are deflected", () => {
  const seen = new Set();
  for (let id = 1; id <= 40; id++) {
    const stage = generate(id);
    const [x, y, z] = stage.goal,
      roof = stage.blocks.find((b) => b.type === "exit");
    assert.deepEqual([roof.x, roof.top + 2.5, roof.z], [x, y, z]);
    seen.add(stage.goal.join(","));
    const events = [],
      g = new Game((e) => events.push(e), stage);
    const angle = Math.atan2(x, 2 - z);
    g.launch(shot(1.8 * Math.sin(angle), -1.8 * Math.cos(angle)));
    advance(g, 155);
    assert.ok(events.includes("deflect"));
    assert.ok(!g.won);
  }
  assert.ok(seen.size >= 35);
});

test("the introductory direct shot remains possible and later roofs allow a detour without gold rings", () => {
  const intro = new Game();
  intro.launch(shot(0.3, -1.75));
  advance(intro, 360);
  assert.equal(intro.won, true);
  for (const id of [1, 42, 1259, 65000]) {
    const stage = generate(id),
      events = [];
    const g = new Game((e) => events.push(e), stage);
    for (let i = 0; i < 3; i++) {
      const angle =
        Math.atan2(stage.goal[0] - g.p.x, g.p.z - stage.goal[2]) -
        (i === 0 ? 0.3 : 0);
      g.launch(shot(Math.sin(angle), -Math.cos(angle)));
      advance(g, i === 2 ? 240 : 140);
    }
    assert.equal(g.won, true);
    assert.equal(g.shots, 3);
    assert.ok(!events.includes("boost"));
  }
});
test("all four green perimeter rails rebound at street level and above the rim", () => {
  for (const y of [1.2, 13])
    for (const [x, z, dx, dz] of [
      [32, -10, 1, 0],
      [-32, -10, -1, 0],
      [18, 14, 0, 1],
      [4, -66, 0, -1],
    ]) {
      const events = [],
        g = new Game((e) => events.push(e));
      g.reset(x, y, z);
      g.launch(shot(dx, dz));
      advance(g, 6);
      assert.ok(g.v.x * dx + g.v.z * dz < -25);
      assert.ok(g.v.y > 0);
      assert.ok(events.includes("bounce"));
    }
});
test("a corner reflects both horizontal components", () => {
  const g = new Game();
  g.reset(32, 6, 14);
  g.launch(shot(1, 1));
  advance(g, 8);
  assert.ok(g.v.x < -25 && g.v.z < -25);
});

import { judge } from "../src/result.js";
test("ring pickups grow the paired springs and the stamp freezes the final proportions", () => {
  const game = new Game();
  assert.equal(judge(game).beauty, 100);
  assert.equal(game.radius, 0);
  game.launch(shot(-2 / 14, -1));
  advance(game, 125);
  const first = game.radius;
  assert.ok(
    first > 0.1 &&
      first < 0.13 &&
      game.bust[0].p.distanceTo(game.bust[1].p) > 0.1,
  );
  advance(game, 128);
  assert.ok(game.radius > first);
  const before = game.bust[0].p.clone().sub(game.p);
  advance(game, 12);
  assert.ok(before.distanceTo(game.bust[0].p.clone().sub(game.p)) > 0.1);
  advance(game, 240);
  const stamp = judge(game);
  assert.equal(game.won, true);
  assert.equal(stamp.points.length, 13);
  for (const [i, { x, y, r }] of stamp.points.entries()) {
    assert.ok(Math.abs(x) + r < 1.64 && Math.abs(y) + r < 1.925);
    // Camera rotation, translation and scaling preserve all pair distances.
    const body = [...game.nodes, ...game.bust];
    for (let j = 0; j < i; j++) {
      const a = stamp.points[i],
        b = stamp.points[j];
      const length = Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
      assert.ok(
        Math.abs(length - body[i].p.distanceTo(body[j].p) * stamp.scale) < 1e-8,
      );
    }
  }
  assert.ok(stamp.art > 0 && stamp.art <= 100 && stamp.beauty < 100);
  advance(game, 120);
  assert.deepEqual(judge(game), stamp);
});

test("nine gradual growth steps, with bounded recoil that settles at constant speed", () => {
  const g = new Game();
  let previous = 0;
  const peaks = [];
  for (let i = 0; i < 9; i++) {
    g.found.add(i);
    g.stepBust();
    assert.ok(g.radius > previous && g.radius - previous < 0.01);
    for (let tick = 0; tick < 150; tick++) g.stepBust();
    assert.ok(g.radius > previous && g.radius < 0.36);
    if (i) assert.ok(g.radius - previous < 0.031);
    previous = g.radius;
    g.reset();
    g.v.y = 22;
    const trace = [];
    for (let tick = 0; tick < 240; tick++) {
      g.stepBust();
      trace.push(g.bust[0].lag.y);
      for (const { lag } of g.bust) assert.ok(lag.length() < 0.21);
    }
    peaks.push(-Math.min(...trace));
    if (i === 8) assert.ok(Math.max(...trace) > 0.04);
    assert.ok(Math.abs(trace.at(-1)) < 0.001);
  }
  assert.ok(peaks[0] < 0.01 && peaks[8] > 0.12);
  assert.ok(peaks.every((v, i) => !i || v > peaks[i - 1]));
});
