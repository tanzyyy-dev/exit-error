import { Idle } from "./idle.js";
import { titles, loadStats, updateStats } from "./honors.js";
import { orchestra } from "./audio.js";
import { judge, printCard } from "./result.js";
import { Game, dt, shot } from "./physics.js";
import { render, burst, resize } from "./view.js";
import { generate, stageFromHash, nextStage } from "./world.js";
const $ = (s) => document.querySelector(s),
  canvas = $("canvas"),
  launch = $("#launch"),
  dialog = $("#guide"),
  stages = $("#stages"),
  collection = $("#collection");
const statsKey = "exit-error-honors-v1";
let saved;
try {
  saved = localStorage.getItem(statsKey);
} catch {}
const stats = loadStats(saved);
const idle = new Idle();
const motion = matchMedia("(prefers-reduced-motion: reduce)");
let unlockTime = 0;
function track(event) {
  const earned = updateStats(stats, event);
  try {
    localStorage.setItem(statsKey, JSON.stringify(stats));
  } catch {}
  if (!earned.length) return;
  const message = $("#unlock");
  message.textContent = "★ 称号獲得　" + earned.map((t) => t[2]).join("・");
  message.hidden = false;
  unlockTime = 3;
  message.animate(
    [
      { opacity: 0, scale: "0.86" },
      { opacity: 1, scale: "1" },
    ],
    { duration: 220 },
  );
  if (sound) audio?.effect("award", chain);
}
$("#honors").onclick = () => {
  cancel();
  const list = $("#badges");
  list.replaceChildren();
  let count = 0;
  for (const [key, target, title, description] of titles) {
    const row = document.createElement("div"),
      label = document.createElement("b"),
      detail = document.createElement("span");
    const done = stats[key] >= target;
    if (done) count++;
    row.classList.toggle("earned", done);
    label.textContent = (done ? "★ " : "☆ ") + title;
    detail.textContent =
      description + (done ? "" : "　" + stats[key] + "/" + target);
    row.append(label, detail);
    list.append(row);
  }
  $("#total").textContent = count + " / " + titles.length;
  $("#records").textContent =
    "最高 " +
    stats.combo +
    " COMBO　・　帰還 " +
    stats.wins +
    " 回\nホールインワン " +
    stats.aces +
    " 回　・　現在 " +
    stats.run +
    " 連続　最高 " +
    stats.bestRun;
  collection.showModal();
};
$("#resume").onclick = () => collection.close();
let sound = true,
  ctx,
  audio,
  music = true,
  intro = 0;
try {
  sound = localStorage.getItem("exit-error-muted") !== "1";
  music = localStorage.getItem("exit-error-music") !== "off";
} catch {}
function updateSound() {
  $("#startAudio").textContent = sound ? "サウンド ON" : "サウンド OFF";
  $("#startAudio").setAttribute("aria-pressed", String(sound));
  $("#audio").classList.toggle("muted", !sound);
  $("#audio").setAttribute("aria-pressed", String(sound));
  $("#music").textContent = music ? "BGM　ON" : "BGM　OFF";
}
function saveSound() {
  updateSound();
  try {
    localStorage.setItem("exit-error-muted", sound ? "0" : "1");
    localStorage.setItem("exit-error-music", music ? "on" : "off");
  } catch {}
}
updateSound();
const introDuration = matchMedia("(prefers-reduced-motion: reduce)").matches
  ? 1.2
  : 2.8;
function skip() {
  intro = 3;
  $("#intro").hidden = true;
}
function enable() {
  if (launch.open || !sound || !window.AudioContext) return;
  if (!ctx) {
    ctx = new AudioContext();
    audio = orchestra(ctx);
    audio.music(music);
    setInterval(() => {
      if (sound && !document.hidden && ctx.state === "running")
        audio.tick(
          game,
          !drag &&
            !game.won &&
            !game.rest &&
            !dialog.open &&
            !stages.open &&
            !collection.open,
        );
    }, 60);
  }
  ctx.resume();
  audio.mute(false);
}
function tone(a, b, d, delay = 0) {
  if (sound) audio?.glide([a, b], d, 0.14, delay);
}
let seed = stageFromHash(),
  game = new Game(event, generate(seed)),
  drag,
  aim,
  win = 0,
  last = 0,
  elapsed = 0,
  acc = 0;
