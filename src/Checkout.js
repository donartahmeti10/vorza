import React, { useEffect, useRef, useState } from "react";
import {
  Input,
  Form,
  Button,
  Checkbox,
  Radio,
  Alert,
  Result as AntResult,
  Timeline,
  Collapse,
} from "antd";
import {
  Plus,
  Minus,
  Trash2,
  ArrowRight,
  Truck,
  MapPin,
  Printer,
  Check,
  CreditCard,
  Building2,
  Banknote,
  Copy,
} from "lucide-react";
import toast from "react-hot-toast";
import {
  request,
  useShop,
  Link,
  Page,
  Nothing,
  Photo,
  money,
  Totals,
  shippingNames,
  paymentNames,
  shippingCost,
  statusNames,
  date,
  PageLoader,
} from "./common";

function Lines({ items, editable = false }) {
  const { change, busy } = useShop();
  return (
    <div>
      {items.map((p) => (
        <div className="line cartItem" key={p.id}>
          <Photo p={p} />
          <div>
            <Link to={"/produkti/" + p.id}>{p.name}</Link>
            <small>
              {p.brand} · {p.sku}
            </small>
            {editable ? (
              <div className="qty">
                <button
                  aria-label="Zvogëlo"
                  disabled={busy || p.qty <= 1}
                  onClick={() => change(p.id, p.qty - 1)}
                >
                  <Minus size={14} />
                </button>
                {p.qty}
                <button
                  aria-label="Rrit"
                  disabled={busy || p.qty >= p.stock || p.qty >= 99}
                  onClick={() => change(p.id, p.qty + 1)}
                >
                  <Plus size={14} />
                </button>
              </div>
            ) : (
              <small>
                {p.qty} × {money(p.price)}
              </small>
            )}
            {editable && p.stock < p.qty && (
              <small className="danger">Vetëm {p.stock} në stok</small>
            )}
          </div>
          <div>
            <b>{money(p.price * p.qty)}</b>
            {editable && (
              <button
                aria-label="Hiq"
                disabled={busy}
                onClick={() => change(p.id, 0)}
              >
                <Trash2 size={16} />
              </button>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}
export function Cart({ full = false }) {
  const { count, lines, cfg, subtotal, garage, go } = useShop();
  if (!count) return <Nothing text="Shporta është bosh." />;
  const fee = shippingCost(cfg, subtotal, "standard");
  return (
    <div className={full ? "twoCol" : "stack"}>
      <div className="stack">
        <Lines items={lines} editable />
        {garage}
      </div>
      <div className={full ? "sheet stack" : "stack"}>
        {cfg.threshold > 0 && (
          <div className="shippingBar">
            <div>
              <Truck size={19} />
              {subtotal >= cfg.threshold
                ? "Transporti standard është falas."
                : "Edhe " +
                  money(cfg.threshold - subtotal) +
                  " për transport falas."}
            </div>
            <div>
              <i
                style={{
                  width: Math.min(100, (subtotal / cfg.threshold) * 100) + "%",
                }}
              />
            </div>
          </div>
        )}
        <Totals subtotal={subtotal} shipping={fee} total={subtotal + fee} />
        <small>
          Llogaritur me postë standarde. Zgjidh mënyrën e dërgesës në arkë.
        </small>
        <Button
          type="primary"
          disabled={!cfg.open || lines.some((p) => p.qty > p.stock)}
          onClick={() => go("/arka")}
        >
          Vazhdo te arka <ArrowRight size={18} />
        </Button>
        {!full && <Button onClick={() => go("/shporta")}>Hap shportën</Button>}
        <Link to="/katalogu">Vazhdo blerjen</Link>
      </div>
    </div>
  );
}
const rule = {
  required: true,
  whitespace: true,
  message: "Plotëso këtë fushë.",
};
function Field({
  name,
  label,
  autoComplete,
  placeholder,
  extra = [],
  max = 95,
}) {
  return (
    <Form.Item name={name} label={label} rules={[rule, ...extra]}>
      <Input
        autoComplete={autoComplete}
        maxLength={max}
        placeholder={placeholder}
      />
    </Form.Item>
  );
}
function step(i, title) {
  return (
    <h3 className="step">
      <span>{i}</span>
      {title}
    </h3>
  );
}
function makeAttempt() {
  return Array.from(crypto.getRandomValues(new Uint8Array(24)), (b) =>
    b.toString(16).padStart(2, "0"),
  ).join("");
}
export function Checkout() {
  const { cfg, lines, vehicle, garage, count, subtotal, clear, refresh, go } =
    useShop();
  const [delivery, ship] = useState("standard");
  const [payment, pay] = useState(
    cfg.cod ? "cod" : cfg.transfer ? "transfer" : "card",
  );
  const [busy, set] = useState(false),
    [error, fail] = useState("");
  const attempt = useRef(null);
  const fee = shippingCost(cfg, subtotal, delivery),
    total = subtotal + fee;
  if (!count)
    return (
      <Page title="Arka">
        <Nothing text="Shporta është bosh." />
      </Page>
    );
  const submit = async (v) => {
    if (busy) return;
    set(true);
    fail("");
    const order = {
      ...v,
      delivery,
      payment,
      total,
      vehicle,
      items: lines.map(({ id, qty, price }) => ({ id, qty, price })),
    };
    try {
      const signature = JSON.stringify(order);
      if (!attempt.current || attempt.current.key !== signature)
        attempt.current = { key: signature, value: makeAttempt() };
      const d = await request("checkout", {
        ...order,
        attempt: attempt.current.value,
      });
      try {
        sessionStorage.setItem("receipt-" + d.code, JSON.stringify(d));
        sessionStorage.setItem("last-code", d.code);
      } catch {}
      clear();
      if (d.redirect) {
        window.location.assign(d.redirect);
        return;
      }
      go("/porosia/" + d.code, true);
      refresh().catch(() => toast.error("Rifresko katalogun."));
    } catch (e) {
      fail(e.message);
      if (e.status === 409) await refresh().catch(() => {});
    } finally {
      set(false);
    }
  };
  return (
    <Page title="Përfundo porosinë">
      {!cfg.live && (
        <Alert
          type="warning"
          showIcon
          message={
            cfg.preview
              ? "Porosi prove me të dhëna shembull. Nuk kryhet pagesë apo dërgesë."
              : "Porosi prove. Përdor të dhëna fiktive. Nuk kryhet pagesë ose dërgesë reale."
          }
        />
      )}
      <Form
        layout="vertical"
        initialValues={
          cfg.preview
            ? {
                name: "Klient Testues",
                email: "demo@example.invalid",
                phone: "000000000",
                city: "Prishtinë",
                zip: "10000",
                address: "Adresa e provës 1",
              }
            : undefined
        }
        autoComplete={cfg.preview ? "off" : undefined}
        onFinish={submit}
        scrollToFirstError
        className="twoCol checkout"
      >
        <div className="stack">
          <div className="sheet">
            {step(1, "Të dhënat e kontaktit")}
            <Field
              name="name"
              autoComplete="name"
              label="Emri dhe mbiemri"
              extra={[{ min: 3, message: "Shkruaj emrin e plotë." }]}
            />
            <div className="twins">
              <Field
                name="email"
                autoComplete="email"
                label="Email"
                extra={[{ type: "email", message: "Email i pavlefshëm." }]}
              />
              <Field
                name="phone"
                autoComplete="tel"
                label="Telefoni"
                placeholder="+383"
                extra={[
                  {
                    pattern: /^\+?[\d() -]{7,25}$/,
                    message: "Numër i pavlefshëm.",
                  },
                ]}
              />
            </div>
          </div>
          <div className="sheet">
            {step(2, "Transporti · " + cfg.country)}
            <Radio.Group
              className="method"
              value={delivery}
              onChange={(e) => ship(e.target.value)}
            >
              {[
                "standard",
                ...(cfg.rush ? ["express"] : []),
                ...(cfg.pickup ? ["pickup"] : []),
              ].map((mode) => {
                const cost = shippingCost(cfg, subtotal, mode);
                return (
                  <Radio key={mode} value={mode}>
                    <div>
                      {mode === "pickup" ? <MapPin /> : <Truck />}
                      <div>
                        {shippingNames[mode]}
                        <small>
                          {mode === "standard"
                            ? cfg.days
                            : mode === "express"
                              ? cfg.fastDays
                              : cfg.address || "Pikë demonstrimi"}
                        </small>
                      </div>
                      <b>{cost ? money(cost) : "Falas"}</b>
                    </div>
                  </Radio>
                );
              })}
            </Radio.Group>
            {delivery !== "pickup" && (
              <>
                <div className="twins">
                  <Field
                    name="city"
                    label="Qyteti"
                    autoComplete="address-level2"
                    max={70}
                  />
                  <Field
                    name="zip"
                    label="Kodi postar"
                    autoComplete="postal-code"
                    max={12}
                    extra={[{ min: 3, message: "Shkruaj kodin postar." }]}
                  />
                </div>
                <Field
                  name="address"
                  label="Rruga, numri dhe banesa"
                  autoComplete="street-address"
                  max={180}
                  extra={[{ min: 5, message: "Jep adresën e plotë." }]}
                />
              </>
            )}
            <Form.Item label="Shënim për porosinë (opsionale)" name="message">
              <Input.TextArea rows={2} maxLength={500} />
            </Form.Item>
            {garage}
          </div>
          <div className="sheet">
            {step(3, "Mënyra e pagesës")}
            <Radio.Group
              className="method"
              value={payment}
              onChange={(e) => pay(e.target.value)}
            >
              {[
                [Banknote, "cod", "Paguaj kur të marrësh porosinë."],
                [
                  Building2,
                  "transfer",
                  cfg.live
                    ? "Udhëzimet shfaqen pas porosisë."
                    : "Simulim pa transferim parash.",
                ],
                [CreditCard, "card", "Vazhdo në faqen e sigurt të pagesës."],
              ].map(
                ([Icon, key, text]) =>
                  cfg[key] && (
                    <Radio key={key} value={key}>
                      <div>
                        <Icon />
                        <div>
                          {paymentNames[key]}
                          <small>{text}</small>
                        </div>
                      </div>
                    </Radio>
                  ),
              )}
            </Radio.Group>
          </div>
        </div>
        <aside className="sheet summary">
          <h3>Porosia jote · {count}</h3>
          <Lines items={lines} />
          <Totals subtotal={subtotal} shipping={fee} total={total} />
          <Form.Item
            name="accepted"
            valuePropName="checked"
            rules={[
              {
                validator: (_, value) =>
                  value
                    ? Promise.resolve()
                    : Promise.reject(
                        Error("Konfirmo kushtet për të vazhduar."),
                      ),
              },
            ]}
          >
            <Checkbox>
              Pranoj{" "}
              <a target="_blank" rel="noreferrer" href="/kushtet">
                kushtet e blerjes
              </a>{" "}
              dhe kam lexuar{" "}
              <a href="/privatesia" target="_blank" rel="noreferrer">
                politikën e privatësisë
              </a>
              .
            </Checkbox>
          </Form.Item>
          {error && <Alert showIcon type="error" message={error} />}
          {lines.some((p) => p.stock < p.qty) && (
            <Link to="/shporta">Stok i pamjaftueshëm. Ndrysho shportën.</Link>
          )}
          <Button
            block
            type="primary"
            htmlType="submit"
            loading={busy}
            disabled={!cfg.open || lines.some((p) => p.qty > p.stock)}
          >
            {!cfg.live
              ? "Konfirmo provën"
              : payment === "card"
                ? "Paguaj me kartë"
                : "Konfirmo porosinë"}{" "}
            · {money(total)}
          </Button>
          <Link to="/shporta">Ndrysho shportën</Link>
        </aside>
      </Form>
    </Page>
  );
}
export function OrderInfo({ o }) {
  const refunded = o.events.some((e) => e.event === "refunded");
  return (
    <div className="orderInfo stack">
      <div className="orderTitle">
        <b>{o.code}</b>
        <button
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(o.code);
              toast.success("Kodi u kopjua");
            } catch {
              toast.error("Kopjo kodin me dorë.");
            }
          }}
          aria-label="Kopjo kodin"
        >
          <Copy size={16} />
        </button>
      </div>
      <small>{date(o.created)}</small>
      <b>
        {shippingNames[o.delivery]} · {paymentNames[o.payment]}
      </b>
      <span>
        {refunded
          ? "Rimbursim i regjistruar"
          : o.paid
            ? "E paguar"
            : o.status === "cancelled"
              ? "E anuluar"
              : "E papaguar"}
      </span>
      {!!o.tracking && (
        <p>
          {o.carrier} · Kodi i dërgesës <b>{o.tracking}</b>
        </p>
      )}
      {o.iban && (
        <Alert
          type="info"
          message={o.bank}
          description={o.iban + " · Referenca " + o.code}
        />
      )}
      {o.redirect && o.status === "awaiting" && (
        <a className="payAgain" href={o.redirect}>
          Vazhdo pagesën
        </a>
      )}
      <Timeline
        items={o.events.map((e) => ({
          color: "#900026",
          children: (
            <>
              {e.event === "shipped" && o.delivery === "pickup"
                ? "Gati për tërheqje"
                : statusNames[e.event]}
              <small>{date(e.created)}</small>
            </>
          ),
        }))}
      />
      <Lines items={o.lines} />
      <Totals subtotal={o.subtotal} shipping={o.shipping} total={o.total} />
    </div>
  );
}
export function Track({ code = "" }) {
  const { cfg } = useShop();
  const [o, set] = useState(null),
    [error, fail] = useState(""),
    [busy, lock] = useState(false);
  return (
    <div className="sheet loginCard">
      <p>
        {cfg.preview
          ? "Vendos kodin e një porosie prove nga kjo skedë."
          : "Vendos kodin e konfirmimit dhe emailin që përdore në arkë."}
      </p>
      <Form
        layout="vertical"
        initialValues={{
          code: code || sessionStorage.getItem("last-code") || "",
        }}
        onFinish={async (v) => {
          lock(true);
          set(null);
          fail("");
          try {
            set(await request("track", v));
          } catch (e) {
            fail(e.message);
          } finally {
            lock(false);
          }
        }}
      >
        <Field name="code" label="Kodi i porosisë" placeholder="VZ-…" />
        {!cfg.preview && (
          <Field name="email" label="Email" autoComplete="email" />
        )}
        <Button type="primary" htmlType="submit" loading={busy} block>
          Kontrollo statusin
        </Button>
      </Form>
      {error && <Alert type="error" message={error} />}
      {o && <OrderInfo o={o} />}
    </div>
  );
}
export function Result({ code }) {
  const { cfg } = useShop();
  const o = JSON.parse(sessionStorage.getItem("receipt-" + code) || "null");
  if (!o || o.payment === "card")
    return (
      <Page title="Kontrollo statusin e porosisë">
        <Track code={code} />
      </Page>
    );
  return (
    <Page title="Konfirmimi">
      <div className="sheet confirmation">
        <AntResult
          icon={<Check size={50} />}
          title={cfg.live ? "Porosia u pranua" : "Porosia e provës u ruajt"}
          subTitle={
            cfg.preview
              ? "Ky konfirmim prove është i dukshëm vetëm në këtë skedë. Nuk u krye pagesë ose dërgesë."
              : "Ruaje kodin për gjurmim me emailin tënd. Mund ta printosh këtë konfirmim."
          }
        />
        <OrderInfo o={o} />
        <div className="buttons">
          <Button onClick={() => window.print()}>
            <Printer size={18} />
            Printo
          </Button>
          <Link to="/gjurmo">
            Gjurmo porosinë <ArrowRight size={16} />
          </Link>
        </div>
      </div>
    </Page>
  );
}
export function Orders() {
  const [list, set] = useState(null),
    [error, fail] = useState("");
  useEffect(() => {
    request("orders")
      .then(set)
      .catch((e) => fail(e.message));
  }, []);
  if (error) return <Alert type="error" message={error} />;
  if (!list) return <PageLoader />;
  return list.length ? (
    <Collapse
      items={list.map((o) => ({
        key: o.code,
        label: o.code + " · " + money(o.total) + " · " + statusNames[o.status],
        children: <OrderInfo o={o} />,
      }))}
    />
  ) : (
    <Nothing text="Nuk ke ende porosi." />
  );
}
