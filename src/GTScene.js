import { enginePicker, headlamps, dressEngine } from "./GTOptics";
import * as T from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { HDRLoader } from "three/examples/jsm/loaders/HDRLoader.js";
import { model as rotor } from "./Rotor";

const V = (...v) => new T.Vector3(...v),
  pi = Math.PI,
  rad = pi / 180;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const mix = (a, b, x) => a + (b - a) * x;
const ease = (t) => t * t * (3 - 2 * t);
const nameOf = (o) => o.name.replace("M4xNME_", "");
const shadow = (w, h, x, z, o = 1) => {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 256;
  const ct = c.getContext("2d");
  ct.scale(2, 1);
  const g = ct.createRadialGradient(128, 128, 0, 128, 128, 128);
  for (const [s, a] of [
    [0, 1],
    [0.45, 0.94],
    [0.72, 0.5],
    [0.86, 0.13],
    [1, 0],
  ])
    g.addColorStop(s, "rgba(3,5,10," + a + ")");
  ct.fillStyle = g;
  ct.fillRect(0, 0, 256, 256);
  const m = new T.Mesh(
    new T.PlaneGeometry(w, h),
    new T.MeshBasicMaterial({
      color: 0x000000,
      map: new T.CanvasTexture(c),
      transparent: true,
      opacity: o,
      depthWrite: false,
      toneMapped: false,
    }),
  );
  m.position.set(x, 0.009, z);
  m.rotation.x = -pi / 2;
  m.renderOrder = -4;
  return m;
};
function textureMap(size, paint) {
  const c = document.createElement("canvas");
  c.width = c.height = size;
  paint(c.getContext("2d"), size);
  const t = new T.CanvasTexture(c);
  t.wrapS = t.wrapT = T.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}
