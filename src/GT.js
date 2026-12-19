import { groupFor, groupsFor } from "./gtZones";
import GTBuy, { EngineMap } from "./GTBuy";
import React, { useEffect, useRef, useState, useCallback } from "react";
import {
  ArrowUpRight,
  ArrowRight,
  Box,
  Camera,
  ShoppingBag,
  Check,
  Focus,
  Minus,
  Plus,
  RotateCcw,
  Rotate3D,
  Pause,
  ScanLine,
  Sun,
  Maximize2,
  Minimize2,
} from "lucide-react";
import { useShop, catalogLink, Link, money, Photo } from "./common";
import "./gt.css";
const paints = [
  ["Vishnje", "#a00324"],
  ["Perlë", "#e8e8e4"],
  ["Grafit", "#38404c"],
  ["Pishë", "#03534b"],
];
const hints = [
  "Rrota largohet për të zbuluar kaliperin dhe diskun.",
  "Zgjidh një numër ose prek motorin për të blerë pjesët.",
  "Dera e shoferit hapet për të parë kabinën.",
  "Shiko profilin e gomës dhe formën e fellnes.",
  "Provo dritat dhe shiko reflektimet në fener.",
];
function Tool({ name, children, active, ...props }) {
  return (
    <button
      type="button"
      className="gtTool"
      title={name}
      aria-label={name}
      aria-pressed={active}
      {...props}
    >
      {children}
    </button>
  );
}
export default function GT({
  parts,
  studio = false,
  timeline,
  enabled = true,
}) {
  const { products, show, paused, count } = useShop();
  const [sku, focusSku] = useState("");
  const [zone, openZone] = useState(null),
    [review, checkCart] = useState(false);
  const closeTray = useCallback(() => {
    openZone(null);
    checkCart(false);
    focusSku("");
  }, []);
  const shop = (key = "", cart = false) => {
    rotate(false);
    see(false);
    checkCart(cart);
    focusSku("");
    openZone(key);
  };
  const [cue, setCue] = useState(0);
  const tap = useRef(null);
  const box = useRef(null),
    api = useRef(null),
    outer = useRef(null),
    viewRef = useRef(null);
  const [loaded, load] = useState(studio || enabled),
    [ready, setReady] = useState(false),
    [failed, fail] = useState(false);
  const [pick, set] = useState(-1),
    [paint, color] = useState(0),
    [scan, see] = useState(false),
    [split, slide] = useState(53),
    [spin, rotate] = useState(false),
    [beam, light] = useState(false),
    [reset, tick] = useState(0),
    [big, expand] = useState(false);
  const [saved, save] = useState(false),
    [retry, again] = useState(0);
  const userMotion = useRef({ pointers: new Map() });
  const part = parts[Math.max(pick, 0)],
    items = products.filter((x) => x.category === part.target);
  const href = items.length
    ? catalogLink({ kategori: part.target })
    : "/katalogu";
  const options = useRef({});
  useEffect(() => {
    options.current = {
      pick,
      paint: paints[paint][1],
      scan,
      split,
      spin: enabled && spin,
      beam,
      cue,
      zone,
      reset,
      paused,
    };
    api.current?.update(options.current);
  }, [pick, paint, scan, split, spin, beam, reset, paused, enabled, zone, cue]);
  useEffect(() => {
    if (!timeline) return;
    const t = timeline.current;
    const update = (p, z) => {
      if (p > 0.22) load(true);
      api.current?.scroll(z);
    };
    t.setGT = update;
    update(t.progress, t.intro || 0);
    return () => {
      delete t.setGT;
    };
  }, [timeline]);
  useEffect(() => {
    if (enabled) load(true);
    else {
      rotate(false);
      set(-1);
      closeTray();
      see(false);
      light(false);
      expand(false);
    }
  }, [enabled, closeTray]);
  useEffect(() => {
    if (!loaded) return;
    const controller = new AbortController(),
      signal = controller.signal;
    const node = box.current;
    const pins = [...node.parentNode.querySelectorAll(".gtPin")];
    import("./GTScene")
      .then(async ({ startGT }) => {
        if (signal.aborted) return;
        const instance = await startGT({
          node,
          pins,
          bayPins: [...node.parentNode.querySelectorAll(".bayPin")],
          initial: {
            ...options.current,
            intro: studio ? 1 : timeline.current.intro || 0,
          },
          signal,
          onReady: () => {
            setReady(true);
            fail(false);
          },
          onLost: () => {
            fail(true);
            setReady(false);
          },
        });
        if (signal.aborted || !instance) return;
        api.current = instance;
        instance.update(options.current);
        if (!studio) instance.scroll(timeline.current.intro || 0);
      })
      .catch((error) => {
        if (!signal.aborted) {
          fail(true);
          setReady(false);
          if (process.env.NODE_ENV !== "production")
            console.warn("GT", error.message);
        }
      });
    return () => {
      controller.abort();
      api.current = null;
    };
  }, [loaded, studio, timeline, retry]);
  useEffect(() => {
    if (!big) return;
    const body = document.body,
      old = body.style.overflow;
    body.style.overflow = "hidden";
    const handle = (e) => {
      if (e.key === "Escape") expand(false);
    };
    document.addEventListener("keydown", handle);
    return () => {
      body.style.overflow = old;
      document.removeEventListener("keydown", handle);
    };
  }, [big]);
  const firstView = useRef(true);
  useEffect(() => {
    if (!studio || (!ready && !failed) || !firstView.current) return;
    firstView.current = false;
    const params = new URLSearchParams(window.location.search);
    const focus = params.get("pjesa");
    const index = parts.findIndex((a) => a.name.toLowerCase() === focus);
    if (index !== -1) {
      const item = products.find(
        (p) => p.id === Number(params.get("artikulli")),
      );
      if (item && groupsFor(index).some((g) => g.key === groupFor(item))) {
        openZone(groupFor(item));
        focusSku(item.sku);
      }
      set(index);
      light(index === 4);
      setCue(index === 4 ? performance.now() : 0);
      tick((v) => v + 1);
    }
  }, [ready, failed, parts, studio, products]);
  function select(i) {
    if (studio && !big && viewRef.current.getBoundingClientRect().top < -8)
      viewRef.current.scrollIntoView({
        block: "start",
        behavior: paused ? "instant" : "smooth",
      });

    closeTray();
    set(i);
    setCue(i === 4 ? performance.now() : 0);
    rotate(false);
    see(false);
    light(i === 4);
    tick((v) => v + 1);
  }
  function move(dx, dy, z) {
    rotate(false);
    api.current?.orbit(dx, dy, z);
  }
  function scrollToPart(i) {
    select(i);
  }
  const down = (e) => {
    if (e.button !== 0 || !ready) return;
    tap.current = userMotion.current.pointers.size
      ? null
      : [e.clientX, e.clientY];
    rotate(false);
    e.currentTarget.setPointerCapture(e.pointerId);
    userMotion.current.pointers.set(e.pointerId, [e.clientX, e.clientY]);
  };
  const up = (e) => {
    userMotion.current.pointers.delete(e.pointerId);
    if (
      tap.current &&
      e.type === "pointerup" &&
      pick === 1 &&
      !scan &&
      Math.hypot(e.clientX - tap.current[0], e.clientY - tap.current[1]) < 6
    ) {
      const key = api.current?.partAt(e.clientX, e.clientY);
      if (key) shop(key);
    }
    tap.current = null;
  };
  const drag = (e) => {
    const pointers = userMotion.current.pointers;
    if (!pointers.has(e.pointerId)) return;
    const [x, y] = pointers.get(e.pointerId);
    if (
      tap.current &&
      Math.hypot(e.clientX - tap.current[0], e.clientY - tap.current[1]) > 6
    )
      tap.current = null;
    if (pointers.size > 1) {
      const [, p] = [...pointers].find(([id]) => id !== e.pointerId);
      const ratio =
        Math.hypot(p[0] - x, p[1] - y) /
        Math.max(1, Math.hypot(p[0] - e.clientX, p[1] - e.clientY));
      move(0, 0, ratio);
    } else move(e.clientX - x, e.clientY - y);
    pointers.set(e.pointerId, [e.clientX, e.clientY]);
  };
  const keys = (e) => {
    const steps = {
      ArrowLeft: [35, 0],
      ArrowRight: [-35, 0],
      ArrowUp: [0, 25],
      ArrowDown: [0, -25],
      "+": [0, 0, 0.86],
      "-": [0, 0, 1.16],
    };
    if (e.key === "Home") select(-1);
    else if (steps[e.key]) move(...steps[e.key]);
    else return;
    e.preventDefault();
  };
  const canUse = ready && enabled;
  const name = pick < 0 ? "VORZA GT" : part.name;
  const poster =
    pick >= 0 && failed ? "/gt-view-" + pick + ".webp" : "/gt-cover.webp";
  return (
    <div ref={outer} className={studio ? "gtPage" : "gtInHome"}>
      <section
        ref={viewRef}
        className={
          "gtStudio" +
          (big ? " isBig" : "") +
          (scan ? " scanning" : "") +
          (pick >= 0 ? " focused" : "") +
          (zone !== null ? " gtBuying" : "") +
          (pick === 1 ? " gtMotor" : "")
        }
        aria-label="Eksploro GT"
        aria-hidden={!enabled}
        inert={!enabled ? "" : undefined}
      >
        <div className="gtSet">
          <div className="gtFloor" />
          <img
            alt=""
            className={"gtCover" + (ready ? " isLoaded" : "")}
            src={poster}
          />
          <div
            ref={box}
            className={"gtEngine" + (ready ? " isLoaded" : "")}
            role="group"
            aria-label="Rrotullo veturën me maus, me prekje ose me shigjeta"
            tabIndex={canUse ? 0 : -1}
            onPointerDown={down}
            onPointerUp={up}
            onPointerMove={drag}
            onPointerCancel={up}
            onLostPointerCapture={up}
            onKeyDown={keys}
          />
          <div className="gtPins" hidden={!canUse || scan || pick >= 0}>
            {parts.map((p, i) => (
              <button
                aria-label={"Zgjidh " + p.name}
                key={i}
                type="button"
                className="gtPin"
                onClick={() => select(i)}
              >
                <Plus />
                <span>{p.name}</span>
              </button>
            ))}
          </div>
          <EngineMap
            active={pick === 1 && enabled && !scan && (ready || failed)}
            failed={failed}
            chosen={zone}
            choose={shop}
          />
          {scan && ready && (
            <div
              className="gtSlice"
              aria-hidden="true"
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId);
                e.preventDefault();
              }}
              onPointerMove={(e) => {
                if (e.currentTarget.hasPointerCapture(e.pointerId)) {
                  const r = box.current.getBoundingClientRect();
                  slide(
                    Math.max(
                      2,
                      Math.min(
                        98,
                        Math.round((100 * (e.clientX - r.left)) / r.width),
                      ),
                    ),
                  );
                }
              }}
              style={{ left: split + "%" }}
            >
              <span>‹ ›</span>
            </div>
          )}
          <div className="gtCompass">
            <i /> <span className="gtDegrees">057°</span>
          </div>
        </div>
        <div className="gtTop">
          <div>
            <div className="gtTag">
              <i />{" "}
              {pick < 0
                ? "BMW M4 CSL  /  360°"
                : "GT   /   0" + (pick + 1) + "   —   05"}
            </div>
            {studio ? (
              <h1 key={name}>
                {name}
                <em>.</em>
              </h1>
            ) : (
              <strong key={name}>
                {name}
                <em>.</em>
              </strong>
            )}
            <p key={pick}>
              {failed
                ? "Pamje të renderuara"
                : !ready
                  ? "Duke përgatitur pamjen 3D…"
                  : scan
                    ? "Lëvize shiritin për të zbuluar mekanikën."
                    : pick < 0
                      ? "Tërhiq për ta rrotulluar. Zgjidh një pjesë për ta parë nga afër."
                      : hints[pick]}
            </p>
          </div>
          <div className="gtTools">
            {ready && (
              <>
                <Tool
                  name={spin ? "Ndalo rrotullimin" : "Rrotullo 360°"}
                  active={spin}
                  onClick={() => rotate((v) => !v)}
                >
                  {spin ? <Pause /> : <Rotate3D />}
                </Tool>
                <Tool
                  name="Rreze X"
                  active={scan}
                  onClick={() => {
                    see((v) => !v);
                    rotate(false);
                  }}
                >
                  <ScanLine /> <b>RREZE X</b>
                </Tool>
                <Tool
                  name="Dritat"
                  active={beam}
                  onClick={() => {
                    setCue(0);
                    light((v) => !v);
                  }}
                >
                  <Sun />
                </Tool>
                <Tool
                  name="Ruaj fotografinë"
                  onClick={() => {
                    api.current?.snap();
                    save(true);
                    setTimeout(() => save(false), 1600);
                  }}
                >
                  {saved ? <Check /> : <Camera />}
                </Tool>
                {studio && (
                  <Tool
                    name={big ? "Mbyll ekranin e plotë" : "Ekran i plotë"}
                    onClick={() => expand((v) => !v)}
                  >
                    {big ? <Minimize2 /> : <Maximize2 />}
                  </Tool>
                )}
              </>
            )}
            {failed && (
              <button
                type="button"
                onClick={() => {
                  fail(false);
                  again((v) => v + 1);
                }}
              >
                Riprovo 3D
              </button>
            )}
          </div>
        </div>
        {ready && (
          <div className="gtZoom">
            <Tool name="Zmadho veturën" onClick={() => move(0, 0, 0.83)}>
              <Plus />
            </Tool>
            <Tool name="Rivendos kamerën" onClick={() => select(-1)}>
              <Focus />
            </Tool>
            <Tool name="Zvogëlo veturën" onClick={() => move(0, 0, 1.19)}>
              <Minus />
            </Tool>
          </div>
        )}
        <div className="gtFoot">
          <div className="gtLower">
            {scan && ready ? (
              <label className="gtSlider">
                Rreze X
                <input
                  aria-label="Prerja me rreze X"
                  type="range"
                  min={2}
                  max={98}
                  value={split}
                  onChange={(e) => slide(+e.target.value)}
                />
                {split}%
              </label>
            ) : ready ? (
              <div className="gtPaint">
                {paints.map(([label, hex], i) => (
                  <button
                    key={label}
                    style={{ "--c": hex }}
                    aria-label={label}
                    title={label}
                    aria-pressed={i === paint}
                    onClick={() => color(i)}
                  />
                ))}
                <span>{paints[paint][0]}</span>
              </div>
            ) : (
              <span />
            )}
            {pick >= 0 ? (
              <div className="gtCartMin">
                {!!count && (
                  <button
                    className="gtMini"
                    aria-label="Hap shportën në 3D"
                    onClick={() => shop("", true)}
                  >
                    <ShoppingBag />
                    {count}
                  </button>
                )}
                <button
                  className="gtGo"
                  onClick={() => (zone === null ? shop() : closeTray())}
                >
                  {zone === null ? "Bli pjesë" : "Mbyll listën"}
                  <ShoppingBag />
                </button>
              </div>
            ) : studio ? (
              <button
                className="gtGo"
                onClick={() => {
                  expand(false);
                  show(true);
                }}
              >
                <Box /> Disku 3D
              </button>
            ) : (
              <Link to="/eksploro" className="gtGo">
                Eksploro GT <ArrowUpRight />
              </Link>
            )}
          </div>
          <div className="gtNav" aria-label="Pjesët e veturës">
            <button onClick={() => select(-1)} aria-pressed={pick === -1}>
              <RotateCcw size={15} />
              360°
            </button>
            {parts.map(({ name }, i) => (
              <button
                key={name}
                onClick={() => select(i)}
                aria-pressed={pick === i}
              >
                <small>0{i + 1}</small>
                {name}
              </button>
            ))}
          </div>
        </div>
        {zone !== null && pick >= 0 && (
          <GTBuy
            initialCode={sku}
            key={pick}
            pick={pick}
            section={part.name}
            chosen={zone}
            choose={shop}
            initialCart={review}
            close={closeTray}
          />
        )}
      </section>
      {studio && (
        <div className="gtJournal">
          <div className="gtIndex">
            <span className="gtTag">
              <i /> Udhëzues vizual
            </span>
            <h2>Nën karroceri.</h2>
            <p>
              Pesë kënde për ta njohur veturën. Zgjidh një fotografi për t’u
              kthyer te pjesa në 3D.
            </p>
          </div>
          <div className="gtFilm">
            {parts.map((x, i) => (
              <button
                key={x.name}
                aria-pressed={pick === i}
                onClick={() => scrollToPart(i)}
              >
                <img alt="" loading="lazy" src={"/gt-view-" + i + ".webp"} />
                <b>
                  0{i + 1} <span>{x.name}</span> <ArrowUpRight size={17} />
                </b>
              </button>
            ))}
          </div>
          <div className="zoneDetail" key={part.name}>
            <img src={part.img} loading="lazy" alt={part.name} />
            <div>
              <div className="gtTag">0{Math.max(0, pick) + 1} / 05</div>
              <h2>{part.name}</h2>
              <p>{part.caption}</p>
              <Link to={href}>
                Shiko në katalog <ArrowRight size={16} />
              </Link>
              {pick <= 0 && (
                <button onClick={() => show(true)}>
                  Studio e diskut <Box size={17} />
                </button>
              )}
            </div>
            <div className="zoneList">
              {items.slice(0, 3).map((p) => (
                <Link to={"/produkti/" + p.id} key={p.id}>
                  <Photo p={p} />
                  <span>
                    {p.name}
                    <small>
                      {p.brand} · {p.sku}
                    </small>
                  </span>
                  <b>{money(p.price)}</b>
                </Link>
              ))}
            </div>
          </div>
          <p className="gtCredits">
            Model ilustrues{" "}
            <a href="https://sketchfab.com/3d-models/bmw-m4-csl-2023-26d05968e63b4fc28205cbb9abb0ea41">
              BMW M4 CSL 2023
            </a>{" "}
            nga Black Snow ·{" "}
            <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>
            .{" "}
            <a href="https://github.com/AshishB2000/bmw-m4-csl-configurator/blob/main/ATTRIBUTION.md">
              Version i kompresuar
            </a>{" "}
            me materiale dhe lëvizje të përshtatura për VORZA. Ndriçimi{" "}
            <a href="https://polyhaven.com/a/studio_small_09">Poly Haven</a>.
            Para blerjes kontrollo përputhjen e pjesëve me veturën tënde.
          </p>
        </div>
      )}
    </div>
  );
}
