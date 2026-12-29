import { Game, dt, shot } from "./physics.js";
import { render, burst, resize } from "./view.js";
import { goal, rings, seed, nextStage } from "./world.js";
const $ = (s) => document.querySelector(s),
  canvas = $("canvas"),
  dialog = $("#guide"),
  stages = $("#stages");
let sound = true,
  ctx;
function tone(freq, end, duration, delay = 0) {
  if (!sound || !ctx) return;
  const t = ctx.currentTime + delay,
    o = ctx.createOscillator(),
    gain = ctx.createGain();
  o.type = "triangle";
  o.frequency.setValueAtTime(freq, t);
  o.frequency.exponentialRampToValueAtTime(end, t + duration);
  gain.gain.setValueAtTime(0.001, t);
  gain.gain.linearRampToValueAtTime(0.15, t + 0.008);
  gain.gain.exponentialRampToValueAtTime(0.001, t + duration);
  o.connect(gain).connect(ctx.destination);
  o.start(t);
  o.stop(t + duration);
}
let game = new Game(event),
  drag,
  aim,
  win = 0,
  last = 0,
  elapsed = 0,
  acc = 0;
let chain = 0,
  maxChain = 0;
function record() {
  const key = (seed ? "exit-error-v3-" : "exit-error-v2-") + seed;
  let best = game.shots,
    most = game.found.size;
  try {
    const prev = JSON.parse(localStorage.getItem(key));
    if (Number.isInteger(prev?.best) && Number.isInteger(prev?.most)) {
      best = Math.min(best, prev.best);
      most = Math.max(most, prev.most);
    }
    localStorage.setItem(key, JSON.stringify({ best, most }));
  } catch {
    /* Private storage may be unavailable. */
  }
  return (
    "自己ベスト　" + best + " 投　・　リング " + most + " / " + rings.length
  );
}
function event(kind) {
  if (kind === "shot") chain = 0;
  if (["snap", "bounce", "ring", "boost", "deflect"].includes(kind))
    maxChain = Math.max(maxChain, ++chain);

  const sounds = {
    deflect: [360, 45, 0.38],
    boost: [210, 1800, 0.44],
    shot: [160, 830, 0.26],
    hit: [115, 32, 0.18],
    hook: [740, 300, 0.16],
    snap: [120, 1200, 0.34],
    bounce: [100, 580, 0.22],
    ring: [730, 1480, 0.28],
    win: [820, 820, 0.12],
    rescue: [450, 90, 0.45],
  };
  tone(...sounds[kind]);
  if (kind === "win") {
    tone(1240, 1240, 0.5, 0.16);
    burst(game.p, 48);
    if (game.shots === 1) {
      $("#show").hidden = false;
      tone(280, 1700, 0.42, 0.4);
    }
  } else if (kind !== "hook") burst(game.p, kind === "hit" ? 6 : 12);
  const label = {
    deflect: "ドカン！",
    boost: game.relay === 1 ? "PERFECT!" : "DOUBLE!!",
    shot: game.v.length() > 24 ? "暴走発射！" : "",
    hook: "ぐいっ",
    snap: "びよーん！",
    ring: "+1 RING",
    bounce: "BOING!",
    rescue: "おかえり！",
  }[kind];
  if (label) {
    const toast = $("#toast");
    toast.textContent =
      label + (chain > 1 && kind !== "hook" ? " ×" + chain : "");
    toast.animate(
      [
        { opacity: 1, transform: "translate(-50%,20px) scale(.7)" },
        { opacity: 1, offset: 0.35, transform: "translate(-50%,0) scale(1)" },
        { opacity: 0, transform: "translate(-50%,-30px)" },
      ],
      { duration: 850, fill: "forwards" },
    );
  }
}
function cancel() {
  drag = aim = null;
}
function enable() {
  if (sound && window.AudioContext) {
    ctx ??= new AudioContext();
    ctx.resume();
  }
}
canvas.onpointerdown = (e) => {
  if (drag || game.won || e.button !== 0 || stages.open || dialog.open) return;
  enable();
  canvas.setPointerCapture(e.pointerId);
  drag = { id: e.pointerId, x: e.clientX, y: e.clientY, power: 0 };
};
canvas.onpointermove = (e) => {
  if (e.pointerId !== drag?.id) return;
  const len = Math.min(184, innerHeight * 0.28, innerWidth * 0.4),
    x = (drag.x - e.clientX) / len,
    z = (drag.y - e.clientY) / len;
  const power = Math.min(1.7, Math.hypot(x, z));
  aim = power > 0.055 ? shot(x, z) : null;
  if (Math.abs(power - drag.power) > 0.1) {
    tone(200 + power * 480, 180 + power * 450, 0.08);
    drag.power = power;
  }
};
canvas.onpointerup = (e) => {
  if (e.pointerId !== drag?.id) return;
  canvas.onpointermove(e);
  if (aim) game.launch(aim);
  cancel();
};
canvas.onlostpointercapture = canvas.onpointercancel = window.onblur = cancel;
$("#audio").onclick = (e) => {
  sound = !sound;
  e.currentTarget.classList.toggle("muted", !sound);
  enable();
  tone(600, 900, 0.16);
};
$("#help").onclick = () => {
  cancel();
  dialog.showModal();
};
$("#close").onclick = () => dialog.close();
$("#reset").onclick = () => {
  if (!game.won) {
    cancel();
    game.reset();
  }
};
$("#stage").textContent = "STAGE " + String(seed).padStart(5, "0") + "  ▾";
$("#number").textContent = String(seed).padStart(5, "0");
$("#stage").onclick = () => {
  cancel();
  stages.showModal();
};
$("#back").onclick = () => stages.close();
function switchStage(id) {
  location.hash = "stage=" + id;
  location.reload();
}
for (const button of document.querySelectorAll(".shuffle"))
  button.onclick = () => switchStage(nextStage(seed));
