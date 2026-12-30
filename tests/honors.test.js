import test from "node:test";
import assert from "node:assert/strict";
import { loadStats, updateStats } from "../src/honors.js";
import { Idle } from "../src/idle.js";
import { Game, shot } from "../src/physics.js";

test("100 airborne combo and 100 lifetime links are different awards", () => {
  const stats = loadStats("invalid");
  for (let i = 0; i < 99; i++) updateStats(stats, { combo: 1 });
  assert.deepEqual(
    updateStats(stats, { combo: 1 }).map((t) => t[0]),
    ["links"],
  );
  for (let i = 2; i < 100; i++) updateStats(stats, { combo: i });
  assert.deepEqual(
    updateStats(stats, { combo: 100 }).map((t) => t[0]),
    ["combo"],
  );
  assert.deepEqual(updateStats(stats, { combo: 101 }), []);
  assert.equal(loadStats(JSON.stringify(stats)).combo, 101);
});
test("ace streak survives reload and its best survives failure", () => {
  const win = { win: true, ace: true, art: 98 };
  let stats = loadStats();
  for (let i = 1; i <= 10; i++) {
    const earned = updateStats(stats, win);
    assert.equal(
      earned.some((t) => t[0] === "bestRun"),
      [3, 5, 10].includes(i),
    );
    stats = loadStats(JSON.stringify(stats));
  }
  assert.equal(stats.run, 10);
  updateStats(stats, { miss: true });
  assert.equal(stats.run, 0);
  updateStats(stats, win);
  updateStats(stats, { ...win, ace: false });
  assert.equal(stats.run, 0);
  assert.equal(stats.bestRun, 10);
  assert.equal(stats.aces, 11);
});
test("posing never moves the physics rig, repeats immediately or persists during aim", () => {
  const game = new Game(),
    idle = new Idle();
  game.found.add(0);
  game.reset();
  const nodes = game.nodes;
  const before = nodes.map((n) => n.p.clone());
  let previous = -1;
  for (let i = 0; i < 20; i++) {
    idle.tick(game, 5, true);
    assert.notEqual(previous, idle.index);
    previous = idle.index;
    const joints = before.map((p) => p.clone());
    idle.apply(joints, game);
    assert.ok(joints[0].distanceTo(game.p) > 0.05);
    assert.deepEqual(
      nodes.map((n) => n.p),
      before,
    );
    idle.tick(game, 3, true);
  }
  idle.tick(game, 5, true);
  idle.tick(game, 0.01, false);
  assert.equal(idle.weight, 0);
});

test("100 bounces are reachable by alternating airborne launches across the first city", () => {
  let count = 0;
  const g = new Game((kind) => {
    if (kind === "bounce") count++;
    assert.notEqual(kind, "rescue");
  });
  g.launch(shot(1.7, 0));
  for (let t = 0; t < 30000 && count < 100; t++) {
    const before = count;
    g.step();
    assert.ok(!g.rest && !g.won);
    if (count > before) g.launch(shot(-Math.sign(g.p.x) * 1.7, 0));
  }
  assert.equal(count, 100);
});

test("challenge cosmetics and first-shot flags persist without consuming a free ace streak", () => {
  let saved = loadStats('{"wins":29,"run":4,"art":96,"rings":55}');
  for (let i = 1; i <= 10; i++) {
    updateStats(saved, { clear: i, lives: 1 });
    updateStats(saved, { clear: i, lives: 3 });
    updateStats(saved, { clear: i, lives: 3 });
    saved = loadStats(JSON.stringify(saved));
    assert.equal(saved.perfect, i);
    assert.equal(saved.cleared, i);
  }
  assert.equal(saved.lastLife, 1);
  assert.equal(saved.wins, 29);
  assert.equal(saved.rings, 55);
  assert.equal(saved.run, 4);
});
