import { routes, course } from "./course.js";
import { placard } from "./signs.js";

// Each coordinate is a roadside signpost. The road and its hit targets use
// the same layout even when the phone rotates while the map is open.
const wide = [
  [11, 36],
  [29, 49],
  [46, 30],
  [65, 40],
  [85, 30],
  [90, 72],
  [72, 86],
  [54, 67],
  [33, 84],
  [12, 77],
];
const tall = [
  [16, 20],
  [46, 17],
  [82, 22],
  [68, 44],
  [34, 39],
  [15, 60],
  [48, 64],
  [84, 66],
  [68, 89],
  [24, 88],
];
const number = (i) => String(i + 1).padStart(2, "0");
const cssColor = (n) => "#" + n.toString(16).padStart(6, "0");
const tricks = [
  "トイレットペーパーで回転、最後は水流で発射。",
  "ハンガーに引っかけて、左右のバンパーへ。",
  "走る車の屋根から、遮断機に飛び移れ。",
  "飛び込み板から浮き輪を抜けて、水中へ。",
  "ペダルを踏んで、車輪に巻き込まれよう。",
  "スロープで加速してリフトに乗ろう。",
  "手荷物ベルトから滑走路へ。そのまま離陸！",
  "スプーンで飛んでフライパンで裏返れ。",
  "雪玉を跳ねて、リフトから大ジャンプ。",
  "11個の仕掛けをつないで、あの非常口へ。",
];

function city(canvas, points, cleared) {
  const w = canvas.clientWidth,
    h = canvas.clientHeight;
  const ratio = Math.min(2, devicePixelRatio);
  canvas.width = w * ratio;
  canvas.height = h * ratio;
  const c = canvas.getContext("2d");
  c.scale(ratio, ratio);
  const u = Math.min(1.6, Math.max(0.52, Math.min(w, h) / 535));
  let seed = 185;
  const rand = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  function shape(color, ...coords) {
    c.fillStyle = color;
    c.beginPath();
    for (let i = 0; i < coords.length; i += 2)
      c.lineTo(coords[i], coords[i + 1]);
    c.closePath();
    c.fill();
  }
  function stroke(path, color, width, dash = []) {
    c.strokeStyle = color;
    c.lineWidth = width * u;
    c.setLineDash(dash.map((n) => n * u));
    c.stroke(path);
  }
  c.fillStyle = "#d9e9d9";
  c.fillRect(0, 0, w, h);
  const streets = new Path2D();
  for (let x = -h; x < w; x += 118 * u) {
    streets.moveTo(x, 0);
    streets.lineTo(x + h * 0.56, h);
  }
  for (let y = -w * 0.34; y < h; y += 90 * u) {
    streets.moveTo(0, y);
    streets.lineTo(w, y + w * 0.28);
  }
  stroke(streets, "#c4d7cd", 15);
  stroke(streets, "#f9fcf1", 11);
  const river = new Path2D();
  river.moveTo(w * 0.74, -10);
  river.bezierCurveTo(w * 0.88, h * 0.36, w * 0.2, h * 0.6, w * 0.34, h + 10);
  stroke(river, "#b4cbc2", 67);
  stroke(river, "#fcfff4", 62);
  stroke(river, "#8dd6d6", 49);
  stroke(river, "#c7f2eb", 2, [15, 38, 8, 33]);
  // Draw little city blocks back to front, leaving the waterway clear.
  c.setLineDash([]);
  c.lineWidth = 58 * u;
  for (let y = 0; y < h + 50 * u; y += 47 * u)
    for (let x = 0; x < w + 45 * u; x += 52 * u) {
      const X = x + rand() * 34 * u,
        Y = y + rand() * 25 * u;
      if (c.isPointInStroke(river, X * ratio, Y * ratio)) continue;
      c.save();
      c.translate(X, Y);
      c.scale(u, u);
      if (rand() < 0.53) {
        for (let j = 0; j < 3; j++) {
          c.translate(8, rand() * 7 - 3);
          const size = 9 + rand() * 14;
          shape("#b1ceba", -4, 0, 8, 5, 17, 2, 2, -4);
          shape("#7fba99", -6, -3, 0, -size, 6, -3, 0, 1);
          shape("#acd4ac", -6, -3, 0, -size, 0, 1);
        }
      } else {
        const a = 9 + rand() * 11,
          b = 15 + rand() * 38;
        shape("#bbd0c7", -a, 0, 10, 10, 38, 1, a, -10);
        shape("#adcbc6", 0, 6, a, 0, a, -b, 0, 6 - b);
        shape("#eaf6ed", -a, 0, 0, 6, 0, 6 - b, -a, -b);
        shape("#ffffff", -a, -b, 0, 6 - b, a, -b, 0, -b - 6);
        for (let k = 7; k < b - 4; k += 8)
          shape("#c4dbd4", 3 - a, -k, -3, 4 - k, -3, 1 - k, 3 - a, -3 - k);
        if (rand() < 0.5) {
          c.fillStyle = "#d4e7df";
          c.fillRect(-5, -b - 3, 9, 5);
        }
      }
      c.restore();
    }
  c.fillStyle = "#f5fff92e";
  c.fillRect(0, 0, w, h);
  function path(count) {
    const p = new Path2D();
    for (let i = 0; i < count; i++) {
      const [x, y] = points[i];
      if (!i) {
        p.moveTo(x, y);
        continue;
      }
      const [a, b] = points[i - 1];
      if (Math.abs(y - b) > Math.abs(x - a))
        p.bezierCurveTo(a, (y + b) / 2, x, (y + b) / 2, x, y);
      else p.bezierCurveTo((x + a) / 2, b, (x + a) / 2, y, x, y);
    }
    return p;
  }
  c.lineCap = "round";
  const road = path(points.length);
  stroke(road, "#98bcb1", 31);
  stroke(road, "white", 27);
  stroke(road, "#79928e", 20);
  if (cleared) stroke(path(Math.min(10, cleared + 1)), "#008858", 20);
  stroke(road, "#f9fff5", 2, [6, 8]);
  for (const [i, [x, y]] of points.entries()) {
    c.fillStyle = i <= cleared ? "#008858" : "#617a7a";
    c.beginPath();
    c.arc(x, y, u * 15, 0, 7);
    c.fill();
    c.fillStyle = "#fff";
    c.beginPath();
    c.arc(x, y, u * 10, 0, 7);
    c.fill();
  }
}

