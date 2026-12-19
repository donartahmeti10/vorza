import React, { useEffect, useRef, useState } from "react";
import * as T from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import {
  RotateCcw,
  Pause,
  Play,
  Plus,
  Minus,
  Layers3,
  Flame,
} from "lucide-react";
import { Slider } from "antd";
import { useShop, catalogLink } from "./common";
import disc from "./rotor.webp";
const tau = 2 * Math.PI;
const point = (r, a) => [r * Math.cos(a), r * Math.sin(a)];
function shapeRing(r, inner) {
  const s = new T.Shape();
  s.absarc(0, 0, r, 0, tau, false);
  if (inner) {
    const h = new T.Path();
    h.absarc(0, 0, inner, 0, tau, true);
    s.holes.push(h);
  }
  return s;
}
function bore(s, r, x, y, n = 18) {
  const hole = new T.Path();
  for (let i = 0; i <= n; i++) {
    const [dx, dy] = point(r, (-i * tau) / n);
    if (!i) hole.moveTo(x + dx, y + dy);
    else hole.lineTo(x + dx, y + dy);
  }
  s.holes.push(hole);
}
function machinedMetal() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 1536;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#aaa";
  ctx.fillRect(0, 0, 1536, 1536);
  let value = 5;
  for (let i = 0; i < 1150; i++) {
    value = (value * 16807) % 2147483647;
    const c = 120 + Math.round((value / 2147483647) * 85);
    ctx.strokeStyle = "rgb(" + c + "," + c + "," + c + ")";
    ctx.beginPath();
    ctx.arc(768, 768, i * 0.72, 0, tau);
    ctx.stroke();
  }
  const t = new T.CanvasTexture(canvas);
  t.anisotropy = 4;
  t.repeat.set(0.24, 0.24);
  t.offset.set(0.5, 0.5);
  return t;
}
export function model(scene) {
  const group = (parent = scene) => {
    const g = new T.Group();
    parent.add(g);
    return g;
  };
  const rotor = group(),
    rear = group(rotor),
    front = group(rotor),
    vents = group(rotor),
    hat = group(rotor),
    screws = group(rotor),
    caliper = group();
  const brush = machinedMetal();
  const metal = (color, metalness = 0.91, roughness = 0.3, extra = {}) =>
    new T.MeshStandardMaterial({ color, metalness, roughness, ...extra });
  const face = metal(0xd9cfd0, 0.77, 0.29, {
    map: brush,
    bumpMap: brush,
    bumpScale: 0.0015,
  });
  const heat = { value: 0 };
  // View-space radial brushing keeps the anisotropic highlights on the light, not on the spinning rotor.
  face.onBeforeCompile = (s) => {
    const header = "varying vec3 vzP; varying vec2 vzR;\n";
    s.uniforms.vzHeat = heat;
    s.vertexShader =
      header +
      s.vertexShader.replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
      vzP=position; vzR=(mat3(modelViewMatrix)*vec3(position.xy,0.)).xy;`,
      );
    s.fragmentShader =
      header +
      "uniform float vzHeat;\n" +
      s.fragmentShader.replace(
        "#include <opaque_fragment>",
        `
      float a=atan(vzR.y,vzR.x);
      float r=length(vzP.xy);
      float cut=0.046*sin(r*493.0)+0.034*cos(r*169.0)+0.04*cos(r*875.0);
      float burnish=pow(abs(cos(a+.808)),8.0);
      float soft=pow(abs(cos(a-.685)),2.5);
      float reflection=pow(abs(cos(a-.47)),27.);
      float shadow=smoothstep(1.08,1.24,r)*(1.0-smoothstep(1.975,2.0,r)*.43);
      vec3 cold=vec3(.81,.83,.90)*(.017+.93*burnish+.158*soft+reflection*.43+cut*.72);
      cold+=vec3(.22,.012,.009)*pow(abs(cos(a+.08)),13.);
      outgoingLight=(outgoingLight*.127+cold*.87)*(.23+shadow*.74);
      float band=smoothstep(1.17,1.38,r)*(1.0-smoothstep(1.84,1.999,r));
      float hot=vzHeat*(.13+band*(.85+cut*1.4+.12*sin(28.*r)));
      outgoingLight*=1.-smoothstep(.04,.55,hot)*.982;
      outgoingLight+=vec3(hot*2.17,hot*hot*.117,hot*hot*.001);
      #include <opaque_fragment>
    `,
      );
  };
  const edge = metal(0x777677, 0.91, 0.28),
    silver = metal(0xd4cecb, 0.97, 0.18),
    cast = metal(0x3b3638, 0.72, 0.57);
  const black = metal(0x1a191d, 0.74, 0.29),
    rubber = metal(0x100e12, 0.21, 0.61),
    carbon = metal(0x252128, 0.83, 0.28);
  const enamel = new T.MeshPhysicalMaterial({
    color: 0x98000c,
    roughness: 0.155,
    metalness: 0.59,
    clearcoat: 1,
    clearcoatRoughness: 0.12,
  });
  const deep = enamel.clone();
  deep.color.set(0x530009);
  const mesh = (g, geo, mat, x = 0, y = 0, z = 0) => {
    const m = new T.Mesh(geo, mat);
    m.position.set(x, y, z);
    g.add(m);
    return m;
  };
  function extrude(g, s, z, d, mat, bevel = 0.006, segments = 70, bevels = 2) {
    return mesh(
      g,
      new T.ExtrudeGeometry(s, {
        depth: d,
        curveSegments: segments,
        bevelThickness: bevel,
        bevelSize: bevel,
        bevelSegments: bevels,
        bevelEnabled: bevel > 0,
      }),
      mat,
      0,
      0,
      z,
    );
  }
  function tube(g, r, z, w, mat, x = 0, y = 0) {
    return mesh(g, new T.TorusGeometry(r, w, 8, 120), mat, x, y, z);
  }
  function disk(g, r, z, d, mat, x = 0, y = 0, sides = 40) {
    const m = mesh(g, new T.CylinderGeometry(r, r, d, sides), mat, x, y, z);
    m.rotation.x = Math.PI / 2;
    return m;
  }
  const plate = shapeRing(2, 1.09);
  for (let i = 0; i < 24; i++) {
    for (let j = 0; j < 4; j++) {
      const radius = 1.27 + j * 0.197;
      bore(
        plate,
        0.037,
        ...point(radius, ((i + 0.17 * j + 0.022 * j * j) * tau) / 24),
        14,
      );
    }
  }
  const plateGeo = new T.ExtrudeGeometry(plate, {
    depth: 0.092,
    bevelThickness: 0.008,
    bevelSize: 0.008,
    bevelSegments: 1,
    curveSegments: 105,
  });
  for (const [g, z] of [
    [front, 0.092],
    [rear, -0.184],
  ]) {
    mesh(g, plateGeo, [face, edge], 0, 0, z);
    for (const r of [1.11, 1.136, 1.154, 1.97, 1.99])
      tube(g, r, z + 0.094, 0.004, edge);
    tube(g, 1.995, z, 0.006, silver);
    tube(g, 1.995, z + 0.092, 0.006, silver);
  }
  const vein = new T.Shape();
  vein.moveTo(1.085, -0.032);
  vein.quadraticCurveTo(1.61, -0.006, 1.978, 0.164);
  vein.lineTo(1.97, 0.218);
  vein.quadraticCurveTo(1.5, 0.038, 1.085, 0.042);
  vein.closePath();
  const vg = new T.ExtrudeGeometry(vein, {
    depth: 0.164,
    bevelThickness: 0.006,
    bevelSize: 0.006,
    bevelSegments: 1,
    curveSegments: 7,
  });
  for (let i = 0; i < 62; i++)
    mesh(vents, vg, cast, 0, 0, -0.082).rotation.z = (i * tau) / 62;
  function flange(r, z, d, mat) {
    const s = shapeRing(r, 0.358);
    for (let i = 0; i < 5; i++)
      bore(s, 0.101, ...point(0.603, ((i + 0.25) * tau) / 5), 36);
    return extrude(hat, s, z, d, mat, 0.009);
  }
  flange(1.163, -0.205, 0.432, black);
  flange(0.918, 0.22, 0.154, carbon);
  flange(0.849, 0.365, 0.044, black);
  for (const [r, z, w, mat] of [
    [1.162, 0.224, 0.012, silver],
    [1.136, 0.237, 0.006, edge],
    [0.905, 0.375, 0.014, edge],
    [0.856, 0.405, 0.01, silver],
    [0.81, 0.419, 0.003, carbon],
    [0.796, 0.419, 0.003, carbon],
    [0.363, 0.406, 0.014, edge],
    [0.361, -0.207, 0.009, edge],
    [1.146, -0.211, 0.008, silver],
  ]) {
    tube(hat, r, z, w, mat);
  }
  for (let i = 0; i < 5; i++) {
    const [x, y] = point(0.603, ((i + 0.25) * tau) / 5);
    tube(hat, 0.105, 0.418, 0.006, edge, x, y);
    tube(hat, 0.105, -0.209, 0.006, edge, x, y);
  }
  function fastener(g, x, y, z, scale = 1) {
    const bolt = group(g);
    bolt.position.set(x, y, z);
    bolt.scale.setScalar(scale);
    disk(bolt, 0.098, 0, 0.014, rubber);
    disk(bolt, 0.086, 0.016, 0.025, silver);
    tube(bolt, 0.08, 0.026, 0.009, edge);
    disk(bolt, 0.065, 0.052, 0.055, silver, 0, 0, 6);
    disk(bolt, 0.047, 0.081, 0.008, carbon, 0, 0, 12);
    disk(bolt, 0.032, 0.086, 0.006, rubber, 0, 0, 6);
    tube(bolt, 0.056, 0.081, 0.003, edge);
  }
  for (let i = 0; i < 12; i++) {
    const [x, y] = point(1.02, ((i + 0.34) * tau) / 12);
    fastener(screws, x, y, 0.235, 0.95);
    const nut = group(hat);
    nut.rotation.x = Math.PI;
    fastener(nut, x, y, 0.212, 0.78);
  }
  caliper.rotation.z = 0.31;
  function block(x, y, z, w, h, d, r, mat, g = caliper) {
    return mesh(g, new RoundedBoxGeometry(w, h, d, 5, r), mat, x, y, z);
  }
  // Two separate forged cheeks curve around the rotor with a clear vent between them.
  function cheek() {
    const s = new T.Shape();
    s.moveTo(1.18, -0.83);
    s.bezierCurveTo(1.135, -0.98, 1.26, -1.12, 1.5, -1.13);
    s.lineTo(1.66, -1.1);
    s.bezierCurveTo(1.87, -1.08, 2.125, -0.5, 2.105, 0.02);
    s.bezierCurveTo(2.125, 0.52, 1.89, 1.08, 1.66, 1.1);
    s.lineTo(1.5, 1.13);
    s.bezierCurveTo(1.26, 1.12, 1.135, 0.98, 1.18, 0.83);
    s.bezierCurveTo(1.41, 0.25, 1.41, -0.25, 1.18, -0.83);
    return s;
  }
  for (const sign of [1, -1]) {
    const groupSide = group(caliper);
    if (sign === -1) groupSide.rotation.x = Math.PI;
    extrude(groupSide, cheek(), 0.309, 0.254, enamel, 0.07, 28, 8);
    for (const x of [-1, 1]) {
      const panel = block(
        1.62,
        x * 0.592,
        0,
        0.6,
        0.76,
        0.29,
        0.125,
        enamel,
        groupSide,
      );
      panel.position.z = 0.467;
      panel.rotation.z = x * 0.29;
      fastener(groupSide, 1.527, x * 0.805, 0.618, 0.68);
      const pad = block(
        1.67,
        x * 0.393,
        0.217,
        0.51,
        0.77,
        0.05,
        0.025,
        rubber,
        groupSide,
      );
      pad.rotation.z = x * 0.18;
      const padPlate = block(
        1.67,
        x * 0.393,
        0.256,
        0.54,
        0.77,
        0.047,
        0.021,
        edge,
        groupSide,
      );
      padPlate.rotation.z = x * 0.18;
    }
    const stripe = block(
      1.776,
      0,
      0.55,
      0.436,
      1.21,
      0.21,
      0.09,
      enamel,
      groupSide,
    );
    stripe.rotation.y = 0.08;
    for (const y of [-0.39, 0.39])
      tube(groupSide, 0.11, 0.55, 0.014, deep, 1.64, y);
  }
  for (const sign of [1, -1]) {
    const bridge = block(
      1.944,
      0.76 * sign,
      0,
      0.27,
      0.397,
      1.079,
      0.105,
      enamel,
    );
    bridge.rotation.z = sign * 0.399;
    const pipe = new T.CatmullRomCurve3([
      new T.Vector3(1.59, sign * 1.04, -0.43),
      new T.Vector3(1.64, sign * 1.157, -0.31),
      new T.Vector3(1.67, sign * 1.172, 0.32),
      new T.Vector3(1.59, sign * 1.05, 0.427),
    ]);
    mesh(caliper, new T.TubeGeometry(pipe, 24, 0.028, 10, false), silver);
    for (const z of [-0.385, 0.385]) {
      mesh(
        caliper,
        new T.CylinderGeometry(0.069, 0.069, 0.157, 6),
        edge,
        1.53,
        sign * 1.122,
        z,
      );
      mesh(
        caliper,
        new T.CylinderGeometry(0.04, 0.059, 0.088, 12),
        rubber,
        1.53,
        sign * 1.234,
        z,
      );
    }
  }
  for (const y of [-0.21, 0.21]) {
    disk(caliper, 0.043, 0, 0.865, silver, 2.05, y);
    block(2.092, y, 0, 0.092, 0.107, 0.45, 0.035, deep);
  }
  block(2.11, 0, 0, 0.038, 0.53, 0.295, 0.015, carbon);
  // Laser-etched circular text and radial witness marks on the bell.
  const engraving = document.createElement("canvas");
  engraving.width = engraving.height = 1024;
  const ink = engraving.getContext("2d");
  ink.translate(512, 512);
  ink.font = "bold 22px Arial";
  ink.textAlign = "center";
  ink.fillStyle = "#c8c6c5";
  for (const [i, text] of [
    "V O R Z A    •    G T",
    "V E N T E D",
    "D I S C   /   0 1",
    "V O R Z A    •    G T",
    "V E N T E D",
    "D I S C   /   0 1",
  ].entries()) {
    ink.save();
    ink.rotate((i * tau) / 6 - 0.5 * text.length * 0.037);
    for (const c of text) {
      ink.fillText(c, 0, -420);
      ink.rotate(0.037);
    }
    ink.restore();
  }
  for (let i = 0; i < 60; i++) {
    ink.rotate(tau / 60);
    ink.fillRect(-1, -466, 2, i % 5 === 0 ? 16 : 8);
  }
  const etch = new T.CanvasTexture(engraving);
  etch.colorSpace = T.SRGBColorSpace;
  etch.anisotropy = 8;
  mesh(
    hat,
    new T.PlaneGeometry(1.82, 1.82),
    new T.MeshBasicMaterial({
      map: etch,
      transparent: true,
      depthWrite: false,
      opacity: 0.79,
    }),
    0,
    0,
    0.421,
  );
  for (const side of [-1, 1]) {
    const g = group(caliper);
    if (side < 0) g.rotation.y = Math.PI;
    for (const dir of [-1, 1]) {
      const y = 0.767 * dir;
      const m = block(side * 1.72, y, 0.589, 0.31, 0.12, 0.067, 0.029, deep, g);
      m.rotation.z = side * dir * 0.33;
      for (let i = 0; i < 3; i++) {
        const f = block(
          side * (1.475 + 0.038 * i),
          dir * 0.504,
          0.603,
          0.024,
          0.21,
          0.027,
          0.009,
          enamel,
          g,
        );
        f.rotation.z = side * dir * 0.29;
      }
    }
  }
  for (const [x, y] of [
    point(0.603, (0.25 * tau) / 5),
    point(0.603, (1.25 * tau) / 5),
    point(0.603, (2.25 * tau) / 5),
    point(0.603, (3.25 * tau) / 5),
    point(0.603, (4.25 * tau) / 5),
  ]) {
    tube(hat, 0.117, 0.42, 0.004, edge, x, y);
  }
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 110;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "white";
  ctx.textAlign = "center";
  ctx.font = "italic 900 97px Arial";
  ctx.fillText("VORZA", 256, 90);
  const textMap = new T.CanvasTexture(canvas);
  const label = mesh(
    caliper,
    new T.PlaneGeometry(0.77, 0.168),
    new T.MeshBasicMaterial({
      map: textMap,
      transparent: true,
      depthWrite: false,
    }),
    1.78,
    0,
    0.661,
  );
  label.rotation.z = Math.PI / 2;
  return {
    rotor,
    front,
    rear,
    hat,
    screws,
    caliper,
    brush,
    textMap,
    heat,
    etch,
    explode: (f) => {
      front.position.z = 0.29 * f;
      rear.position.z = -0.85 * f;
      hat.position.z = 1.1 * f;
      screws.position.z = 1.65 * f;
      caliper.position.set(0.93 * f, 0.23 * f, 0);
    },
  };
}
function createRenderer() {
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("webgl2", {
    alpha: true,
    antialias: true,
    powerPreference: "high-performance",
  });
  if (!context) throw new Error("WebGL2");
  return new T.WebGLRenderer({ canvas, context, antialias: true, alpha: true });
}
export default function Rotor({ paused }) {
  const { go } = useShop();
  const container = useRef(),
    controlsRef = useRef(),
    amount = useRef(0),
    motion = useRef(!paused);
  const [running, setRunning] = useState(!paused),
    [spread, value] = useState(0),
    [fallback, fail] = useState(false);
  const [hot, glow] = useState(false);
  const heatTarget = useRef(0);
  const setMotion = (v) => {
    motion.current = v;
    setRunning(v);
  };
  const separate = (n) => {
    amount.current = n / 100;
    value(n);
  };
  useEffect(() => {
    const host = container.current;
    let renderer;
    try {
      renderer = createRenderer();
    } catch {
      fail(true);
      return;
    }
    renderer.setPixelRatio(
      Math.min(Math.max(1.35, window.devicePixelRatio), 2),
    );
    renderer.toneMapping = T.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.86;
    const scene = new T.Scene();
    const camera = new T.PerspectiveCamera(37, 1, 0.1, 70);
    camera.position.set(4.12, 1.13, 7.28);
    const pm = new T.PMREMGenerator(renderer),
      room = new RoomEnvironment(),
      env = pm.fromScene(room, 0.03);
    scene.environment = env.texture;
    scene.environmentIntensity = 0.54;
    function light(color, power, x, y, z) {
      const l = new T.DirectionalLight(color, power);
      l.position.set(x, y, z);
      scene.add(l);
    }
    light(0xfff1ef, 1.9, 2, 5, 6);
    light(0xff153b, 5, -4, 0, -4);
    light(0xe5dcff, 0.75, -3, -1, 4);
    const assembly = model(scene);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enablePan = false;
    controls.enableDamping = true;
    controls.dampingFactor = 0.072;
    controls.minDistance = 4;
    controls.maxDistance = 14;
    controls.addEventListener("start", () => setMotion(false));
    controlsRef.current = controls;
    host.append(renderer.domElement);
    let dirty = true;
    const resize = () => {
      dirty = true;
      const w = host.clientWidth,
        h = host.clientHeight;
      if (!w || !h) return;
      camera.aspect = w / h;
      camera.fov =
        (2 * Math.atan(0.319 / Math.min(1, camera.aspect)) * 180) / Math.PI;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    const observer = new ResizeObserver(resize);
    observer.observe(host);
    resize();
    let last = 0,
      f = 0;
    controls.addEventListener("change", () => (dirty = true));
    renderer.setAnimationLoop((t) => {
      const dt = Math.min(50, t - last);
      last = t;
      const thermal = assembly.heat;
      if (Math.abs(heatTarget.current - thermal.value) > 0.001) {
        thermal.value +=
          (heatTarget.current - thermal.value) *
          (paused ? 1 : 1 - Math.exp(-dt / (heatTarget.current ? 400 : 870)));
        dirty = true;
      }
      if (motion.current) {
        assembly.rotor.rotation.z -= dt * 0.00018;
        dirty = true;
      }
      if (Math.abs(f - amount.current) > 0.001) {
        f += (amount.current - f) * (paused ? 1 : 0.105);
        assembly.explode(f);
        dirty = true;
      }
      controls.update();
      if (dirty) {
        renderer.render(scene, camera);
        dirty = false;
      }
    });
    return () => {
      renderer.setAnimationLoop(null);
      observer.disconnect();
      controls.dispose();
      controlsRef.current = null;
      scene.traverse((o) => {
        o.geometry?.dispose();
        if (o.material) [].concat(o.material).forEach((m) => m.dispose());
      });
      assembly.brush.dispose();
      assembly.textMap.dispose();
      assembly.etch.dispose();
      room.dispose();
      env.dispose();
      pm.dispose();
      renderer.dispose();
      host.replaceChildren();
    };
  }, [paused]);
  function zoom(ratio) {
    const c = controlsRef.current;
    if (c) {
      c.object.position.multiplyScalar(ratio);
      c.update();
    }
  }
  return (
    <div className="studio">
      <div className="studioHead">
        <small>VORZA / STUDIO 01</small>
        <h3>Disk frenash i ventiluar</h3>
      </div>
      <div className="rotor" ref={container}>
        {fallback && (
          <img
            src={"/pose-" + (8 - Math.round(spread * 0.08)) + ".webp"}
            onError={(e) => {
              if (!e.currentTarget.src.includes(disc))
                e.currentTarget.src = disc;
            }}
            alt="Disk frenash"
          />
        )}
      </div>
      {!fallback ? (
        <>
          <div className="heatRow">
            <button
              aria-pressed={hot}
              className="heatBtn"
              onClick={() => {
                heatTarget.current = hot ? 0 : 1;
                glow(!hot);
              }}
            >
              <Flame size={15} />
              {hot ? "Ftohe diskun" : "Nxeh diskun"}
            </button>
            <small>Simulim termik ilustrues</small>
          </div>
          <div className="studioActions">
            <button
              aria-label={running ? "Ndal rrotullimin" : "Rrotullo diskun"}
              onClick={() => setMotion(!running)}
            >
              {running ? <Pause /> : <Play />}
            </button>
            <button aria-label="Zmadho" onClick={() => zoom(0.87)}>
              <Plus />
            </button>
            <button aria-label="Zvogëlo" onClick={() => zoom(1.15)}>
              <Minus />
            </button>
            <button
              aria-label="Rivendos"
              onClick={() => {
                controlsRef.current?.reset();
                separate(0);
              }}
            >
              <RotateCcw />
            </button>
            <button onClick={() => separate(spread ? 0 : 100)}>
              <Layers3 />
              {spread ? "Bashko" : "Ndaj pjesët"}
            </button>
          </div>
          <div className="separate">
            <span>Montuar</span>
            <Slider
              value={spread}
              onChange={separate}
              tooltip={{ open: false }}
            />
            <span>Ndarë</span>
          </div>
          <small>
            Tërhiq për rrotullim · Zmadho me dy gishta ose me maus · Model
            ilustrues
          </small>
        </>
      ) : (
        <>
          <div className="studioActions">
            <button onClick={() => separate(spread ? 0 : 100)}>
              <Layers3 />
              {spread ? "Bashko" : "Ndaj pjesët"}
            </button>
          </div>
          <div className="separate">
            <span>Montuar</span>
            <Slider
              value={spread}
              onChange={separate}
              tooltip={{ open: false }}
              aria-label="Ndarja e pjesëve"
            />
            <span>Ndarë</span>
          </div>
          <small>
            Ky shfletues nuk e mbështet rrotullimin 3D. Lëviz shiritin për të
            ndarë pjesët.
          </small>
        </>
      )}
      <button
        className="brakeLink"
        onClick={() => go(catalogLink({ kategori: "Frenimi" }))}
      >
        Shiko pjesët e frenimit →
      </button>
    </div>
  );
}

// Separate tracks keep the fasteners clear of the hub until it is seated.
function easeInRange(p, start, end) {
  const k = Math.max(0, Math.min(1, (p - start) / (end - start)));
  return k * k * (3 - 2 * k);
}
export function BrakeStage({ timeline }) {
  const host = useRef();
  useEffect(() => {
    const node = host.current;
    const motion = timeline.current;
    let renderer;
    try {
      renderer = createRenderer();
    } catch {
      return;
    }
    renderer.setPixelRatio(
      Math.min(Math.max(1.28, window.devicePixelRatio), 2),
    );
    renderer.toneMapping = T.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.98;
    const scene = new T.Scene();
    const camera = new T.OrthographicCamera(-4, 4, 3, -3, 0.1, 70);
    const pm = new T.PMREMGenerator(renderer),
      room = new RoomEnvironment(),
      env = pm.fromScene(room, 0.025);
    scene.environment = env.texture;
    scene.environmentIntensity = 0.57;
    function beam(color, power, x, y, z) {
      const l = new T.DirectionalLight(color, power);
      l.position.set(x, y, z);
      scene.add(l);
      return l;
    }
    beam(0xffebe1, 2.3, -2, 5, 4);
    beam(0xfe153a, 5.2, 2, 1, -4);
    beam(0xf3f5ff, 1.1, 2, -3, 5);
    const key = beam(0xf9f6ff, 2.4, 4, 3, 1);
    const rig = new T.Group();
    scene.add(rig);
    const parts = model(rig);
    const { front, rear, hat, screws, caliper, rotor } = parts;
    node.append(renderer.domElement);
    let aspect = 1,
      last = -1;
    function draw(p) {
      if (p === last || !aspect) return;
      last = p;
      const close = easeInRange(p, 0, 0.32);
      const seat = easeInRange(p, 0.15, 0.47);
      const fix = easeInRange(p, 0.31, 0.53);
      const lock = easeInRange(p, 0.43, 0.635);
      const pan = easeInRange(p, 0.035, 0.68);
      const zoom = easeInRange(p, 0.62, 0.78);
      const angle = 0.895 - 0.51 * pan + 0.085 * Math.sin(p * 10) - 0.34 * zoom;
      camera.position.set(
        12 * Math.sin(angle),
        1.32 - pan * 0.4,
        12 * Math.cos(angle),
      );
      camera.lookAt(0, 0, 0);
      rig.rotation.z = -0.29 + pan * 0.44 - zoom * 0.15;
      rig.position.x =
        -0.1 - 0.43 * Math.sin(Math.PI * lock * 0.6 + pan * 1.2) * (1 - lock);
      const size =
        Math.max(2.46, 3.96 / aspect) * (1 - lock * 0.13 - zoom * 0.21);
      camera.top = size;
      camera.bottom = -size;
      camera.left = -size * aspect;
      camera.right = size * aspect;
      camera.updateProjectionMatrix();
      rear.position.z = -1.05 * (1 - close);
      front.position.z = 0.65 * (1 - close);
      hat.position.z = 2.0 * (1 - seat);
      screws.position.z = hat.position.z + 1.08 * (1 - fix);
      screws.children.forEach((s, i) => {
        s.rotation.z = fix * 6.28 + i * 0.34;
        s.position.z = 0.235 + 0.15 * (1 - fix) * Math.sin(3.22 * i);
      });
      rotor.rotation.z =
        -1.17 + close * 0.29 + seat * 0.59 + lock * 0.51 + zoom * 0.91;
      caliper.position.set(
        1.43 * (1 - lock),
        0.42 * (1 - lock),
        -0.8 * (1 - lock),
      );
      caliper.rotation.z = 0.31 + 0.13 * (1 - lock);
      key.position.set(4 - 6 * pan, 4.5 - 2 * close, 1 + 3 * seat);
      renderer.render(scene, camera);
      node.dataset.ready = "true";
    }
    function resize() {
      if (!node.clientWidth || !node.clientHeight) return;
      aspect = node.clientWidth / node.clientHeight;
      last = -1;
      renderer.setSize(node.clientWidth, node.clientHeight);
      draw(motion.progress);
    }
    motion.render = draw;
    const observer = new ResizeObserver(resize);
    observer.observe(node);
    resize();
    const lost = () => {
      delete node.dataset.ready;
      last = -1;
      window.dispatchEvent(new Event("scroll"));
    };
    const restored = () => {
      last = -1;
      draw(motion.progress);
    };
    renderer.domElement.addEventListener("webglcontextrestored", restored);
    renderer.domElement.addEventListener("webglcontextlost", lost);
    return () => {
      delete motion.render;
      observer.disconnect();
      renderer.domElement.removeEventListener("webglcontextlost", lost);
      renderer.domElement.removeEventListener("webglcontextrestored", restored);
      scene.traverse((o) => {
        o.geometry?.dispose();
        if (o.material) [].concat(o.material).forEach((m) => m.dispose());
      });
      parts.brush.dispose();
      parts.textMap.dispose();
      parts.etch.dispose();
      env.dispose();
      room.dispose();
      pm.dispose();
      renderer.dispose();
      node.replaceChildren();
    };
  }, [timeline]);
  return <div ref={host} className="mechanics" aria-hidden="true" />;
}
