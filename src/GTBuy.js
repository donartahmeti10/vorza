import React, { useState, useRef, useEffect, useMemo } from "react";
import { Input, Button, Form, Alert } from "antd";
import {
  ArrowLeft,
  ArrowRight,
  ShoppingBag,
  Plus,
  Minus,
  Search,
  X,
  ChevronDown,
  Check,
  Mail,
  Info,
} from "lucide-react";
import {
  useShop,
  Link,
  request,
  Photo,
  Stock,
  money,
  matches,
  normalize,
  isPartCode,
} from "./common";
import { areas, groupsFor, groupFor } from "./gtZones";
import "./parts360.css";

export function EngineMap({ active, chosen, choose, failed }) {
  return (
    <div className="bayMap" aria-label="Zonat e motorit" hidden={!active}>
      {areas.map(({ key, label, pos }, i) => (
        <button
          key={key}
          data-area={key}
          type="button"
          className="bayPin"
          aria-label={label}
          aria-pressed={key === chosen}
          style={
            failed
              ? {
                  left: 50 + pos[0] * 48 + "%",
                  top: 50 + (pos[2] - 1.34) * 33 + "%",
                }
              : undefined
          }
          onClick={() => choose(key)}
        >
          <i>{String(i + 1).padStart(2, "0")}</i>
          <span>{label}</span>
        </button>
      ))}
    </div>
  );
}

function Ask({ item, label, back }) {
  const { cfg, vehicle } = useShop();
  const [state, set] = useState(""),
    [err, setError] = useState("");
  const ask = async ({ email, car, note }) => {
    if (state === "busy") return;
    set("busy");
    setError("");
    try {
      const subject = item
        ? (item.stock ? "Përputhja · " : "Stoku · ") + item.sku
        : "Kërkesë GT · " + label;
      await request("contact", {
        email,
        subject,
        body: [item?.name, item?.brand, item?.oe, car, note]
          .filter(Boolean)
          .join(" · "),
      });
      set("sent");
    } catch (e) {
      set("");
      setError(e.message);
    }
  };
  return (
    <div className="bayQuestion">
      <button onClick={back}>
        <ArrowLeft size={16} /> Pjesët
      </button>
      <h4>
        {item
          ? item.stock
            ? "A përshtatet me veturën time?"
            : "Kur kthehet në stok?"
          : "Kërko pjesën që mungon"}
      </h4>
      <p>{item ? item.name + " · " + item.sku : label}</p>
      {state === "sent" ? (
        <Alert
          showIcon
          type="success"
          message={
            cfg.preview
              ? "Prova përfundoi. Kërkesa nuk u dërgua."
              : "Kërkesa u ruajt në kutinë e dyqanit."
          }
        />
      ) : (
        <Form
          layout="vertical"
          initialValues={{
            car: vehicle || "",
            email: cfg.preview ? "demo@example.invalid" : undefined,
          }}
          onFinish={ask}
        >
          {!cfg.live && (
            <small>
              {cfg.preview
                ? "Formular demonstrues. Kërkesa nuk dërgohet."
                : "Modalitet prove. Përdor të dhëna fiktive."}
            </small>
          )}
          <Form.Item
            name="email"
            label="Email për përgjigjen"
            rules={[
              { type: "email", required: true, message: "Shkruaj emailin." },
            ]}
          >
            <Input maxLength={120} type="email" />
          </Form.Item>
          <Form.Item
            name="car"
            label="Marka, modeli, viti dhe motori"
            rules={[
              {
                required: true,
                whitespace: true,
                min: 3,
                message: "Shkruaj të dhënat e veturës.",
              },
            ]}
          >
            <Input maxLength={140} />
          </Form.Item>
          <Form.Item
            name="note"
            label="Pjesa, referenca OE ose pyetja"
            rules={[
              {
                required: !item,
                whitespace: true,
                message: "Cilën pjesë po kërkon?",
              },
            ]}
          >
            <Input.TextArea rows={2} maxLength={350} />
          </Form.Item>
          {err && <Alert type="error" message={err} />}
          <Button
            block
            type="primary"
            loading={state === "busy"}
            htmlType="submit"
          >
            {cfg.preview ? "Provo kërkesën" : "Dërgo kërkesën"}
          </Button>
        </Form>
      )}
    </div>
  );
}
function Item({ p, ask, cart }) {
  const { change, lines, busy } = useShop();
  const qty = lines.find((x) => x.id === p.id)?.qty || 0;
  const [details, toggle] = useState(false);
  const incr = () => change(p.id, qty + 1);
  return (
    <article className="bayCard">
      <button
        className="baySummary"
        aria-expanded={details}
        onClick={() => toggle((v) => !v)}
      >
        <Photo p={p} lazy={false} />
        <span>
          <small>
            {p.brand} · {p.sku}
          </small>
          <b>{p.name}</b>
          <Stock p={p} />
        </span>
        <ChevronDown size={15} />
      </button>
      {details && (
        <div className="bayInfo">
          {p.oe && <strong>OE · {p.oe}</strong>}
          <p>
            {p.info || "Krahaso kodin e prodhuesit me referencën e pjesës."}
          </p>
          <button onClick={() => ask(p)}>
            <Mail size={14} />
            Kërko verifikim
          </button>
        </div>
      )}
      <div className="bayOrder">
        <strong>{money(p.price * (cart ? qty : 1))}</strong>
        {qty ? (
          <div className="bayQty">
            <button
              aria-label={"Hiq një " + p.name}
              onClick={() => change(p.id, qty - 1)}
              disabled={busy}
            >
              <Minus />
            </button>
            <span key={qty}>{qty} në shportë</span>
            <button
              aria-label={"Shto një " + p.name}
              onClick={incr}
              disabled={busy || qty >= Math.min(p.stock, 99)}
            >
              <Plus />
            </button>
          </div>
        ) : p.stock ? (
          <button disabled={busy} onClick={incr} className="bayAdd">
            <ShoppingBag /> Shto në shportë
          </button>
        ) : (
          <button className="bayRequest" onClick={() => ask(p)}>
            Pyet për stokun
          </button>
        )}
      </div>
    </article>
  );
}