$("#original").hidden = !seed;
$("#original").onclick = () => switchStage(0);
$("#retry").onclick = $("#again").onclick = () => {
  stages.close();
  $("#show").hidden = true;
  $("#toast").textContent = "";
  acc = 0;
  game = new Game(event);
  chain = maxChain = win = 0;
  $("section").hidden = true;
  $("header").hidden = $("footer").hidden = false;
};
let quality = 1,
  frames = 0,
  interval = 0;
window.onresize = () => {
  cancel();
  resize(quality);
};
document.onvisibilitychange = () => {
  last = 0;
  cancel();
};
function write(selector, text) {
  const el = $(selector);
  if (el.textContent !== text) el.textContent = text;
}
function frame(ms) {
  const d = last ? Math.min(0.067, (ms - last) / 1000) : 0.016;
  last = ms;
  if (!stages.open && !dialog.open) {
    elapsed += d;
    if (!drag && !game.won) {
      const slow =
        game.shots === 1 && game.relay === 2 && game.p.z < goal[2] + 7;
      acc += d * (slow ? 0.35 : 1);
      while (acc >= dt) {
        game.step();
        acc -= dt;
      }
    }
    if (game.won) {
      const ace = game.shots === 1;
      if (ace)
        for (const t of [0.68, 1.02, 1.36])
          if (win < t && win + d >= t) {
            const p = game.p.clone().set(...goal);
            p.x += t === 1.02 ? 3 : -3;
            p.z += 1;
            burst(p, 22, true);
            tone(130, 45, 0.18);
          }
      win += d;
      $("header").hidden = $("footer").hidden = true;
      if (win > (ace ? 2.1 : 1) && $("section").hidden) {
        $("section p").textContent =
          (ace ? "1 SHOT" : game.shots + " SHOTS") +
          "　 /　" +
          game.found.size +
          " RINGS";
        $("section small").textContent = record();
        $("section h2").textContent = ace
          ? "一投帰還！"
          : game.found.size === rings.length
            ? "完全帰還"
            : maxChain >= 3
              ? "奇跡の帰還"
              : "帰還完了";
        $("section").hidden = false;
      }
    }
    $("#hint").hidden = game.won || (!drag && game.shots > 0);
    $("#hint").classList.toggle("aiming", !!aim);
    const over = aim && Math.hypot(aim.x, aim.z) > 16.05;
    $("#hint").classList.toggle("over", !!over);
    write(
      "#hint span",
      aim
        ? (over ? "暴走！　" : "はなして発射　") +
            Math.round((Math.hypot(aim.x, aim.z) / 16) * 100) +
            "%"
        : "引っぱって、はなす",
    );
    write("#shots", String(game.shots).padStart(2, "0"));
    write("#count", game.found.size + "/" + rings.length);
    const x = goal[0] - game.p.x,
      z = goal[2] - game.p.z;
    $("#arrow").style.transform = "rotate(" + Math.atan2(x, -z) + "rad)";
    write("strong", Math.round(Math.hypot(x, z)) + "m");
    render(game, aim, elapsed, win, d);
    interval += d;
    frames++;
    if (interval > 2) {
      if (frames / interval < 48 && quality > 0.65) {
        quality -= 0.15;
        resize(quality);
      }
      frames = interval = 0;
    }
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