export function showMap(dialog, cleared, active, begin, tone) {
  const find = (s) => dialog.querySelector(s);
  const list = find("#list"),
    back = find(".close"),
    start = find("#depart");
  back.textContent = active ? "プレイを続ける" : "タイトルに戻る";
  find(".home").hidden = !active;
  find("#progress").textContent = cleared + " / 10";
  list.replaceChildren();
  let selected = active ? active - 1 : Math.min(9, cleared);
  const runner = find("#traveler");
  const stops = routes.map(([, jp, , stars], i) => {
    const b = document.createElement("button");
    b.className =
      i > cleared ? "locked" : i < cleared ? "cleared" : "available";

    const label = document.createElement("span"),
      post = document.createElement("b");
    label.textContent = jp;
    post.textContent = number(i);
    b.append(placard(i + 1, true, 0, undefined, 0.25), post, label);
    b.setAttribute(
      "aria-label",
      number(i) +
        " " +
        jp +
        " 難易度" +
        stars +
        (i > cleared ? " 未解放" : i < cleared ? " クリア済" : ""),
    );
    b.onclick = () => select(i);
    list.append(b);
    return b;
  });
  function select(i, quiet = false) {
    const from = stops[selected].getBoundingClientRect();
    selected = i;
    const [name, jp, , stars, color] = routes[i];
    stops.forEach((b, j) => b.setAttribute("aria-pressed", String(i === j)));
    find("#stopNo").textContent = number(i);
    find("#stopName").textContent = jp;
    find("#stopEn").textContent = name;
    find("#difficulty").textContent = "★".repeat(stars) + "☆".repeat(5 - stars);
    find("#clue").textContent = tricks[i];
    dialog.style.setProperty("--paint", cssColor(color));
    start.disabled = i > cleared;
    start.textContent = start.disabled
      ? number(i - 1) + " クリアで解放"
      : active === i + 1
        ? "再挑戦"
        : i < cleared
          ? "もう一度"
          : "スタート";
    if (!quiet) {
      tone(380 + i * 47, 700 + i * 47, 0.09);
      positionRunner();
      if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
        const to = stops[i].getBoundingClientRect();
        const x = from.x - to.x,
          y = from.y - to.y;
        const jump = Math.min(85, Math.max(22, to.y - 90));
        runner.getAnimations().forEach((a) => a.cancel());
        runner.animate(
          [
            { transform: "translate(" + x + "px," + y + "px) scale(1.3,.75)" },
            {
              transform:
                "translate(" +
                x / 2 +
                "px," +
                (y / 2 - jump) +
                "px) rotate(190deg) scale(.8,1.3)",
            },
            {
              transform: "translate(0,0) rotate(360deg) scale(1.4,.65)",
              offset: 0.81,
            },
            { transform: "rotate(360deg)" },
          ],
          { duration: 470, easing: "ease-out" },
        );
      }
    }
  }
  start.onclick = () => {
    if (selected <= cleared)
      begin(course(selected + 1), active === selected + 1);
  };
  dialog.onkeydown = (e) => {
    const dir = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[
      e.key
    ];
    if (!dir) return;
    e.preventDefault();
    select((selected + dir + 10) % 10);
    stops[selected].focus();
  };
  function positionRunner() {
    const b = stops[selected];
    runner.style.left = b.offsetLeft + b.offsetWidth * 0.38 + "px";
    runner.style.top = b.offsetTop + "px";
  }
  function draw() {
    const w = list.clientWidth,
      h = list.clientHeight;
    if (!w || !h) return;
    const layout = w > h * 1.12 ? wide : tall;
    const points = layout.map(([x, y], i) => {
      stops[i].style.left = x + "%";
      stops[i].style.top = y + "%";
      return [(w * x) / 100, (h * y) / 100];
    });
    city(find("#town"), points, cleared);
    positionRunner();
  }
  const observer = new ResizeObserver(draw);
  dialog.onclose = () => observer.disconnect();
  dialog.showModal();
  select(selected, true);
  draw();
  observer.observe(list);
  (active ? back : start).focus({ preventScroll: true });
}
