import { offset } from "./course.js";
import { workshop } from "./machines.js";
import { placard } from "./signs.js";
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
import { jointRadius, limbRadius } from "./result.js";
import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

import { edges, pose, surface, gravity, tension } from "./physics.js";
const V = T.Vector3,
  white = 0xf8faf8,
  gray = 0xc7d4d6,
  ink = 0x233739,
  green = 0x00b870,
  orange = 0xff672b;
const cube = new T.BoxGeometry(),
  ball = new T.SphereGeometry(1, 20, 14),
  cylinder = new T.CylinderGeometry(1, 1, 1, 16);
const mat = (color) => new T.MeshStandardMaterial({ color, roughness: 0.58 });
const scene = new T.Scene(),
  camera = new T.PerspectiveCamera(48, 1, 0.1, 420);
const renderer = new T.WebGLRenderer({ antialias: true, alpha: false });
document.body.prepend(renderer.domElement);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = T.PCFShadowMap;
scene.background = new T.Color(0xc2edea);
scene.fog = new T.FogExp2(0xd5efee, 0.0185);
const sun = new T.DirectionalLight(0xfff9eb, 2.05);
sun.position.set(-26, 40, 19);
sun.castShadow = true;
Object.assign(sun.shadow.camera, {
  left: -44,
  right: 44,
  top: 46,
  bottom: -46,
  near: 0.1,
  far: 155,
});
sun.shadow.mapSize.set(1536, 1536);
sun.shadow.normalBias = 0.035;
sun.shadow.bias = -0.00025;
sun.shadow.radius = 2;
sun.target.position.set(0, 0, -26);
sun.position.set(-42, 70, 4);
scene.add(sun, sun.target, new T.HemisphereLight(0xf2ffff, 0xb6cad3, 1.86));
function mesh(geo, color, x = 0, y = 0, z = 0, parent = scene) {
  const m = new T.Mesh(geo, color.isMaterial ? color : mat(color));
  m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = true;
  parent.add(m);
  return m;
}
let group = scene;
function box(x, y, z, w, h, d, col = white) {
  const m = mesh(cube, col, x, y, z, group);
  m.scale.set(w, h, d);
  return m;
}
function disc(x, y, z, r, h, col) {
  let m = mesh(cylinder, col, x, y, z, group);
  m.scale.set(r, h, r);
  return m;
}
function hoop(x, y, z, r, t, col) {
  const m = mesh(new T.TorusGeometry(r, t, 8, 64), col, x, y, z, group);
  return m;
}
function print(x, y, z, w, h, str, col = "#008754", bg = null, flat = false) {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext("2d");
  if (bg) {
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 512, 256);
  }
  ctx.fillStyle = col;
  ctx.font = "1000 214px Arial, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(str, 256, 139, 484);
  const map = new T.CanvasTexture(c);
  map.colorSpace = T.SRGBColorSpace;
  const m = mesh(
    new T.PlaneGeometry(w, h),
    new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false }),
    x,
    y,
    z,
    group,
  );
  m.castShadow = false;
  if (flat) m.rotation.x = -Math.PI / 2;
}
function batch() {
  const list = [];
  for (const m of [...group.children]) {
    if (!m.isMesh || m.material.map) continue;
    m.updateMatrix();
    const geo = m.geometry.clone().applyMatrix4(m.matrix),
      count = geo.attributes.position.count;
    const color = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) m.material.color.toArray(color, i * 3);
    geo.setAttribute("color", new T.BufferAttribute(color, 3));
    list.push(geo);
    group.remove(m);
  }
  if (list.length)
    mesh(
      mergeGeometries(list),
      new T.MeshLambertMaterial({ vertexColors: true }),
      0,
      0,
      0,
      group,
    );
}
const city = new T.Group();
scene.add(city);
function section(parent = city) {
  group = new T.Group();
  parent.add(group);
  return group;
}
const skyline = section(scene);
for (let i = 0; i < 90; i++) {
  const x = Math.sin(i * 73) * (45 + (i % 9) * 4),
    z = -26 + Math.cos(i * 73) * (57 + (i % 7) * 5);
  if (Math.abs(x) < 39 && Math.abs(z + 26) < 47) continue;
  const h = 8 + Math.sin(i * 44) * 11 + (i % 6);
  box(x, h - 19, z, 4 + (i % 9), 38, 6, gray);
  box(x, h + 0.7, z, 3, 1.4, 4);
}
batch();
group.children[0].castShadow = group.children[0].receiveShadow = false;
const sightline = new T.Line3();
let scenery, subject;
function buildCity(stage) {
  // Only batched city geometry and its printed labels belong to this stage.
  city.traverse((m) => {
    if (!m.isMesh) return;
    m.material.map?.dispose();
    m.material.dispose();
    m.geometry.dispose();
  });
  city.clear();
  const { blocks, rotors, hooks, rings, goal, bumper } = stage;
  skyline.position.z = stage.id ? goal[2] - 86 : 0;
  const occluders = [];
  for (const b of blocks) {
    const { x, z, w, d, top: h, type } = b;
    const part = section();
    if (type !== "floor") occluders.push({ b, part });
    box(
      x,
      h / 2 - 0.5,
      z,
      w,
      h + 1,
      d,
      type === "bounce" || type === "wall"
        ? green
        : type === "floor"
          ? 0xd9e2e4
          : white,
    );
    if (
      type === "floor" ||
      type === "start" ||
      type === "deck" ||
      Number(type) ||
      type === "exit"
    ) {
      for (let i = 2; i < w; i += 2)
        box(x - w / 2 + i, h + 0.003, z, 0.014, 0.006, d, gray);
      for (let i = 2; i < d; i += 2)
        box(x, h + 0.003, z - d / 2 + i, w, 0.006, 0.014, gray);
    }
    if (type === "wall") {
      for (const height of [h * 0.22, h * 0.72])
        box(x, height, z, w + 0.04, 0.11, d + 0.04, white);
      box(x, h, z, w + 0.02, 0.12, d + 0.02, ink);
      for (let a = -Math.max(w, d) / 2 + 2; a < Math.max(w, d) / 2; a += 4) {
        box(
          x + (w > d ? a : 0),
          h + 0.08,
          z + (w < d ? a : 0),
          w > d ? 0.6 : w,
          0.08,
          w < d ? 0.6 : d,
          green,
        );
      }
    } else if (type === "bounce" || type === "pad") {
      box(x, h + 0.04, z, w, 0.08, d, ink);
      box(x, h + 0.09, z, w - 0.23, 0.1, d - 0.23, green);
      print(
        x,
        h + 0.16,
        z,
        Math.min(4, w),
        Math.min(3, d),
        "»",
        "#fff",
        null,
        true,
      );
      if (type === "bounce")
        for (let i = 0; i < 3; i++)
          box(x, h * (0.2 + i * 0.3), z, w + 0.035, 0.085, d + 0.035, white);
    } else if (type !== "floor") {
      box(x, h - 0.29, z, w + 0.04, 0.12, d + 0.04, gray);
      if (Number(type)) {
        box(x, h * 0.45, z + d / 2 + 0.02, w, 0.22, 0.06, green);
        box(x, h * 0.48, z + d / 2 + 0.07, 4, h * 0.79, 0.12, white);
        print(x, h * 0.48, z + d / 2 + 0.15, 4, h * 0.72, type);
        for (let i = -1; i <= 1; i++)
          box(x + i * 1.1, h + 0.45, z - d / 2 + 0.55, 0.2, 0.9, 0.2, ink);
        box(x, h + 0.9, z - d / 2 + 0.55, 2.5, 0.13, 0.2, orange);
      }
    }
    if (type === "start") {
      for (const [y, r, col] of [
        [2.03, 3.44, green],
        [2.07, 3.31, white],
      ])
        mesh(new T.CylinderGeometry(r, r, 0.05, 80), col, 0, y, 2, group);
      hoop(0, 2.105, 2, 2.97, 0.018, 0x8ea9a5).rotation.x = Math.PI / 2;
      for (let i = 0; i < 48; i++) {
        const a = (i * Math.PI) / 24;
        box(
          3.15 * Math.sin(a),
          2.102,
          2 + 3.15 * Math.cos(a),
          0.04,
          0.01,
          i % 6 ? 0.12 : 0.28,
          ink,
        ).rotation.y = a;
      }
      for (const s of [-1, 1]) {
        for (let i = 0; i < 3; i++)
          box(
            s * 0.46,
            2.02,
            -2 - i * 0.82,
            1.2,
            0.018,
            0.3,
            green,
          ).rotation.y = -s * 0.56;
        for (const z of [-4, 1, 6]) {
          box(6.35 * s, 2.08, z, 0.73, 0.16, 0.73, ink);
          disc(6.35 * s, 2.58, z, 0.17, 1, orange);
          disc(6.35 * s, 2.84, z, 0.18, 0.15, white);
        }
        box(6.35 * s, 2.99, 1, 0.1, 0.1, 10, ink);
        box(6.35 * s, 2.58, 1, 0.06, 0.06, 10, gray);
        box(5.6 * s, 2.01, 1, 0.08, 0.015, 11, green);
      }
    }
    batch();
  }
  const posts = section();
  for (const [x, y, z] of hooks) {
    disc(x, y / 2, z, 0.14, y, ink);
    disc(x, y - 0.45, z, 0.25, 0.42, white);
    mesh(ball, orange, x, y, z, group).scale.setScalar(0.57);
    hoop(x, y, z, 0.68, 0.08, orange);
  }
  batch();
  const fans = rotors.map(([x, y, z]) => {
    const g = section();
    g.position.set(x, y, z);
    box(0, 0, 0, 9.6, 0.72, 0.76, orange);
    for (const s of [-1, 1])
      for (let i = 0; i < 3; i++)
        box(s * (4.45 - i * 0.64), 0, 0, 0.29, 0.74, 0.78, white);
    disc(0, -y / 2, 0, 0.64, y + 1, ink);
    disc(0, 0.55, 0, 0.48, 0.14, green);
    batch();
    return g;
  });
  const loops = rings.map(([x, y, z], i) => {
    const g = section();
    g.position.set(x, y, z);
    const gold = i === 0 || i === 6;
    hoop(0, 0, 0, 1.91, 0.18, gold ? 0xffa000 : green);
    if (gold) {
      hoop(0, 0, 0, 0.67, 0.046, 0xffb000);
      hoop(0, 0, 0, 2.2, 0.042, 0xffb000);
    }
    for (let j = 0; j < 4; j++) {
      let a = (j * Math.PI) / 2;
      box(
        1.93 * Math.sin(a),
        1.93 * Math.cos(a),
        0,
        0.34,
        0.44,
        0.4,
        white,
      ).rotation.z = -a;
    }
    batch();
    return g;
  });
  const reflector = section();
  if (bumper) {
    const { x, y, z, r } = bumper;
    reflector.position.set(x, y, z);
    reflector.rotation.y = Math.atan2(-x, 2 - z);
    mesh(new T.SphereGeometry(r, 40, 24), orange, 0, 0, 0, reflector);
    for (const f of [0.26, 0.64, 0.92]) {
      hoop(0, 0, r * Math.sqrt(1 - f * f), r * f, 0.13, white);
    }
    for (const f of [-0.24, 0.24])
      hoop(0, 0, r * f, r * Math.sqrt(1 - f * f), 0.12, ink);
    batch();
  }

  const machines = stage.id
    ? workshop(stage, {
        box,
        disc,
        print,
        section,
        batch,
        hoop,
        sphere: (x, y, z, r, c) => {
          const part = mesh(ball, c, x, y, z, group);
          part.scale.setScalar(r);
          return part;
        },
      })
    : [];
  const sign = section();
  sign.position.set(...goal);
  box(0, 0, 0, 7.5, 4.8, 0.56, ink);
  box(0, 0, 0.3, 7.26, 4.56, 0.12, white);
  let preview;
  if (stage.id) {
    print(
      0,
      2.97,
      0,
      6.4,
      0.84,
      stage.name,
      "#fff",
      "#" + stage.color.toString(16).padStart(6, "0"),
    );
    for (const done of [false, true]) {
      const map = new T.CanvasTexture(placard(stage.id, done));
      map.colorSpace = T.SRGBColorSpace;
      preview = mesh(
        new T.PlaneGeometry(7, 4.2),
        new T.MeshBasicMaterial({ map }),
        0,
        0,
        done ? 0.44 : 0.42,
        sign,
      );
      preview.castShadow = false;
    }
  } else {
    box(0, 0, 0.38, 7, 4.28, 0.08, 0x00975b);
    box(-0.75, 0, 0.445, 3.28, 3.85, 0.03, white);
    box(2, 0, 0.46, 2.28, 0.36, 0.06);
    for (const s of [-1, 1])
      box(2.69, 0.45 * s, 0.46, 1.52, 0.38, 0.06).rotation.z =
        (-s * Math.PI) / 4;
    batch();
  }
  return {
    machines,
    preview,
    stage,
    occluders,
    posts,
    fans,
    loops,
    reflector,
    sign,
  };
}
const skin = mat(0x009f56);
skin.roughness = 0.31;
const flat = new T.MeshBasicMaterial({ color: 0x00884e, fog: false });
const points = pose.map(() => mesh(ball, skin));
const limbs = edges.map(() => mesh(cylinder, skin));
const trail = Array.from({ length: 23 }, (_, i) =>
  mesh(ball, new T.MeshBasicMaterial({ color: i % 2 ? 0xffffff : 0x00cc78 })),
);
for (const m of trail) m.castShadow = false;
const marker = mesh(
  new T.RingGeometry(0.8, 1.03, 40),
  new T.MeshBasicMaterial({ color: 0x00885a, side: T.DoubleSide }),
);
marker.rotation.x = -Math.PI / 2;
marker.castShadow = false;
const shadow = discShadow();
function discShadow() {
  const m = mesh(
    new T.CircleGeometry(1, 32),
    new T.MeshBasicMaterial({
      color: 0x143539,
      transparent: true,
      opacity: 0.2,
    }),
  );
  m.rotation.x = -Math.PI / 2;
  m.castShadow = false;
  return m;
}
const temp = new V(),
  up = new V(0, 1, 0),
  focus = new V(0, 3.1, 2);
