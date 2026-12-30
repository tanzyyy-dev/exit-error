import { offset } from "./course.js";
// Local Z points towards the launch platform. Batch each moving assembly separately.
export function workshop(
  stage,
  { box, disc, hoop, section, batch, sphere, print },
) {
  const c = stage.color,
    w = 0xffffff,
    d = 0x223444,
    y = 0xffac16,
    water = 0x22cced;
  section();
  // The floor is a scale reference during fast flight. Keep its entire
  // surface in one draw call, including the street furniture.
  const theme = stage.id;
  for (let z = -6; z > stage.goal[2]; z -= 12) {
    box(
      0,
      0.04,
      z,
      46,
      0.07,
      11.95,
      stage.id === 3 || stage.id === 7 ? d : stage.id === 4 ? water : w,
    );
    if (theme === 1) {
      for (let j = -18; j <= 18; j += 3) box(j, 0.09, z, 0.04, 0.04, 12, c);
      for (let j = -6; j < 6; j += 3) box(0, 0.09, z + j, 42, 0.04, 0.04, c);
    }
    if (theme === 3) {
      for (const x of [-7, 7]) box(x, 0.1, z, 0.22, 0.05, 6, w);
      if (z === -30)
        for (let x = -18; x <= 18; x += 3) box(x, 0.11, z, 1.8, 0.05, 8, w);
    }
    if (theme === 4)
      for (let x = -16; x <= 16; x += 8) {
        box(x, 0.1, z, 0.5, 0.07, 12, c);
        for (let k = -5; k <= 5; k += 2)
          box(x + 4, 0.32, z + k, 0.38, 0.4, 1.82, k % 3 ? w : y);
      }
    if (theme === 7) {
      box(0, 0.12, z, 1.1, 0.1, 8, w);
      for (const x of [-12, 12])
        for (const j of [-4, 0, 4]) box(x, 0.16, z + j, 1.3, 0.1, 1.3, y);
    }
    if (theme === 8)
      for (let j = -20; j < 22; j += 4)
        for (let k = -4; k <= 4; k += 4) {
          if ((j + k + z - 2) % 8 === 0)
            box(j, 0.1, z + k, 4, 0.07, 4, 0xffd4ad);
        }
    for (const side of [-1, 1]) {
      box(22 * side, 0.25, z, 1, 0.5, 11.95, c);
      box(18 * side, 0.09, z, 0.25, 0.09, 7, y);
      box(25 * side, 3, z, 1.2, 6, 1.2, c);
      const x = side * 25;
      if (theme === 2) {
        for (let j = -1; j <= 1; j++) {
          box(x, 4.5, z + j * 3.8, 3, 9, 3.65, j ? c : 0x9961aa);
          for (let n = 0; n < 3; n++)
            box(x - side * 1.52, 7 + n * 0.32, z + j * 3.8, 0.1, 0.11, 2, w);
        }
      } else if (theme === 5 || theme === 6) {
        for (const k of [-3, 3]) {
          hoop(x, 3, z + k, 2.78, 0.2, c).rotation.y = Math.PI / 2;
          box(x, 3, z + k, 0.15, 5.3, 0.15, d);
          box(x, 3, z + k, 0.15, 0.15, 5.3, d);
        }
        box(x, 6, z, 0.7, 0.48, 8, y);
      } else if (theme === 9) {
        for (let j = 0; j < 3; j++) {
          const rad = 6 + ((j - z) % 5);
          sphere(side * (32 + j * 5), 1, z, rad, j === 1 ? 0xb6dbed : w);
        }
        for (let j = 0; j < 4; j++)
          disc(25 * side, 5 + 2 * j, z, 5 - j, 2.1, w);
      } else if (theme === 10) {
        for (let k = 0; k < 3; k++)
          for (let s of [-1, 1])
            box(x, 4 + s, z + 3 * k - 3, 1, 0.66, 3, w).rotation.x = -s * 0.72;
      } else box(25 * side, 7, z, 2, 2, 2, w);
    }
  }
  batch();
  return stage.machines.map((m, i) => {
    const root = section(),
      t = m.type;
    const axis = (r, h, col, z = 0) => {
      const a = disc(0, 0, z, r, h, col);
      a.rotation.x = Math.PI / 2;
      return a;
    };
    const ring = hoop(0, 0, 0.32, m.r, 0.094, y);
    ring.renderOrder = 3;
    ring.material.depthTest = false;
    ring.material.depthWrite = false;
    const forecast = hoop(0, 0, 0.32, m.r * 0.96, 0.04, 0x00eb95);
    forecast.material.depthTest = false;
    forecast.renderOrder = 4;
    forecast.material.depthWrite = false;
    section(root);
    if (!["sky", "float", "flip", "cable", "left", "right"].includes(t)) {
      disc(0, -m.y / 2, -1, 0.48, m.y, d);
      disc(0, -m.y + 0.28, -1, 2, 0.55, c);
    }
    if (t === "cable") {
      box(0, 4.5, 0, 32, 0.2, 0.2, d);
      for (const s of [-1, 1]) box(s * 4, 2, 0, 0.22, 5, 0.22, d);
    }
    if (t === "belt" || t === "sort") {
      for (const j of [-1, 1]) {
        box(3 * j, 0.02, -2, 1.6, 1.8, 2.5, y);
        box(3 * j, 1, -2, 0.8, 0.3, 0.25, d);
      }
    }
    if (t === "left") {
      sphere(3, 5, -5, 2.35, c);
      box(3, -0.4, -5, 7, 6, 2, c);
      for (let k = 0; k < 6; k++)
        box(3, -3 - k * 0.7, -5, 7 + k, 1, 3 + k * 0.68, c);
      for (let s of [-1, 1])
        box(3 + s * 5, 0.1, -5, 1.45, 7, 2, c).rotation.z = s * 0.4;
    }
    if (t === "locker")
      for (let j = -1; j <= 1; j++) {
        box(j * 4, 0, -2, 3.9, 10, 2, c);
        for (let k = 0; k < 3; k++)
          box(j * 4, 3 + k * 0.31, -0.95, 2.3, 0.1, 0.1, d);
      }
    if (t === "signal" || t === "barrier") {
      box(-4, 1, 0, 2, 5.5, 1, d);
      for (let j = 0; j < 3; j++)
        sphere(-4, 2.6 - j * 1.6, 0.55, 0.64, [0xff4330, y, 0x00ed97][j]);
    }
    if (t === "flush" || t === "jet") {
      box(-3, 1, -2, 0.8, 6, 0.8, d);
      box(-1.5, 4, -2, 3.8, 0.8, 0.8, d);
      disc(0, 2, -2, 0.62, 4, water);
    }
    batch();
    const a = section(root);
    if (["wheel", "gear", "wind", "flip", "pedal", "whisk"].includes(t)) {
      hoop(0, 0, 0, 3.65, 0.41, d);
      hoop(0, 0, 0, 3.2, 0.14, c);
      axis(0.79, 1.4, y);
      for (let j = 0; j < 12; j++) {
        const b = (j * Math.PI) / 6;
        box(
          1.76 * Math.sin(b),
          1.76 * Math.cos(b),
          0,
          t === "wind" ? 1.1 : 0.17,
          3.3,
          0.26,
          t === "wind" ? c : w,
        ).rotation.z = -b;
        if (t === "gear" || (t === "pedal" && j % 6 === 0))
          box(4 * Math.sin(b), 4 * Math.cos(b), 0, 1, 1, 1.6, y).rotation.z =
            -b;
      }
    } else if (
      m.mode === "slide" ||
      ["jump", "board", "tilt", "lift", "cross"].includes(t)
    ) {
      const slope = section(a);
      slope.rotation.x = t === "jump" ? 0.48 : m.mode === "slide" ? -0.32 : 0;
      slope.position.set(0, -1.86, -2);
      box(0, 0, 0, 8, 0.55, 11, t === "snow" ? w : c);
      for (let j = -4; j <= 4; j++)
        box(
          0,
          0.3,
          j,
          t === "cross" ? 8 : 3,
          0.04,
          t === "cross" ? 0.62 : 0.14,
          t === "snow" ? c : w,
        );
      for (let s of [-1, 1]) box(3.8 * s, 0.43, 0, 0.32, 0.9, 11, y);
      batch();
    } else if (t === "roll") {
      axis(3, 4, w);
      axis(1.24, 4.1, d);
      axis(0.84, 4.2, c);
      box(2.88, -2.2, 0, 0.18, 4.4, 4, w);
    } else if (t === "hanger") {
      hoop(0, 2, 0, 0.82, 0.19, y);
      for (let s of [-1, 1])
        box(1.86 * s, 0.12, 0, 4.55, 0.4, 0.5, c).rotation.z = -s * 0.55;
      box(0, -1, 0, 8, 0.4, 0.5, y);
    } else if (t === "car") {
      box(0, -2, 0, 9, 2.3, 4, c);
      box(0, -0.5, 0, 5, 1.7, 3.9, d);
      for (let s of [-1, 1])
        for (let k of [-1, 1]) sphere(2.7 * s, -3, 1.7 * k, 1, d);
    } else if (
      t === "left" ||
      t === "right" ||
      t === "snowball" ||
      t === "spring"
    ) {
      sphere(
        0,
        -0.8,
        -0.8,
        2.85,
        t === "snowball" ? w : t === "spring" ? y : 0xff84ba,
      );
      hoop(0, -0.8, -0.8, 2.86, 0.1, c);
    } else if (t === "fork" || t === "toast") {
      box(0, -2, 0, 7, 3, 3, c);
      if (t === "fork")
        for (let j = -2; j <= 2; j++) box(j * 1.52, 1, 0, 0.42, 5, 0.62, y);
      else {
        box(0, -0.46, 0, 6, 0.2, 1, d);
        box(0, 0.42, 0, 4, 2, 0.81, y);
      }
    } else if (t === "turn") {
      disc(0, -1.3, 0, 4, 0.78, c);
      for (let k = -2; k <= 2; k++) box(k, -0.89, 0, 0.3, 0.14, 5, w);
    } else if (t === "saddle") {
      sphere(0, -1, 0, 2, d).scale.set(3.6, 1, 1.92);
      sphere(0, -1, 1.72, 1, d).scale.set(1.15, 0.86, 2.6);
    } else if (t === "locker" || t === "signal") {
      box(0, 0, 0, 4, 8, 0.4, t === "signal" ? c : w);
      print(0, 0, 0.25, 3, 2.4, "→", "#ff7120");
    } else if (m.mode === "hook") {
      box(0, 0, 0, 10, 0.6, 1, c);
      for (let j = -4; j <= 4; j += 2) box(j, 0, 0, 0.83, 0.64, 1.08, y);
      for (let s of [-1, 1]) box(s * 4.8, 0.65, 0, 0.48, 1.85, 1, c);
    } else if (t === "sky" || t === "float") {
      hoop(0, 0, 0, 3.65, 0.86, c);
      for (let j = 0; j < 4; j++)
        sphere(
          3.65 * Math.sin(j * 1.571),
          3.65 * Math.cos(j * 1.571),
          0,
          0.9,
          w,
        );
    } else {
      const pan = ["pan", "spoon", "plate"].includes(t);
      disc(0, -1.8, 0, 3.9, 1, pan ? d : c);
      hoop(0, -1.22, 0, 3.32, 0.48, w).rotation.x = 1.571;
      disc(0, -1.24, 0, 2.92, 0.23, pan ? y : water);
      if (t === "pan" || t === "spoon") box(5, -1.8, 0, 6, 0.58, 1, d);
      if (t === "seat") box(0, 0.6, -3, 6, 5, 1, w);
      if (t === "dive")
        for (let k = 0; k < 4; k++)
          hoop(0, -1.26, k * 1.8 - 3, 2.45, 0.16, water).rotation.x = 1.57;
    }
    batch();
    const depthLimit = t === "left" ? 5 : m.mode === "slide" ? 7 : 3;
    return (g, tour, aim) => {
      root.position.set(m.x + offset(m, g.time), m.y, m.z);
      root.visible =
        (tour || m.z <= g.p.z + depthLimit) &&
        Math.abs(m.z - g.p.z) < (tour ? 350 : 115);
      ring.visible = root.visible && !tour && g.index === i;
      ring.position.z = 0.42;
      forecast.visible = !!(ring.visible && aim && aim.z < 0 && m.travel);
      if (forecast.visible)
        forecast.position.x =
          offset(m, g.time + (m.z - g.p.z) / aim.z) - offset(m, g.time);
      const age = g.time - g.hits[i],
        u = age >= 0 ? age : 10;
      const pulse = Math.sin(Math.min(Math.PI, u * 16));
      if (t === "left" || t === "right") {
        const s = Math.sin(u * 20) * Math.exp(-4 * u) * (g.forces[i] || 0.74);
        a.scale.set(1 + s * 0.52, 1 - s, 1 + s * 0.41);
      }
      if (t === "lift")
        a.position.y = 9 * Math.min(1, u / 0.64) * (age >= 0 ? 1 : 0);
      if (t === "board" || t === "spoon" || t === "jump")
        a.rotation.x = -0.51 * pulse;
      if (t === "dive") {
        a.position.y = 0.54 * Math.sin(g.time * 4);
        a.rotation.z = 0.16 * Math.sin(g.time * 3);
      }
      if (t === "pan") a.rotation.x = pulse * 0.88;
      if (t === "locker") a.rotation.y = 1.1 * Math.sin(g.time * 2.7) + pulse;
      if (t === "spoon") a.scale.set(0.67, 1, 1.14);
      if (t === "pan" || t === "toast") a.position.y = pulse * 1.4;
      if (t === "tilt" || t === "cross" || t === "barrier")
        a.rotation.z = 0.44 * Math.sin(g.time * 3);
      if (["hanger", "signal", "plate", "turn"].includes(t))
        a.rotation.y = g.time * 2;
      if (
        ["roll", "wheel", "wind", "gear", "pedal", "whisk", "flip"].includes(t)
      )
        a.rotation.z = g.time * (t === "wind" ? 8 : 2.4);
    };
  });
}
