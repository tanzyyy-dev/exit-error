// A stage number is a permalink, including for the offline build.
export const stageFromHash = () =>
  Number(/^#stage=(\d{1,5})$/.exec(globalThis.location?.hash)?.[1] || 0);
export function generate(id) {
  let state = id;
  function random() {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  }
  function vary(n) {
    return id ? Math.round((random() * 2 - 1) * n) : 0;
  }
  // Box centers in XZ, top height, footprint. Shared collision and render data.
  const blocks = [];
  function box(x, z, top, w, d, type = "deck") {
    blocks.push({ x, z, top, w, d, type });
  }
  box(0, -26, 0, 68, 84, "floor");
  box(0, 2, 2, 14, 14, "start");
  box(-13, -10, 5, 9, 10, "01");
  box(14, -12, 3, 10, 12, "02");
  box(-24, -26, 8, 9, 13, "03");
  box(-13, -34, 4, 10, 9);
  box(2, -27, 2, 10, 9);
  box(24, -33, 6, 10, 12, "04");
  box(10, -54, 3, 16, 11, "exit");
  box(-15, -56, 6, 13, 10, "05");
  for (const [x, z, h, w, d] of [
    [-7, -19, 4, 2, 6],
    [8, -18, 4, 2, 5],
    [14, -36, 5, 2, 8],
    [-4, -48, 6, 3, 8],
    [-27, 1, 4, 3, 12],
    [25, -6, 4, 3, 10],
    [-24, -46, 4, 8, 2],
    [24, -56, 4, 2, 9],
    [0, 12, 4, 14, 2],
  ])
    box(x, z, h, w, d, "bounce");
  for (const [x, z, h] of [
    [-4, -10, 0],
    [21, -22, 0],
    [-13, -30, 4],
    [1, -43, 0],
    [-23, 5, 0],
    [-26, -56, 0],
    [27, 3, 0],
  ])
    box(x, z, h + 0.38, 4, 4, "pad");
  for (const s of [-1, 1]) {
    box(s * 34, -26, 2, 1, 84, "wall");
    box(0, -26 + s * 42, 2, 68, 1, "wall");
  }
  const hooks = [
    [-6, 4, -6],
    [6, 4, -7],
    [-17, 7, -14],
    [10, 5, -24],
    [-6, 4, -36],
    [18, 6, -44],
    [-22, 5, -39],
    [-12, 4, 5],
  ];
  const rotors = [
    [0, 1.45, -17],
    [-14, 1.6, -23],
    [10, 1.55, -41],
    [22, 1.5, 4],
    [-18, 1.5, -45],
  ];
  const rings = [
    [-2, 7.75, -12],
    [14, 7, -13],
    [-13, 9, -9],
    [-24, 12, -26],
    [24, 10, -32],
    [-15, 10, -56],
    [-7, 11, -32],
    [20, 5, 5],
    [-20, 5, 4],
  ];
  const goal = [10, 5.5, -56];

  if (id) {
    // Preserve the runway and an unobstructed upper route. Move each roof with its pickups.
    for (const b of blocks) {
      if (Number(b.type)) {
        const dx = vary(2),
          dz = vary(2),
          dh = vary(2);
        const ring = rings.find(
          ([x, , z]) => Math.abs(b.x - x) < 2 && Math.abs(b.z - z) < 2,
        );
        ring[0] += dx;
        ring[1] += dh;
        ring[2] += dz;
        b.x += dx;
        b.z += dz;
        b.top += dh;
      }
      if (b.type === "bounce") {
        b.top += vary(1);
        b.z += vary(1);
      }
      if (b.type === "pad" && b.top < 1) b.x += vary(2);
    }
    for (const h of hooks) {
      h[0] += vary(1);
      h[1] += vary(1);
    }
    for (const r of rotors) {
      r[2] += vary(1);
      r[1] += random() * 0.8;
    }
    rings[0][0] = (random() < 0.5 ? -1 : 1) * (1 + Math.floor(random() * 4));
    rings[6][0] = -5 - Math.floor(random() * 8);
    rings[6][2] += vary(3);
    // Reserve a fresh plot before placing the optional bumpers. Keep the
    // sign and its landing roof together, including when mirrored below.
    const roof = blocks.find((b) => b.type === "exit");
    const x = 9 + Math.floor(random() * 18);
    const z = -(x < 19 ? 51 : 47) - Math.floor(random() * (x < 19 ? 12 : 16));
    const top = 3 + Math.floor(random() * 6);
    Object.assign(roof, { x, z, top, w: 11, d: 8 });
    goal.splice(0, 3, x, top + 2.5, z);
    for (let i = blocks.length - 1; i >= 0; i--) {
      const b = blocks[i];
      if (
        b.type === "bounce" &&
        Math.abs(b.x - x) < (roof.w + b.w) / 2 + 1 &&
        Math.abs(b.z - z) < (roof.d + b.d) / 2 + 1
      )
        blocks.splice(i, 1);
    }
    // Fill unused lots without covering a building, a rotor sweep or the opening shot.
    for (let tries = 0, added = 0; tries < 64 && added < 5; tries++) {
      const x = vary(29),
        z = -25 + vary(34);
      if (
        Math.abs(x) < 7 ||
        blocks.some(
          (b) =>
            b.type !== "floor" &&
            Math.abs(x - b.x) < b.w / 2 + 3 &&
            Math.abs(z - b.z) < b.d / 2 + 3,
        )
      )
        continue;
      if (rotors.some(([rx, , rz]) => Math.hypot(rx - x, rz - z) < 8)) continue;
      if (random() < 0.5) box(x, z, 0.38, 4, 4, "pad");
      else box(x, z, 4 + vary(1), 2, 5, "bounce");
      added++;
    }
    for (const h of hooks)
      for (const b of blocks) {
        if (
          Math.abs(h[0] - b.x) < b.w / 2 + 1 &&
          Math.abs(h[2] - b.z) < b.d / 2 + 1
        )
          h[1] = Math.max(h[1], b.top + 1.5);
      }
    if (random() < 0.5) {
      for (const b of blocks) b.x *= -1;
      for (const r of [...hooks, ...rotors, ...rings, goal]) r[0] *= -1;
    }
  }
  // Intercept the high arc toward the sign. Leave the street and the
  // opposite-side relay open so that a second launch can pass underneath.
  const distance = Math.hypot(goal[0], goal[2] - 2);
  const bumper = id
    ? {
        x: (goal[0] * 31) / distance,
        y: 14.6,
        z: 2 + ((goal[2] - 2) * 31) / distance,
        r: 4.4,
      }
    : null;
  const district = id % 5;
  if (district === 1)
    for (const b of blocks.filter(
      (b) =>
        Number(b.type) &&
        Math.abs(b.x) >= 18 &&
        Math.sign(b.x) !== Math.sign(goal[0]),
    )) {
      const ring = rings.find(([x, , z]) => x === b.x && z === b.z);
      b.top += 10;
      if (ring) ring[1] += 10;
    }
  for (const side of [-1, 1])
    for (let j = 0; j < 6; j++) {
      const x = side * (j % 2 ? 29 : 19),
        z = 6 - j * 11;
      const y = Math.max(
        ...blocks
          .filter(
            (b) =>
              Math.abs(b.x - x) <= b.w / 2 + 1 &&
              Math.abs(b.z - z) <= b.d / 2 + 1,
          )
          .map((b) => b.top),
      );
      if (Math.hypot(x - goal[0], z - goal[2]) < 10) continue;
      if (district === 2) box(x, z, y + 0.45, 5, 5, "pad");
      if (district === 3) rotors.push([x, y + 1.65, z]);
      if (district === 4)
        for (let k = 1; k <= 3; k++) hooks.push([x, y + 4 * k, z]);
    }
  return { blocks, hooks, rotors, rings, goal, bumper, district };
}
export const world = generate(0);
export function nextStage(current) {
  const here = generate(current).goal;
  const first = 1 + Math.floor(Math.random() * 99999);
  for (let offset = 0; offset < 99999; offset++) {
    const id = 1 + ((first - 1 + offset) % 99999);
    const [x, , z] = generate(id).goal;
    if (Math.hypot(x - here[0], z - here[2]) >= 13) return id;
  }
  return 0;
}