const fx = Array.from({ length: 48 }, () => {
  const m = mesh(cube, white);
  m.visible = false;
  m.castShadow = false;
  return { m, v: new V(), life: 0 };
});
let cursor = 0;
export function burst(p, count = 12, gold = false) {
  for (let i = 0; i < count; i++) {
    const f = fx[cursor++ % fx.length];
    f.life = 0.4 + Math.random() * 0.5;
    f.m.visible = true;
    f.m.position.copy(p);
    f.m.material.color.set(
      gold ? [0xffbc00, white, 0xff7f15][i % 3] : [white, green, orange][i % 3],
    );
    f.v
      .set(Math.random() - 0.5, Math.random(), Math.random() - 0.5)
      .multiplyScalar(10);
  }
}
let look = new V(),
  ratio;
export function resize(scale = 1) {
  ratio =
    Math.min(
      devicePixelRatio,
      1.75,
      Math.sqrt(2100000 / (innerWidth * innerHeight)),
    ) * scale;
  if (scale < 0.9 && sun.shadow.mapSize.x > 1024) {
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.map?.dispose();
    sun.shadow.map = null;
  }
  renderer.setPixelRatio(ratio);
  renderer.setSize(innerWidth, innerHeight);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
}
resize();
// Keep a short history in world space so the streak bends around impacts.
const path = Array.from({ length: 16 }, () => new V());
const streak = path.map((_, i) => {
  const m = mesh(
    ball,
    new T.MeshBasicMaterial({
      color: 0x00d785,
      transparent: true,
      opacity: 0.34 * (1 - i / path.length),
      depthWrite: false,
    }),
  );
  m.castShadow = false;
  return m;
});
let pathTime = 0;
const joints = points.map(() => new V());
const standard = new V(),
  standardAngle = new V();
