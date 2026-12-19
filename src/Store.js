import React, {
  useState,
  useEffect,
  useCallback,
  lazy,
  Suspense,
  useRef,
} from "react";
import { Button, Badge, Drawer, Modal, Input, Form } from "antd";
import {
  Heart,
  ShoppingBag,
  UserRound,
  Share2,
  Menu,
  Search,
  CarFront,
  ChevronDown,
  ArrowUp,
  Truck,
  ArrowUpRight,
  Package,
  ChevronRight,
  LogOut,
  Settings2,
} from "lucide-react";
import toast, { Toaster } from "react-hot-toast";
import {
  Shop,
  money,
  request,
  useLocal,
  logo,
  Link,
  PageLoader,
  Page,
  Nothing,
  catalogLink,
} from "./common";
import {
  Home,
  Catalog,
  Categories,
  Brands,
  Product,
  ProductGrid,
  SearchField,
} from "./Catalog";
import { Cart, Checkout, Orders, Track, Result } from "./Checkout";
import { Journal, stories, CompareBar, Suggestions } from "./Editorial";
import { Chat, Info, Contact } from "./Support";
import { ExploreCar } from "./Drive";
import Garage from "./garage";
const Admin = () => null;
const Rotor = lazy(() => import("./Rotor"));
const routes = {
  "/": "Fillimi",
  "/eksploro": "Eksploro GT",
  "/katalogu": "Katalogu",
  "/kategorite": "Kategoritë",
  "/markat": "Markat",
  "/udhezues": "Udhëzues",
  "/kontakt": "Kontakti",
  "/transporti": "Transporti",
  "/pagesat": "Pagesat",
  "/kthimet": "Kthimet",
  "/privatesia": "Privatësia",
  "/kushtet": "Kushtet",
  "/ndihme": "Ndihmë",
  "/rreth": "Rreth Vorza",
  "/shporta": "Shporta",
  "/arka": "Përfundo porosinë",
  "/porosite": "Porositë e mia",
  "/gjurmo": "Gjurmo porosinë",
  "/preferuar": "Të preferuarat",
  "/admin": "Administrimi",
};
const navigation = [
  "/",
  "/katalogu",
  "/kategorite",
  "/markat",
  "/eksploro",
  "/udhezues",
];
function Login({ admin, onAuth, busy }) {
  const [signup, set] = useState(false);
  return (
    <div className="stack">
      <h3>
        {admin
          ? "Hyrja e administratorit"
          : signup
            ? "Krijo llogari"
            : "Hyr në Vorza"}
      </h3>
      <Form layout="vertical" onFinish={(data) => onAuth(data, signup)}>
        <Form.Item
          name="username"
          label="Përdoruesi"
          rules={[
            {
              required: true,
              pattern: /^[a-zA-Z0-9._-]{3,40}$/,
              message: "Përdor 3–40 shenja latine, numra ose . _ -",
            },
          ]}
        >
          <Input autoComplete="username" />
        </Form.Item>
        <Form.Item
          name="password"
          label="Fjalëkalimi"
          rules={[
            {
              required: true,
              min: signup ? 12 : 1,
              message: signup
                ? "Shkruaj të paktën 12 shenja"
                : "Shkruaj fjalëkalimin",
            },
          ]}
        >
          <Input.Password
            autoComplete={signup ? "new-password" : "current-password"}
          />
        </Form.Item>
        {signup && (
          <Form.Item
            name="confirm"
            label="Përsërit fjalëkalimin"
            rules={[{ required: true, message: "Përsërit fjalëkalimin" }]}
          >
            <Input.Password autoComplete="new-password" />
          </Form.Item>
        )}
        <Button type="primary" loading={busy} block htmlType="submit">
          {signup ? "Regjistrohu" : "Hyr"}
        </Button>
      </Form>
      {!admin && (
        <button onClick={() => set(!signup)}>
          {signup ? "Kam llogari" : "Krijo llogari"}
        </button>
      )}
    </div>
  );
}
function Password({ done }) {
  const [busy, set] = useState(false);
  return (
    <Form
      layout="vertical"
      onFinish={async (values) => {
        set(true);
        try {
          await request("password", values);
          toast.success("Fjalëkalimi u ndryshua");
          done();
        } catch (e) {
          toast.error(e.message);
        } finally {
          set(false);
        }
      }}
    >
      {["old", "password", "confirm"].map((name, i) => (
        <Form.Item
          name={name}
          key={name}
          label={["Fjalëkalimi aktual", "Fjalëkalimi i ri", "Përsërite"][i]}
          rules={[
            {
              required: true,
              min: i ? 12 : 1,
              message: i ? "Të paktën 12 shenja" : "Shkruaj fjalëkalimin",
            },
          ]}
        >
          <Input.Password
            autoComplete={i ? "new-password" : "current-password"}
          />
        </Form.Item>
      ))}
      <Button block type="primary" loading={busy} htmlType="submit">
        Ruaj ndryshimet
      </Button>
    </Form>
  );
}
export default function Store() {
  const [url, setUrl] = useState(
    window.location.pathname + window.location.search,
  );
  const path = url.split("?")[0].replace(/\/$/, "") || "/";
  const [panel, setPanel] = useState(""),
    [viewer, show] = useState(false),
    [busy, setBusy] = useState(false);
  const [data, setData] = useState(null),
    [error, fail] = useState(""),
    [loading, setLoading] = useState(true);
  const [favorites, setFavorites] = useLocal("vz.likes", []),
    [car, setCar] = useLocal("vz.car", []),
    [pauseRequested, pause] = useLocal("vz.pause", false);
  const [systemPause, setSystemPause] = useState(
    () => matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  useEffect(() => {
    const media = matchMedia("(prefers-reduced-motion: reduce)");
    const changed = () => setSystemPause(media.matches);
    media.addEventListener("change", changed);
    return () => media.removeEventListener("change", changed);
  }, []);
  const paused = systemPause || pauseRequested;
  function changePause(value) {
    if (!value) setSystemPause(false);
    pause(value);
  }
  const [guest, setGuest] = useLocal("vz.cart", {}),
    [cart, setCart] = useState({});

  const [compare, setCompare] = useLocal("vz.compare", []);
  const lock = useRef(false);
  const refresh = useCallback(async () => {
    const next = await request("store");
    setData(next);
    setCart(next.cart);
    return next;
  }, []);
  useEffect(() => {
    const begin = Date.now();
    refresh()
      .catch((e) => fail(e.message))
      .finally(() =>
        setTimeout(
          () => setLoading(false),
          Math.max(0, 800 - Date.now() + begin),
        ),
      );
    const pop = () => {
      setPanel("");
      show(false);
      setUrl(window.location.pathname + window.location.search);
    };
    window.addEventListener("popstate", pop);
    return () => window.removeEventListener("popstate", pop);
  }, [refresh]);
  const go = useCallback((to, replace = false) => {
    if (to !== window.location.pathname + window.location.search)
      window.history[replace ? "replaceState" : "pushState"]({}, "", to);
    setUrl(window.location.pathname + window.location.search);
    setPanel("");
    show(false);
    window.scrollTo(0, 0);
  }, []);
  const products = data?.products || [],
    user = data?.user,
    cfg = data?.settings;
  const product = products.find((p) => path === "/produkti/" + p.id);
  useEffect(() => {
    document.title =
      (routes[path] || product?.name || "Pjesë auto") + " • VORZA";
  }, [path, product]);
  const reading = stories.find((x) => path === "/udhezues/" + x.slug);
  useEffect(() => {
    if (reading) document.title = reading.title + " • VORZA";
  }, [reading]);
  if (loading)
    return (
      <div className="loader">
        {logo}
        <i />
      </div>
    );
  if (!data)
    return (
      <div className="wait">
        {error || "Dyqani nuk u hap."}
        <Button onClick={() => window.location.reload()}>Provo sërish</Button>
      </div>
    );
  const vehicle = car.join(" ").trim();
  const bag = user ? cart : guest;
  const lines = Object.entries(bag).map(([id, qty]) => ({
    ...(products.find((p) => p.id === Number(id)) || {
      id: Number(id),
      name: "Produkt i tërhequr",
      stock: 0,
      price: 0,
      image: "0",
      removed: true,
    }),
    qty,
  }));
  const subtotal = lines.reduce((s, p) => s + p.price * p.qty, 0),
    count = lines.reduce((s, p) => s + p.qty, 0);
  const categories = Array.from(new Set(products.map((p) => p.category)));
  const brands = [...new Set(products.map((p) => p.brand))].sort();
  async function run(fn) {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    try {
      await fn();
    } catch (e) {
      toast.error(e.message);
      if (e.status === 401 && user) {
        await refresh();
        setPanel("Llogaria");
      }
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  function change(id, qty, open = false) {
    const p = products.find((item) => item.id === id);
    if (qty && (!p || qty > Math.min(p.stock, 99)))
      return toast.error("Sasia e kërkuar nuk është në stok.");
    const next = { ...bag };
    if (qty > 0) next[id] = qty;
    else delete next[id];
    if (Object.keys(next).length > 80)
      return toast.error("Maksimumi 80 artikuj të ndryshëm.");
    run(async () => {
      if (user) {
        await request("cart", { lines: next });
        setCart(next);
      } else setGuest(next);
      if (open) {
        setPanel("Shporta");
        toast.success("U shtua në shportë");
      }
    });
  }
  function add(p, qty = 1) {
    change(p.id, (bag[p.id] || 0) + qty, true);
  }
  function like(id) {
    setFavorites((list) =>
      list.includes(id) ? list.filter((v) => v !== id) : [...list, id],
    );
  }
  function auth(values, signup) {
    run(async () => {
      await request(signup ? "signup" : "login", values);
      const next = await refresh();
      if (Object.keys(guest).length && !next.user.admin) {
        const merged = { ...next.cart };
        for (const [key, qty] of Object.entries(guest))
          merged[key] = Math.min(99, (merged[key] || 0) + qty);
        await request("cart", { lines: merged });
        setCart(merged);
        setGuest({});
      }
      setPanel("");
      toast.success("Mirë se erdhe, " + next.user.username);
    });
  }
  function logout() {
    run(async () => {
      await request("logout", {});
      await refresh();
      go("/");
    });
  }
  const links = navigation.map((to) => (
    <Link key={to} to={to} className={path === to ? "active" : ""}>
      {routes[to]}
    </Link>
  ));
  const garage = (
    <button className="garage" onClick={() => setPanel("Garazhi")}>
      <CarFront size={20} />
      <span>{vehicle || "Garazhi im"}</span>
      <ChevronDown size={14} />
    </button>
  );
  const icon = (label, Icon, num, action) => (
    <button
      className="icon"
      title={label}
      aria-label={label}
      onClick={action || (() => setPanel(label))}
    >
      <Badge count={num} color="#900026" size="small">
        <Icon size={22} strokeWidth={1.75} />
      </Badge>
    </button>
  );
  const share = async () => {
    const url = new URL(window.location.href);
    if (
      ["/arka", "/porosite", "/shporta", "/gjurmo", "/admin"].includes(path) ||
      path.startsWith("/porosia/")
    ) {
      url.pathname = "/";
      url.search = "";
      url.hash = "";
    }
    try {
      if (navigator.share)
        await navigator.share({ title: document.title, url: url.href });
      else {
        await navigator.clipboard.writeText(url.href);
        toast.success("Lidhja u kopjua");
      }
    } catch (e) {
      if (e.name !== "AbortError")
        window.prompt("Kopjo lidhjen e VORZA-s", url.href);
    }
  };
  const shareLink = (
    <button onClick={share}>
      <Share2 size={16} /> Ndaje VORZA-n
    </button>
  );
  const login = cfg.preview ? (
    <div className="stack">
      <h3>Vizitor · VORZA</h3>
      <p>
        Shfleto katalogun dhe provo arkën pa hapur llogari. Porositë e provës
        ruhen vetëm në këtë skedë.
      </p>
      {garage}
      <Link to="/porosite">
        <Package size={18} /> Porositë e provës
      </Link>
      <Link to="/preferuar">
        <Heart size={18} /> Të preferuarat
      </Link>
      {shareLink}
    </div>
  ) : (
    <Login admin={path === "/admin"} onAuth={auth} busy={busy} />
  );
  const rendered = () => {
    switch (path) {
      case "/":
        return <Home />;
      case "/eksploro":
        return <ExploreCar />;
      case "/katalogu":
        return <Catalog key={url} url={url} />;
      case "/kategorite":
        return (
          <Page title="Të gjitha kategoritë">
            <Categories full />
          </Page>
        );
      case "/markat":
        return (
          <Page title="Markat">
            <Brands />
          </Page>
        );
      case "/preferuar":
        return (
          <Page title="Të preferuarat">
            <ProductGrid
              list={products.filter((p) => favorites.includes(p.id))}
            />
            <Suggestions />
          </Page>
        );
      case "/shporta":
        return (
          <Page title="Shporta">
            <Cart full />
            <Suggestions />
          </Page>
        );
      case "/arka":
        return <Checkout />;
      case "/porosite":
        return (
          <Page title={cfg.preview ? "Porositë e provës" : "Porositë e mia"}>
            {user || cfg.preview ? <Orders /> : login}
          </Page>
        );
      case "/gjurmo":
        return (
          <Page title="Gjurmo porosinë">
            <Track />
          </Page>
        );
      case "/kontakt":
        return <Contact />;
      case "/udhezues":
        return <Journal />;
      case "/admin":
        if (cfg.preview)
          return (
            <Page title="VORZA Demo">
              <div className="sheet stack">
                <h3>Administrimi është privat.</h3>
                <Link to="/eksploro">
                  Eksploro GT <ArrowUpRight size={16} />
                </Link>
                <Link to="/katalogu">Hap katalogun</Link>
              </div>
            </Page>
          );
        return user?.admin ? (
          <Admin />
        ) : (
          <Page title="Administrimi">
            <div className="sheet loginCard">
              {user ? (
                <>
                  <p>Kjo llogari nuk ka qasje në administrim.</p>
                  <Button onClick={logout}>Dil nga llogaria</Button>
                </>
              ) : (
                login
              )}
            </div>
          </Page>
        );
      default:
        if (reading) return <Journal slug={reading.slug} />;
        if (product) return <Product key={product.id} p={product} />;
        if (path.startsWith("/porosia/"))
          return <Result code={path.split("/")[2]} />;
        if (routes[path]) return <Info path={path} title={routes[path]} />;
        return (
          <Page title="Faqja nuk u gjet">
            <Nothing text="Kjo lidhje nuk është më aktive." />
          </Page>
        );
    }
  };
  const context = {
    go,
    path,
    products,
    cfg,
    user,
    busy,
    favorites,
    compare,
    toggleCompare: (id) => {
      const visible = compare.filter((key) =>
        products.some((p) => p.id === key),
      );
      if (visible.includes(id)) setCompare(visible.filter((key) => key !== id));
      else if (visible.length >= 3)
        toast.error("Mund të krahasosh deri në 3 artikuj.");
      else setCompare([...visible, id]);
    },
    like,
    categories,
    brands,
    vehicle,
    garage,
    setPanel,
    show,
    paused,
    pause: changePause,
    lines,
    subtotal,
    count,
    change,
    add,
    refresh,
    logout,
    clear: () => (user ? setCart({}) : setGuest({})),
  };
  return (
    <Shop.Provider value={context}>
      <div
        className={
          (paused ? "paused " : "") +
          "shell " +
          (path === "/" ? "landing" : path.slice(1).split("/")[0])
        }
      >
        <Toaster position="bottom-center" toastOptions={{ duration: 2300 }} />
        <div className="ribbon wrap">
          <span>
            <Truck size={15} />
            {cfg.threshold > 0
              ? "Transport standard falas nga " + money(cfg.threshold)
              : "Dërgesa në " + cfg.country}
          </span>
          {!cfg.live && <b>MODALITET PROVË</b>}
          <div>
            <Link to="/gjurmo">Gjurmo porosinë</Link>
            <Link to="/kontakt">Kontakt</Link>
          </div>
        </div>
        <header>
          <div className="wrap bar">
            <Link to="/" aria-label="Vorza">
              {logo}
            </Link>
            {!cfg.live && <span className="testFlag">Demo</span>}
            <nav>{links}</nav>
            <div className="actions">
              {garage}
              {icon("Kërkim", Search)}
              {icon("Të preferuarat", Heart, favorites.length, () =>
                go("/preferuar"),
              )}
              {cfg.preview
                ? icon("Ndaje VORZA-n", Share2, 0, share)
                : icon("Llogaria", UserRound)}
              {icon("Shporta", ShoppingBag, count)}
              {icon("Menu", Menu)}
            </div>
          </div>
        </header>
        {!cfg.open && (
          <div className="notice">Dyqani nuk pranon porosi për momentin.</div>
        )}
        <Suspense fallback={<PageLoader />}>{rendered()}</Suspense>
        <CompareBar />
        <footer>
          <div className="wrap footerGrid">
            <div>
              <Link to="/">{logo}</Link>
              <p>{cfg.business || "Pjesë dhe aksesorë për vetura"}</p>
              <p>{cfg.address}</p>
              <p>{cfg.phone}</p>
              <p>{cfg.email}</p>
            </div>
            {Object.entries({
              Dyqani: [
                "/katalogu",
                "/kategorite",
                "/eksploro",
                "/markat",
                "/preferuar",
                "/udhezues",
              ],
              Shërbimi: [
                "/porosite",
                "/gjurmo",
                "/transporti",
                "/pagesat",
                "/kthimet",
              ],
              Vorza: [
                "/rreth",
                "/ndihme",
                "/kontakt",
                "/privatesia",
                "/kushtet",
              ],
            }).map(([name, list]) => (
              <div key={name}>
                <strong>{name}</strong>
                {list.map((to) => (
                  <Link to={to} key={to}>
                    {routes[to]}
                  </Link>
                ))}
              </div>
            ))}
          </div>
          <div className="wrap copyright">
            <span>
              © {new Date().getFullYear()} Vorza · {cfg.country}
            </span>
            {cfg.preview ? (
              shareLink
            ) : (
              <Link to="/admin">
                Administrimi <ArrowUpRight size={14} />
              </Link>
            )}
            <button
              aria-label="Kthehu lart"
              onClick={() =>
                window.scrollTo({
                  top: 0,
                  behavior: paused ? "instant" : "smooth",
                })
              }
            >
              <ArrowUp />
            </button>
          </div>
        </footer>
        {!["/admin", "/arka"].includes(path) && <Chat />}
        <Drawer
          width={460}
          title={panel}
          open={!!panel}
          onClose={() => setPanel("")}
          destroyOnClose
        >
          {panel === "Shporta" ? (
            <Cart />
          ) : (
            <div className="stack">
              {panel === "Menu" && (
                <div className="mobileMenu">
                  {links}
                  <Link to="/preferuar">
                    Të preferuarat ({favorites.length})
                  </Link>
                  <button onClick={() => setPanel("Llogaria")}>
                    {cfg.preview ? "Profili i vizitorit" : "Llogaria"}{" "}
                    <ChevronRight size={16} />
                  </button>
                  <Link to="/gjurmo">Gjurmo porosinë</Link>
                  <Link to="/kontakt">Kontakt</Link>
                  {cfg.preview && shareLink}
                  {garage}
                </div>
              )}
              {panel === "Garazhi" && (
                <Garage
                  vehicle={car}
                  save={(v) => {
                    setCar(v);
                    setPanel("");
                    toast.success(v.length ? "Vetura u ruajt" : "Vetura u hoq");
                  }}
                />
              )}
              {panel === "Kërkim" && (
                <>
                  <SearchField drawer />
                  <strong>Kërkime të shpejta</strong>
                  {categories.slice(0, 6).map((c) => (
                    <Link key={c} to={catalogLink({ kategori: c })}>
                      {c}
                    </Link>
                  ))}
                </>
              )}
              {panel === "Llogaria" &&
                (user ? (
                  <>
                    <h3>{user.username}</h3>
                    {garage}
                    {user.admin === 1 && (
                      <Link to="/admin">
                        <Settings2 size={18} /> Paneli i administrimit
                      </Link>
                    )}
                    <Link to="/porosite">
                      <Package size={18} /> Porositë e mia
                    </Link>
                    <Link to="/preferuar">
                      <Heart size={18} /> Të preferuarat
                    </Link>
                    <Button onClick={() => setPanel("Fjalëkalimi")}>
                      Ndrysho fjalëkalimin
                    </Button>
                    <Button onClick={logout}>
                      <LogOut size={16} />
                      Dil nga llogaria
                    </Button>
                  </>
                ) : (
                  login
                ))}
              {panel === "Fjalëkalimi" && (
                <Password done={() => setPanel("Llogaria")} />
              )}
            </div>
          )}
        </Drawer>
        <Modal
          width={960}
          open={viewer}
          className="viewer"
          footer={null}
          destroyOnClose
          onCancel={() => show(false)}
        >
          <Suspense fallback={<PageLoader />}>
            <Rotor paused={paused} />
          </Suspense>
        </Modal>
      </div>
    </Shop.Provider>
  );
}