let chain = 0,
  maxChain = 0;
function record() {
  const { rings } = game.stage;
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
function event(kind, strength) {
  if (kind === "rescue") chain = 0;
  if (kind === "shot" && game.shots === 2 && stats.run) track({ miss: true });
  if (["snap", "bounce", "ring", "boost", "deflect"].includes(kind)) {
    maxChain = Math.max(maxChain, ++chain);
    track({ combo: chain, ring: kind === "ring" });
  }

  if (sound) audio?.effect(kind, chain, strength);
  if (kind === "win") {
    game.result = judge(game);
    track({
      win: true,
      ace: game.shots === 1,
      art: game.result.art,
      full: game.found.size === game.stage.rings.length,
    });
    $("#toast").textContent = "";
    const result = game.result;
    $("#beauty").textContent = result.beauty;
    $("#art").textContent = result.art;
    $("#comment").textContent = result.comment;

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
    ring: ["ぽよん！", "サイズアップ！", "重力限界！"][
      Math.floor((game.found.size - 1) / 3)
    ],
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
canvas.onpointerdown = (e) => {
  if (drag || game.won || e.button !== 0 || stages.open || dialog.open) return;
  skip();
  enable();
  idle.reset();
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
  if (ctx && ctx.state !== "running") enable();
  canvas.onpointermove(e);
  if (aim) game.launch(aim);
  cancel();
};
canvas.onlostpointercapture = canvas.onpointercancel = window.onblur = cancel;
$("#audio").onclick = (e) => {
  sound = !sound;
  saveSound();
  if (!sound) audio?.mute(true);
  else enable();
  tone(600, 900, 0.16);
};
$("#music").onclick = () => {
  music = !music;
  audio?.music(music);
  saveSound();
  enable();
};
$("#help").onclick = () => {
  cancel();
  dialog.showModal();
};
$("#close").onclick = () => dialog.close();
$("#reset").onclick = () => {
  if (!game.won) {
    cancel();
    skip();
    game.reset();
    chain = 0;
    idle.reset();
  }
};
const panel = $("#export"),
  preview = $("#export img"),
  download = $("#download"),
  share = $("#share");
const tip = "画像の長押し・右クリックでも保存できます。";
function clearCard() {
  panel.close();
  if (download.protocol === "blob:") URL.revokeObjectURL(download.href);
  download.removeAttribute("href");
  preview.removeAttribute("src");
  share.hidden = true;
  share.onclick = null;
}
function prepareCard(result, id) {
  const name =
    "EXIT-ERROR-" + String(id).padStart(5, "0") + "-" + result.art + "pt.png";
  const card = printCard(result, id);
  $("#save").disabled = true;
  // Prepare the file before the tap so native sharing keeps user activation.
  card.toBlob((blob) => {
    if (game.result !== result) return;
    download.download = name;
    download.href = preview.src = blob
      ? URL.createObjectURL(blob)
      : card.toDataURL("image/png");
    $("#save").disabled = false;
    $("#saveHint").textContent = tip;
    if (!blob || !navigator.share || !navigator.canShare || !window.File)
      return;
    const data = { files: [new File([blob], name, { type: "image/png" })] };
    if (!navigator.canShare(data)) return;
    share.hidden = false;
    share.onclick = async () => {
      try {
        await navigator.share(data);
      } catch (error) {
        if (error.name !== "AbortError" && game.result === result)
          $("#saveHint").textContent = "共有できませんでした。\n" + tip;
      }
    };
  }, "image/png");
}
$("#save").onclick = () => panel.showModal();
$("#dismiss").onclick = () => panel.close();
function updateStage() {
  $("#original").hidden = !seed;
  $("#stage").textContent = "STAGE " + String(seed).padStart(5, "0") + "  ▾";
  $("#number").textContent = String(seed).padStart(5, "0");
}
updateStage();
$("#stage").onclick = () => {
  cancel();
  stages.showModal();
};
$("#back").onclick = () => stages.close();
function switchStage(id) {
  // Resume on the button gesture and keep the same audio clock across cities.
  enable();
  seed = id;
  updateStage();
  restart(generate(id));
  intro = elapsed = 0;
  if (stageFromHash() !== id) location.hash = "stage=" + id;
}
for (const button of document.querySelectorAll(".shuffle"))
  button.onclick = () => switchStage(nextStage(seed));
window.onhashchange = () => {
  const id = stageFromHash();
  if (id !== seed) switchStage(id);
};
$("#original").onclick = () => switchStage(0);
$("#retry").onclick = $("#again").onclick = () => restart(game.stage);
function restart(stage) {
  cancel();
  if (!game.won && game.shots && stats.run) track({ miss: true });
  idle.reset();
  $("#unlock").hidden = true;
  stages.close();
  clearCard();
  $("#show").hidden = true;
  $("#toast").textContent = "";
  acc = 0;
  skip();
  game = new Game(event, stage);
  chain = maxChain = win = 0;
  $("section").hidden = true;
  $("header").hidden = $("footer").hidden = false;
}
let quality = 1,
  frames = 0,
  interval = 0;
window.onresize = () => {
  cancel();
  resize(quality);
  if (launch.open) render(game, null, 0, 0, 0);
};
document.onvisibilitychange = () => {
  if (document.hidden) ctx?.suspend();
  else if (sound) ctx?.resume();
  last = 0;
  cancel();
};
function write(selector, text) {
  const el = $(selector);
  if (el.textContent !== text) el.textContent = text;
}
function frame(ms) {
  const { rings, goal } = game.stage;
  const d = last ? Math.min(0.067, (ms - last) / 1000) : 0.016;
  last = ms;
  if (!stages.open && !dialog.open && !panel.open && !collection.open) {
    if (unlockTime > 0 && (unlockTime -= d) <= 0) $("#unlock").hidden = true;
    elapsed += d;
    intro += d;
    const touring = intro < introDuration;
    $("#intro").hidden = !touring;
    $("#intro").style.opacity = String(
      Math.max(0, Math.min(1, (1.65 - intro) * 4)),
    );
    $("body").classList.toggle("tour", touring);
    $("body").classList.toggle("finished", game.won);
    if (!drag && !game.won) {
      const slow =
        game.shots === 1 && game.relay === 2 && game.p.z < goal[2] + 7;
      acc += d * (slow ? 0.35 : 1);
      while (acc >= dt) {
        idle.tick(game, dt, !motion.matches && !touring);
        game.step(idle);
        acc -= dt;
      }
    }
    if (game.rest && !game.won) chain = 0;
    $("#combo").hidden = chain < 2 || game.won;
    if (chain >= 2) write("#combo", chain + " COMBO");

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
      $("footer").hidden = true;
      if (win > (ace ? 2.1 : 1) && $("section").hidden) {
        $("section p").textContent =
          (ace ? "1 SHOT" : game.shots + " SHOTS") +
          "　 /　" +
          game.found.size +
          " RINGS　·　" +
          maxChain +
          " COMBO" +
          (ace && stats.run > 1 ? "　" + stats.run + "連続" : "");
        $("section small").textContent = record();
        $("section h2").textContent = ace
          ? "一投帰還！"
          : game.found.size === rings.length
            ? "完全帰還"
            : maxChain >= 3
              ? "奇跡の帰還"
              : "帰還完了";
        $("section").hidden = false;
        prepareCard(game.result, seed);
      }
    }
    $("#hint").hidden = touring || game.won || (!drag && game.shots > 0);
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
    // Resizing clears the drawing buffer, so always render after resizing.
    interval += d;
    frames++;
    if (interval > 2) {
      if (frames / interval < 48 && quality > 0.65) {
        quality -= 0.15;
        resize(quality);
      }
      frames = interval = 0;
    }
    render(
      game,
      aim,
      elapsed,
      win,
      d,
      touring ? (introDuration < 2 ? 0 : intro) : 3,
    );
  }
  requestAnimationFrame(frame);
}

// Warm the scene once. The intro clock and audio both wait for the gesture.
launch.oncancel = (e) => e.preventDefault();
$("#startAudio").onclick = () => {
  sound = !sound;
  saveSound();
};
$("#start").onclick = () => {
  if (!launch.open) return;
  launch.close();
  document.body.classList.remove("opening");
  requestAnimationFrame(frame);
  enable();
  tone(440, 660, 0.14);
  tone(660, 880, 0.16, 0.095);
};
launch.showModal();
render(game, null, 0, 0, 0);