function carMaterials(root, split) {
  const paints = [],
    lights = [],
    running = [],
    rears = [],
    glass = [],
    trim = [];
  const tread = textureMap(512, (ctx, n) => {
    ctx.fillStyle = "#bbb";
    ctx.fillRect(0, 0, n, n);
    ctx.strokeStyle = "#373737";
    for (let i = 0; i < 42; i++) {
      const x = (i * n) / 42;
      ctx.lineWidth = 2.1;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + 7, 82);
      ctx.lineTo(x + 12, 173);
      ctx.lineTo(x + 21, 221);
      ctx.moveTo(x + 21, n - 221);
      ctx.lineTo(x + 9, n - 162);
      ctx.lineTo(x, n);
      ctx.stroke();
    }
    for (let y of [89, 182, 331, 423]) {
      ctx.fillStyle = "#222";
      ctx.fillRect(0, y, n, 9);
    }
  });
  const carbon = textureMap(64, (c, n) => {
    c.fillStyle = "#303134";
    c.fillRect(0, 0, n, n);
    for (let x = -1; x < 16; x++)
      for (let y = -1; y < 16; y++) {
        c.fillStyle = (x + y) % 4 < 2 ? "#67686a" : "#353638";
        c.fillRect(x * 4, y * 4, 4, 4);
      }
  });
  carbon.repeat.set(9, 9);
  carbon.rotation = pi / 4;
  carbon.colorSpace = T.SRGBColorSpace;
  const code = (mat, outer) => {
    const vary = "varying vec3 vSectionN; varying vec3 vSectionV;\n";
    mat.onBeforeCompile = (s) => {
      s.uniforms.uCut = split;
      s.vertexShader =
        vary +
        s.vertexShader.replace(
          "#include <project_vertex>",
          "#include <project_vertex>\n vSectionN=normalize(normalMatrix*normal); vSectionV=-mvPosition.xyz;",
        );
      s.fragmentShader =
        vary +
        "uniform float uCut;\n" +
        s.fragmentShader.replace(
          "#include <opaque_fragment>",
          `
       if(gl_FragCoord.x < uCut) {
         float rim=pow(1.-abs(dot(normalize(vSectionN),normalize(vSectionV))),2.);
         ${
           outer
             ? `if(rim < .6)discard;
          outgoingLight=vec3(.12,.48,.72)*rim;
         `
             : `float lit=dot(outgoingLight,vec3(.21,.72,.07));
         outgoingLight=vec3(.16,.76,1.0)*(lit*1.65+.022+rim*.31);
         `
         }
       }
       #include <opaque_fragment>
     `,
        );
    };
    mat.customProgramCacheKey = () => (outer ? "cut-body" : "cut-machine");
  };
  const cache = new Map();
  root.traverse((o) => {
    if (!o.isMesh) return;
    const n = nameOf(o.parent),
      mat = o.material,
      m = nameOf(mat);
    const outer =
      /^(body|hood|fender|roof|bumper|door|mirror|side|backlight|windshield|undertray|trunk|splitter|tubs|diffuser|grille|tailgateframe|taillightframe)/i.test(
        n,
      );
    if (n === "splitter_F_csl" && m.includes("Carbon")) {
      const geom = o.geometry.clone(),
        pos = geom.attributes.position,
        idx = geom.index;
      const keep = [],
        p = V();
      for (let i = 0; idx && i < idx.count; i += 3) {
        p.fromBufferAttribute(pos, idx.getX(i)).applyMatrix4(o.matrixWorld);
        if (p.y < 0.6) keep.push(idx.getX(i), idx.getX(i + 1), idx.getX(i + 2));
      }
      if (idx) geom.setIndex(keep);
      o.geometry = geom;
    }
    const kind = /^wheels/.test(n)
      ? "wheel"
      : /^headlight/.test(n)
        ? "light"
        : /^steer|dash|console/.test(n)
          ? "dash"
          : /^(intake|engine|strutbrace)/.test(n)
            ? n
            : "";
    const k = m + kind + outer;
    if (cache.has(k)) {
      o.material = cache.get(k);
      return;
    }
    let a = mat.clone();
    a.color.set("#222428");
    a.metalness = 0.18;
    a.roughness = 0.48;
    a.emissive?.set(0);
    a.emissiveIntensity = 1;
    const tint = (hex, metal, rough) => {
      a.color.set(hex);
      a.metalness = metal;
      a.roughness = rough;
    };
    if (m === "Paint") {
      a = new T.MeshPhysicalMaterial({
        color: 0x990022,
        metalness: 0.72,
        roughness: 0.24,
        clearcoat: 1,
        clearcoatRoughness: 0.137,
        side: mat.side,
      });
      paints.push(a);
    } else if (m.startsWith("Paint2")) {
      tint(0xff2440, 0.51, 0.24);
      trim.push(a);
    } else if (/^GlassClear/.test(m)) {
      const head = n.startsWith("headlight");
      const back = n.startsWith("tail");
      tint(head ? 0xb1c4d8 : back ? 0x791520 : 0x101820, 0.46, 0.14);
      a.transparent = true;
      a.depthWrite = false;
      a.opacity = head ? 0.13 : back ? 0.37 : 0.49;
      a.side = T.FrontSide;
      if (!head && !back) glass.push(a);
    } else if (m === "runningY" || m === "highbeam") {
      a.color.set(0xe0efff);
      a.emissive.set(0xa8caff);
      a.emissiveIntensity = m === "runningY" ? 2.25 : 0.16;
      (m === "runningY" ? running : lights).push(a);
    } else if (/^(brake|LS8|taillight|fogred)/.test(m)) {
      tint(0xaf0011, 0.4, 0.22);
      a.emissive.set(0xff0018);
      a.emissiveIntensity = 0.7;
      rears.push(a);
    } else if (/caliper|red/.test(m)) {
      tint(0xd8001d, 0.42, 0.18);
    } else if (/^Object_4/.test(n)) {
      tint(0x0e0f12, 0.05, 0.72);
      a.bumpMap = tread;
      a.bumpScale = 0.035;
    } else if (kind === "wheel") {
      tint(0x666973, 0.92, 0.269);
    } else if (m.startsWith("amdb11_brake")) {
      tint(0x8d8785, 0.83, 0.31);
    } else if (m.startsWith("Carbon")) {
      tint(0x86878b, 0.59, 0.25);
      a.map = carbon;
    } else if (m === "EngineB") {
      tint(
        n === "engine"
          ? 0x202128
          : n === "intake"
            ? 0x1b1c20
            : n.startsWith("strut")
              ? 0x838389
              : 0x27272c,
        0.48,
        0.44,
      );
      if (n === "engine") {
        a.bumpMap = carbon;
        a.bumpScale = 0.002;
        a.roughness = 0.35;
      }
      if (o.name.includes("EngineA")) tint(0x17181c, 0.27, 0.51);
    } else if (/Badge|badge/.test(m)) {
      tint(a.map ? 0xffffff : 0xb3b8c0, 0.65, 0.29);
    } else if (/silver|chrome/.test(m)) {
      tint(0xc2c6cc, 0.92, 0.21);
    } else if (/Leather/.test(m)) tint(0x202124, 0.035, 0.57);
    else if (/Colorable|stitch/.test(m)) tint(0x920c24, 0.21, 0.44);
    else if (/Buttons/.test(m)) tint(0x30333a, 0.41, 0.35);
    else if (/Grille|Lights/.test(m)) tint(0x111214, 0.57, 0.26);
    else if (/mechanical/.test(m)) tint(0x72777c, 0.79, 0.38);
    else if (/Black/.test(m)) tint(0x14151a, 0.3, 0.34);
    code(a, outer);
    cache.set(k, a);
    o.material = a;
  });
  return { paints, lights, running, rears, glass, trim };
}
function mount(scene, root) {
  root.updateMatrixWorld(true);
  const group = (at, ...names) => {
    const g = new T.Group();
    g.position.fromArray(at);
    scene.add(g);
    for (const n of names) {
      const o = root.getObjectByName("M4xNME_" + n) || root.getObjectByName(n);
      if (o) g.attach(o);
    }
    return g;
  };
  const hood = group([0, 0.95, 0.66], "hood_csl");
  const door = group(
    [0.811, 0.735, 0.587],
    "door_FL",
    "doorpanel_FL",
    "doorglass_FL",
    "mirror_L",
  );
  const wheel = group([0.74, 0.36, 1.285], "wheels_enkeif", "Object_4003");
  const rim = group([0.74, 0.36, -1.413], "wheels_enkeif001");
  const tire = group([0.74, 0.36, -1.413], "Object_4001");
  const original = root.getObjectByName("amdb11_brakedisc_FR003");
  const closeBrake = group([0.766, 0.36, 1.285]);
  closeBrake.rotation.y = pi / 2;
  closeBrake.scale.setScalar(0.091);
  let brake;
  return (index, p) => {
    if (index === 0) {
      if (!brake && p > 0) {
        brake = rotor(closeBrake);
        brake.caliper.rotation.z = -0.24;
      }
      closeBrake.visible = p > 0.05;
      if (original) original.visible = p <= 0.05;
      wheel.position.x = 0.74 + 1.55 * p;
      wheel.position.z = 1.285 + 1.4 * p * p;
      wheel.rotation.x = -p * 0.48;
      wheel.visible = p < 0.86;
      if (brake) brake.explode(0.055 * p);
    }
    if (index === 1) hood.rotation.x = -1.09 * p;
    if (index === 2) door.rotation.y = -1.16 * p;
    if (index === 3) {
      rim.position.x = 0.74 + 0.39 * p;
      tire.position.x = 0.74 + 0.21 * p;
      rim.rotation.x = -3.9 * p;
      tire.rotation.x = -3.9 * p;
    }
  };
}

