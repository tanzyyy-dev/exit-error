import { Replay } from "./replay.js";
import { collect, exhibit, wall } from "./museum.js";
import { routes, course, offset } from "./course.js";
import { stamp, placard } from "./signs.js";
import { Idle } from "./idle.js";
import { titles, loadStats, updateStats } from "./honors.js";
import { orchestra } from "./audio.js";
import { judge, printCard } from "./result.js";
import { Game, dt, levels, shot } from "./physics.js";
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
  for (const [key, target, title, description, secret] of titles) {
    const row = document.createElement("div"),
      label = document.createElement("b"),
      detail = document.createElement("span");
    const done = stats[key] >= target;
    if (done) count++;
    row.classList.toggle("earned", done);
    label.textContent =
      (done ? "★ " : "☆ ") + (secret && !done ? "？？？" : title);
    detail.textContent =
      secret && !done
        ? "秘密の称号"
        : description + (done ? "" : "　" + stats[key] + "/" + target);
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
  $("#resume").textContent = launch.open
    ? "タイトルに戻る"
    : game.won
      ? "リザルトに戻る"
      : "プレイに戻る";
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
      if (sound && !document.hidden && !launch.open && ctx.state === "running")
        audio.tick(
          game,
          !drag &&
            !game.won &&
            !game.rest &&
            !game.failed &&
            !dialog.open &&
            !stages.open &&
            !collection.open &&
            !$("dialog[open]") &&
            !replay.copy,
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
let lives = 3,
  sweep = 0,
  failTime = 0,
  replay = new Replay(game.stage),
  running = false,
  rotation = 0,
  lastTrick = -10,
  previous = "",
  cardTicket = 0;
let peaks = {},
  lastMiss;
const courses = $("#courses"),
  lost = $("#lost"),
  ending = $("#ending");
const districts = ["市街地", "摩天楼", "ピンボール街", "機械工場", "フック街"];
const phase = (time) => ((time * 2.4) / (2 * Math.PI)) % 1;
function listCourses() {
  cancel();
  const list = $("#list");
  list.replaceChildren();
  // Closing a child of the title should never construct a new game.
  const paused = !launch.open;
  const back = $("#courses .close");
  back.textContent = paused ? "プレイを続ける" : "タイトルに戻る";
  back.classList.toggle("primary", paused);
  back.autofocus = paused;
  $("#courses .home").hidden = !paused;
  $("#progress").textContent =
    stats.cleared + " / " + routes.length + " クリア";
  routes.forEach(([, jp, , stars], i) => {
    const b = document.createElement("button");
    const current = paused && game.stage.id === i + 1;
    const cleared = i < stats.cleared;
    b.disabled = i > stats.cleared;
    let state = "開始";
    if (b.disabled) state = "未解放";
    else if (current) {
      state = "再挑戦";
      b.className = "retry";
    } else if (cleared) {
      state = "クリア済";
      b.className = "cleared";
    } else if (!paused) b.className = "primary";
    b.autofocus = !paused && i === Math.min(stats.cleared, routes.length - 1);
    for (const value of [
      String(i + 1).padStart(2, "0"),
      jp,
      "★".repeat(stars),
      state,
    ]) {
      const span = document.createElement("span");
      span.textContent = value;
      b.append(span);
    }
    b.setAttribute(
      "aria-label",
      i + 1 + " " + jp + " 難易度" + stars + " " + state,
    );
    b.onclick = () => begin(course(i + 1), current);
    list.append(b);
  });
  courses.showModal();
  list
    .querySelector(paused ? ".retry" : "[autofocus]")
    ?.scrollIntoView({ block: "nearest" });
}
function begin(stage, again = false) {
  document.querySelectorAll("dialog[open]").forEach((d) => d.close());
  document.body.classList.remove("opening");
  lives = 3;
  if (
    !stage.id ||
    stage.id !== sweep + 1 ||
    (game.stage.id && game.shots && !game.won)
  )
    sweep = 0;
  restart(stage);
  if (!again) intro = elapsed = 0;
  if (!running) {
    running = true;
    requestAnimationFrame(frame);
  }
  enable();
  tone(440, 660, 0.14);
  tone(660, 880, 0.16, 0.095);
}
function home() {
  document.querySelectorAll("dialog[open]").forEach((d) => d.close());
  sweep = 0;
  restart(generate(seed));
  document.body.className = "opening";
  $("#level").hidden = $("#combo").hidden = $("#intro").hidden = true;
  launch.showModal();
  audio?.mute(true);
  render(game, null, 0, 0, 0);
}
let endingTimer;
function finale() {
  wall($("#roll"), 10);
  ending.showModal();
  $("#ending em").textContent = "ERROR";
  audio?.music(false);
  const last = placard(10);
  $("#lastSign").replaceChildren(last);
  const start = performance.now();
  function tick() {
    if (!ending.open || !last.isConnected || motion.matches) return;
    const t = (performance.now() - start) / 1000 - 5;
    if (t > 0) {
      const wiggle =
        t < 1 ? 0.16 * Math.sin(t * 14) : Math.min(1, (t - 1) * 1.9);
      placard(10, true, wiggle, last);
      if (t > 1.55) {
        tone(174, 826, 0.27);
        return;
      }
    }
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
  endingTimer = setTimeout(() => {
    if (ending.open) {
      $("#ending em").textContent = "COMPLETE";
      tone(523, 1046, 0.46);
    }
  }, 2400);
}
ending.onclose = () => {
  clearTimeout(endingTimer);
  audio?.music(music);
};
document.querySelectorAll(".home").forEach((b) => (b.onclick = home));
document
  .querySelectorAll(".close")
  .forEach((b) => (b.onclick = () => b.closest("dialog").close()));
lost.oncancel = (e) => e.preventDefault();
$("#continue").onclick = () => begin(game.stage, true);
$("#next").onclick = () =>
  game.stage.id === 10 ? finale() : begin(course(game.stage.id + 1));
$("#challenge").onclick = listCourses;
$("#awards").onclick = () => $("#honors").click();
$("#gallery").onclick = () =>
  exhibit(stats.cleared, (p) => {
    $("#dismiss").textContent = "美術館に戻る";
    prepareCard(p, p.seed);
    panel.showModal();
    track({ add: ["photos"] });
  });
$("#settings").onclick = () => {
  $("#rules").hidden = false;
  dialog.showModal();
};
$("#highlight").onclick =
  $("#bestClip").onclick =
  $("#watch").onclick =
  $("#replay").onclick =
    (e) => {
      if (!replay.total) return;
      stages.close();
      replay.start(
        game,
        ["bestClip", "highlight"].includes(e.currentTarget.id),
      );
      $("#stop").hidden = false;
      document.body.classList.add("playing");
    };
$("#stop").onclick = () => {
  replay.copy = null;
  $("#stop").hidden = true;
  document.body.classList.remove("playing");
};
function measure() {
  if (!game.shots || game.rest) return;
  rotation += (dt * Math.abs(game.spin)) / 6.283;
  peaks.spin = Math.max(peaks.spin || 0, rotation);
  peaks.speed = Math.max(peaks.speed || 0, game.v.length());
  peaks.altitude = Math.max(peaks.altitude || 0, game.p.y);
  for (const i of [2, 4, 6, 8, 10])
    peaks.length = Math.max(
      peaks.length || 0,
      game.p.distanceTo(game.nodes[i].p),
    );
}
function announce(label) {
  if (!label) return;
  const toast = $("#toast");
  toast.textContent = label;
  toast.getAnimations().forEach((a) => a.cancel());
  toast.animate(
    [
      { opacity: 1, transform: "translate(-50%,20px) scale(.7)" },
      { opacity: 1, offset: 0.35, transform: "translate(-50%,0) scale(1)" },
      { opacity: 0, transform: "translate(-50%,-30px)" },
    ],
    { duration: 1050, fill: "forwards" },
  );
}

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
  const id = game.stage.id;
  if (kind === "shot") {
    game.force = 0;
    rotation = 0;
    game.backward = game.v.z > 0;
    game.deflected = false;
    track({
      best: { shots: game.shots },
      add: id ? ["attempts"] : game.backward ? ["back"] : [],
    });
  }
  if (kind === "deflect") game.deflected = true;
  if (kind === "fail") {
    audio?.music(music);
    sweep = 0;
    failTime = 1.3;
    lives--;
    lastMiss = { stage: game.stage, phase: phase(game.fired), pull: game.pull };
    track({ add: ["fails"], best: peaks });
    tone(370, 52, 0.53);
    announce(game.failed);
    return;
  }
  if (kind === "bounce" || kind === "deflect" || kind === "snap")
    game.force = strength;
  if (kind === "rescue") chain = 0;
  if (kind === "shot" && game.shots === 2 && stats.run) track({ miss: true });
  if (["snap", "bounce", "ring", "boost", "deflect"].includes(kind)) {
    maxChain = Math.max(maxChain, ++chain);
    game.chain = chain;
    const add = [];
    if (kind === "bounce" || kind === "deflect") add.push("bounces");
    if (kind === "snap") {
      add.push("snaps");
      if (game.deflected) add.push("ricochet");
    }
    if (game.level === 9 && chain >= 10) add.push("elastic");
    track({
      combo: chain,
      ring: kind === "ring",
      best: { ...peaks, level: game.level },
      add,
    });
    if (sound && chain > 1) audio?.effect("combo", chain);
    if (kind === "ring")
      tone(260 + game.level * 66, 900 + game.level * 120, 0.28);
  }

  if (kind === "win" && id) {
    game.result = stamp(id);
    if (sweep + 1 === id && lives === 3) sweep++;
    track({ clear: id, lives, best: { ...peaks, sweep } });
    $("#toast").textContent = "";
    audio?.music(false);
    tone(690, 90, 0.76);
    return;
  }
  if (sound) {
    audio?.effect(kind, chain, strength);
    const device = game.stage.machines?.[game.index - 1]?.type;
    if (kind === "bounce" && ["flush", "jet", "dive"].includes(device))
      audio?.effect("spray", chain);
    if (kind === "snap" || (kind === "bounce" && game.level >= 5))
      audio?.effect("recoil", chain, game.level);
  }
  if (kind === "win") {
    game.result = judge(game);
    collect(game.result, seed, maxChain);
    const inverted = game.nodes[2].p.y < game.p.y;
    track({
      best: { ...peaks, beauty: game.result.beauty },
      add: [
        inverted && "inverted",
        game.result.beauty <= 10 && "abstract",
        inverted && game.result.art >= 95 && "twist",
        game.backward && "backWin",
        game.shots === 1 && !game.level && "nakedAce",
      ].filter(Boolean),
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
    ring: "Lv." + game.level + "　" + levels[game.level],
    bounce: "BOING!",
    rescue: "おかえり！",
  }[kind];
  let trick =
    id && kind === "bounce"
      ? {
          flush: "流されました。",
          car: "歩いてください。",
          belt: "手荷物扱い",
          pan: "両面焼き",
          toast: "焼き上がり！",
          dive: "潜水からの復帰",
          left: "ぼよん",
          right: "ぼよよーん！",
          wheel: "遠心分離中",
          wind: "航空法を確認中",
          cable: "降り方が違います。",
        }[game.stage.machines[game.index - 1]?.type]
      : null;
  if (!trick && kind === "bounce")
    trick =
      game.level >= 6
        ? "超弾性コンボ"
        : chain % 5 === 0
          ? "壁との関係が悪化しています。"
          : rotation >= 5
            ? "首都高スピン"
            : chain >= 3
              ? "人間ピンボール"
              : null;
  if (
    label &&
    (kind === "ring" || kind === "snap" || elapsed - lastTrick > 0.58)
  ) {
    const line = trick || label;
    if (line !== previous || elapsed - lastTrick > 2 || kind === "ring") {
      announce(line + (chain > 1 && kind !== "hook" ? " ×" + chain : ""));
      previous = line;
      lastTrick = elapsed;
    }
  }
}
function cancel() {
  drag = aim = null;
}
canvas.onpointerdown = (e) => {
  if (
    replay.copy ||
    game.failed ||
    (game.stage.id && game.shots) ||
    drag ||
    game.won ||
    e.button !== 0 ||
    stages.open ||
    dialog.open
  )
    return;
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
  drag.powerShot = shot(x, z);
  const power = Math.min(1.7, Math.hypot(x, z));
  aim = power > 0.055 ? game.aim(x, z) : null;
  if (Math.abs(power - drag.power) > 0.1) {
    tone(200 + power * 480, 180 + power * 450, 0.08);
    drag.power = power;
  }
};
canvas.onpointerup = (e) => {
  if (e.pointerId !== drag?.id) return;
  if (ctx && ctx.state !== "running") enable();
  canvas.onpointermove(e);
  if (aim) {
    if (game.stage.id)
      game.pull = Math.round(((drag.powerShot.y - 4) / 12) * 100);
    game.launch(aim);
  }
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
  $("#rules").hidden = !game.stage.id;
  dialog.showModal();
};
$("#close").onclick = () => dialog.close();
$("#reset").onclick = () => {
  if (!game.won && !game.stage.id) {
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
  cardTicket++;
  panel.close();
  if (download.protocol === "blob:") URL.revokeObjectURL(download.href);
  download.removeAttribute("href");
  preview.removeAttribute("src");
  share.hidden = true;
  share.onclick = null;
}
function prepareCard(result, id) {
  clearCard();
  const ticket = cardTicket;
  const name =
    "EXIT-ERROR-" + String(id).padStart(5, "0") + "-" + result.art + "pt.png";
  const card = printCard(result, id);
  $("#save").disabled = true;
  // Prepare the file before the tap so native sharing keeps user activation.
  card.toBlob((blob) => {
    if (ticket !== cardTicket) return;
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
$("#save").onclick = () => {
  $("#dismiss").textContent = "リザルトに戻る";
  panel.showModal();
  track({ add: ["photos"] });
};
$("#dismiss").onclick = () => panel.close();
function updateStage() {
  $("#original").hidden = !seed;
  $("#stage").textContent = "STAGE " + String(seed).padStart(5, "0") + "  ▾";
  $("#number").textContent = String(seed).padStart(5, "0");
}
updateStage();
$("#stage").onclick = () => {
  cancel();
  if (game.stage.id) return listCourses();
  $("#highlight").hidden = !replay.clip;
  $("#watch").hidden = !replay.total;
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
  if (launch.open) seed = id;
  else if (!game.stage.id && id !== seed) switchStage(id);
};
$("#original").onclick = () => switchStage(0);
$("#retry").onclick = $("#again").onclick = () => begin(game.stage, true);
function restart(stage) {
  cancel();
  $("#stop").click();
  if (!game.stage.id && !game.won && game.shots && stats.run)
    track({ miss: true });
  idle.reset();
  $("#unlock").hidden = true;
  stages.close();
  clearCard();
  $("#show").hidden = true;
  $("#toast").textContent = "";
  acc = 0;
  skip();
  game = new Game(event, stage);
  const id = stage.id;
  $("#timing").hidden = true;
  replay = new Replay(stage);
  rotation = failTime = 0;
  peaks = {};
  lastTrick = -10;
  audio?.music(music);
  document.body.classList.toggle("challenge", !!id);
  $("#reset").hidden = !!id;
  $("#bestClip").hidden = true;
  $("#again").textContent = id ? "この面に再挑戦" : "同じ街で再挑戦";
  $("#next").hidden = !id;
  $("#next").textContent = id === 10 ? "エンディング" : "次の看板へ →";
  $("#intro b").textContent = id
    ? stage.jp + "　" + stage.caption
    : "ここがゴール！";
  if (id)
    $("#stage").textContent =
      String(id).padStart(2, "0") + "　" + stage.name + " ▾";
  else updateStage();
  $("#level").hidden = false;
  let best = "";
  if (!id)
    try {
      best =
        JSON.parse(
          localStorage.getItem(
            (seed ? "exit-error-v3-" : "exit-error-v2-") + seed,
          ),
        )?.best || "";
    } catch {}
  game.best = best;
  $("#banner").textContent = id ? "PERFECT FIT!" : "HOLE IN ONE";
  $("#insight").hidden = true;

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
  else if ($("dialog[open]")) render(game, null, elapsed, win, 0);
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
  const id = game.stage.id;
  if (replay.copy) {
    const t = replay.sample(d);
    render(replay.copy, null, replay.copy.time, replay.copy.result ? t : 0, d);
    if (t > (replay.copy.result ? (id ? 3.2 : 1.35) : 0.05)) $("#stop").click();
  } else if (!$("dialog[open]")) {
    if (game.failed && (failTime -= d) <= 0) {
      if (!lives) {
        $("#lost p").textContent = game.stage.jp + "　" + game.failed;
        lost.showModal();
      } else restart(game.stage);
      requestAnimationFrame(frame);
      return;
    }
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
    if ((!drag || id) && !game.won && !game.failed) {
      const slow =
        game.shots === 1 && game.relay === 2 && game.p.z < goal[2] + 7;
      const approaching = game.approaching;
      if (approaching && !game.hushed) {
        game.hushed = true;
        audio?.music(false);
        tone(1174, 145, 0.71);
      }
      acc += d * (approaching ? 0.29 : slow ? 0.35 : 1);
      while (acc >= dt) {
        idle.tick(game, dt, !motion.matches && !touring);
        game.step(idle);
        measure();
        replay.capture(game);
        if (game.failed || game.won) {
          acc = 0;
          break;
        }
        acc -= dt;
      }
    }
    if (game.rest && !game.won) game.chain = chain = 0;
    $("#level").hidden = touring || game.won;
    write(
      "#level",
      id
        ? game.stage.jp + "　" + game.index + " / " + game.stage.machines.length
        : districts[game.stage.district] +
            "　Lv." +
            game.level +
            " " +
            levels[game.level] +
            (game.best ? "　BEST " + game.best + "投" : ""),
    );
    if (
      Math.floor(elapsed) !== Math.floor(elapsed - d) &&
      game.shots &&
      !game.won &&
      !game.rest
    ) {
      track({ best: peaks });
      if (elapsed - lastTrick > 2.5 && !game.failed) {
        const line =
          game.p.y > 32
            ? "航空法の確認が必要です。"
            : game.pin
              ? "身長はただいま推定中。"
              : game.v.length() > 52
                ? "重力が退職しました。"
                : Math.abs(game.spin) > 19
                  ? "空中大回転"
                  : null;
        if (line && line !== previous) {
          announce(line);
          previous = line;
          lastTrick = elapsed;
        }
      }
    }
    $("#combo").hidden = chain < 2 || game.won;
    if (chain >= 2) write("#combo", chain + " COMBO");

    if (game.won && id) {
      const lock = id === 10 ? 2.66 : 2.12;
      if (win < 0.63 && win + d >= 0.63) {
        tone(730, 1620, 0.14);
        tone(1560, 2200, 0.25, 0.12);
      }
      $("#insight").hidden = win < 0.63 || win > 1.16;
      if (win < lock && win + d >= lock) {
        $("#show").hidden = false;
        burst(game.target, id === 10 ? 72 : 34, true);
        if (sound) audio?.effect("fit", chain);
        audio?.music(music);
      }
      win += d;
      $("footer").hidden = true;
      if (win > lock + 0.9 && $("section").hidden) {
        $("section h2").textContent = game.stage.jp + "　CLEAR";
        $("section p").textContent = game.stage.caption;
        $("section small").textContent =
          "1 SHOT　/　" + maxChain + " COMBO　/　残機 " + lives;
        $("section").hidden = false;
        if (id === 10) finale();
      }
    } else if (game.won) {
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
        $("#bestClip").hidden = !replay.clip;
        prepareCard(game.result, seed);
      }
    }
    $("#hint").hidden =
      !!game.failed || touring || game.won || (!drag && game.shots > 0);
    $("#hint").classList.toggle("aiming", !!aim);
    const timing = $("#timing");
    timing.hidden =
      !id ||
      touring ||
      !!game.shots ||
      !game.stage.machines.some((m) => m.travel);
    if (!timing.hidden) {
      const showMiss = lastMiss?.stage === game.stage;
      timing.style.setProperty("--phase", 100 * phase(game.time) + "%");
      timing.style.setProperty(
        "--last",
        showMiss ? 100 * lastMiss.phase + "%" : "-10%",
      );
      write(
        "#timing span",
        showMiss ? "前回 " + lastMiss.pull + "%" : "装置の周期",
      );
    }
    const m = game.stage.machines?.[0];
    const crossing = id && aim?.z < 0 ? (m.z - game.p.z) / aim.z : 0;
    const linedUp =
      crossing > 0 &&
      Math.hypot(
        aim.x * crossing - m.x - offset(m, game.time + crossing),
        game.p.y + aim.y * crossing - 12 * crossing * crossing - m.y,
      ) < m.r;
    $("#hint").classList.toggle("ready", !!linedUp);
    const power = drag?.powerShot;
    const over = power && power.y > 16.05;
    $("#hint").classList.toggle("over", !!over);
    write(
      "#hint span",
      aim
        ? (id
            ? linedUp
              ? "射程内　"
              : "ねらう　"
            : over
              ? "暴走！　"
              : "はなして発射　") +
            Math.round((Math.hypot(power.x, power.z) / 16) * 100) +
            "%"
        : id
          ? "金の輪を狙って引っぱる"
          : "引っぱって、はなす",
    );
    write(
      "#shots",
      id ? "♥".repeat(lives) : String(game.shots).padStart(2, "0"),
    );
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
$("#start").onclick = () => begin(generate(seed));
launch.showModal();
render(game, null, 0, 0, 0);
