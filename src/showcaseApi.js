// Used only by the standalone Netlify showcase. No form data is posted.
let cached;
const receiptsKey = "vz.preview.orders.v1";
const receipts = () => {
  try {
    return JSON.parse(sessionStorage.getItem(receiptsKey) || "[]");
  } catch {
    return [];
  }
};

async function catalogue() {
  if (!cached) {
    const result = await fetch("/vorza-demo.json", { cache: "no-cache" });
    if (!result.ok) throw new Error("Katalogu nuk u ngarkua. Rifresko faqen.");
    cached = await result.json();
  }
  return cached;
}

export async function previewRequest(endpoint, data) {
  switch (endpoint) {
    case "store":
      return { ...(await catalogue()), cart: {}, user: null };
    case "orders":
      return receipts();
    case "contact":
      return { simulated: true };
    case "track": {
      const code = data.code.trim().toUpperCase();
      const receipt = receipts().find((r) => r.code === code);
      if (!receipt) throw new Error("Përdor një kod prove nga kjo skedë.");
      return receipt;
    }
    case "checkout": {
      const { products, settings } = await catalogue();
      const lines = data.items.map(({ id, qty, price }) => {
        const p = products.find((item) => item.id === id);
        if (
          !p ||
          p.price !== price ||
          !Number.isInteger(qty) ||
          qty < 1 ||
          qty > p.stock
        )
          throw new Error("Kontrollo sasinë dhe çmimin në shportë.");
        return {
          id,
          qty,
          price,
          name: p.name,
          brand: p.brand,
          sku: p.sku,
          image: p.image,
        };
      });
      const subtotal = lines.reduce((sum, l) => sum + l.price * l.qty, 0);
      const shipping =
        data.delivery === "pickup"
          ? 0
          : data.delivery === "express"
            ? settings.express
            : settings.threshold > 0 && subtotal >= settings.threshold
              ? 0
              : settings.standard;
      if (!lines.length || data.total !== subtotal + shipping || !data.accepted)
        throw new Error("Kontrollo totalin dhe kushtet e provës.");
      const created = Math.floor(Date.now() / 1000);
      const code = "VZ-DEMO-" + data.attempt.slice(0, 10).toUpperCase();
      // Only the order lines, example prices and status are retained in this tab.
      const order = {
        code,
        created,
        lines,
        subtotal,
        shipping,
        total: subtotal + shipping,
        delivery: data.delivery,
        payment: data.payment,
        paid: false,
        status: "new",
        events: [{ created, event: "new" }],
      };
      const orders = [
        order,
        ...receipts().filter((o) => o.code !== code),
      ].slice(0, 25);
      try {
        sessionStorage.setItem(receiptsKey, JSON.stringify(orders));
      } catch {
        throw new Error("Lejo ruajtjen në shfletues për të provuar arkën.");
      }
      return order;
    }
    default:
      throw new Error("Ky funksion është i mbyllur në versionin demonstrues.");
  }
}
