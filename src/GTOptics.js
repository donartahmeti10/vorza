import * as T from "three";
import { areas } from "./gtZones";

const clamp = (v) => Math.max(0, Math.min(1, v));
const soft = (t, a, b) => {
  const x = clamp((t - a) / (b - a));
  return x * x * (3 - 2 * x);
};
const vec = (...v) => new T.Vector3(...v);
const nodes = areas.map((a) => vec(...a.pos));
export function enginePicker(camera, scene, host, pins) {
  const ray = new T.Raycaster(),
    pt = new T.Vector3();
  // GLB includes combined shells. Use the world intersection in those shells so
  // the same hand movement still hits the correct region after an orbit.
  function at(x, y) {
    const r = host.getBoundingClientRect();
    ray.setFromCamera(
      new T.Vector2(
        (2 * (x - r.left)) / r.width - 1,
        1 - (2 * (y - r.top)) / r.height,
      ),
      camera,
    );
    const hit = ray
      .intersectObjects(scene.children, true)
      .find((h) => h.object.isMesh && h.object.visible && h.point.y > 0.52);
    if (!hit) return null;
    const { point: p, object } = hit;
    if (p.z < 0.57 || p.z > 2.04 || Math.abs(p.x) > 0.824 || p.y > 1.045)
      return null;
    const n = object.parent.name.replace("M4xNME_", "");
    if (n === "intake") return p.x > 0 ? "turbo" : "intake";
    if (n === "strutbrace_F") return "suspension";
    if (n === "radiator" || n === "radsupport") return "cooling";
    if (n === "engine" && p.z < 1.17) return "spark";
    if (n === "engine" && p.z < 1.46) return "engine";
    let i = 0;
    nodes.forEach((v, j) => {
      if (v.distanceToSquared(p) < nodes[i].distanceToSquared(p)) i = j;
    });
    return areas[i].key;
  }
  function project(open, width, height, selected) {
    const placed = [];
    const front = camera.position.y > 1.12 && camera.position.z > 0.51;
    pins.forEach((btn, i) => {
      if (!open || !front) {
        btn.style.visibility = "hidden";
        return;
      }
      pt.copy(nodes[i]).project(camera);
      let x = ((pt.x + 1) * width) / 2,
        y = ((1 - pt.y) * height) / 2;
      const small = width < 540;
      if (pt.z > 1 || x < 0 || y < 0 || x > width || y > height) {
        btn.style.visibility = "hidden";
        return;
      }
      const gap = small ? 35 : 43;
      for (let pass = 0; pass < 6; pass++) {
        for (let p of placed) {
          const d = Math.hypot(x - p.x, y - p.y) || 0.1;
          if (d < gap) {
            x += ((x - p.x) / d) * (gap - d);
            y += ((y - p.y) / d) * (gap - d);
          }
        }
        x = Math.max(19, Math.min(width - 19, x));
        y = Math.max(height * 0.105, Math.min(height * 0.865, y));
      }
      placed.push({ x, y });
      btn.style.left = (100 * x) / width + "%";
      btn.style.top = (100 * y) / height + "%";
      btn.style.visibility =
        placed
          .slice(0, -1)
          .some((p) => Math.hypot(x - p.x, y - p.y) < gap - 5) &&
        selected !== areas[i].key
          ? "hidden"
          : "visible";
    });
  }
  return { at, project };
}

