import { edges, pose } from "./physics.js";

export const jointRadius = (i) => (i === 2 ? 0.395 : i < 2 ? 0.262 : 0.16);
export const limbRadius = (i) => (i === 0 ? 0.262 : i === 1 ? 0.115 : 0.16);

// Rotate the camera around a frozen 3D pose. Favor a readable head and
// separated silhouettes while keeping "up" consistent with the landing.
function photograph(game) {
  const parts = game.nodes.map(({ p }, i) => ({ p, r: jointRadius(i) }));
  if (game.radius)
    for (const { p } of game.bust) parts.push({ p, r: game.radius });
  let best = -Infinity,
    photo;
  for (const yaw of [0, -0.45, 0.45, -0.9, 0.9, -1.4, 1.4])
    for (const pitch of [0, 0.42, -0.42, 0.86, -0.86]) {
      const view = parts.map(({ p, r }) => {
        const horizontal = p.x * Math.cos(yaw) - p.z * Math.sin(yaw);
        const depth = p.z * Math.cos(yaw) + p.x * Math.sin(yaw);
        return {
          x: horizontal,
          y: p.y * Math.cos(pitch) - depth * Math.sin(pitch),
          z: p.y * Math.sin(pitch) + depth * Math.cos(pitch),
          r,
        };
      });
      let rating = -Math.abs(pitch) * 0.8 - Math.abs(yaw) * 0.28;
      for (const [i, a] of view.entries())
        for (const b of view.slice(i + 1)) {
          const gap = Math.hypot(a.x - b.x, a.y - b.y) - a.r - b.r;
          rating += Math.min(0.5, gap) * (i === 2 || b === view[2] ? 3 : 1);
        }
      if (rating > best) {
        best = rating;
        photo = view;
      }
    }
  return photo;
}
export function judge(game) {
  const parts = photograph(game);
  const minX = Math.min(...parts.map((o) => o.x - o.r)),
    maxX = Math.max(...parts.map((o) => o.x + o.r));
  const minY = Math.min(...parts.map((o) => o.y - o.r)),
    maxY = Math.max(...parts.map((o) => o.y + o.r));
  const scale = Math.min(3.05 / (maxX - minX), 3.6 / (maxY - minY));
  const points = parts.map((o) => ({
    x: (o.x - (maxX + minX) / 2) * scale,
    y: (o.y - (maxY + minY) / 2) * scale,
    r: o.r * scale,
    z: o.z * scale,
  }));
  const error =
    pose.reduce(
      (sum, [x, y], i) =>
        sum +
        Math.hypot(
          game.nodes[i].p.x - game.p.x - x,
          game.nodes[i].p.y - game.p.y - y,
        ),
      0,
    ) / pose.length;
  const stretch = edges.reduce(
    (sum, [a, b]) => sum + game.nodes[a].p.distanceTo(game.nodes[b].p),
    0,
  );
  const head = game.nodes[2].p,
    inverted = head.y < game.p.y;
  const beauty = Math.round(100 * Math.exp(-0.93 * error));
  const art = Math.min(
    100,
    Math.round(
      8 +
        Math.min(41, error * 21) +
        Math.min(31, Math.max(0, stretch - 7) * 5) +
        Math.min(13, Math.abs(game.spin) * 0.7) +
        (inverted ? 12 : 0),
    ),
  );
  const comment =
    game.found.size >= 5
      ? "重量制限は聞いていません。"
      : art >= 89
        ? "標識史に残る珍ポーズ。"
        : beauty > 76
          ? "標識として即採用。"
          : inverted
            ? "上下逆でも、避難は迅速。"
            : game.found.size >= 3
              ? "持ち込み手荷物が多すぎます。"
              : stretch > 13
                ? "身長はただいま推定中。"
                : beauty < 30
                  ? "非常口より本人が非常事態。"
                  : "着地で全部持っていきました。";
  return {
    points,
    scale,
    beauty,
    art,
    comment,
    shots: game.shots,
    rings: game.found.size,
  };
}

export function printCard(result, seed) {
  const canvas = document.createElement("canvas");
  canvas.width = 1080;
  canvas.height = 1260;
  const c = canvas.getContext("2d"),
    ink = "#102c28",
    green = "#008550",
    paper = "#f6faf5";
  function rect(x, y, w, h, color) {
    c.fillStyle = color;
    c.fillRect(x, y, w, h);
  }
  function label(str, x, y, size, color = ink, align = "left", italic = false) {
    c.font =
      (italic ? "italic " : "") +
      "900 " +
      size +
      "px Arial, 'Hiragino Sans', sans-serif";
    c.textAlign = align;
    c.fillStyle = color;
    c.fillText(str, x, y);
  }
  const { points, scale, beauty, art, comment, shots, rings } = result;
  rect(0, 0, 1080, 1260, paper);
  rect(0, 0, 1080, 18, green);
  label("EXIT", 56, 123, 92, ink, "left", true);
  label("ERROR", 280, 123, 92, green, "left", true);
  label("STAGE  " + String(seed).padStart(5, "0"), 1020, 113, 32, ink, "right");
  rect(54, 176, 972, 612, ink);
  rect(65, 187, 950, 590, paper);
  rect(76, 198, 928, 568, green);
  rect(220, 226, 435, 512, "white");
  c.save();
  c.translate(438, 482);
  c.scale(132, -132);
  c.lineCap = "round";
  // Print overlapping limbs back-to-front in different shades of sign green.
  const strokes = edges.map(([a, b], i) => ({
    a,
    b,
    z: (points[a].z + points[b].z) / 2,
    r: limbRadius(i) * scale,
  }));
  for (const i of [2, 11, 12])
    if (points[i]) strokes.push({ a: i, b: i, z: points[i].z, r: points[i].r });
  for (const { a, b, r } of strokes.sort((a, b) => a.z - b.z)) {
    const color =
      a === 2
        ? "#004938"
        : a >= 11
          ? "#04af71"
          : a === 3 || b === 3 || a === 9 || b === 9
            ? "#036444"
            : green;
    c.beginPath();
    if (a === b) {
      c.arc(points[a].x, points[a].y, r, 0, Math.PI * 2);
      c.fillStyle = color;
      c.fill();
    } else {
      c.lineWidth = 2 * r;
      c.strokeStyle = color;
      c.moveTo(points[a].x, points[a].y);
      c.lineTo(points[b].x, points[b].y);
      c.stroke();
    }
  }
  c.restore();
  c.beginPath();
  c.moveTo(654, 482);
  c.lineTo(950, 482);
  c.moveTo(814, 347);
  c.lineTo(950, 482);
  c.lineTo(814, 617);
  c.lineWidth = 47;
  c.strokeStyle = "white";
  c.stroke();
  rect(54, 813, 972, 75, shots === 1 ? "#ffd347" : ink);
  label(
    shots === 1 ? "HOLE IN ONE" : "EXIT ACCEPTED",
    82,
    866,
    46,
    shots === 1 ? ink : paper,
    "left",
    true,
  );
  label(
    shots + (shots === 1 ? " SHOT" : " SHOTS") + "   /   " + rings + " RINGS",
    997,
    864,
    32,
    shots === 1 ? ink : paper,
    "right",
  );
  for (const [x, title, value] of [
    [78, "綺麗さ", beauty],
    [585, "芸術点", art],
  ]) {
    label(title, x, 1015, 42);
    label(value + "", x + 342, 1034, 107, green, "right", true);
    label("点", x + 351, 1027, 30);
  }
  rect(54, 1090, 972, 3, "#c3d8cc");
  label(comment, 540, 1185, 44, ink, "center");
  return canvas.toDataURL("image/png");
}
