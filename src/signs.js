import { routes } from "./course.js";
import { edges, pose } from "./physics.js";
import { jointRadius, limbRadius } from "./result.js";
// Joint pairs in sign space. These same landmarks drive the live rig and print.
const figures = [
  [
    0, -0.2, 0, 0.76, 0, 1.36, -0.53, 0.51, -0.53, -0.32, 0.53, 0.51, 0.53,
    -0.32, 0.24, -0.74, 0.24, -1.55, -0.24, -0.74, -0.24, -1.55,
  ],
  [
    -0.36, -0.22, -0.42, 0.66, -0.42, 1.29, -1, 0.25, -0.73, -0.19, 0.18, 0.47,
    0.85, 0.94, 0, -0.8, 0.12, -1.49, -0.67, -0.78, -0.8, -1.49,
  ],
  [
    -0.1, -0.09, 0.09, 0.74, 0.18, 1.38, -0.57, 0.31, -0.86, -0.19, 0.57, 0.32,
    0.92, 0.49, 0.56, -0.61, 0.87, -1.35, -0.42, -0.75, -1.14, -1.1,
  ],
  [
    -0.42, 0.14, 0.53, 0.22, 1.16, 0.41, 0, 0.93, 0.72, 1.33, 1.05, 0.03, 1.81,
    0.14, -1.08, 0.4, -1.8, 0.24, -1.07, -0.13, -1.72, -0.22,
  ],
  [
    -0.52, 0, 0.11, 0.84, 0.44, 1.33, 0.56, 0.4, 1.06, 0.28, 0.78, 0.29, 1.16,
    0.32, 0.21, -0.18, 0.06, -0.86, -0.04, -0.52, -0.41, -1.06,
  ],
  [
    -0.48, -0.13, -0.55, 0.76, -0.57, 1.39, -0.85, 0.36, -0.5, 0.04, -0.05,
    0.37, 0.51, 0.37, 0.43, -0.13, 0.89, -0.97, 0.46, -0.14, 1.19, -0.95,
  ],
  [
    0, -0.55, 0, 0.48, 0, 1.19, -0.86, 0.1, -1.82, -0.29, 0.86, 0.1, 1.82,
    -0.29, 0.11, -1.07, 0.67, -1.39, -0.11, -1.07, -0.67, -1.39,
  ],
  [
    0, -0.26, 0, 0.57, 0, 1.2, -0.69, -0.01, -1.12, 0.41, 0.69, -0.01, 1.12,
    0.41, 0.26, -0.81, 0.26, -1.39, -0.26, -0.81, -0.26, -1.39,
  ],
  [
    -0.52, 0.12, 0.16, 0.84, 0.52, 1.29, -0.46, 0.48, -1, 0.47, 0.69, 0.38,
    1.13, 0.22, 0.33, -0.4, -0.15, -1.04, 0.03, -0.45, -0.54, -1.04,
  ],
  pose.flatMap(([x, y]) => [x, y - 0.24]),
];
export function stamp(id) {
  const scale = id === 10 ? 1.12 : 1;
  return {
    scale,
    points: pose.map((_, i) => ({
      x: figures[id - 1][2 * i] * scale,
      y: figures[id - 1][2 * i + 1] * scale,
      r: jointRadius(i) * scale,
      z: 0,
    })),
  };
}
export function placard(
  id,
  complete = true,
  twitch = 0,
  canvas = document.createElement("canvas"),
  resolution = 1,
) {
  if (!twitch) {
    canvas.width = 840 * resolution;
    canvas.height = 504 * resolution;
  }
  const c = canvas.getContext("2d"),
    color = "#" + routes[id - 1][4].toString(16).padStart(6, "0");
  c.setTransform(resolution, 0, 0, resolution, 0, 0);
  c.translate(420, 252);
  c.scale(120, -120);
  c.fillStyle = color;
  c.fillRect(-3.5, -2.1, 7, 4.2);
  c.fillStyle = "white";
  if (id === 10) {
    c.fillRect(-2.39, -1.92, 3.28, 3.84);
    c.translate(-0.75, 0);
  } else c.fillRect(-3.36, -1.96, 6.72, 3.92);
  c.lineCap = c.lineJoin = "round";
  c.strokeStyle = c.fillStyle = color;
  const line = (...xy) => {
    c.beginPath();
    for (let i = 0; i < xy.length; i += 2) c.lineTo(xy[i], xy[i + 1]);
    c.stroke();
  };
  const circle = (x, y, r) => {
    c.beginPath();
    c.arc(x, y, r, 0, 7);
    c.stroke();
  };
  c.lineWidth = 0.105;
  switch (id) {
    case 1:
      c.scale(1, -1);
      c.font = "bold .7px Arial";
      c.fillText("WC", 1.37, 0.24);
      c.scale(1, -1);
      break;
    case 2:
      line(
        0.85,
        0.94,
        0.85,
        0.65,
        0.12,
        0.25,
        0.47,
        -0.07,
        0.59,
        0.06,
        0.59,
        -0.91,
        1.36,
        -0.91,
        1.36,
        0.06,
        1.53,
        -0.07,
        1.89,
        0.25,
        0.85,
        0.65,
      );
      break;
    case 3:
      for (let x = -2; x <= 2; x++) line(x - 0.24, -1.69, x + 0.24, -1.69);
      break;
    case 4:
      for (let y of [-0.81, -1.29])
        for (let x = -2; x <= 2; x++) line(x - 0.5, y, x, y + 0.18, x + 0.5, y);
      break;
    case 5:
      for (let x of [-1.1, 1.1]) circle(x, -0.85, 0.74);
      line(-1.1, -0.85, 0, -0.85, 1, 0.09, -0.55, 0.09, -1.1, -0.85);
      line(1.1, -0.85, 1, 0.28, 0.79, 0.28);
      break;
    case 6:
      circle(-0.6, -0.82, 0.82);
      circle(1, -1.34, 0.26);
      line(-1, 0.41, -0.83, -0.41, 0.49, -0.41, 0.97, -1.1, 1.41, -1.1);
      break;
    case 7:
      for (let x of [-2.35, 2.35])
        for (let y = -1; y <= 1; y++) line(x, y, x, y + 0.36);
      break;
    case 8:
      line(-1.12, -1, -1.12, 1.21);
      line(-1.4, 1.21, -1.4, 0.76, -0.84, 0.76, -0.84, 1.21);
      line(1.12, -1, 1.12, 1.24, 1.41, 0.66, 1.12, 0.55);
      break;
    case 9:
      line(-1, 0.47, -1.61, -1.27);
      line(1.13, 0.22, 0.74, -1.23);
      for (let y of [-1.27, -1.54]) line(-1.35, y, 1.49, y, 1.78, y + 0.18);
      break;
    case 10:
      c.strokeStyle = "white";
      c.lineWidth = 0.35;
      line(1.68, 0, 3.89, 0);
      line(3, 0.83, 3.89, 0, 3, -0.83);
      c.strokeStyle = color;
  }
  {
    if (!complete) c.globalAlpha = 0.088;
    const { points: q, scale } = stamp(id);
    if (twitch) {
      q[6].x += twitch * 0.97;
      q[6].y += twitch * 0.54;
      q[5].x += twitch * 0.32;
      q[10].y += twitch * 0.52;
      q[10].x -= twitch * 0.32;
      q[2].x += twitch * 0.32;
      q[1].x += twitch * 0.22;
    }
    if (twitch) {
      c.strokeStyle = "white";
      c.lineWidth = 0.44;
      line(q[5].x, q[5].y, q[6].x, q[6].y);
      line(q[9].x, q[9].y, q[10].x, q[10].y);
      c.strokeStyle = color;
    }
    edges.forEach(([a, b], i) => {
      c.lineWidth = 2 * limbRadius(i) * scale;
      line(q[a].x, q[a].y, q[b].x, q[b].y);
    });
    for (const p of q) {
      c.beginPath();
      c.arc(p.x, p.y, p.r, 0, 7);
      c.fill();
    }
  }
  return canvas;
}