// Small components on the exposed cover and mounting points. All follow the actual car scale.
function details(scene) {
  const metal = (color, roughness = 0.35, metalness = 0.56) =>
    new T.MeshStandardMaterial({ color, roughness, metalness });
  const black = metal(0x13151a),
    red = metal(0xa40023, 0.24),
    steel = metal(0xbbbcc0, 0.25, 0.89);
  const add = (geom, m, x, y, z) => {
    const obj = new T.Mesh(geom, m);
    obj.position.set(x, y, z);
    scene.add(obj);
    return obj;
  };
  const cylinder = (x, y, z, r, h, m, n = 24) =>
    add(new T.CylinderGeometry(r, r, h, n), m, x, y, z);
  const plate = textureMap(512, (c, n) => {
    c.fillStyle = "#101117";
    c.fillRect(0, 0, n, n);
    c.strokeStyle = "#73747a";
    c.lineWidth = 7;
    c.strokeRect(5, 8, 502, 496);
    c.fillStyle = "#eff2f4";
    c.textAlign = "center";
    c.font = "italic 900 88px Arial";
    c.scale(1, 4);
    c.fillText("VORZA", 256, 96);
  });
  plate.colorSpace = T.SRGBColorSpace;
  const tag = add(
    new T.PlaneGeometry(0.476, 0.105),
    new T.MeshStandardMaterial({ map: plate, roughness: 0.35 }),
    0,
    0.786,
    -2.309,
  );
  tag.rotation.set(0.27, Math.PI, 0);
  const bolt = (x, y, z, r) => {
    cylinder(x, y, z, r, 0.004, black);
    cylinder(x, y + 0.004, z, r * 0.74, 0.006, steel, 6);
    cylinder(x, y + 0.008, z, r * 0.35, 0.002, black, 6);
  };
  const plaque = textureMap(512, (c, n) => {
    c.fillStyle = "#15161b";
    c.fillRect(0, 0, n, n);
    for (let i = 0; i < 20; i++) {
      c.fillStyle = "#27292e";
      c.fillRect(0, i * 26, n, 2);
    }
    c.fillStyle = "#c91838";
    c.fillRect(0, 0, n, 23);
    c.font = "italic 900 104px Arial";
    c.textAlign = "center";
    c.fillStyle = "white";
    c.save();
    c.scale(0.91, 1.8);
    c.fillText("VORZA", 281, 151);
    c.restore();
    c.font = "bold 46px Arial";
    c.fillText("G T     /     0 6", 256, 377);
  });
  plaque.colorSpace = T.SRGBColorSpace;
  const label = add(
    new T.PlaneGeometry(0.195, 0.082),
    new T.MeshStandardMaterial({ map: plaque, roughness: 0.37 }),
    -0.017,
    0.89,
    1.407,
  );
  label.rotation.x = -pi / 2 + 0.147;
  for (let i = 0; i < 5; i++)
    add(
      new T.BoxGeometry(0.014, 0.005, 0.09),
      i === 0 ? red : steel,
      -0.233 + i * 0.021,
      0.884,
      1.335,
    ).rotation.x = 0.15;
  for (const sign of [-1, 1]) {
    bolt(sign * 0.473, 0.878, 1.245, 0.016);
    bolt(sign * 0.42, 0.879, 1.22, 0.014);
    const a = add(
      new T.BoxGeometry(0.078, 0.004, 0.025),
      red,
      sign * 0.288,
      0.889,
      1.222,
    );
    a.rotation.z = -sign * 0.069;
    bolt(sign * 0.288, 0.891, 1.222, 0.008);
    for (let j = 0; j < 2; j++)
      bolt(sign * (0.1 + j * 0.19), 0.748, 1.855, 0.012);
  }
  const cap = cylinder(0.26, 0.84, 1.243, 0.04, 0.03, black);
  add(
    new T.TorusGeometry(0.037, 0.004, 8, 28),
    red,
    cap.position.x,
    0.857,
    cap.position.z,
  ).rotation.x = pi / 2;
}

