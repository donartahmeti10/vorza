import React, { useState } from "react";
import { Button, Input, InputNumber, Select, Modal } from "antd";
import {
  ArrowUpRight,
  ArrowRight,
  ArrowLeftRight,
  Check,
  X,
  ChevronRight,
  ChevronLeft,
  Copy,
  Truck,
} from "lucide-react";
import toast from "react-hot-toast";
import {
  Link,
  Page,
  Photo,
  Stock,
  catalogLink,
  money,
  useShop,
  shippingCost,
  shippingNames,
} from "./common";
import bay from "./bay.webp";
import wheel from "./wheel.webp";
import trim from "./trim.webp";
import tail from "./tail.webp";
import gt from "./gt.webp";
import velvet from "./velvet.webp";

export const stories = [
  {
    slug: "kodi-i-pjeses",
    title: "Një shkronjë bën dallimin",
    image: bay,
    category: "Distribucion",
    lead: "CT1139K2 apo CT1139WP2? Fillimi i njëjtë i kodit nuk mjafton për të zgjedhur setin.",
    sections: [
      [
        "Gjej referencën e plotë",
        "Nëse ke kutinë ose faturën e pjesës së vjetër, fotografo etiketën. Shëno markën dhe të gjithë kodin, bashkë me shkronjat pas numrave. Kodi i artikullit dhe numri i serisë mund të jenë dy fusha të ndryshme.",
      ],
      [
        "Lexo çfarë përmban seti",
        "Kërko CT1139 në katalogun e provës. Njëri emërtim përmend pompën e ujit. Tjetri përmend vetëm setin e rripit. Hap të dy artikujt, krahaso përshkrimet dhe kontrollo listën e përbërësve të prodhuesit.",
      ],
      [
        "Dërgo një pyetje të qartë",
        "Kur nuk ke një përputhje të konfirmuar, bashkëngjit në mesazh vitin, modelin, motorin dhe dy kodet mes të cilave po zgjedh. Garazhi ruan këto të dhëna për porosinë.",
      ],
    ],
  },
  {
    slug: "sistemi-i-frenimit",
    title: "Çfarë ka pas fellnes?",
    image: wheel,
    category: "Frenimi",
    lead: "Në foto mund t’i shohësh bashkë diskun, kaliperin dhe ferodat. Në katalog secila pjesë ka një rol dhe kod të vetin.",
    sections: [
      [
        "Disku",
        "Faqet e diskut rrotullohen bashkë me rrotën. Në modelin 3D, hapësira në mes zbulon kanalet e ventilimit. Zgjidh “Ndaj pjesët” për t’i parë nga profili.",
      ],
      [
        "Kaliperi dhe ferodat",
        "Kaliperi është pjesa e kuqe që rrethon skajin e diskut. Brenda tij ndodhen ferodat. Nëse po porosit feroda, verifiko sa copë ka në paketë dhe për cilin aks janë.",
      ],
      [
        "Çfarë të krahasosh",
        "Kontrollo kodin e prodhuesit, diametrin, trashësinë dhe llojin e diskut. Për kaliperin shëno edhe anën. Përputhjen teknike konfirmoje te prodhuesi ose servisi para blerjes.",
      ],
    ],
  },
  {
    slug: "filtrat",
    title: "Tre filtra, tri detyra",
    image: trim,
    category: "Filtra",
    lead: "Një kërkim me fjalën “filtër” mund të sjellë qindra rezultate. Nis nga vendi ku përdoret pjesa.",
    sections: [
      [
        "Ajri i kabinës",
        "Filtri i kabinës i përket sistemit të ajrosjes së brendshme. Kur kërkon një të tillë, përdor “kabine” dhe krahaso formën e kornizës me referencën e veturës.",
      ],
      [
        "Ajri i motorit",
        "Nëse po kërkon filtrin për hyrjen e ajrit në motor, kërko “filtër ajri”. Paneli drejtkëndor është vetëm njëra nga format. Matjet dhe kodi japin më shumë informacion sesa fotografia.",
      ],
      [
        "Vaji",
        "Në Vorza mund të kërkosh “HP-1008” ose të njëjtin kod pa vizë. Përdor filtrin e markës për të kufizuar rezultatet. Kontrollo kodin në katalogun e prodhuesit të filtrit.",
      ],
    ],
  },
  {
    slug: "rrotat",
    title: "Si lexohet një gomë?",
    image: gt,
    category: "Rrotat",
    lead: "Një shënim si 225/45 R17 lexohet në disa pjesë. Ky shembull shpjegon shënimin dhe nuk rekomandon një përmasë për veturën tënde.",
    sections: [
      [
        "225 / 45",
        "Numri i parë tregon gjerësinë nominale në milimetra. Numri i dytë shpreh lartësinë e profilit si përqindje të gjerësisë. Në shembullin tonë është 45 për qind e 225 milimetrave.",
      ],
      [
        "R17",
        "Shkronja R tregon ndërtimin radial. 17 është diametri i fellnes në inç. Shëno edhe indeksin e ngarkesës dhe simbolin e shpejtësisë që vijnë më pas.",
      ],
      [
        "Para porosisë",
        "Kontrollo përmasat e miratuara në dokumentacionin e veturës. Te fellnet krahaso edhe gjerësinë, rrethin e bulonave dhe zhvendosjen ET. Verifiko nëse çmimi është për një copë apo për set.",
      ],
    ],
  },
  {
    slug: "ndricimi",
    title: "Majtas apo djathtas?",
    image: tail,
    category: "Elektrika",
    lead: "Një fener mund të duket njësoj në dy versione të së njëjtës veturë. Lidhësi dhe kodi janë detaje që ia vlen t’i shënosh.",
    sections: [
      [
        "Përcakto pozicionin",
        "Shëno nëse bëhet fjalë për dritën e përparme ose të pasme dhe anën e veturës. Kur kërkon një ofertë, shkruaj të dyja në të njëjtin mesazh.",
      ],
      [
        "Kontrollo versionin",
        "Viti i prodhimit dhe viti i regjistrimit mund të ndryshojnë. Kontrollo nëse vetura është versioni para apo pas ndryshimit të pamjes së modelit.",
      ],
      [
        "Lexo përshkrimin e paketimit",
        "Kontrollo nëse feneri përfshin modulin elektronik, llambën dhe mbajtëset. Kur përshkrimi nuk i përmend, kërko konfirmim nga shitësi.",
      ],
    ],
  },
  {
    slug: "lista-e-servisit",
    title: "Lista para servisit",
    image: velvet,
    category: "Mirëmbajtja",
    lead: "Mbaji kodet, sasitë dhe pyetjet për servisin në të njëjtin vend. Mund ta përgatitësh listën pa krijuar porosi.",
    sections: [
      [
        "Nis nga vetura",
        "Hap Garazhin dhe shëno markën, modelin, vitin dhe motorin. Këto të dhëna e shoqërojnë porosinë. Nuk e filtrojnë automatikisht katalogun sipas përputhjes.",
      ],
      [
        "Hap dy variante krah për krah",
        "Përdor butonin e krahasimit në fotografinë e produktit. Mund të mbash deri në tri alternativa dhe të shohësh kodin, markën, stokun dhe çmimin e secilës.",
      ],
      [
        "Ruaj për më vonë",
        "Shtyp zemrën te artikujt që dëshiron të ruash. Do t’i gjesh tek Të preferuarat në të njëjtin shfletues. Pasi servisi të konfirmojë kodet, vendos sasitë në shportë.",
      ],
    ],
  },
];
export function Journal({ slug }) {
  const { products, show, setPanel } = useShop();
  const entry = stories.find((s) => s.slug === slug);
  const [filter, set] = useState("");
  if (!entry) {
    const list = stories.filter((s) =>
      (s.title + s.category + s.lead)
        .toLowerCase()
        .includes(filter.trim().toLowerCase()),
    );
    return (
      <Page
        title="Shënime nga garazhi"
        action={
          <Input
            allowClear
            value={filter}
            onChange={(e) => set(e.target.value)}
            placeholder="Kërko në udhëzues…"
            aria-label="Kërko në udhëzues"
          />
        }
      >
        {!list.length && (
          <div className="notice">
            Nuk u gjet udhëzues.{" "}
            <button onClick={() => set("")}>Shfaq të gjithë</button>
          </div>
        )}
        <div className="journal">
          {list.map((s, i) => (
            <Link key={s.slug} to={"/udhezues/" + s.slug}>
              <div className="storyImage">
                <img src={s.image} alt="" />
              </div>
              <div>
                <div className="serial">
                  0{stories.indexOf(s) + 1} &nbsp;/&nbsp; {s.category}
                </div>
                <h2>{s.title}</h2>
                <p>{s.lead}</p>
                <b>
                  Lexo udhëzuesin <ArrowUpRight size={17} />
                </b>
              </div>
            </Link>
          ))}
        </div>
      </Page>
    );
  }
  const index = stories.indexOf(entry),
    next = stories[(index + 1) % stories.length];
  return (
    <main className="feature" key={slug}>
      <div
        className="featureTitle"
        style={{ "--story": "url(" + entry.image + ")" }}
      >
        <Link to="/udhezues">
          <ChevronLeft size={16} /> Udhëzues
        </Link>
        <div className="serial">
          0{index + 1} / {entry.category}
        </div>
        <h1>{entry.title}</h1>
      </div>
      <div className="wrap featureBody">
        <div className="storyText">
          <p>{entry.lead}</p>
          {entry.sections.map(([t, p], i) => (
            <section key={t}>
              <span>0{i + 1}</span>
              <h2>{t}</h2>
              <p>{p}</p>
            </section>
          ))}
          {index === 3 && (
            <a
              href="https://www.michelin.co.uk/auto/advice/tyre-basics/tyre-markings-explained"
              target="_blank"
              rel="noreferrer"
            >
              Burimi · Udhëzuesi i Michelin ↗
            </a>
          )}
          {index === 1 && (
            <Button onClick={() => show(true)}>Shiko diskun në 3D</Button>
          )}
          {index === 5 && (
            <Button onClick={() => setPanel("Garazhi")}>Hap garazhin</Button>
          )}
        </div>
        <aside>
          <div className="serial">Nga katalogu</div>
          <div className="zoneList">
            {products
              .filter((p) => p.category === entry.category)
              .slice(0, 3)
              .map((p) => (
                <Link to={"/produkti/" + p.id} key={p.id}>
                  <Photo p={p} />
                  <span>
                    {p.name}
                    <small>{p.sku}</small>
                  </span>
                  <b>{money(p.price)}</b>
                </Link>
              ))}
          </div>
          <Link to={catalogLink({ kategori: entry.category })}>
            Shiko kategorinë <ArrowUpRight size={16} />
          </Link>
          <Link to="/kontakt">
            Dërgo pyetje <ArrowUpRight size={16} />
          </Link>
        </aside>
      </div>
      <Link className="nextStory" to={"/udhezues/" + next.slug}>
        <span>Udhëzuesi tjetër</span>
        <b>{next.title}</b>
        <ArrowRight />
      </Link>
    </main>
  );
}
export function ReadMore({ category }) {
  const story = stories.find((s) => s.category === category) || stories[0];
  return (
    <Link className="readMore" to={"/udhezues/" + story.slug}>
      <img src={story.image} alt="" />
      <span>
        <small>Udhëzues për blerjen</small>
        {story.title}
      </span>
      <ArrowUpRight />
    </Link>
  );
}
export function CompareButton({ p, text = false }) {
  const { compare, toggleCompare } = useShop(),
    on = compare.includes(p.id);
  return (
    <button
      className={"compareToggle " + (text ? "withText" : "")}
      title={on ? "Hiq nga krahasimi" : "Krahaso"}
      aria-label={(on ? "Hiq nga krahasimi " : "Krahaso ") + p.sku}
      aria-pressed={on}
      onClick={() => toggleCompare(p.id)}
    >
      {on ? <Check size={17} /> : <ArrowLeftRight size={17} />}
      {text && (on ? "Në krahasim" : "Krahaso")}
    </button>
  );
}
export function CompareBar() {
  const { compare, toggleCompare, products, add, busy, path } = useShop();
  const [open, set] = useState(false);
  const list = compare
    .map((id) => products.find((p) => p.id === id))
    .filter(Boolean);
  if (
    !list.length ||
    (!["/katalogu", "/preferuar"].includes(path) &&
      !path.startsWith("/produkti/"))
  )
    return null;
  return (
    <>
      <div className="compareBar">
        {list.map((p) => (
          <button
            key={p.id}
            title={p.sku}
            aria-label={"Hiq " + p.sku}
            onClick={() => toggleCompare(p.id)}
          >
            <Photo p={p} />
            <X size={12} />
          </button>
        ))}
        <button onClick={() => set(true)}>
          Krahaso ({list.length}/3) <ArrowUpRight size={16} />
        </button>
      </div>
      <Modal
        open={open}
        onCancel={() => set(false)}
        width={945}
        title="Krahasimi i produkteve"
        footer={null}
      >
        {list.length === 1 && (
          <p>Shto edhe një produkt për ta parë krah për krah.</p>
        )}
        <div className="comparisons">
          {list.map((p) => (
            <section key={p.id}>
              <button
                onClick={() => toggleCompare(p.id)}
                aria-label="Hiq nga krahasimi"
              >
                <X size={17} />
              </button>
              <Photo p={p} />
              <strong>{p.name}</strong>
              <small>Prodhuesi</small>
              {p.brand}
              <small>Kodi</small>
              {p.sku}
              <small>Çmimi</small>
              <b>{money(p.price)}</b>
              <Stock p={p} />
              <Button
                type="primary"
                disabled={busy || !p.stock}
                onClick={() => {
                  set(false);
                  add(p);
                }}
              >
                Shto në shportë
              </Button>
              <p>{p.info}</p>
            </section>
          ))}
        </div>
      </Modal>
    </>
  );
}
export function ShippingPreview() {
  const { cfg, subtotal } = useShop();
  const [sum, set] = useState(subtotal / 100),
    [mode, change] = useState("standard");
  const cost = shippingCost(cfg, Math.round((sum || 0) * 100), mode);
  return (
    <div className="calculator">
      <Truck />
      <h3>Sa kushton dërgesa?</h3>
      <p>Ndrysho vlerën e artikujve për të llogaritur totalin me postë.</p>
      <InputNumber
        aria-label="Nëntotali"
        min={0}
        max={999999}
        suffix="€"
        value={sum}
        precision={2}
        onChange={set}
      />
      <Select
        aria-label="Mënyra e transportit"
        value={mode}
        onChange={change}
        options={[
          "standard",
          ...(cfg.rush ? ["express"] : []),
          ...(cfg.pickup ? ["pickup"] : []),
        ].map((value) => ({ value, label: shippingNames[value] }))}
      />
      <div>
        Dërgesa <b>{cost ? money(cost) : "Falas"}</b>
      </div>
      <div>
        Gjithsej <b>{money(Math.round((sum || 0) * 100) + cost)}</b>
      </div>
    </div>
  );
}
export function PartTools({ p }) {
  const { cfg } = useShop();
  return (
    <div className="partTools">
      <button
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(p.sku);
            toast.success("Kodi u kopjua");
          } catch {
            toast.error("Kopjo kodin nga faqja.");
          }
        }}
      >
        <Copy size={15} />
        Kopjo kodin
      </button>
      <CompareButton p={p} text />
      <div>
        <Truck size={18} />
        <span>
          {cfg.country} · {cfg.days}
          <small>
            {cfg.threshold && p.price >= cfg.threshold
              ? "Transporti standard falas"
              : "Posta standarde për këtë artikull · " + money(cfg.standard)}
          </small>
        </span>
      </div>
    </div>
  );
}
export function Suggestions() {
  const { products, go } = useShop();
  const [recent] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("vz.recent") || "[]");
    } catch {
      return [];
    }
  });
  const list = recent
    .map((id) => products.find((p) => p.id === id))
    .filter(Boolean);
  return (
    <section className="suggestions">
      <h2>{list.length ? "Të shikuara së fundi" : "Nga katalogu"}</h2>
      <div>
        {(list.length ? list : products).slice(0, 4).map((p) => (
          <button key={p.id} onClick={() => go("/produkti/" + p.id)}>
            <Photo p={p} />
            <span>
              {p.name}
              <small>
                {p.sku} · {money(p.price)}
              </small>
            </span>
            <ChevronRight size={16} />
          </button>
        ))}
      </div>
    </section>
  );
}
