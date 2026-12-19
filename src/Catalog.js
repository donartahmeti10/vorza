import { locationForProduct } from "./gtZones";
import { useShowcase, advanceRail } from "./useShowcase";
import React, { useEffect, useRef, useState } from "react";
import {
  Button,
  Input,
  Select,
  AutoComplete,
  Pagination,
  Checkbox,
  InputNumber,
  Collapse,
  Modal,
} from "antd";
import {
  CarFront,
  Pause,
  Play,
  ArrowRight,
  ArrowUpRight,
  ChevronRight,
  ChevronLeft,
  Plus,
  Search,
  Box,
  Heart,
  ShoppingBag,
  Truck,
  ScanLine,
  Maximize2,
  PackageCheck,
  RotateCcw,
  Headphones,
  SlidersHorizontal,
} from "lucide-react";
import { Suggestions, ReadMore, PartTools, CompareButton } from "./Editorial";
import Drive, { Magazine } from "./Drive";
import {
  useShop,
  Link,
  Page,
  Nothing,
  Photo,
  Stock,
  money,
  matches,
  byPartCode,
  choices,
  catalogLink,
  photo,
} from "./common";
export function SearchField({ drawer, cat }) {
  const { products, go } = useShop();
  const [q, set] = useState("");
  const submit = () => go(catalogLink({ q, kategori: cat }));
  const options = q.trim()
    ? products
        .filter((p) => (!cat || p.category === cat) && matches(p, q))
        .sort(byPartCode(q))
        .slice(0, 5)
        .map((p) => ({
          value: String(p.id),
          label: (
            <div className="suggest">
              <Photo p={p} />
              <div>
                {p.name}
                <small>
                  {p.brand} · {p.sku}
                </small>
              </div>
              <b>{money(p.price)}</b>
            </div>
          ),
        }))
    : [];
  return (
    <>
      <AutoComplete
        allowClear
        value={q}
        onChange={(v) => set(v || "")}
        onSelect={(id) => go("/produkti/" + id)}
        options={!drawer && window.innerWidth <= 700 ? [] : options}
        defaultActiveFirstOption={false}
      >
        <Input
          prefix={<Search size={20} />}
          aria-label="Kërko pjesë"
          placeholder="Emri, SKU, kodi OE ose marka…"
          onPressEnter={(e) => {
            if (!document.querySelector(".ant-select-item-option-active"))
              submit();
          }}
        />
      </AutoComplete>
      {drawer ? (
        <Button type="primary" onClick={submit}>
          Kërko
        </Button>
      ) : (
        <Button className="submitSearch" type="primary" onClick={submit}>
          <Search size={19} />
          Kërko
        </Button>
      )}
    </>
  );
}
function Finder() {
  const { categories, garage, setPanel, vehicle } = useShop();
  const [tab, set] = useState(0),
    [category, choose] = useState();
  return (
    <div className="finder">
      <div className="tabs">
        <button className={!tab ? "selected" : ""} onClick={() => set(0)}>
          <Search size={19} />
          Kërko pjesë
        </button>
        <button className={tab ? "selected" : ""} onClick={() => set(1)}>
          <CarFront size={21} />
          Vetura ime
        </button>
      </div>
      {tab ? (
        <div className="fields vehicle">
          {garage}
          <span>
            {vehicle
              ? "Vetura përfshihet në porosi. Përshtatja kërkon verifikim."
              : "Ruaj markën, modelin, vitin dhe motorin."}
          </span>
          <Button type="primary" onClick={() => setPanel("Garazhi")}>
            {vehicle ? "Ndrysho" : "Shto veturë"}
            <Plus size={17} />
          </Button>
        </div>
      ) : (
        <div className="fields">
          <SearchField cat={category} />
          <Select
            className="catSelect"
            placeholder="Të gjitha kategoritë"
            allowClear
            aria-label="Kategoria"
            options={choices(categories)}
            value={category}
            onChange={choose}
          />
        </div>
      )}
    </div>
  );
}
export function Categories({ full = false }) {
  const { categories, products, go } = useShop();
  const rail = useRef(),
    quick = useRef();
  const { motion, toggle, paused } = useShowcase(
    full ? quick : rail,
    () => advanceRail(full ? quick : rail),
    3400,
    true,
  );
  const autoControl =
    !paused && categories.length > 2 ? (
      <button
        className="categoryPlay"
        aria-label={motion ? "Ndalo kategoritë" : "Lëviz kategoritë"}
        onClick={toggle}
      >
        {motion ? <Pause /> : <Play />}
      </button>
    ) : null;
  const move = (dir) =>
    rail.current.scrollBy({
      left: dir * rail.current.clientWidth * 0.82,
      behavior: "smooth",
    });
  return (
    <section className={full ? "" : "block"}>
      {!full && (
        <div className="heading">
          <h2>Kategoritë</h2>
          <div className="railNav">
            {autoControl}
            <Link to="/kategorite">
              Shiko të gjitha <ArrowUpRight size={17} />
            </Link>
            <button
              onClick={() => move(-1)}
              aria-label="Kategoritë e mëparshme"
            >
              <ChevronLeft />
            </button>
            <button onClick={() => move(1)} aria-label="Kategoritë e tjera">
              <ChevronRight />
            </button>
          </div>
        </div>
      )}
      {full && (
        <div className="quickLine">
          <div ref={quick} className="quickCategories">
            {categories.map((c) => (
              <Link key={c} to={catalogLink({ kategori: c })}>
                {c}
              </Link>
            ))}
          </div>
          {autoControl}
        </div>
      )}
      <div ref={rail} className={"categories " + (full ? "catGrid" : "rail")}>
        {categories.map((c) => {
          const list = products.filter((p) => p.category === c);
          return (
            <button key={c} onClick={() => go(catalogLink({ kategori: c }))}>
              <Photo p={list[0]} />
              <strong>{c}</strong>
              <small>
                {list.length} {list.length === 1 ? "artikull" : "artikuj"}
              </small>
              <ArrowUpRight size={19} />
            </button>
          );
        })}
      </div>
    </section>
  );
}
export function Brands() {
  const { brands, products } = useShop();
  const [term, type] = useState("");
  const list = brands.filter((b) =>
    b.toLowerCase().includes(term.trim().toLowerCase()),
  );
  return (
    <>
      <div className="brandFind">
        <Input
          allowClear
          prefix={<Search size={17} />}
          placeholder="Kërko një markë"
          value={term}
          onChange={(e) => type(e.target.value)}
        />
        <span>
          {list.length} {list.length === 1 ? "markë" : "marka"}
        </span>
      </div>
      <div className="brandGrid">
        {list.map((b) => {
          const count = products.filter((p) => p.brand === b).length;
          return (
            <Link key={b} to={catalogLink({ marka: b })}>
              <b>{b}</b>
              <small>
                {count} {count === 1 ? "artikull" : "artikuj"}
              </small>
              <ArrowUpRight />
            </Link>
          );
        })}
      </div>
      {!list.length && <Nothing text="Nuk u gjet marka." />}
      <ReadMore category="Distribucion" />
    </>
  );
}
function Like({ p }) {
  const { favorites, like } = useShop();
  const saved = favorites.includes(p.id);
  return (
    <button
      className="icon like"
      aria-label={saved ? "Hiq nga të preferuarat" : "Ruaj te të preferuarat"}
      onClick={() => like(p.id)}
    >
      <Heart size={20} fill={saved ? "#900026" : "none"} />
    </button>
  );
}
export function ProductGrid({ list }) {
  const { busy, add, path } = useShop();
  if (!list.length)
    return (
      <Nothing text="Nuk u gjet asnjë produkt. Provo një kod tjetër ose shiko katalogun." />
    );
  return (
    <div className="products">
      {list.map((p) => (
        <article key={p.id}>
          {path !== "/" && <CompareButton p={p} />}
          <Like p={p} />
          <Link className="product" to={"/produkti/" + p.id}>
            <div className="productPic">
              <Photo p={p} />
            </div>
            <small>
              {p.brand} · {p.sku}
            </small>
            <strong>{p.name}</strong>
          </Link>

          <div className="priceRow">
            <b>{money(p.price)}</b>
            <Stock p={p} />
          </div>
          <button
            className="add"
            disabled={busy || !p.stock}
            onClick={() => add(p)}
          >
            {p.stock ? "Shto në shportë" : "Pa stok"}
            <Plus size={18} />
          </button>
        </article>
      ))}
    </div>
  );
}
function Benefits() {
  const { cfg } = useShop();
  return (
    <div className="benefits">
      {[
        [Truck, "Transporti", cfg.days, "/transporti"],
        [PackageCheck, "Gjurmo porosinë", "Kontrollo statusin", "/gjurmo"],
        [RotateCcw, "Kthimet", "Kushtet dhe procedura", "/kthimet"],
        [Headphones, "Ke pyetje?", "Kontakto ekipin", "/kontakt"],
      ].map(([Icon, title, text, to]) => (
        <Link key={title} to={to}>
          <Icon strokeWidth={1.5} size={30} />
          <div>
            <strong>{title}</strong>
            <small>{text}</small>
          </div>
        </Link>
      ))}
    </div>
  );
}
export function Home() {
  const { products, brands } = useShop();
  return (
    <>
      <Drive />
      <main className="wrap home">
        <div className="shopStart">
          <div className="serial">Dyqani Vorza</div>
          <h2>Kërko në katalog.</h2>
          <Link to="/eksploro">
            Gjej pjesë në veturë <ArrowUpRight size={17} />
          </Link>
        </div>
        <Finder />
        <Categories />
        <section className="block">
          <div className="heading">
            <h2>Pjesë të zgjedhura</h2>
            <Link to="/katalogu">
              Të gjitha pjesët <ArrowRight size={17} />
            </Link>
          </div>
          <ProductGrid list={products.slice(0, 8)} />
        </section>
        <Magazine />
        <div className="ticker">
          <div>
            {[0, 1].map((i) => (
              <div key={i} aria-hidden={i === 1}>
                {brands.map((b) => (
                  <Link
                    key={b}
                    to={catalogLink({ marka: b })}
                    tabIndex={i ? -1 : 0}
                  >
                    {b}
                  </Link>
                ))}
              </div>
            ))}
          </div>
        </div>
        <section className="block">
          <div className="heading">
            <h2>Të saposhtuara</h2>
            <Link to={catalogLink({ rendit: "new" })}>
              Katalogu <ArrowRight size={17} />
            </Link>
          </div>
          <ProductGrid
            list={[...products].sort((a, b) => b.id - a.id).slice(0, 4)}
          />
        </section>
        <Benefits />
      </main>
    </>
  );
}
export function Catalog({ url }) {
  const { go, products, categories, brands } = useShop();
  const params = Object.fromEntries(
    new URLSearchParams(url.split("?")[1] || ""),
  );
  const [q, set] = useState(params.q || "");
  const [brand, choose] = useState(params.marka);
  const [category, pick] = useState(params.kategori);
  const [sort, order] = useState(params.rendit || "featured");
  const [stock, only] = useState(params.stok === "1");
  const [price, cap] = useState(params.max ? Number(params.max) : null);
  const [page, toPage] = useState(Math.max(1, Number(params.faqe) || 1));
  const list = products.filter(
    (p) =>
      (!brand || brand === p.brand) &&
      (!category || category === p.category) &&
      matches(p, q) &&
      (!stock || p.stock > 0) &&
      (!price || p.price <= price * 100),
  );
  if (sort !== "featured")
    list.sort(({ price: a, id: id1 }, { price: b, id: id2 }) =>
      sort === "new" ? id2 - id1 : sort === "asc" ? a - b : b - a,
    );
  else if (q.trim()) list.sort(byPartCode(q));
  const reset = () => {
    set("");
    choose();
    pick();
    only(false);
    cap(null);
    order("featured");
    toPage(1);
  };
  const update = (fn) => (v) => {
    fn(v);
    toPage(1);
  };
  useEffect(() => {
    window.history.replaceState(
      {},
      "",
      catalogLink({
        q,
        kategori: category,
        marka: brand,
        rendit: sort,
        stok: stock ? "1" : "",
        max: price || "",
        faqe: page,
      }),
    );
  }, [q, category, brand, sort, stock, price, page]);
  return (
    <Page
      title={category || "Katalogu"}
      action={
        <button onClick={reset}>
          <SlidersHorizontal size={16} />
          Pastro filtrat
        </button>
      }
    >
      <div className="refine">
        <Input
          allowClear
          prefix={<Search size={18} />}
          placeholder="Emri, SKU ose referenca OE"
          value={q}
          onChange={(e) => update(set)(e.target.value)}
        />
        <Select
          allowClear
          showSearch
          placeholder="Kategoria"
          value={category}
          onChange={update(pick)}
          options={choices(categories)}
        />
        <Select
          allowClear
          showSearch
          placeholder="Marka"
          value={brand}
          onChange={update(choose)}
          options={choices(brands)}
        />
        <InputNumber
          min={0}
          precision={2}
          placeholder="Çmimi deri në"
          suffix="€"
          value={price}
          onChange={update(cap)}
        />
        <Checkbox
          checked={stock}
          onChange={(e) => update(only)(e.target.checked)}
        >
          Vetëm në stok
        </Checkbox>
      </div>
      <div className="resultLine">
        <b aria-live="polite">
          {list.length} {list.length === 1 ? "rezultat" : "rezultate"}
        </b>
        <Select
          value={sort}
          onChange={update(order)}
          options={[
            { value: "featured", label: "Të zgjedhura" },
            { value: "new", label: "Më të rejat" },
            { value: "asc", label: "Çmimi në rritje" },
            { value: "desc", label: "Çmimi në zbritje" },
          ]}
        />
      </div>
      <ProductGrid list={list.slice((page - 1) * 12, page * 12)} />
      <Pagination
        responsive
        current={page}
        total={list.length}
        hideOnSinglePage
        pageSize={12}
        showSizeChanger={false}
        onChange={(v) => {
          toPage(v);
          window.scrollTo(0, 0);
        }}
      />
      {!list.length && (
        <Button
          onClick={() => {
            reset();
            go("/katalogu");
          }}
        >
          Shfaq të gjitha
        </Button>
      )}
      {list.length < 4 && (
        <>
          <ReadMore category={category} />
          <Suggestions />
        </>
      )}
    </Page>
  );
}
export function Product({ p }) {
  const where = locationForProduct(p);
  const { products, add, busy, garage, cfg, show } = useShop();
  const [qty, set] = useState(1),
    [zoom, open] = useState(false);
  useEffect(() => {
    try {
      const ids = JSON.parse(localStorage.getItem("vz.recent") || "[]");
      localStorage.setItem(
        "vz.recent",
        JSON.stringify([p.id, ...ids.filter((id) => id !== p.id)].slice(0, 8)),
      );
    } catch {}
  }, [p.id]);
  const related = products.filter(
    (x) => x.category === p.category && x.id !== p.id,
  );
  return (
    <Page
      title={p.name}
      label={
        <>
          <Link to="/katalogu">Katalogu</Link>
          <ChevronRight size={14} />
          <Link to={catalogLink({ kategori: p.category })}>{p.category}</Link>
        </>
      }
    >
      <div className="detailGrid">
        <button className="detailPhoto" onClick={() => open(true)}>
          <Photo p={p} lazy={false} />
          <Maximize2 size={21} />
        </button>
        <Modal
          open={zoom}
          width={700}
          footer={null}
          onCancel={() => open(false)}
        >
          <img className="zoomed" alt={p.name} src={photo(p.image)} />
        </Modal>
        <div className="stack productDetails">
          <div className="heading">
            <Link to={catalogLink({ marka: p.brand })}>{p.brand}</Link>
            <Like p={p} />
          </div>
          <div className="sku">
            <ScanLine size={19} />
            {p.sku}
          </div>
          {p.oe && (
            <div className="oeCodes">
              <b>Referencat OE</b>
              {p.oe
                .split(/[,;]+/)
                .filter((x) => x.trim())
                .map((code, i) => (
                  <Link key={i} to={catalogLink({ q: code.trim() })}>
                    {code.trim()}
                  </Link>
                ))}
            </div>
          )}
          {where && (
            <Link className="inspectPart" to={where}>
              <Box size={18} />
              Shiko zonën në 3D
              <ArrowUpRight size={16} />
            </Link>
          )}
          <div className="priceRow">
            <b>{money(p.price)}</b>
            <Stock p={p} />
          </div>
          <p>
            {p.info ||
              "Krahaso numrin e pjesës me katalogun e prodhuesit përpara porosisë."}
          </p>
          <div className="buy">
            <InputNumber
              disabled={!p.stock}
              value={qty}
              min={1}
              max={Math.min(p.stock || 1, 99)}
              precision={0}
              onChange={(v) => set(v || 1)}
            />
            <Button
              disabled={!p.stock || busy}
              type="primary"
              onClick={() => add(p, qty)}
            >
              <ShoppingBag size={19} />
              Shto në shportë
            </Button>
          </div>
          <PartTools p={p} />
          {p.image === "0" && (
            <Button onClick={() => show(true)}>
              <Box size={18} />
              Modeli demonstrues 3D
            </Button>
          )}
          <Collapse
            ghost
            items={[
              {
                key: "a",
                label: "Përshtatja me veturën",
                children: (
                  <>
                    <p>
                      Kontrollo kodin me prodhuesin. Zgjedhja e veturës nuk
                      konfirmon përshtatjen.
                    </p>
                    {garage}
                  </>
                ),
              },
              {
                key: "b",
                label: "Transporti dhe kthimet",
                children: (
                  <>
                    <p>
                      {cfg.country} · {cfg.days} · {money(cfg.standard)}
                    </p>
                    <Link to="/kthimet">Lexo kushtet e kthimit</Link>
                  </>
                ),
              },
            ]}
          />
          <ReadMore category={p.category} />
          {p.source && (
            <a href={p.source} target="_blank" rel="noreferrer">
              Burimi i kodit ↗
            </a>
          )}
          <small>
            {!cfg.live ? "Foto dhe çmime ilustruese për testim. " : ""}Çmimi për
            njësi.
          </small>
        </div>
      </div>
      {!!related.length && (
        <section className="block">
          <h2>Produkte të ngjashme</h2>
          <ProductGrid list={related.slice(0, 4)} />
        </section>
      )}
    </Page>
  );
}