// Orbit angles, camera elevation, distance and focus in metres, in car coordinates.
const shots = [
  [106, 8, 1.24, 0.779, 0.367, 1.285],
  [14, 49, 2.58, 0, 0.864, 1.3],
  [123, 14, 2.42, 0.542, 0.821, -0.056],
  [52, 11, 1.96, 1, 0.38, -1.41],
  [30, 12, 1.75, 0.57, 0.665, 1.887],
];
const targets = [
  [0.886, 0.366, 1.284],
  [0.135, 0.92, 1.476],
  [0.56, 1.24, -0.42],
  [0.88, 0.36, -1.416],
  [0.684, 0.672, 1.805],
].map((t) => V(...t));
const homeView = [56, 9.35, 6.04, 0, 0.64, -0.007];
const interpolate = (a, b, t) => a.map((x, i) => mix(x, b[i], t));
const angular = (from, to) => from + ((((to - from) % 360) + 540) % 360) - 180;

function softLight() {
  const tex = textureMap(128, (ctx, n) => {
    const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    for (const [m, v] of [
      [0, 1],
      [0.13, 0.6],
      [0.38, 0.14],
      [1, 0],
    ])
      g.addColorStop(m, "rgba(182,214,255," + v + ")");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, n, n);
  });
  return new T.Sprite(
    new T.SpriteMaterial({
      map: tex,
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    }),
  );
}