export function render(game, aim, elapsed, win, delta, intro = 3) {
  if (scenery?.stage !== game.stage) {
    scenery = buildCity(game.stage);
  }
  if (subject !== game) {
    subject = game;
    camera.position.setScalar(0);
    look.copy(game.p);
    camera.fov = 48;
    path.forEach((v) => v.copy(game.p));
    focus.copy(game.p);
    for (const f of fx) {
      f.life = 0;
      f.m.visible = false;
    }
  }
  const { occluders, posts, fans, loops, reflector, sign } = scenery;
  const { goal, bumper, blocks } = game.stage;
  const tour = intro < 2.8,
    challenge = !!game.stage.id;
  for (const animate of scenery.machines) animate(game, tour, aim);
  const lock = game.stage.id === 10 ? 2.66 : 2.12;
  if (challenge) {
    scenery.preview.visible = (win > 0.63 && win < 0.92) || win >= lock;
    scenery.preview.material.color.setScalar(
      win >= lock ? 1 + 2 * Math.max(0, 1 - (win - lock) * 5) : 1,
    );
    flat.color.set(game.stage.color);
    sun.target.position.z = game.p.z;
    sun.position.z = sun.target.position.z + 30;
  } else {
    flat.color.set(0x00884e);
    sun.target.position.z = -26;
    sun.position.z = 4;
  }
  const { p, nodes } = game;
  pathTime += delta;
  const flying = !aim && !win && game.v.length() > 12;
  if (!flying) path.forEach((v) => v.copy(p));
  if (pathTime > 1 / 60) {
    path.unshift(path.pop().copy(p));
    pathTime = 0;
  }
  streak.forEach((m, i) => {
    m.visible = flying;
    m.material.color.set(
      game.relay ? 0xffae00 : game.v.lengthSq() > 570 ? orange : 0x00d785,
    );
    m.position.copy(path[i]);
    m.scale.setScalar(0.21 * (1 - i / path.length));
  });
  const finish = challenge
    ? T.MathUtils.smoothstep(win, 0.87, lock)
    : Math.min(1, win * 1.6);
  const frameFit = challenge ? T.MathUtils.smoothstep(win, 0, 0.83) : finish;
  const inMachine =
    challenge &&
    !win &&
    game.stage.machines.some((m) => Math.abs(m.z - p.z) < 5.5);
  skin.depthTest = !inMachine;
  for (const m of [...points, ...limbs]) {
    m.renderOrder = inMachine ? 2 : 0;
    m.visible = !challenge || finish < 1;
    m.material = finish === 1 ? flat : skin;
    m.castShadow = finish !== 1;
  }
  const stampScale = 1 + finish * ((game.result?.scale ?? 1) - 1);
  for (let i = 0; i < points.length; i++) {
    const pos = joints[i].copy(aim ? nodes[i].p : game.joints[i]);
    if (aim) tension(pos, i, aim);
    if (win) {
      const mark = game.result.points[i];
      const k = challenge
        ? T.MathUtils.smoothstep(win, 0.82 + 0.022 * i, lock)
        : finish;
      if (challenge) {
        pos
          .sub(p)
          .applyAxisAngle(up, game.twist * 0.065 * Math.min(1, win))
          .add(p);
        pos.z += Math.max(0, 2 - (pos.z - sign.position.z)) * (1 - k);
        pos.y += Math.sin(Math.PI * k) * (0.33 + 0.26 * Math.sin(i * 2));
      }
      pos.lerp(
        temp
          .set(
            mark.x - (challenge && game.stage.id !== 10 ? 0 : 0.75),
            mark.y,
            challenge ? 0.47 : 0.95,
          )
          .add(sign.position),
        k,
      );
    }
    points[i].scale.setScalar(jointRadius(i) * stampScale);
    if (challenge) points[i].scale.z *= 1 - 0.94 * finish;
  }
  points.forEach((m, i) => m.position.copy(joints[i]));
  edges.forEach(([a, b], i) => {
    const m = limbs[i],
      d = temp.subVectors(joints[b], joints[a]),
      r = limbRadius(i) * stampScale;
    m.scale.set(r, d.length(), r * (challenge ? 1 - 0.94 * finish : 1));
    m.quaternion.setFromUnitVectors(up, d.normalize());
    m.position.lerpVectors(joints[a], joints[b], 0.5);
  });
  const h = surface(p, blocks);
  shadow.visible = !win;
  shadow.position.set(p.x, h + 0.17, p.z);
  shadow.scale.set(0.95, 0.48, 1);
  marker.visible = false;
  let banking = false,
    landed = false,
    endTime = 0;
  trail.forEach((m, i) => {
    m.visible = !!aim && !landed;
    if (!m.visible) return;
    const gate = game.stage.machines?.[0];
    const end = gate && aim.z < 0 ? (gate.z - p.z) / aim.z : Infinity;
    const t = Math.min((end * i) / 22, i * (aim.y > 17 ? 0.108 : 0.075));
    m.position.copy(p).addScaledVector(aim, t);
    m.position.y -= (gravity * t * t) / 2;
    if (bumper && m.position.distanceTo(reflector.position) < bumper.r + 1.1) {
      m.material.color.set(orange);
      m.scale.setScalar(0.5);
      banking = true;
      landed = true;
      endTime = t;
      return;
    }
    if (gate && i === 22 && t === end) {
      const dx = m.position.x - gate.x - offset(gate, game.time + t);
      const dy = m.position.y - gate.y;
      m.material.color.set(Math.hypot(dx, dy) < gate.r ? 0x00ff92 : 0xff5618);
      m.material.depthTest = false;
      m.renderOrder = 5;
      m.scale.setScalar(0.46);
      return;
    }
    m.material.depthTest = true;
    m.renderOrder = 0;
    const ground = surface(m.position, blocks);
    endTime = t;
    if (m.position.y <= ground + 1.09 && t > 0.12) {
      landed = true;
      m.visible = false;
      marker.visible = true;
      marker.position.copy(m.position);
      marker.position.y = ground + 0.18;
    }
    m.material.color.set(i % 2 ? white : aim.y > 16.05 ? orange : green);
    m.scale.setScalar((aim.y > 16.05 ? 0.22 : 0.15) - i * 0.002);
  });
  for (const f of fx)
    if (f.life > 0) {
      f.life -= delta;
      f.v.y -= 15 * delta;
      f.m.position.addScaledVector(f.v, delta);
      f.m.rotation.x += delta * 8;
      f.m.rotation.z += delta * 5;
      f.m.scale.set(0.19, 0.32, 0.08).multiplyScalar(Math.max(0, f.life * 2));
      f.m.visible = f.life > 0;
    }
  // Keep the final sign legible even if a generated hook is in front of it.
  posts.visible = !win && (!tour || intro > 1.75);
  fans.forEach((m) => {
    m.visible = posts.visible;
    m.rotation.y = game.time * 2;
  });
  loops.forEach((m, i) => {
    m.visible = posts.visible && !game.found.has(i);
    m.rotation.y = Math.sin(elapsed * 1.4 + i) * 0.32;
  });
  // Lead the elastic body at high speeds so it stays on screen during ricochets.
  focus.lerp(p, 1 - Math.exp(-delta * (game.v.lengthSq() > 450 ? 24 : 12)));
  const portrait = camera.aspect < 0.85;
  const pace = game.v.length();
  const wide =
    aim || win || tour || reduced.matches
      ? 0
      : Math.min(
          15,
          Math.max(0, pace - 18) * 0.36 + Math.min(4, (game.chain || 0) * 0.42),
        );
  camera.fov += (48 + wide - camera.fov) * (1 - Math.exp(-delta * 7));
  camera.updateProjectionMatrix();
  const distance =
    (portrait ? 13 : 10) +
    Math.min(16, pace * 0.26) +
    Math.min(5, p.y * 0.13) +
    (game.pin ? 3 : 0) +
    (challenge ? 4 : 0);
  const zoom = banking
    ? 46
    : aim
      ? Math.min(
          46,
          Math.max(Math.hypot(aim.x, aim.z), Math.abs(aim.x) / camera.aspect) *
            endTime *
            0.94,
        )
      : 0;
  // Retain contrast when pulling the camera far above the roofs.
  scene.fog.density =
    (challenge ? (tour ? 0.006 : 0.013) : 0.0185) / (1 + zoom * 0.026);
  const target = temp.copy(focus);
  if (!aim && !win) target.addScaledVector(game.v, 0.105);
  target.y = focus.y * 0.91 + 0.4 + Math.min(0, game.v.y) * 0.058;
  const blend = camera.position.lengthSq()
    ? 1 - Math.exp(-delta * (game.v.lengthSq() > 450 && !aim ? 17 : 9))
    : 1;
  if (aim && !challenge) {
    const over = Math.max(0, (aim.y - 16) / 10.2);
    const limit = (distance + zoom) * camera.aspect * (banking ? 0.4 : 0.23);
    target.x += T.MathUtils.clamp(
      aim.x * endTime * (banking ? 0.55 : 0.27),
      -limit,
      limit,
    );
    target.z +=
      aim.z *
      endTime *
      (banking ? 0.5 : aim.z > 0 ? 0.56 - over * 0.34 : 0.25 - over * 0.09);
  }
  camera.position.lerp(
    target
      .clone()
      .add(new V(0, distance * 0.52 + (aim ? 4 + zoom : 0), distance)),
    blend,
  );
  target.z -= aim ? 0 : 2.8;
  target.y += game.shots === 0 && !aim ? 1.06 : 0.5;
  look.lerp(target, blend);
  target.copy(look);
  if (document.body.classList.contains("opening")) {
    camera.position.set(0, 9, 17);
    target.set(0, 2.35, 2);
  }
  if (challenge && !game.shots) {
    const m = game.stage.machines[0];
    target.set(m.x * 0.32, 3.65 + m.y * 0.24, -4);
    camera.position.set(
      target.x * 0.45,
      aim ? 14 : 10,
      Math.max(17, (Math.abs(m.x) * 0.46 + 9.8) / camera.aspect) +
        (aim ? 4 : 0),
    );
  }
  if (win) {
    camera.position.lerp(
      sign.position
        .clone()
        .add(new V(0, 0, Math.max(14, 10.2 / camera.aspect))),
      frameFit,
    );
    target.lerp(sign.position, frameFit);
    target.y -= (portrait ? 1.35 : 1.6) * finish;
    if (innerHeight < 530 && camera.aspect > 1.25) target.x += 3.1 * finish;
  }
  if (tour) {
    standard.copy(camera.position);
    const t = T.MathUtils.smoothstep(intro, challenge ? 0.86 : 1.15, 2.8);
    camera.position.lerp(
      sign.position
        .clone()
        .add(new V(0, 1, Math.max(12, 10.4 / camera.aspect))),
      1 - t,
    );
    const arc = Math.sin(t * Math.PI);
    camera.position.y +=
      arc * (challenge ? Math.max(32, Math.abs(goal[2]) * 0.48) : 16);
    if (challenge) camera.position.z += arc * 20;
    target.lerp(sign.position, 1 - t);
  }
  standardAngle.copy(camera.position);
  if (game.replay && !win)
    camera.position
      .sub(target)
      .applyAxisAngle(up, 0.49)
      .multiplyScalar(1.14)
      .add(target);
  if (!win && !tour && !aim && !reduced.matches && game.impact > 0)
    camera.position.y += game.impact * 1.35 * Math.sin(game.time * 119);
  camera.lookAt(target);
  for (const { part, b } of occluders) {
    const dz = b.z - b.d / 2 - p.z;
    const slope =
      (camera.position.y - p.y) / Math.max(1, camera.position.z - p.z);
    if (win || (tour && intro < 1.66)) {
      part.visible = b.type === "exit" || b.z < goal[2];
      continue;
    }
    part.visible = !(
      Math.abs(p.x - b.x) < b.w / 2 + 1 &&
      dz > -0.9 &&
      dz < camera.position.z - p.z &&
      b.top > p.y + dz * slope - 0.3
    );
  }
  if (bumper) {
    // Suppress the whole ball when it passes between the camera and player.
    sightline
      .set(camera.position, p)
      .closestPointToPoint(reflector.position, true, temp);
    reflector.visible =
      posts.visible && temp.distanceTo(reflector.position) > bumper.r + 0.2;
  }
  sign.visible =
    p.z > goal[2] - 1 || !!win || Math.abs(p.x - goal[0]) > 4.5 || !!aim;
  renderer.render(scene, camera);
  camera.position.copy(tour ? standard : standardAngle);
}
