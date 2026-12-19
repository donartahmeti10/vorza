import { normalize } from "./common";

// Coordinates are metres, in the GLB's world space after its root transform.
// The points describe service areas, not an assertion of vehicle compatibility.
export const areas = [
  {
    key: "engine",
    label: "Blloku i motorit",
    pos: [-0.013, 0.91, 1.358],
    match: /piston|biell|bllokmotor|guarnicion|reinzosil|vulos|valvul|bosht/,
  },
  {
    key: "intake",
    label: "Filtri i ajrit",
    pos: [-0.488, 0.8, 1.505],
    match:
      /filtr?iajri|filterajri|filtriajrit|airfilter|admision|kolektor|thithje/,
  },
  {
    key: "oil",
    label: "Vaji dhe filtri",
    pos: [0.26, 0.86, 1.21],
    match: /vaj|oilfilter|motoroil|lubrif/,
  },
  {
    key: "cooling",
    label: "Ftohja",
    pos: [0.038, 0.755, 1.854],
    match: /ftohj|radiator|pompeuji|pompeeuji|termostat|antifriz|ventilator/,
  },
  {
    key: "spark",
    label: "Ndezja",
    pos: [-0.133, 0.913, 1.025],
    match: /kandel|bobin|sparkplug|ndezj/,
  },
  {
    key: "turbo",
    label: "Turbo dhe ajri",
    pos: [0.458, 0.791, 1.544],
    match: /turbo|intercooler|kompresor/,
  },
  {
    key: "power",
    label: "Furnizimi elektrik",
    pos: [0.521, 0.875, 0.955],
    match: /akumulator|bateri|alternator|starter|sigures|kabllo/,
  },
  {
    key: "timing",
    label: "Distribucioni",
    pos: [-0.224, 0.817, 1.615],
    match: /distribucion|rrip|zinxhir|tensionues/,
  },
  {
    key: "suspension",
    label: "Suspensioni",
    pos: [-0.497, 0.895, 1.145],
    match: /suspension|amortizator|suste|krah|kushinete/,
  },
];
export const otherZones = [
  ["brakes", "Frenimi", /fren|ferod|kaliper/],
  ["interior", "Kabina", /kabine|tapet|tepih|aksesore|fshirese/],
  ["wheels", "Rrotat", /rrot|gome|fellne|felne|pneumatik/],
  ["lights", "Ndriçimi", /fener|drit|llambe|led|ndricim/],
].map(([key, label, match]) => ({ key, label, match }));
export const gtOptions = [
  { value: "", label: "Automatikisht sipas emrit" },
  { value: "off", label: "Mos e shfaq në 3D" },
  ...[...areas, ...otherZones].map((a) => ({ value: a.key, label: a.label })),
];
export function groupFor(p) {
  if (p.gt_zone) return p.gt_zone;
  const t = normalize(p.name);
  if (t.includes("distribucion")) return "timing";
  const area = [...areas, ...otherZones].find((a) => a.match.test(t));
  if (area) return area.key;
  return {
    Motori: "engine",
    Filtra: "intake",
    Elektrika: "power",
    Ftohja: "cooling",
    Turbo: "turbo",
    Suspensioni: "suspension",
    Frenimi: "brakes",
    Rrotat: "wheels",
    Distribucion: "timing",
    Aksesorë: "interior",
  }[p.category];
}
export function groupsFor(i) {
  return (
    [
      [otherZones[0]],
      areas,
      [otherZones[1]],
      [otherZones[2]],
      [otherZones[3], areas[6], areas[4]],
    ][i] || []
  );
}

export function locationForProduct(p) {
  const group = groupFor(p);
  const scene = ["frenimi", "motori", "kabina", "rrotat", "elektrika"].find(
    (s, i) => groupsFor(i).some((a) => a.key === group),
  );
  return scene ? "/eksploro?pjesa=" + scene + "&artikulli=" + p.id : null;
}