export async function startGT({
  node,
  pins,
  bayPins,
  signal,
  onReady,
  onLost,
  initial,
}) {
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("webgl2", {
    alpha: true,
    antialias: true,
    powerPreference: "high-performance",
  });
  if (!context) throw Error("WebGL");
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const [gl, hdr] = await Promise.all([
    loader.loadAsync("/vorza-gt.glb"),
    new HDRLoader().loadAsync("/gt-studio.hdr"),
  ]);
  const root = gl.scene,
    scene = new T.Scene();
  function free() {
    const mats = new Set(),
      tex = new Set();
    scene.traverse((o) => {
      o.geometry?.dispose();
      if (o.material) [].concat(o.material).forEach((m) => mats.add(m));
    });
    mats.forEach((m) => {
      Object.values(m).forEach((v) => {
        if (v?.isTexture) tex.add(v);
      });
      m.dispose();
    });
    tex.forEach((t) => {
      t.dispose();
      t.image?.close?.();
    });
    hdr.dispose();
  }
  scene.add(root);
  if (signal.aborted) {
    free();
    return null;
  }
  const renderer = new T.WebGLRenderer({
    canvas,
    context,
    alpha: true,
    antialias: true,
  });
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.998;
  const camera = new T.PerspectiveCamera(27, 1, 0.015, 100);
  const ibl = new T.PMREMGenerator(renderer),
    env = ibl.fromEquirectangular(hdr);
  scene.environment = env.texture;
  scene.environmentIntensity = 0.545;
  scene.environmentRotation.y = 1.23;
  hdr.dispose();
  ibl.dispose();
  const key = (color, v, x, y, z) => {
    const light = new T.DirectionalLight(color, v);
    light.position.set(x, y, z);
    scene.add(light);
    return light;
  };
  key(0xffeee1, 2.13, 5, 7, 1);
  key(0xe4edff, 3.1, -4, 2, -4);
  key(0xffeddf, 1, 1, 0.25, 5);
  const overhead = key(0xfffaf1, 0, 0, 6, 1);
  const split = { value: -1 };
  root.updateMatrixWorld(true);
  const mats = carMaterials(root, split);
  const assemble = mount(scene, root);
  details(scene);
  dressEngine(scene);
  const picker = enginePicker(camera, scene, node, bayPins);
  const optics = headlamps(scene, mats, softLight);
  scene.add(
    shadow(3.16, 6.35, 0, -0.125, 0.93),
    shadow(2.41, 5.65, 0, -0.07, 1),
  );
  const contacts = [];
  for (const x of [-0.744, 0.744])
    for (const z of [-1.409, 1.284]) {
      const far = shadow(1.13, 1.58, x, z, 0.87),
        near = shadow(0.58, 0.49, x, z, 1);
      scene.add(far, near);
      contacts.push({ far, near, x, z });
    }
  let cfg = { ...initial },
    width = 0,
    height = 0,
    frame = 0,
    visible = true,
    disposed = false,
    dirty = true,
    ready = false;
  let pose = [...homeView],
    move = null,
    intro = initial.intro ?? 1,
    prev = 0;
  let parts = [0, 0, 0, 0, 0],
    cold = true;
  let hue = new T.Color(initial.paint),
    fade = 0;
  const rect = () => node.getBoundingClientRect();
  const schedule = () => {
    if (!frame && visible && !disposed && intro > 0)
      frame = requestAnimationFrame(draw);
  };
  function go(index, quick = false) {
    const end = [...(shots[index] || homeView)];
    end[0] = angular(pose[0], end[0]);
    move = {
      start: performance.now(),
      duration: quick || cfg.paused ? 0 : 1450,
      a: pose,
      b: end,
      old: parts,
      index,
    };
    dirty = true;
    schedule();
  }
  if (cfg.pick >= 0) go(cfg.pick, true);
  function draw(now) {
    frame = 0;
    if (disposed || !width || !height || intro <= 0) return;
    const dt = Math.min(0.06, (now - prev) / 1000);
    prev = now;
    const rate = cfg.paused ? 1 : 1 - Math.exp(-dt * 8);
    if (move) {
      const { start, duration, a, b, index, old } = move,
        t = duration ? clamp((now - start) / duration) : 1;
      pose = interpolate(a, b, ease(t));
      if (index >= 0 && !cfg.paused && a[2] < 3.5)
        pose[2] += Math.sin(t * pi) * 1.45;
      parts = old.map((v, i) =>
        mix(
          v,
          +(i === index),
          ease(
            clamp((t - (i === index ? 0.05 : 0)) / (i === index ? 0.82 : 0.64)),
          ),
        ),
      );
      if (t >= 1) move = null;
      dirty = true;
    } else if (cfg.spin && !cold && intro >= 1) {
      pose[0] += dt * 15;
      dirty = true;
    }
    const color = new T.Color(cfg.paint);
    if (!hue.equals(color)) {
      hue.lerp(color, rate);
      if (
        Math.abs(hue.r - color.r) +
          Math.abs(hue.g - color.g) +
          Math.abs(hue.b - color.b) <
        0.003
      )
        hue.copy(color);
      dirty = true;
    }
    const cut = cfg.scan ? cfg.split / 100 : 0;
    if (fade !== cut) {
      fade = cfg.scan ? cut : mix(fade, cut, rate);
      if (Math.abs(fade - cut) < 0.001) fade = cut;
      dirty = true;
    }
    const lightFX = optics(cfg, now, pose[0] * rad, dt);
    if (lightFX.pulse) dirty = true;
    if (!dirty) return;
    dirty = false;
    const aspect = width / height;
    const v =
      intro < 1
        ? interpolate([90, 2, 1.24, 0.84, 0.36, 1.285], pose, intro)
        : pose;
    const d = v[2] * Math.max(1, mix(1.86, 1.25, Math.max(...parts)) / aspect);
    const theta = v[0] * rad,
      phi = v[1] * rad;
    const target = V(v[3], v[4], v[5]);
    camera.position
      .copy(target)
      .add(
        V(
          Math.sin(theta) * Math.cos(phi),
          Math.sin(phi),
          Math.cos(theta) * Math.cos(phi),
        ).multiplyScalar(d),
      );
    camera.lookAt(target);
    camera.updateMatrixWorld();
    parts.forEach((p, i) => assemble(i, p));
    for (const { far, near, x, z } of contacts) {
      if (x < 0) continue;
      far.position.x = near.position.x =
        x + (z > 0 ? parts[0] * 1.55 : parts[3] * 0.26);
      far.position.z = near.position.z = z + (z > 0 ? parts[0] ** 2 * 1.4 : 0);
      near.visible = far.visible = z < 0 || parts[0] < 0.86;
    }
    mats.paints.forEach((m) => m.color.copy(hue));
    mats.trim.forEach((m) => m.color.copy(hue).multiplyScalar(1.7));
    mats.glass.forEach((m) => (m.opacity = 0.72 - 0.5 * parts[2]));
    overhead.intensity = parts[1] * 1.35 + parts[2] * 1.2;
    split.value = fade * canvas.width;
    renderer.toneMappingExposure =
      0.998 - lightFX.dark * 0.42 + lightFX.glow * 0.05;
    scene.environmentIntensity = 0.545 - lightFX.dark * 0.28;
    node.parentNode.style.setProperty("--gtNight", String(lightFX.dark));
    picker.project(parts[1] > 0.91 && cfg.pick === 1, width, height, cfg.zone);
    renderer.render(scene, camera);
    pins.forEach((node, i) => {
      const p = targets[i].clone();
      p.x *= Math.sin(theta) < 0 ? -1 : 1;
      p.project(camera);
      node.style.left = (p.x + 1) * 50 + "%";
      node.style.top = (1 - p.y) * 50 + "%";
      const obscured =
        (Math.abs(Math.sin(theta)) < 0.32 && [0, 3].includes(i)) ||
        (Math.cos(theta) < -0.5 && [1, 4].includes(i)) ||
        (Math.cos(theta) > 0.79 && i === 3);
      node.style.visibility =
        obscured || p.z > 1 || Math.abs(p.x) > 0.97 || Math.abs(p.y) > 0.93
          ? "hidden"
          : "visible";
    });
    const dial = node.parentNode?.querySelector(".gtDegrees");
    if (dial)
      dial.textContent =
        String(Math.round(((v[0] % 360) + 360) % 360) % 360).padStart(3, "0") +
        "°";
    if (!ready) {
      ready = true;
      onReady();
    }
    cold = false;
    if (move || cfg.spin || lightFX.pulse || !hue.equals(color) || fade !== cut)
      schedule();
  }
  function resize() {
    const b = rect();
    width = Math.round(b.width);
    height = Math.round(b.height);
    if (!width || !height) return;
    renderer.setPixelRatio(
      Math.min(
        2.4,
        Math.max(window.devicePixelRatio, 1.34),
        Math.sqrt(4300000 / (width * height)),
      ),
    );
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    dirty = true;
    schedule();
  }
  node.append(canvas);
  const observer = new ResizeObserver(resize);
  observer.observe(node);
  const viewport = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) {
      dirty = true;
      schedule();
    }
  });
  viewport.observe(node);
  resize();
  const fail = (e) => {
    e.preventDefault();
    ready = false;
    onLost();
  };
  const restore = () => {
    dirty = true;
    schedule();
  };
  canvas.addEventListener("webglcontextlost", fail);
  canvas.addEventListener("webglcontextrestored", restore);
  function dispose() {
    disposed = true;
    cancelAnimationFrame(frame);
    observer.disconnect();
    viewport.disconnect();
    canvas.removeEventListener("webglcontextlost", fail);
    canvas.removeEventListener("webglcontextrestored", restore);
    free();
    env.dispose();
    renderer.dispose();
    canvas.remove();
  }
  signal.addEventListener("abort", dispose, { once: true });
  return {
    update(options) {
      const next = cfg.pick !== options.pick || cfg.reset !== options.reset;
      cfg = { ...cfg, ...options };
      if (next) go(cfg.pick);
      dirty = true;
      schedule();
    },
    scroll(v) {
      if (v === intro) return;
      intro = v;
      dirty = true;
      schedule();
    },
    partAt(x, y) {
      return parts[1] > 0.91 ? picker.at(x, y) : null;
    },
    orbit(x, y, zoom = 1) {
      if (move) {
        parts = parts.map((_, i) => +(i === cfg.pick));
        move = null;
      }
      pose[0] -= x * 0.34;
      pose[1] = clamp(pose[1] + y * 0.23, -3, 78);
      pose[2] = clamp(pose[2] * zoom, cfg.pick < 0 ? 3.1 : 0.91, 9.8);
      dirty = true;
      schedule();
    },
    snap() {
      renderer.render(scene, camera);
      const c = document.createElement("canvas");
      c.width = canvas.width;
      c.height = canvas.height;
      const ctx = c.getContext("2d");
      const g = ctx.createLinearGradient(0, 0, 0, c.height);
      ["#16191f", "#43505c", "#a8b0b8", "#606875", "#16191f"].forEach((k, i) =>
        g.addColorStop([0, 0.31, 0.59, 0.62, 1][i], k),
      );
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, c.width, c.height);
      ctx.drawImage(canvas, 0, 0);
      ctx.fillStyle = "#fff";
      ctx.font = "italic 900 " + Math.round(c.width * 0.034) + "px Arial";
      ctx.fillText("VORZA", c.width * 0.045, c.width * 0.064);
      ctx.font = Math.round(c.width * 0.013) + "px Arial";
      ctx.fillText(
        "GT    /    M4 CSL                                           3D   ·   Black Snow    /    CC BY 4.0     ·     VORZA Studio",
        c.width * 0.045,
        c.height - c.width * 0.03,
      );
      c.toBlob((blob) => {
        if (!blob) return;
        const a = document.createElement("a");
        a.download = "VORZA-GT.png";
        a.href = URL.createObjectURL(blob);
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 2000);
      });
    },
  };
}