// A low-light start, a smooth white sweep, a brief dim and the final beam.
export function headlamps(scene, mats, sprite) {
  const flares = [],
    spill = [];
  for (const side of [-1, 1]) {
    for (const [x, z] of [
      [0.547, 1.875],
      [0.681, 1.801],
    ]) {
      for (const streak of [false, true]) {
        const f = sprite();
        f.position.set(side * x, 0.661, z + 0.028);
        f.scale.set(streak ? 1.18 : 0.51, streak ? 0.042 : 0.33, 1);
        f.material.depthTest = false;
        f.material.color.set(streak ? 0x7ca8ff : 0xc2deff);
        f.renderOrder = 12;
        scene.add(f);
        flares.push({ f, side, x, streak });
      }
    }
    const pool = new T.PointLight(0xb0daff, 0, 2.35, 2);
    pool.position.set(0.61 * side, 0.63, 2.24);
    scene.add(pool);
    spill.push(pool);
  }
  let brightness = 0;
  return (cfg, t, theta, dt) => {
    const k =
      cfg.paused || !cfg.cue || cfg.pick !== 4
        ? 10
        : Math.max(0, (t - cfg.cue) / 1000);
    const intro = k < 3.5;
    const desired = cfg.beam ? 1 : 0;
    const smooth = cfg.paused ? 1 : 1 - Math.exp(-dt * 11);
    if (intro) {
      brightness =
        soft(k, 0.87, 1.45) * (1 - soft(k, 1.94, 2.4)) + soft(k, 2.62, 3.18);
    } else {
      brightness += (desired - brightness) * smooth;
      if (Math.abs(desired - brightness) < 0.005) brightness = desired;
    }
    const glow = brightness,
      daytime = cfg.pick === 4 ? 0.025 : 0.86;
    mats.lights.forEach((m) => {
      m.color.setScalar(0.025 + 0.91 * glow);
      m.emissiveIntensity = glow * 6;
    });
    mats.running.forEach((m) => {
      const drl = intro
        ? soft(k, 0.38, 1.02) * (1 - soft(k, 1.96, 2.34)) + soft(k, 2.48, 2.96)
        : Math.max(daytime, glow);
      m.emissiveIntensity = 4 * drl;
      m.color.setScalar(0.055 + drl * 0.75);
    });
    mats.rears.forEach((m) => (m.emissiveIntensity = 0.52 + 2.4 * glow));
    spill.forEach((l) => (l.intensity = glow * 0.105));
    flares.forEach(({ f, side, x, streak }) => {
      const angle = clamp(
        (Math.cos(theta) + side * Math.sin(theta) * 0.42 - 0.48) * 1.85,
      );
      f.visible = angle > 0.01 && glow > 0.01 && Math.cos(theta) > 0.12;
      const sweep = x > 0.6 ? soft(k, 0.97, 1.31) : 1;
      f.material.opacity = angle * glow * sweep * (streak ? 0.79 : 0.69);
    });
    return {
      pulse: intro || brightness !== desired,
      dark: cfg.pick === 4 ? soft(k, 0, 0.87) : 0,
      glow,
    };
  };
}

export function dressEngine(scene) {
  const jacket = new T.MeshStandardMaterial({
    color: 0x121317,
    roughness: 0.58,
    metalness: 0.23,
  });
  const clip = new T.MeshStandardMaterial({
    color: 0xb8bcc4,
    roughness: 0.24,
    metalness: 0.94,
  });
  const edge = new T.MeshStandardMaterial({
    color: 0x5b080e,
    roughness: 0.31,
    metalness: 0.68,
  });
  const tubes = [];
  for (const sign of [-1, 1]) {
    const line = new T.CatmullRomCurve3([
      vec(0.31 * sign, 0.74, 1.57),
      vec(0.388 * sign, 0.803, 1.56),
      vec(0.43 * sign, 0.823, 1.46),
      vec(0.447 * sign, 0.822, 1.368),
      vec(0.399 * sign, 0.746, 1.27),
    ]);
    tubes.push(
      new T.Mesh(new T.TubeGeometry(line, 32, 0.03, 18, false), jacket),
    );
    for (let j = 0; j < 15; j++) {
      const t = 0.13 + j * 0.045;
      const band = new T.Mesh(
        new T.TorusGeometry(
          0.0305,
          j === 0 || j === 14 ? 0.0047 : 0.002,
          6,
          32,
        ),
        j === 0 || j === 14 ? clip : j === 1 || j === 13 ? edge : jacket,
      );
      band.position.copy(line.getPoint(t));
      band.quaternion.setFromUnitVectors(vec(0, 0, 1), line.getTangent(t));
      tubes.push(band);
    }
    const loom = new T.CatmullRomCurve3([
      vec(0.494 * sign, 0.74, 1.53),
      vec(0.587 * sign, 0.825, 1.47),
      vec(0.603 * sign, 0.84, 1.24),
      vec(0.563 * sign, 0.87, 1.042),
      vec(0.433 * sign, 0.84, 0.97),
    ]);
    for (let i = 0; i < 3; i++) {
      const pipe = new T.Mesh(
        new T.TubeGeometry(loom, 26, 0.006, 8, false),
        i === 1 ? edge : jacket,
      );
      pipe.position.x = sign * i * 0.012;
      tubes.push(pipe);
    }
  }
  scene.add(...tubes);
}
