import { useShowcase } from "./useShowcase";
import React, { lazy, Suspense, useEffect, useRef, useState } from "react";
import {
  ArrowDown,
  ArrowUpRight,
  Box,
  Pause,
  Play,
  RotateCcw,
  ChevronRight,
} from "lucide-react";
import { Link, useShop, catalogLink } from "./common";
import GT from "./GT";
import disc from "./rotor.webp";
import bay from "./bay.webp";
import wheel from "./wheel.webp";
import trim from "./trim.webp";
import tail from "./tail.webp";
const BrakeStage = lazy(() =>
  import("./Rotor").then((m) => ({ default: m.BrakeStage })),
);
const chapters = [
  {
    name: "Pjesët",
    p: 0,
    tag: "Sistemi i frenimit",
    title: ["Anatomia e", "frenimit."],
    desc: "Lëviz poshtë për të bashkuar diskun, qendrën dhe kaliperin.",
  },
  {
    name: "Disku",
    p: 0.34,
    tag: "Ftohja e diskut",
    title: ["Mes dy", "faqeve."],
    desc: "Kanalet mes faqeve të diskut i hapin rrugë ajrit. Shiko si bashkohen me qendrën.",
  },
  {
    name: "Kaliperi",
    p: 0.64,
    tag: "Sistemi i montuar",
    title: ["Në vendin", "e vet."],
    desc: "Kaliperi qëndron mbi skajin e diskut. Kur frenon, ferodat shtrëngojnë dy faqet e tij.",
  },
  { name: "Vetura", p: 1 },
];
const range = (v, a, b) => Math.max(0, Math.min(1, (v - a) / (b - a)));
const smooth = (v, a, b) => {
  const k = range(v, a, b);
  return k * k * (3 - 2 * k);
};
const parts = [
  {
    name: "Frenimi",
    target: "Frenimi",
    caption:
      "Disqet, ferodat dhe kaliperi punojnë së bashku. Kontrollo aksin dhe anën e montimit.",
    img: wheel,
  },
  {
    name: "Motori",
    target: "Motori",
    caption:
      "Përpara se të zgjedhësh pjesën e motorit, krahaso kodin e tij me kodin e katalogut.",
    img: bay,
  },
  {
    name: "Kabina",
    target: "Aksesorë",
    caption:
      "Për kabinën, krahaso modelin, vitin dhe formën e dyshemesë me setin e aksesorëve.",
    img: trim,
  },
  {
    name: "Rrotat",
    target: "Rrotat",
    caption:
      "Zgjidh mes gomës dhe fellnes. Lexo dimensionin te goma dhe verifikoje me manualin e veturës.",
    img: wheel,
  },
  {
    name: "Elektrika",
    target: "Elektrika",
    caption:
      "Shiko kodin e llambës ose të fenerit dhe llojin e lidhësit për versionin tënd.",
    img: tail,
  },
];
export function ExploreCar() {
  return (
    <main>
      <GT parts={parts} studio />
    </main>
  );
}
export default function Drive() {
  const { show, paused, pause } = useShop();
  const root = useRef(),
    timeline = useRef({ progress: 0 }),
    readout = useRef(),
    current = useRef(0);
  const [step, setStep] = useState(0);
  const [playing, play] = useState(false);
  const resume = useRef(null);
  const [manual, setManual] = useState(0);
  const [fallback, setFallback] = useState(0);
  const active = paused ? manual : step;
  useEffect(() => {
    const wrap = root.current;
    const stage = wrap.querySelector(".motionStage");
    let frame = 0;
    const motion = timeline.current;
    const variables = stage.style;
    const update = () => {
      frame = 0;
      const track = wrap.offsetHeight - stage.offsetHeight;
      const p = paused
        ? chapters[manual].p
        : range(
            parseFloat(getComputedStyle(stage).top) -
              wrap.getBoundingClientRect().top,
            0,
            Math.max(1, track),
          );
      const scene = p < 0.185 ? 0 : p < 0.49 ? 1 : p < 0.785 ? 2 : 3;
      if (current.current !== scene) {
        current.current = scene;
        setStep(scene);
      }
      const iris = smooth(p, 0.715, 0.845);
      const zoom = smooth(p, 0.74, 0.955);
      const t = smooth(p, 0.63, 0.79);
      variables.setProperty("--scroll", String(p));
      variables.setProperty("--reveal", String(iris));
      variables.setProperty("--wide", String(zoom));
      variables.setProperty("--toward", String(t));
      variables.setProperty("--hud", String(smooth(p, 0.85, 0.957)));
      variables.setProperty("--txt", String(1 - smooth(p, 0.655, 0.739)));
      readout.current.textContent = String(Math.round(p * 100)).padStart(
        3,
        "0",
      );
      motion.progress = Math.min(0.81, p);
      motion.intro = zoom;
      motion.setGT?.(p, zoom);
      motion.render?.(motion.progress);
      const pose = Math.min(8, Math.round(p * 12));
      if (!motion.render || !wrap.querySelector(".mechanics[data-ready]"))
        setFallback(pose);
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    if (!paused && resume.current !== null) {
      const start =
        window.scrollY +
        wrap.getBoundingClientRect().top -
        parseFloat(getComputedStyle(stage).top);
      window.scrollTo({
        top: start + resume.current * (wrap.offsetHeight - stage.offsetHeight),
        behavior: "instant",
      });
      resume.current = null;
    }
    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    const observer = new ResizeObserver(schedule);
    observer.observe(stage);
    return () => {
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [paused, manual]);
  useEffect(() => {
    if (!playing || paused) return;
    const wrap = root.current,
      stage = wrap.querySelector(".motionStage");
    const start =
      window.scrollY +
      wrap.getBoundingClientRect().top -
      parseFloat(getComputedStyle(stage).top);
    const length = wrap.offsetHeight - stage.offsetHeight;
    const from = range(window.scrollY - start, 0, length);
    let frame, begin;
    function stop() {
      play(false);
    }
    function advance(now) {
      if (begin === undefined) begin = now;
      const progress = Math.min(1, from + (now - begin) / 10000);
      window.scrollTo({ top: start + length * progress, behavior: "instant" });
      if (progress < 1) frame = requestAnimationFrame(advance);
      else stop();
    }
    const interrupt = (e) => {
      if (
        e.type === "wheel" ||
        e.type === "resize" ||
        !e.target.closest?.(".runNext")
      )
        stop();
    };
    const events = ["wheel", "touchstart", "pointerdown", "keydown", "resize"];
    events.forEach((event) =>
      window.addEventListener(event, interrupt, { passive: true }),
    );
    document.addEventListener("visibilitychange", stop);
    frame = requestAnimationFrame(advance);
    return () => {
      cancelAnimationFrame(frame);
      events.forEach((event) => window.removeEventListener(event, interrupt));
      document.removeEventListener("visibilitychange", stop);
    };
  }, [playing, paused]);
  function jump(i) {
    play(false);
    if (paused) {
      setManual(i);
      return;
    }
    const wrap = root.current,
      stage = wrap.querySelector(".motionStage");
    const begin =
      window.scrollY +
      wrap.getBoundingClientRect().top -
      parseFloat(getComputedStyle(stage).top);
    window.scrollTo({
      top: Math.max(
        0,
        begin + (wrap.offsetHeight - stage.offsetHeight) * chapters[i].p,
      ),
      behavior: "smooth",
    });
  }
  function changeMotion() {
    const y =
      window.scrollY +
      root.current.getBoundingClientRect().top -
      document.querySelector("header").offsetHeight;
    play(false);
    if (paused) resume.current = chapters[active].p;
    setManual(active);
    pause(!paused);
    window.scrollTo({ top: Math.max(0, y), behavior: "instant" });
  }
  const label = playing
    ? "Ndalo montimin"
    : active === 3
      ? "Nga fillimi"
      : paused
        ? "Vazhdo"
        : "Luaj montimin";
  const copy = chapters[Math.min(active, 2)];
  return (
    <section
      className={"drive" + (paused ? " manual" : "")}
      ref={root}
      aria-label="Montimi i sistemit të frenimit"
    >
      <div className="motionStage">
        <div className="cloth" />
        <div className="glow" />
        <div className="driveBody">
          <div className="introText" aria-hidden={active === 3}>
            <div key={copy.name} className="copyTrack">
              <div className="overline">
                <i /> 0{Math.min(active + 1, 3)} &nbsp; / &nbsp; {copy.tag}
              </div>
              <h1>
                {copy.title[0]}
                <br />
                <em>{copy.title[1]}</em>
              </h1>
              <p>{copy.desc}</p>
            </div>
            <div className="stageActions">
              <Link
                to={
                  active === 0
                    ? "/katalogu"
                    : catalogLink({ kategori: "Frenimi" })
                }
                tabIndex={active === 3 ? -1 : 0}
              >
                {active === 0 ? "Hap katalogun" : "Pjesët e frenimit"}{" "}
                <ArrowUpRight size={19} />
              </Link>
              <button
                tabIndex={active === 3 ? -1 : 0}
                onClick={() => show(true)}
              >
                <Box size={18} />
                Shiko në 3D
              </button>
            </div>
          </div>
          <div
            className="unit"
            role="img"
            aria-label="Disk frenash, qendër, bulona dhe kaliper në montim"
          >
            <Suspense fallback={null}>
              <BrakeStage timeline={timeline} />
            </Suspense>
            <img
              className="poster"
              alt=""
              src={"/pose-" + fallback + ".webp"}
              onError={(e) => {
                e.currentTarget.onerror = null;
                if (!e.currentTarget.src.includes(disc))
                  e.currentTarget.src = disc;
              }}
            />
          </div>
          <div className="unfold">
            <GT parts={parts} timeline={timeline} enabled={active === 3} />
          </div>
        </div>
        <div className="transport">
          <button
            className="runNext"
            aria-label={label}
            onClick={() =>
              playing
                ? play(false)
                : active === 3
                  ? jump(0)
                  : paused
                    ? jump(active + 1)
                    : play(true)
            }
          >
            {playing ? (
              <Pause size={16} />
            ) : active === 3 ? (
              <RotateCcw size={18} />
            ) : paused ? (
              <ArrowDown size={18} />
            ) : (
              <Play size={16} fill="currentColor" />
            )}
            <span>{label}</span>
          </button>
          <div className="tracks">
            {chapters.map(({ name }, i) => (
              <button
                key={name}
                aria-current={active === i ? "step" : undefined}
                onClick={() => jump(i)}
              >
                <small>0{i + 1}</small>
                {name}
              </button>
            ))}
          </div>
          <div className="counter">
            <span>
              <b ref={readout}>000</b>%
            </span>
            <button
              onClick={changeMotion}
              aria-label={paused ? "Aktivizo animacionet" : "Ndalo animacionet"}
            >
              {paused ? <Play size={14} /> : <Pause size={14} />}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
export function Magazine() {
  const [index, set] = useState(0);
  const magazine = useRef(null);
  const { motion, toggle, paused } = useShowcase(
    magazine,
    () => set((i) => (i + 1) % 4),
    7400,
  );
  const shots = [
    [
      "Motori",
      "Kodi para pamjes",
      "Kur dy motorë ngjajnë, shkronjat e fundit të kodit mund të ndryshojnë të gjithë përzgjedhjen.",
      bay,
      "Motori",
    ],
    [
      "Rrotat",
      "Shenjat në gomë",
      "Gjerësia, profili dhe diametri lexohen si një varg. Shënoji para se të kërkosh.",
      wheel,
      "Rrotat",
    ],
    [
      "Kabina",
      "Brenda veturës",
      "Edhe te një set tepihësh ka rëndësi viti i modelit dhe vendi ku fiksohen në dysheme.",
      trim,
      "Aksesorë",
    ],
    [
      "Elektrika",
      "Drita dhe lidhësi",
      "Fenerët për të njëjtin model mund të kenë lidhës të ndryshëm. Krahaso kodin dhe anën e montimit.",
      tail,
      "Elektrika",
    ],
  ];
  const [label, title, body, img, target] = shots[index];
  return (
    <section ref={magazine} className={"magazine" + (motion ? " playing" : "")}>
      <div className="spreadImage">
        <img
          src={img}
          key={img}
          alt={label}
          decoding="async"
          loading="lazy"
          width={1536}
          height={1024}
        />
        <Link className="magGT" to={"/eksploro?pjesa=" + label.toLowerCase()}>
          <Box size={16} />
          Hape në 3D <ArrowUpRight size={15} />
        </Link>
      </div>
      <div className="spreadCopy">
        <div className="serial">
          Shënime nga garazhi &nbsp; / &nbsp; 0{index + 1}
        </div>
        <div key={index}>
          <h2>{title}</h2>
          <p>{body}</p>
          <Link to={catalogLink({ kategori: target })}>
            {label}
            <ArrowUpRight size={18} />
          </Link>
        </div>
        <div className="slideTabs">
          {shots.map((s, i) => (
            <button
              aria-pressed={i === index}
              key={s[0]}
              onClick={() => set(i)}
            >
              0{i + 1}
            </button>
          ))}
          {!paused && (
            <button
              aria-label={motion ? "Ndalo shënimet" : "Aktivizo shënimet"}
              onClick={toggle}
            >
              {motion ? <Pause size={15} /> : <Play size={15} />}
            </button>
          )}
          <button aria-label="Tjetra" onClick={() => set((index + 1) % 4)}>
            <ChevronRight size={18} />
          </button>
        </div>
      </div>
    </section>
  );
}
