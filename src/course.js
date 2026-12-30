// Each row gives a capture plane and the flight time from the previous device.
// Calibrate fixed spring impulses at construction, never steer a flying player.
export const routes = [
  [
    "TOILET",
    "トイレ",
    "ここは非常口ではありません。",
    1,
    0x2066cb,
    [
      ["roll", 0, 7, -12],
      ["seat", 7, 5, -29, 0.86],
      ["basin", -6, 7, -42, 0.92],
      ["flush", -4, 4, -58, 0.66],
      ["goal", 4, 8, -82, 1.05],
    ],
  ],
  [
    "CHANGING ROOM",
    "更衣室",
    "着替える暇もありません。",
    2,
    0xc34490,
    [
      ["hanger", -5, 8, -11],
      ["cloth", -10, 12, -27, 1],
      ["left", -3, 8, -42, 0.83],
      ["right", 3, 8, -44, 0.43],
      ["locker", 11, 6, -57, 0.69],
      ["goal", 0, 9, -78, 0.96],
    ],
  ],
  [
    "CROSSWALK",
    "横断歩道",
    "飛ぶのではなく歩いてください。",
    2,
    0x224690,
    [
      ["car", 4, 6, -12, 0, 5],
      ["cross", -6, 4, -30, 0.88],
      ["barrier", 7, 8, -46, 0.92, 1.6],
      ["signal", 10, 11, -62, 0.78],
      ["goal", -4, 6, -81, 1],
    ],
  ],
  [
    "SWIMMING POOL",
    "プール",
    "飛び込み方が違います。",
    3,
    0x009ec1,
    [
      ["board", -3, 10, -16],
      ["float", 5, 16, -33, 0.91, 2],
      ["slide", 12, 9, -50, 0.76],
      ["dive", 1, 4, -67, 0.66],
      ["jet", -10, 5, -81, 0.61],
      ["goal", 0, 11, -112, 1.25],
    ],
  ],
  [
    "BICYCLE PARKING",
    "駐輪場",
    "自転車より速い人。",
    3,
    0x274ba9,
    [
      ["pedal", 6, 9, -15, 0, 3],
      ["wheel", 12, 12, -33, 0.87],
      ["gear", -7, 7, -46, 0.8],
      ["saddle", -12, 9, -66, 0.9, 1.8],
      ["handle", 1, 13, -83, 0.87],
      ["goal", 10, 7, -106, 0.91],
    ],
  ],
  [
    "ACCESSIBLE ROUTE",
    "バリアフリー",
    "段差を無視しすぎです。",
    3,
    0x175ab9,
    [
      ["ramp", -7, 7, -12],
      ["wheel", -15, 5, -29, 0.65],
      ["turn", 6, 7, -37, 0.81],
      ["lift", 15, 4, -55, 0.71, 2.5],
      ["rail", -2, 16, -71, 0.95],
      ["tilt", -14, 9, -89, 0.95],
      ["goal", 4, 8, -106, 0.97],
    ],
  ],
  [
    "AIRPORT",
    "空港",
    "手荷物として出発します。",
    4,
    0x23325c,
    [
      ["belt", 4, 11, -18, 0, 2.8],
      ["sort", -12, 8, -38, 0.78],
      ["wind", -7, 9, -60, 0.81],
      ["runway", 3, 4, -91, 0.69],
      ["sky", 12, 26, -155, 1.28, 2],
      ["goal", -5, 10, -221, 1.33],
    ],
  ],
  [
    "RESTAURANT",
    "レストラン",
    "本日のおすすめはゴム人間です。",
    4,
    0xdc581d,
    [
      ["spoon", -8, 10, -15, 0, 3],
      ["fork", 7, 15, -32, 0.95],
      ["plate", 13, 7, -49, 0.83],
      ["pan", -6, 6, -61, 0.7, 2.3],
      ["whisk", -13, 13, -79, 0.85],
      ["toast", 1, 6, -96, 0.84],
      ["goal", 7, 13, -120, 1.37],
    ],
  ],
  [
    "SKI RESORT",
    "スキー場",
    "人間の滑り方ではありません。",
    5,
    0x4884ac,
    [
      ["snow", 7, 16, -20],
      ["snowball", 16, 5, -46, 0.76, 3.1],
      ["cable", 0, 21, -69, 1],
      ["jump", -13, 4, -99, 1.38],
      ["flip", 6, 24, -126, 1.24, 2],
      ["snow", -7, 14, -155, 1],
      ["jump", 8, 5, -181, 0.78],
      ["goal", 0, 12, -219, 1.35],
    ],
  ],
  [
    "EMERGENCY EXIT",
    "非常口",
    "おかえりなさい。",
    5,
    0x008853,
    [
      ["spring", -6, 12, -18, 0, 4],
      ["roll", -15, 8, -34, 0.68],
      ["hanger", 2, 14, -50, 0.87],
      ["dive", 13, 5, -70, 0.89],
      ["wind", 5, 12, -89, 0.77],
      ["wheel", -14, 17, -123, 0.86, 2],
      ["ramp", -6, 11, -141, 0.7],
      ["jump", 11, 5, -166, 0.82],
      ["flip", 0, 19, -193, 1.18],
      ["pan", -14, 8, -219, 0.9],
      ["seat", 9, 6, -233, 0.73],
      ["goal", 0, 8, -268, 1.15],
    ],
  ],
];
const grab = ["hanger", "barrier", "fork", "handle", "rail", "cable"];
const spin = ["wheel", "gear", "roll", "whisk", "turn"];
const slide = [
  "ramp",
  "snow",
  "slide",
  "basin",
  "cloth",
  "belt",
  "runway",
  "sort",
];
export function course(id) {
  const [name, jp, caption, stars, color, path] = routes[id - 1];
  const [, gx, gy, gz] = path.at(-1);
  const machines = path.slice(0, -1).map(([type, x, y, z, , travel = 0], i) => {
    const [, nx, ny, nz, t] = path[i + 1];
    const mode = grab.includes(type)
      ? "hook"
      : spin.includes(type)
        ? "spin"
        : slide.includes(type)
          ? "slide"
          : type;
    const duration =
      {
        hook: 0.46,
        spin: 0.54,
        slide: 0.31,
        dive: 0.44,
        lift: 0.64,
        toast: 0.31,
        left: 0.19,
        right: 0.19,
        board: 0.18,
        spoon: 0.21,
        pan: 0.16,
      }[mode] || 0;
    const rise = mode === "lift" ? 9 : mode === "slide" ? -2 : 0;
    const run = mode === "slide" ? 6 : 0;
    return {
      x,
      y,
      z,
      type,
      mode,
      duration,
      travel,
      rise,
      run,
      r: i ? 3.8 - stars * 0.24 : 3.7 - stars * 0.32,
      kick: [
        (nx - x) / t,
        (ny - y - rise) / t + 12 * (t + 1 / 120),
        (nz - z + run) / t,
      ],
    };
  });
  return {
    id,
    name,
    jp,
    caption,
    stars,
    color,
    machines,
    goal: [gx, gy, gz],
    rings: [],
    hooks: [],
    rotors: [],
    blocks: [
      { x: 0, z: gz / 2, top: 0, w: 54, d: 26 - gz, type: "floor" },
      { x: 0, z: 2, top: 2, w: 14, d: 14, type: "start" },
      { x: gx, z: gz, top: gy - 2.5, w: 11, d: 8, type: "exit" },
    ],
  };
}
export const offset = (m, time) => m.travel * Math.sin(2.4 * time);
export function miss(g, reason) {
  if (g.failed || g.won) return;
  g.failed = reason;
  g.event("fail");
}
function release(g, m) {
  const { dx, dy, speed } = g.contactData;
  // Off-centre strikes impart lateral spin. Retain part of the entry error
  // through subsequent bounces. A moving paddle also transfers momentum.
  g.v.fromArray(m.kick);
  g.v.x +=
    (m.mode === "spin" ? -1.56 : -0.59) * dx +
    0.18 * m.travel * Math.cos(g.time * 2.4);
  g.v.y -= dy * 0.72;
  if (m.mode === "left" || m.mode === "right")
    g.v.y += 1.7 * (g.forces[g.index - 1] - 0.55);
  if (m.mode === "hook") {
    const extension = g.hold.extension - 5;
    g.v.y += extension * 0.55;
    g.v.z -= extension * 0.42;
  }
  g.v.z *= 1 + Math.min(0.055, Math.max(-0.055, (speed - 24) * 0.002));
  g.hold = null;
  g.pin = null;
  g.impact = 0;
  g.hit(m.mode === "hook" ? "snap" : "bounce", g.v.length());
}
export function courseStep(g, prev) {
  const { machines, goal } = g.stage;
  const m = machines[g.index],
    p = g.p;
  if (!g.shots) return;
  if (g.time - g.fired > 24 || g.rest || p.y <= 1.11 || (g.v.z >= 0 && !g.hold))
    return miss(g, "連鎖終了。下に引いて発射しよう");
  if (g.hold) {
    const h = g.hold,
      u = Math.min(1, (g.time - h.start) / h.m.duration);
    const { mode, rise, run } = h.m;
    const wave = Math.sin(u * Math.PI);
    const a = u * 2 * Math.PI;
    const spin = mode === "spin";
    const squeeze =
      mode === "left" || mode === "right" ? 1.7 * g.forces[g.index - 1] : 1;
    p.copy(h.at);
    p.x += spin ? 2.3 * Math.sin(a) : 0;
    p.z -=
      mode === "hook"
        ? wave * Math.min(5, 2 + g.contactData.speed * 0.082)
        : run * u * u;
    p.y +=
      rise * u +
      (spin
        ? 2.3 * (1 - Math.cos(a))
        : wave * (mode === "dive" ? -2.5 : mode === "hook" ? -2 : -squeeze));
    if (g.pin) {
      h.extension = Math.max(h.extension, p.distanceTo(g.pin.point));
      g.nodes[g.pin.index].p.copy(g.pin.point);
    }
    if (u === 1) release(g, h.m);
    return;
  }
  if (!m) {
    if (p.z < goal[2] - 2) miss(g, "惜しい！中心に寄せよう");
    return;
  }
  if (prev > m.z && p.z <= m.z) {
    const dx = p.x - m.x - offset(m, g.time),
      dy = p.y - m.y;
    if (Math.hypot(dx, dy) > m.r) {
      return miss(
        g,
        g.index
          ? "連鎖が途切れた！中心やタイミングを変えよう"
          : Math.abs(dx) > Math.abs(dy)
            ? dx > 0
              ? "右に外れた！少し左へ"
              : "左に外れた！少し右へ"
            : dy > 0
              ? "高すぎ！少し弱く"
              : "低すぎ！もっと引こう",
      );
    }
    g.forces[g.index] =
      Math.min(0.94, g.v.length() * 0.032) *
      (1 - (0.3 * Math.hypot(dx, dy)) / m.r);
    g.hits[g.index++] = g.time;
    g.contactData = { dx, dy, speed: g.v.length() };
    if (m.duration) {
      g.hold = { at: p.clone(), m, start: g.time, extension: 0 };
      g.v.set(0, 0, 0);
      if (m.mode === "hook") {
        g.pin = { point: p.clone().addScalar(1), index: 4, age: 0 };
        g.event("hook");
      } else g.event("hit", 17);
      g.spin = m.mode === "spin" ? 22 : -9;
    } else release(g, m);
  }
}