export default function GTBuy({
  initialCode,
  pick,
  chosen,
  choose,
  close,
  section,
  initialCart,
}) {
  const { products, count, subtotal, lines, cfg } = useShop();
  const [q, type] = useState(initialCode),
    [limit, more] = useState(8),
    [ask, requestPart] = useState(false),
    [cart, review] = useState(initialCart);
  const list = useRef(null),
    tray = useRef(null);
  const zones = useMemo(() => groupsFor(pick), [pick]);
  const title = zones.find((a) => a.key === chosen)?.label || section;
  const mapped = useMemo(
    () => products.map((p) => [p, groupFor(p)]),
    [products],
  );
  const inventory = useMemo(() => {
    const groups = zones.map((a) => a.key);
    const pool = mapped.filter(([p, g]) =>
      chosen ? g === chosen : groups.includes(g),
    );
    const results = pool.map(([p]) => p).filter((p) => matches(p, q));
    const code = normalize(q);
    const priority = (p) =>
      Number(Boolean(p.stock)) * 4 +
      Number(p.featured) * 2 +
      Number(isPartCode(p, code)) * 16;
    return results.sort((a, b) => priority(b) - priority(a));
  }, [mapped, zones, q, chosen]);
  const show = cart ? lines : inventory.slice(0, limit);
  useEffect(() => {
    list.current?.scrollTo(0, 0);
    more(8);
  }, [q, cart, ask, chosen]);
  useEffect(() => {
    type(initialCode);
    requestPart(false);
    review(initialCart);
  }, [chosen, initialCart, initialCode]);
  useEffect(() => {
    const el = tray.current;
    const stop = (e) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        if (ask !== false) requestPart(false);
        else if (cart) review(false);
        else close();
      }
    };
    document.addEventListener("keydown", stop, true);
    if (el && window.innerWidth > 760 && !el.contains(document.activeElement))
      el.focus({ preventScroll: true });
    return () => document.removeEventListener("keydown", stop, true);
  }, [close, cart, ask]);
  return (
    <aside className="gtBuy" tabIndex={-1} ref={tray} aria-label="Bli në 3D">
      <div className="bayHeader">
        <div>
          <small>VORZA &nbsp;/&nbsp; {cfg.live ? "GT" : "GT · DEMO"}</small>
          <h3>{cart ? "Shporta" : title}</h3>
        </div>
        <button
          aria-label={cart ? "Kthehu te pjesët" : "Shporta në 3D"}
          onClick={() => {
            review(!cart);
            requestPart(false);
          }}
        >
          {cart ? (
            <ArrowLeft />
          ) : (
            <>
              <ShoppingBag />
              <b>{count}</b>
            </>
          )}
        </button>
        <button aria-label="Mbyll pjesët" onClick={close}>
          <X />
        </button>
      </div>
      {!cart && ask === false && (
        <div className="bayFilters">
          {zones.length > 1 && (
            <div className="bayChoices">
              <select
                aria-label="Zgjidh zonën"
                value={chosen || ""}
                onChange={(e) => choose(e.target.value)}
              >
                <option value="">Të gjitha zonat</option>
                {zones.map((a, i) => (
                  <option key={a.key} value={a.key}>
                    {String(i + 1).padStart(2, "0")} · {a.label}
                  </option>
                ))}
              </select>
              <ChevronDown />
            </div>
          )}
          <Input
            prefix={<Search size={15} />}
            placeholder="Emri, SKU ose OE"
            aria-label="Kërko në 3D"
            allowClear
            value={q}
            onChange={(e) => type(e.target.value)}
          />
        </div>
      )}
      <div className="bayScroll" ref={list}>
        {ask !== false ? (
          <Ask item={ask} label={title} back={() => requestPart(false)} />
        ) : (
          <>
            {!cart && (
              <p className="bayNote">
                <Info size={14} /> Grupi është ilustrues. Verifiko kodin për
                veturën tënde.
              </p>
            )}
            {show.map((p) => (
              <Item key={p.id} p={p} ask={requestPart} cart={cart} />
            ))}
            {!show.length && (
              <div className="bayAbsent">
                {cart
                  ? "Shporta është bosh."
                  : "Nuk u gjet artikull në këtë grup."}
              </div>
            )}
            {!cart && inventory.length > limit && (
              <button className="bayMore" onClick={() => more((n) => n + 8)}>
                Shfaq më shumë · {show.length} / {inventory.length}{" "}
                <ChevronDown size={15} />
              </button>
            )}
            {!cart && (
              <button className="bayMore" onClick={() => requestPart(null)}>
                <Mail size={15} /> Nuk e gjete pjesën?
              </button>
            )}
          </>
        )}
      </div>
      {ask === false && (
        <div className="bayBase" aria-live="polite">
          {count > 0 ? (
            <>
              <div key={subtotal}>
                <small>
                  <Check size={12} /> {count} në shportë
                </small>
                <b>{money(subtotal)}</b>
              </div>
              {cart ? (
                <Link to="/arka">
                  Te arka <ArrowRight size={16} />
                </Link>
              ) : (
                <button onClick={() => review(true)}>
                  Shiko shportën <ArrowRight size={16} />
                </button>
              )}
            </>
          ) : (
            <button onClick={close}>
              Kthehu te modeli <ArrowLeft size={16} />
            </button>
          )}
        </div>
      )}
    </aside>
  );
}
