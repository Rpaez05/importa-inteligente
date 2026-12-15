// Función serverless: las claves viven solo en variables de entorno de Vercel.
// BESTBUY_API_KEY (activa hoy) · ML_CLIENT_ID/ML_CLIENT_SECRET y EBAY_CLIENT_ID/EBAY_CLIENT_SECRET (listos para conectar)
const ML_SITES = { MX: "MLM", CO: "MCO", AR: "MLA", PE: "MPE", CL: "MLC", EC: "MEC", UY: "MLU", BR: "MLB" };
const ML_DOMAINS = { MLM: "mercadolibre.com.mx", MCO: "mercadolibre.com.co", MLA: "mercadolibre.com.ar", MPE: "mercadolibre.com.pe", MLC: "mercadolibre.cl", MEC: "mercadolibre.com.ec", MLU: "mercadolibre.com.uy", MLB: "mercadolivre.com.br" };

function stats(items) {
  const prices = items.map((i) => i.price).filter((p) => p > 0).sort((a, b) => a - b);
  if (!prices.length) return { count: 0, avg: 0, min: 0, max: 0, median: 0 };
  const sum = prices.reduce((a, b) => a + b, 0);
  return { count: prices.length, avg: sum / prices.length, min: prices[0], max: prices[prices.length - 1], median: prices[Math.floor(prices.length / 2)] };
}

async function bestBuy(q) {
  const key = process.env.BESTBUY_API_KEY;
  if (!key) return { status: 501, body: { error: "Best Buy aún no está conectado: falta la clave en el servidor." } };
  const terms = q.trim().split(/\s+/).slice(0, 4).map((t) => "search=" + encodeURIComponent(t)).join("&");
  const url = "https://api.bestbuy.com/v1/products(" + terms + ")?apiKey=" + encodeURIComponent(key) + "&format=json&pageSize=20&sort=salePrice.asc&show=name,salePrice,regularPrice,url,sku,manufacturer,customerReviewAverage,customerReviewCount";
  const r = await fetch(url);
  if (!r.ok) return { status: 502, body: { error: "Best Buy respondió " + r.status + ". Inténtalo de nuevo en unos minutos." } };
  const data = await r.json();
  const items = (data.products || []).map((p) => ({ title: p.name, price: p.salePrice, regularPrice: p.regularPrice, currency: "USD", url: p.url, brand: p.manufacturer || "", rating: p.customerReviewAverage || null, reviews: p.customerReviewCount || 0 }));
  return { status: 200, body: { real: true, source: "Best Buy (electrónica, EE. UU.)", currency: "USD", total: data.total || items.length, items, stats: stats(items) } };
}

async function mercadoLibre(q, country) {
  const id = process.env.ML_CLIENT_ID, secret = process.env.ML_CLIENT_SECRET;
  if (!id || !secret) return { status: 501, body: { error: "Mercado Libre aún no está conectado: falta registrar la app con la cuenta de Rubén." } };
  const site = ML_SITES[country];
  const tokenRes = await fetch("https://api.mercadolibre.com/oauth/token", { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded", Accept: "application/json" }, body: new URLSearchParams({ grant_type: "client_credentials", client_id: id, client_secret: secret }) });
  if (!tokenRes.ok) return { status: 502, body: { error: "Mercado Libre no aceptó las credenciales (" + tokenRes.status + ")." } };
  const { access_token } = await tokenRes.json();
  const r = await fetch("https://api.mercadolibre.com/products/search?status=active&site_id=" + site + "&q=" + encodeURIComponent(q), { headers: { Authorization: "Bearer " + access_token } });
  if (!r.ok) return { status: 502, body: { error: "Mercado Libre respondió " + r.status + "." } };
  const data = await r.json();
  const items = (data.results || []).filter((p) => p.buy_box_winner && p.buy_box_winner.price).map((p) => ({ title: p.name, price: p.buy_box_winner.price, currency: p.buy_box_winner.currency_id, url: "https://www." + ML_DOMAINS[site] + "/p/" + p.id, brand: "", rating: null, reviews: 0 }));
  return { status: 200, body: { real: true, source: "Mercado Libre (catálogo, oferta ganadora)", currency: items[0] ? items[0].currency : "", total: (data.paging && data.paging.total) || items.length, items, stats: stats(items) } };
}

async function ebay(q, country) {
  const id = process.env.EBAY_CLIENT_ID, secret = process.env.EBAY_CLIENT_SECRET;
  if (!id || !secret) return { status: 501, body: { error: "eBay aún no está conectado: falta la cuenta de desarrollador." } };
  const basic = Buffer.from(id + ":" + secret).toString("base64");
  const tokenRes = await fetch("https://api.ebay.com/identity/v1/oauth2/token", { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded", Authorization: "Basic " + basic }, body: new URLSearchParams({ grant_type: "client_credentials", scope: "https://api.ebay.com/oauth/api_scope" }) });
  if (!tokenRes.ok) return { status: 502, body: { error: "eBay no aceptó las credenciales (" + tokenRes.status + ")." } };
  const { access_token } = await tokenRes.json();
  const marketplace = country === "ES" ? "EBAY_ES" : "EBAY_US";
  const r = await fetch("https://api.ebay.com/buy/browse/v1/item_summary/search?q=" + encodeURIComponent(q) + "&limit=20", { headers: { Authorization: "Bearer " + access_token, "X-EBAY-C-MARKETPLACE-ID": marketplace } });
  if (!r.ok) return { status: 502, body: { error: "eBay respondió " + r.status + "." } };
  const data = await r.json();
  const items = (data.itemSummaries || []).map((i) => ({ title: i.title, price: i.price ? parseFloat(i.price.value) : 0, currency: i.price ? i.price.currency : "USD", url: i.itemWebUrl, brand: "", rating: null, reviews: 0 }));
  return { status: 200, body: { real: true, source: "eBay (" + marketplace + ")", currency: items[0] ? items[0].currency : "USD", total: data.total || items.length, items, stats: stats(items) } };
}

export default async function handler(req, res) {
  const q = (req.query.q || "").toString().trim();
  const country = (req.query.country || "US").toString().toUpperCase();
  if (!q) return res.status(400).json({ error: "Escribe un producto para buscar." });
  try {
    let out;
    if (country === "VE") out = { status: 422, body: { error: "Venezuela: sin fuente real gratuita verificada por ahora." } };
    else if (country === "US") out = await bestBuy(q);
    else if (country === "ES") out = await ebay(q, country);
    else if (ML_SITES[country]) out = await mercadoLibre(q, country);
    else out = { status: 422, body: { error: "País sin fuente real conectada." } };
    res.setHeader("Cache-Control", "s-maxage=1800, stale-while-revalidate=3600");
    return res.status(out.status).json(out.body);
  } catch (e) {
    return res.status(500).json({ error: "Error al consultar la fuente de precios. Inténtalo de nuevo." });
  }
}
