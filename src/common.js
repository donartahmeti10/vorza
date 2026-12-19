import React, { createContext, useContext, useEffect, useState } from "react";
import { Button, Empty } from "antd";
import { ChevronRight, ArrowRight } from "lucide-react";
export const Shop = createContext(null);
export const useShop = () => useContext(Shop);
export const money = (amount) =>
  new Intl.NumberFormat("de-DE", { style: "currency", currency: "EUR" }).format(
    amount / 100,
  );
export const date = (time) =>
  new Intl.DateTimeFormat("de-DE", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(time * 1000));
export const normalize = (s) =>
  String(s || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[^a-z0-9]/g, "");
export function isPartCode(p, code) {
  return (
    !!code &&
    (normalize(p.sku) === code ||
      (!!p.oe && p.oe.split(/[,;]+/).some((oe) => normalize(oe) === code)))
  );
}
export const byPartCode = (q) => {
  const code = normalize(q);
  return (a, b) => Number(isPartCode(b, code)) - Number(isPartCode(a, code));
};
export const matches = (p, q) =>
  q
    .trim()
    .split(/\s+/)
    .every((term) =>
      normalize([p.name, p.brand, p.category, p.sku, p.oe].join(" ")).includes(
        normalize(term),
      ),
    );
export const choices = (list) => list.map((value) => ({ value, label: value }));
export const statusNames = {
  awaiting: "Në pritje të pagesës",
  new: "E pranuar",
  confirmed: "E konfirmuar",
  packing: "Në përgatitje",
  shipped: "Në dërgesë",
  delivered: "E dorëzuar",
  returned: "E kthyer",
  cancelled: "E anuluar",
  paid: "E paguar",
  refunded: "Rimbursim i regjistruar",
};
export const shippingNames = {
  standard: "Postë standarde",
  express: "Postë ekspres",
  pickup: "Tërheqje në dyqan",
};
export const paymentNames = {
  cod: "Pagesë në dorëzim",
  transfer: "Transfertë bankare",
  card: "Kartë bankare",
};
export const shippingCost = (cfg, subtotal, mode) =>
  mode === "pickup"
    ? 0
    : mode === "express"
      ? cfg.express
      : cfg.threshold > 0 && subtotal >= cfg.threshold
        ? 0
        : cfg.standard;
export const photo = (i) =>
  /^\d+$/.test(i)
    ? "/part" + i + ".webp"
    : "/local-api/shop/photo?file=" + encodeURIComponent(i);
export const logo = (
  <span className="logo" role="img" aria-label="Vorza">
    <svg viewBox="0 0 304 43" aria-hidden="true">
      <g
        transform="translate(12 1) skewX(-15)"
        fill="currentColor"
        fillRule="evenodd"
      >
        <path d="M0 0H17L27 27 39 0H55L34 41H18Z" />
        <path d="M68 0H100Q112 0 112 12V29Q112 41 100 41H68Q56 41 56 29V12Q56 0 68 0M75 11Q71 11 71 15V26Q71 30 75 30H93Q97 30 97 26V15Q97 11 93 11Z" />
        <path d="M117 0H159Q171 0 171 12V17Q171 25 162 27L174 41H155L142 25V19H152Q156 19 156 15Q156 11 152 11H132V41H117Z" />
        <path d="M177 0H230V10L201 30H230L225 41H173V31L202 11H177Z" />
        <path d="M229 41L251 0H271L293 41H276L261 12L256 24H263L268 34H251L247 41Z" />
      </g>
    </svg>
  </span>
);
export function Photo({ p, className = "part", lazy = true }) {
  return (
    <img
      className={className}
      loading={lazy ? "lazy" : "eager"}
      src={photo(p.image)}
      alt={p.name}
    />
  );
}
export function useLocal(key, initial) {
  const [value, set] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(key)) ?? initial;
    } catch {
      return initial;
    }
  });
  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {}
  }, [key, value]);
  return [value, set];
}
export async function request(endpoint, body) {
  if (process.env.REACT_APP_VORZA_PREVIEW === "true") {
    const { previewRequest } = await import("./showcaseApi");
    return previewRequest(endpoint, body);
  }
  const file = body instanceof FormData;
  const response = await fetch("/local-api/shop/" + endpoint, {
    method: body ? "POST" : "GET",
    headers: file ? {} : { "Content-Type": "application/json" },
    body: file ? body : JSON.stringify(body),
  });
  const data = await response
    .json()
    .catch(() => ({ message: "Shërbimi nuk përgjigjet." }));
  if (!response.ok)
    throw Object.assign(new Error(data.message || "Provo përsëri."), {
      status: response.status,
    });
  return data;
}
export function Link({ to, children, ...props }) {
  const { go } = useShop();
  return (
    <a
      href={to}
      {...props}
      onClick={(e) => {
        if (!e.ctrlKey && !e.metaKey && !e.shiftKey && e.button === 0) {
          e.preventDefault();
          go(to);
        }
      }}
    >
      {children}
    </a>
  );
}
export function Page({ title, label, children, action }) {
  const { path } = useShop();
  const cover = [
    "/katalogu",
    "/kategorite",
    "/markat",
    "/kontakt",
    "/udhezues",
    "/transporti",
    "/ndihme",
    "/rreth",
    "/kthimet",
    "/pagesat",
    "/preferuar",
    "/gjurmo",
  ].includes(path);
  return (
    <main className="wrap inner">
      <div className={cover ? "pageBand" : "pageHead"}>
        <div className="crumb">
          <Link to="/">Fillimi</Link>
          <ChevronRight size={15} />
          {label || title}
        </div>
        <div className="heading">
          <h1>{title}</h1>
          {action}
        </div>
      </div>
      {children}
    </main>
  );
}
export function Nothing({ text }) {
  return (
    <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={text}>
      <Link to="/katalogu">
        <Button type="primary">
          Eksploro katalogun <ArrowRight size={16} />
        </Button>
      </Link>
    </Empty>
  );
}
export function Stock({ p }) {
  return (
    <span className={"stock " + (!p.stock ? "zero" : p.stock < 5 ? "low" : "")}>
      <i />
      {p.stock ? p.stock + " në stok" : "Jashtë stokut"}
    </span>
  );
}
export const catalogLink = (params = {}) =>
  "/katalogu?" +
  new URLSearchParams(
    Object.entries(params).filter(([, v]) => v !== undefined && v !== ""),
  );
export function PageLoader() {
  return (
    <div className="wait">
      <i />
      Duke ngarkuar…
    </div>
  );
}
export function Totals({ subtotal, shipping, total }) {
  return (
    <div className="totals">
      <div>
        Nëntotali <b>{money(subtotal)}</b>
      </div>
      <div>
        Transporti <b>{shipping ? money(shipping) : "Falas"}</b>
      </div>
      <div>
        Gjithsej <b>{money(total)}</b>
      </div>
    </div>
  );
}
