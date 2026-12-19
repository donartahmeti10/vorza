import { ShippingPreview } from "./Editorial";
import React, { useEffect, useState, useRef } from "react";
import { Form, Input, Button, Collapse, Alert } from "antd";
import {
  MessageCircle,
  Send,
  X,
  ArrowUpRight,
  Phone,
  Mail,
  MapPin,
} from "lucide-react";
import {
  useShop,
  Page,
  Link,
  request,
  Photo,
  money,
  normalize,
  matches,
  catalogLink,
} from "./common";
function answers(cfg) {
  return {
    transporti: [
      [
        "Posta standarde",
        cfg.country +
          " · " +
          cfg.days +
          " · " +
          money(cfg.standard) +
          (cfg.threshold
            ? " · Falas për porosi nga " + money(cfg.threshold) + "."
            : "."),
      ],
      ...(cfg.rush
        ? [
            [
              "Posta ekspres",
              cfg.fastDays +
                " · " +
                money(cfg.express) +
                ". Pragu falas vlen vetëm për postën standarde.",
            ],
          ]
        : []),
      ...(cfg.pickup
        ? [
            [
              "Tërheqje në dyqan",
              cfg.address || "Pikë prove. Nuk kryhet tërheqje fizike.",
            ],
          ]
        : []),
      [
        "Gjurmimi",
        cfg.preview ? (
          <Link to="/gjurmo">
            Provo gjurmimin në këtë skedë me kodin e konfirmimit.
          </Link>
        ) : (
          <span>
            Te <Link to="/gjurmo">Gjurmo porosinë</Link> shkruaj kodin e
            konfirmimit dhe emailin. Pas nisjes do të shfaqen emri i postës dhe
            kodi i dërgesës.
          </span>
        ),
      ],
    ],
    pagesat: [
      ...(cfg.cod
        ? [
            [
              "Pagesë në dorëzim",
              "Paguaj shumën e konfirmuar kur të marrësh porosinë.",
            ],
          ]
        : []),
      ...(cfg.transfer
        ? [
            [
              "Transfertë bankare",
              cfg.live
                ? "Pas porosisë shfaqet llogaria bankare. Përdor kodin e porosisë si referencë. Dërgesa bëhet pas verifikimit të pagesës."
                : "Transferta është vetëm për testim. Mos dërgo para.",
            ],
          ]
        : []),
      ...(cfg.card
        ? [
            [
              "Kartë bankare",
              "Pagesën e përfundon në Stripe Checkout. Gjendja e pagesës përditësohet pas konfirmimit nga procesori.",
            ],
          ]
        : []),
      [
        "Totali",
        "Të gjitha çmimet janë në euro. Shporta llogarit transportin standard, ndërsa arka tregon totalin për mënyrën që zgjedh.",
      ],
    ],
    kthimet: [
      [
        "Procedura e kthimit",
        cfg.returns ||
          "Në ambientin e provës nuk ka dërgesa fizike. Kushtet tregtare të kthimit nuk janë vendosur.",
      ],
      [
        "Kërkesë për kthim",
        <span>
          Shkruaj te <Link to="/kontakt">Kontakti</Link> kodin e porosisë,
          produktin dhe arsyen e kthimit. Prit udhëzimet e dyqanit para
          dërgimit.
        </span>,
      ],
    ],
    kushtet: [
      [
        "Kushtet e blerjes",
        cfg.terms ||
          "Ky është ambient testimi. Porositë ruhen lokalisht dhe nuk përbëjnë blerje reale. Përdor të dhëna fiktive.",
      ],
      [
        "Përshtatja e pjesës",
        "Vetura e ruajtur në garazh është informacion shtesë. Krahaso kodin origjinal me katalogun e prodhuesit para porosisë.",
      ],
    ],
    privatesia: [
      [
        "Të dhënat e klientit",
        cfg.privacy ||
          "Për provë përdor vetëm të dhëna fiktive. Llogaritë, porositë, adresat dhe mesazhet ruhen në bazën lokale të dyqanit.",
      ],
      [
        "Shfletuesi yt",
        cfg.preview
          ? "Garazhi, të preferuarat, krahasimet, artikujt e shikuar dhe shporta ruhen në shfletues. Porositë e provës fshihen kur mbyll skedën."
          : "Përdorim cookie për hyrjen në llogari. Garazhi, preferencat, krahasimet, produktet e shikuara dhe shporta si vizitor ruhen në shfletues. Konfirmimi i porosisë ruhet gjatë sesionit të skedës. Biseda automatike qëndron në këtë faqe. Formulari i kontaktit ruhet në dyqan.",
      ],
    ],
    rreth: [
      [
        "VORZA",
        "Një katalog i pjesëve dhe aksesorëve për vetura. Kërko sipas kodit të pjesës, krahaso markat dhe ruaj veturën tënde për porositë e ardhshme.",
      ],
      [
        "Nga skica te produkti",
        <span>
          Ballina shfaq një disk të ndarë në pjesë. Në fund të montimit, vetura
          të çon te pesë grupe produktesh.{" "}
          <Link to="/eksploro">Hap profilin e veturës.</Link>
        </span>,
      ],
      [
        "Si përdoren referencat",
        "Kodi i produktit është pikënisja për krahasim. Për artikujt me burim të dokumentuar, lidhjen e gjen në fund të përshkrimit. Pamjet e studios janë ilustruese.",
      ],
      [
        "Dyqani",
        [
          cfg.business,
          cfg.companyId,
          cfg.address,
          cfg.country,
          cfg.email,
          cfg.phone,
        ]
          .filter(Boolean)
          .join(" · "),
      ],
    ],
    ndihme: [
      [
        "A mund t’i krahasoj pjesët?",
        "Në këndin e majtë të fotografisë në katalog zgjidh ikonën me dy shigjeta. Shto deri në tri pjesë dhe hap Krahaso në fund të ekranit.",
      ],
      [
        "Si mund ta shoh veturën?",
        <Link to="/eksploro">
          Zgjidh një pikë në profilin e kupesë te Eksploro GT.
        </Link>,
      ],
      [
        "A garanton garazhi përputhjen?",
        "Jo. Garazhi ruan informacionin e veturës dhe ia shton porosisë. Përshtatja verifikohet me kodin e prodhuesit.",
      ],
      [
        "Si ta ruaj një pjesë?",
        "Kliko zemrën në kartën e pjesës. Të preferuarat ruhen në shfletuesin që po përdor.",
      ],
      [
        "Si e llogaris postën?",
        <Link to="/transporti">
          Hap llogaritësin dhe provo shumën e shportës me mënyrat e ndryshme të
          transportit.
        </Link>,
      ],
      [
        "Si e gjej pjesën?",
        "Shkruaj kodin e prodhuesit ose emrin e pjesës. Filtro sipas markës, kategorisë, çmimit dhe stokut.",
      ],
      [
        "A duhet të hap llogari?",
        cfg.preview
          ? "Në demo mund ta provosh blerjen si vizitor, pa regjistrim."
          : "Mund të blesh si vizitor. Nëse hyn para porosisë, historiku ruhet edhe në llogari.",
      ],
      [
        "Ku e shoh statusin?",
        <Link to="/gjurmo">
          {cfg.preview
            ? "Hap gjurmimin me kodin e provës."
            : "Hap gjurmimin me kodin dhe emailin e porosisë."}
        </Link>,
      ],
      [
        "Si ta ndryshoj porosinë?",
        <Link to="/kontakt">
          Dërgo mesazh me kodin e porosisë para përgatitjes.
        </Link>,
      ],
    ],
  };
}
export function Info({ path, title }) {
  const { cfg } = useShop();
  const [term, search] = useState("");
  const list = answers(cfg)[path.slice(1)].filter(([t, a]) =>
    normalize(t + (typeof a === "string" ? a : "")).includes(normalize(term)),
  );
  return (
    <Page title={title}>
      <div className="twoCol">
        <div className="sheet prose">
          {path === "/ndihme" && (
            <Input
              allowClear
              placeholder="Kërko te pyetjet"
              value={term}
              onChange={(e) => search(e.target.value)}
            />
          )}
          {!list.length && (
            <p>
              Nuk u gjet përgjigje.{" "}
              <Link to="/kontakt">Dërgo pyetjen tënde.</Link>
            </p>
          )}
          {path === "/ndihme" ? (
            <Collapse
              items={list.map(([label, children], i) => ({
                key: i,
                label,
                children,
              }))}
            />
          ) : (
            list.map(([t, s]) => (
              <div key={t}>
                <h3>{t}</h3>
                <p>{s}</p>
              </div>
            ))
          )}
        </div>
        <aside className="sheet stack">
          {path === "/transporti" && <ShippingPreview />}
          <h3>Shërbimi për klientë</h3>
          {["transporti", "pagesat", "kthimet", "kontakt", "udhezues"].map(
            (slug, i) => (
              <Link key={slug} to={"/" + slug}>
                {
                  ["Transporti", "Pagesat", "Kthimet", "Kontakti", "Udhëzues"][
                    i
                  ]
                }{" "}
                <ArrowUpRight size={16} />
              </Link>
            ),
          )}
        </aside>
      </div>
    </Page>
  );
}
export function Contact() {
  const { cfg } = useShop();
  const [form] = Form.useForm();
  const [busy, set] = useState(false),
    [result, show] = useState();
  const submit = async (v) => {
    set(true);
    try {
      await request("contact", v);
      form.resetFields();
      show({
        type: "success",
        message: cfg.preview
          ? "Prova përfundoi. Mesazhi nuk u dërgua."
          : "Mesazhi u ruajt në kutinë e dyqanit.",
      });
    } catch (e) {
      show({ type: "error", message: e.message });
    } finally {
      set(false);
    }
  };
  return (
    <Page title="Kontakti">
      <div className="twoCol">
        <Form
          className="sheet"
          initialValues={
            cfg.preview ? { email: "demo@example.invalid" } : undefined
          }
          form={form}
          layout="vertical"
          onFinish={submit}
        >
          {!cfg.live && (
            <Alert
              message={
                cfg.preview
                  ? "Formular demonstrues. Mesazhi nuk dërgohet."
                  : "Provë lokale. Përdor të dhëna fiktive."
              }
              showIcon
            />
          )}
          <Form.Item
            name="email"
            label="Emaili yt"
            rules={[
              {
                required: true,
                type: "email",
                message: "Shkruaj email të vlefshëm.",
              },
            ]}
          >
            <Input type="email" maxLength={160} />
          </Form.Item>
          <Form.Item
            name="subject"
            label="Tema ose kodi i porosisë"
            rules={[{ required: true, min: 3, message: "Shkruaj temën." }]}
          >
            <Input maxLength={100} />
          </Form.Item>
          <Form.Item
            name="body"
            label="Mesazhi"
            rules={[
              {
                required: true,
                min: 5,
                message: "Shkruaj të paktën 5 shenja.",
              },
            ]}
          >
            <Input.TextArea rows={5} maxLength={1500} showCount />
          </Form.Item>
          <Button loading={busy} htmlType="submit" type="primary">
            {cfg.preview ? "Provo formularin" : "Dërgo mesazhin"}{" "}
            <Send size={16} />
          </Button>
          {result && <Alert {...result} />}
        </Form>
        <div className="sheet stack">
          <h3>{cfg.business || "Vorza"}</h3>
          {cfg.phone && (
            <a href={"tel:" + cfg.phone}>
              <Phone size={17} />
              {cfg.phone}
            </a>
          )}
          {cfg.email && (
            <a href={"mailto:" + cfg.email}>
              <Mail size={17} />
              {cfg.email}
            </a>
          )}
          <span>
            <MapPin size={17} /> {cfg.address} · {cfg.country}
          </span>
          <Link to="/gjurmo">
            Gjurmo porosinë <ArrowUpRight size={16} />
          </Link>
          <Link to="/ndihme">
            Pyetje të shpeshta <ArrowUpRight size={16} />
          </Link>
        </div>
      </div>
    </Page>
  );
}
function reply(text, products, cfg) {
  const q = normalize(text);
  if (/transport|derges|poste|korrier/.test(q))
    return {
      text: answers(cfg).transporti[0][1],
      to: "/transporti",
      label: "Mënyrat e dërgesës",
    };
  if (/gjurmo|porosi|status/.test(q))
    return {
      text: "Për të parë statusin, përdor kodin dhe emailin në faqen e gjurmimit.",
      to: "/gjurmo",
      label: "Gjurmo porosinë",
    };
  if (/pages|pagua|kart|kesh/.test(q))
    return {
      text:
        "Mënyrat aktive janë " +
        [
          cfg.cod && "pagesa në dorëzim",
          cfg.transfer && "transferta bankare",
          cfg.card && "karta",
        ]
          .filter(Boolean)
          .join(", ") +
        ".",
      to: "/pagesat",
      label: "Shiko pagesat",
    };
  if (/kthim|kthej|rimburs/.test(q))
    return {
      text: "Shkruaj kodin e porosisë dhe arsyen te kontakti.",
      to: "/kthimet",
      label: "Shiko kthimet",
    };
  if (/pershendetje|tung|hello/.test(q))
    return { text: "Përshëndetje! Shkruaj emrin ose kodin e pjesës." };
  const words = text
    .split(/\s+/)
    .filter(
      (w) =>
        ![
          "a",
          "keni",
          "ka",
          "ne",
          "me",
          "per",
          "sa",
          "kushton",
          "cmimi",
          "stok",
          "cili",
          "dua",
          "kerkoj",
          "eshte",
          "nje",
          "i",
          "e",
          "gjej",
          "te",
          "ma",
          "tregoni",
        ].includes(normalize(w)),
    )
    .join(" ");
  const hits = normalize(words)
    ? products.filter((p) => matches(p, words))
    : [];
  if (hits.length)
    return {
      text: "Gjeta " + hits.length + " rezultate. Hap pjesën për detaje.",
      items: hits.slice(0, 3),
      to: catalogLink({ q: words }),
      label: "Të gjitha rezultatet",
    };
  return {
    text: "Nuk gjeta një përgjigje të saktë. Provo kodin e pjesës ose dërgo një mesazh te dyqani.",
    to: "/kontakt",
    label: "Hap kontaktin",
  };
}
export function Chat() {
  const { path, products, cfg, go } = useShop();
  const [open, toggle] = useState(false),
    [input, set] = useState(""),
    [msgs, update] = useState([
      {
        text: "Tung! Jam asistenti automatik i Vorza. Shkruaj emrin ose kodin e pjesës për çmimin dhe stokun.",
      },
    ]);
  const log = useRef();
  useEffect(() => {
    toggle(false);
  }, [path]);
  useEffect(() => {
    if (log.current) log.current.scrollTop = log.current.scrollHeight;
  }, [msgs, open]);
  const send = (text) => {
    if (!text.trim()) return;
    set("");
    update((prev) => [
      ...prev.slice(-30),
      { text, user: true },
      reply(text, products, cfg),
    ]);
  };
  const navigate = (to) => {
    toggle(false);
    go(to);
  };
  return (
    <div className="chat">
      {open && (
        <section aria-label="Asistenti Vorza">
          <div className="chatTop">
            <b>VORZA / Asistenti</b>
            <button aria-label="Mbyll bisedën" onClick={() => toggle(false)}>
              <X size={20} />
            </button>
          </div>
          <div className="log" ref={log} aria-live="polite">
            {msgs.map((m, i) => (
              <div key={i} className={m.user ? "ask" : "answer"}>
                {m.text}
                {m.items?.map((p) => (
                  <button
                    className="hit"
                    key={p.id}
                    onClick={() => navigate("/produkti/" + p.id)}
                  >
                    <Photo p={p} />
                    <div>
                      {p.name}
                      <small>
                        {money(p.price)} · {p.stock} në stok
                      </small>
                    </div>
                  </button>
                ))}
                {m.to && (
                  <button onClick={() => navigate(m.to)}>{m.label} ↗</button>
                )}
              </div>
            ))}
          </div>
          <div className="hints">
            {["Frenimi", "Transporti", "Gjurmo", "Pagesat"].map((h) => (
              <button key={h} onClick={() => send(h)}>
                {h}
              </button>
            ))}
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              send(input);
            }}
          >
            <Input
              autoFocus
              placeholder="Pyet për një pjesë…"
              value={input}
              maxLength={150}
              onChange={(e) => set(e.target.value)}
            />
            <button aria-label="Dërgo" type="submit">
              <Send size={20} />
            </button>
          </form>
        </section>
      )}
      {!open && (
        <button
          className="bubble"
          aria-label="Hap asistentin"
          onClick={() => toggle(true)}
        >
          <MessageCircle size={25} />
        </button>
      )}
    </div>
  );
}
