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
  // Leave headroom for the spring transients. A single short stereo echo
  // gives the band a room without putting the wind and impacts in it.
  const duck = ctx.createGain(),
    echo = ctx.createDelay(),
    wet = ctx.createGain();
  echo.delayTime.value = (60 / 132) * 0.75;
  wet.gain.value = 0.135;
  music.connect(duck).connect(master);
  const roomPan = ctx.createStereoPanner();
  roomPan.pan.value = 0.38;
  music.connect(echo).connect(wet).connect(roomPan).connect(duck);
  function voice(harmonics) {
    return ctx.createPeriodicWave(
      new Float32Array(harmonics.length),
      Float32Array.from(harmonics),
    );
  }
  const instruments = {
    reed: voice([0, 1, 0.4, 0.52, 0.17, 0.11, 0.09, 0.055]),
    keys: voice([0, 1, 0.14, 0.29, 0.06, 0.03, 0.018]),
    pluck: voice([0, 1, 0.45, 0.19, 0.13, 0.07, 0.04]),
  };
  const noise = ctx.createBuffer(
    1,
    Math.ceil(ctx.sampleRate * 0.16),
    ctx.sampleRate,
  );
  const data = noise.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  // Smooth, continuous air layers. No new nodes are created on a speed change.
  const wind = ctx.createBufferSource(),
    rush = ctx.createBiquadFilter(),
    air = ctx.createGain(),
    whistle = ctx.createOscillator(),
    whistleGain = ctx.createGain(),
    pan = ctx.createStereoPanner();
  wind.buffer = noise;
  wind.loop = true;
  rush.type = "bandpass";
  rush.Q.value = 1.35;
  air.gain.value = whistleGain.gain.value = 0;
  wind.connect(rush).connect(air).connect(pan);
  whistle.connect(whistleGain).connect(pan);
  pan.connect(master);
  wind.start();
  whistle.start();
  function flight(game, flying, now) {
    const v = game.v;
    const speed = flying ? v.length() : 0;
    const fast = Math.max(0, Math.min(1, (speed - 16) / 22));
    const breeze = Math.max(0, Math.min(1, (speed - 6) / 26));
    air.gain.setTargetAtTime(0.17 * breeze, now, 0.06);
    rush.frequency.setTargetAtTime(510 + 2200 * breeze, now, 0.07);
    pan.pan.setTargetAtTime(Math.tanh((v.x || 0) / 28) * 0.6, now, 0.075);
    const flutter = 1 + 0.015 * Math.sin(now * (24 + Math.abs(game.spin)));
    whistle.frequency.setTargetAtTime(
      (650 + 1080 * fast + Math.max(-130, Math.min(130, v.y * 5))) * flutter,
      now,
      0.065,
    );
    whistleGain.gain.setTargetAtTime(0.048 * fast * fast, now, 0.045);
    duck.gain.setTargetAtTime(1 - 0.27 * fast, now, 0.15);
  }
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
    gain.gain.linearRampToValueAtTime(
      volume,
      time + (type === "reed" ? 0.024 : 0.006),
    );
    if (instruments[type]) {
      gain.gain.exponentialRampToValueAtTime(
        volume * (type === "pluck" ? 0.22 : 0.47),
        time + duration * 0.48,
      );
    }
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
      if (instruments[type]) o.setPeriodicWave(instruments[type]);
      else o.type = type;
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
    next = 0;
  function step(i, t) {
    const bar = Math.floor(i / 8) % 8,
      part = Math.floor(i / 64) % 4;
    const [root, ...tones] = bars[bar],
      beat = i % 8;
    const note = [0, ...tones];
    const play = (n, len, vol, type = "triangle") =>
      sound([semitone(n)], t, len, vol, type, music);
    const fill = bar % 4 === 3 && beat >= 5;
    // Walking bass, brushed backbeat and syncopated electric piano.
    if (beat % 2 === 0) {
      const walk =
        part === 2 ? [0, 12, 7, tones[2]] : [0, 7, tones[2], tones[0]];
      play(root + walk[beat / 2], 0.48, 0.152, "pluck");
      if (beat === 0 || beat === 4)
        sound([155, 63, 44], t, 0.25, 0.235, "sine", music);
      else {
        sound([210, 145], t, 0.13, 0.098, "sine", music);
        sound([], t, 0.15, 0.14, "noise", music);
      }
    } else {
      sound([], t, beat === 7 ? 0.15 : 0.067, 0.087, "noise", music);
      if (beat === 1 || beat === 5 || (part === 3 && beat === 7))
        for (const n of tones)
          play(root + n + 12, beat === 5 ? 0.48 : 0.29, 0.056, "keys");
    }
    if (fill) {
      sound([275 - (beat - 5) * 53, 94], t, 0.18, 0.11, "triangle", music);
      sound([], t + 0.09, 0.06, 0.072, "noise", music);
    }
    const degree = motifs[(bar + 2 * part) % 8][beat];
    if (degree !== undefined && (part !== 2 || bar % 2)) {
      const key = root + note[degree] + (part === 1 ? 12 : 24);
      const freq = semitone(key);
      if (part === 1 || part === 3)
        sound(
          [freq * 0.965, freq, freq * 1.004, freq],
          t,
          0.32,
          0.082,
          "reed",
          music,
        );
      else {
        play(key, 0.51, 0.103, "keys");
        sound([freq * 3.02], t, 0.135, 0.028, "sine", music);
      }
    }
  }
  // A fast pitch scoop, then a decaying spring. The second partial
  // dies first, leaving a softer, lower ringing tail.
  function boing(strength, chain, kind) {
    const weight = Math.min(1, Math.max(0, strength / 40));
    const base =
      (kind === "snap" ? 320 : kind === "deflect" ? 163 : 217) *
      (1 + 0.032 * Math.min(chain, 9));
    const duration = 0.51 + 0.39 * weight;
    const now = ctx.currentTime;
    for (const partial of [1, 2.08]) {
      const osc = ctx.createOscillator(),
        env = ctx.createGain();
      const pitch = new Float32Array(96);
      for (let i = 0; i < pitch.length; i++) {
        const x = i / (pitch.length - 1);
        pitch[i] =
          base *
          partial *
          (1 +
            (0.6 + 0.33 * weight) *
              Math.exp(-3.4 * x) *
              Math.sin(x * 29 - 1.08));
      }
      osc.frequency.setValueCurveAtTime(pitch, now, duration);
      env.gain.setValueAtTime(0.001, now);
      env.gain.linearRampToValueAtTime(
        (partial === 1 ? 0.24 : 0.092) * (0.7 + 0.3 * weight),
        now + 0.008,
      );
      env.gain.exponentialRampToValueAtTime(
        0.04,
        now + duration * (partial === 1 ? 0.54 : 0.19),
      );
      env.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      osc.connect(env).connect(master);
      osc.start(now);
      osc.stop(now + duration);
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
      flight(game, flying, now);
    },
    effect(kind, chain, strength = 20) {
      const s = 1 + Math.min(6, chain) * 0.075;
      if (kind === "spray") {
        glide([], 0.45, 0.17, 0, "noise");
        for (let n = 0; n < 6; n++)
          glide([270 + n * 89, 599 + n * 135], 0.08, 0.11, n * 0.04, "sine");
      }
      if (kind === "recoil")
        glide(
          [176, 735 + strength * 90, 320, 1420 + strength * 85, 288],
          0.33,
          0.13,
          0.14,
          "sine",
        );
      if (kind === "combo")
        glide(
          [
            semitone(60 + Math.min(26, chain)),
            semitone(67 + Math.min(26, chain)),
          ],
          0.13,
          0.085,
          0.03,
          "keys",
        );
      if (kind === "fit") {
        glide([], 0.048, 0.31, 0, "noise");
        glide([260, 46], 0.099, 0.36);
        [0, 7, 12, 16].forEach((n, i) =>
          glide([semitone(68 + n)], 0.68, 0.14, 0.05 * i, "keys"),
        );
      }
      if (kind === "shot") {
        glide([93, 125, 980, 560, 1660], 0.44, 0.23);
        glide([74, 31], 0.18, 0.32, 0, "sine");
      }
      if (kind === "hit") {
        glide([202, 48, 112, 38], 0.24, 0.29);
        glide([], 0.1, 0.11, 0, "noise");
      }
      if (kind === "bounce" || kind === "deflect" || kind === "snap") {
        boing(strength, chain, kind);
        glide([123, 42], 0.19, 0.27, 0, "sine");
        glide([], 0.076, 0.11, 0, "noise");
      }
      if (kind === "award") {
        [0, 7, 12, 16].forEach((n, i) =>
          glide([semitone(72 + n)], 0.48, 0.092, 0.12 + i * 0.065, "keys"),
        );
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
