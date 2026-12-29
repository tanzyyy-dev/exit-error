// Original swung score. Schedule against the audio clock, independent of rendering.
const semitone = (n) => 440 * 2 ** ((n - 69) / 12);
const bars = [
  [38, 3, 7, 10],
  [43, 4, 7, 10],
  [36, 4, 7, 11],
  [45, 3, 7, 10],
  [41, 4, 7, 9],
  [40, 4, 7, 10],
  [45, 3, 7, 10],
  [45, 4, 7, 10],
];
const motifs = [
  [0, , 1, 2, , 3, 2],
  [, 1, , 0, 2, , , 1],
  [2, 3, , , 1, , 0, 1],
  [, , 3, 2, 1, , ,],
  [0, , 2, , 3, 2, 1],
  [, 2, 1, , 0, , 2],
  [3, , 2, 1, , 0, , 1],
  [0, , , 2, 1, , 0],
];
export function orchestra(ctx) {
  const master = ctx.createGain(),
    music = ctx.createGain();
  master.gain.value = 0.68;
  master.connect(ctx.destination);
  music.connect(master);
  const noise = ctx.createBuffer(
    1,
    Math.ceil(ctx.sampleRate * 0.16),
    ctx.sampleRate,
  );
  const data = noise.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  function sound(
    notes,
    time,
    duration,
    volume,
    type = "triangle",
    bus = master,
  ) {
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(volume, time + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + duration);
    const hiss = type === "noise";
    const o = hiss ? ctx.createBufferSource() : ctx.createOscillator();
    if (hiss) {
      o.buffer = noise;
      const f = ctx.createBiquadFilter();
      f.type = "highpass";
      f.frequency.value = 3400;
      o.connect(f).connect(gain);
    } else {
      o.type = type;
      o.frequency.setValueAtTime(notes[0], time);
      for (let j = 1; j < notes.length; j++)
        o.frequency.exponentialRampToValueAtTime(
          notes[j],
          time + (duration * 0.77 * j) / (notes.length - 1),
        );
      o.connect(gain);
    }
    gain.connect(bus);
    o.start(time);
    o.stop(time + duration + 0.01);
  }
  let index = 0,
    next = 0,
    lastAir = 0;
  function step(i, t) {
    const bar = Math.floor(i / 8) % 8,
      part = Math.floor(i / 64) % 4;
    const [root, ...tones] = bars[bar],
      beat = i % 8;
    const note = [0, ...tones];
    const play = (n, len, vol, type = "triangle") =>
      sound([semitone(n)], t, len, vol, type, music);
    if (beat % 2 === 0) {
      const walk = [0, 7, 12, tones[0]];
      play(root + walk[beat / 2], 0.54, 0.155);
      sound([137, 53, 41], t, 0.18, 0.11, "sine", music);
    } else {
      sound([], t, 0.075, 0.054, "noise", music);
      if (beat === 1 || beat === 5 || (part === 3 && beat === 7))
        for (const n of tones) play(root + n + 12, 0.32, 0.052);
    }
    if (beat === 2 || beat === 6) sound([], t, 0.15, 0.078, "noise", music);
    const degree = motifs[(bar + 2 * part) % 8][beat];
    if (degree !== undefined && (part !== 2 || bar % 2)) {
      const key = root + note[degree] + (part === 1 ? 12 : 24);
      play(key, 0.46, 0.104, part === 1 ? "triangle" : "sine");
      play(key + 12, 0.19, 0.032, "sine");
    }
  }
  const glide = (curve, duration, vol = 0.22, delay = 0, type = "triangle") =>
    sound(curve, ctx.currentTime + delay, duration, vol, type);
  return {
    glide,
    mute(off) {
      master.gain.setTargetAtTime(off ? 0 : 0.68, ctx.currentTime, 0.012);
    },
    music(on) {
      music.gain.setTargetAtTime(on ? 1 : 0, ctx.currentTime, 0.03);
    },
    tick(game, flying) {
      const now = ctx.currentTime;
      if (next < now) next = now + 0.012;
      while (next < now + 0.18) {
        step(index, next);
        next += ((index++ % 2 ? 0.42 : 0.58) * 60) / 132;
      }
      if (flying && game.v.length() > 9 && now > lastAir) {
        const pitch = Math.max(
          100,
          360 + game.v.y * 8 + Math.abs(game.spin) * 10,
        );
        glide(
          [pitch, pitch * 1.4, pitch * 0.85, pitch * 1.18, pitch * 0.65],
          0.26,
          0.059,
          0,
          "sine",
        );
        lastAir = now + 0.37 - Math.min(0.15, Math.abs(game.spin) * 0.009);
      }
    },
    effect(kind, chain) {
      const s = 1 + Math.min(6, chain) * 0.075;
      if (kind === "shot") {
        glide([93, 125, 980, 560, 1660], 0.44, 0.23);
        glide([74, 31], 0.18, 0.32, 0, "sine");
      }
      if (kind === "hit") {
        glide([202, 48, 112, 38], 0.24, 0.29);
        glide([], 0.1, 0.11, 0, "noise");
      }
      if (kind === "bounce" || kind === "deflect" || kind === "snap") {
        glide(
          [95, 760, 107, 603, 169, 447, 212, 340].map((n) => n * s),
          0.66,
          0.33,
        );
        glide([84, 36], 0.26, 0.31, 0, "sine");
        glide([1030, 640, 1340], 0.15, 0.12, 0.18, "sine");
      }
      if (kind === "hook") glide([390, 440, 367, 495, 452, 820], 0.47);
      if (kind === "boost") glide([210, 1920, 940, 2240], 0.46);
      if (kind === "rescue") glide([570, 124, 209, 51], 0.65);
      if (kind === "ring") {
        glide([410 * s, 1390 * s], 0.17, 0.17);
        glide([130, 420, 110, 347, 157, 255], 0.48, 0.23, 0.09);
      }
      if (kind === "win") {
        glide([170, 42], 0.18, 0.3);
        for (let j = 0; j < 3; j++)
          glide(
            [460 + j * 195, 420 + j * 195],
            0.24,
            0.19,
            0.32 + j * 0.09,
            "sine",
          );
        glide([220, 110, 46], 0.34, 0.22, 0.78);
      }
    },
  };
}
