import { useState } from "react";

const C = { teal: "#00C9A7", amber: "#F5A623", ghost: "#F0F4F8", muted: "#8CA3B8", card: "#162233", border: "#1E3A52" };
const S = {
  card: { background: C.card, border: `1px solid ${C.border}`, borderRadius: 16, padding: 20, marginBottom: 16 },
  label: { display: "block", fontSize: 13, color: C.muted, marginBottom: 6, fontWeight: 600 },
  input: { width: "100%", boxSizing: "border-box", background: "#0D1B2A", border: `1px solid ${C.border}`, borderRadius: 10, color: C.ghost, padding: "12px 14px", fontSize: 16, outline: "none" },
  btn: { background: C.teal, color: "#04241D", border: "none", borderRadius: 10, padding: "12px 20px", fontWeight: 700, fontSize: 15, cursor: "pointer" },
  btn2: { background: "transparent", color: C.teal, border: `1px solid ${C.teal}`, borderRadius: 10, padding: "11px 18px", fontWeight: 700, fontSize: 15, cursor: "pointer" },
  grid: { display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(220px,1fr))", gap: 14 },
  banner: { background: "rgba(245,166,35,.12)", border: `1px solid ${C.amber}`, color: "#FFD88A", borderRadius: 12, padding: "12px 16px", fontSize: 14, lineHeight: 1.5, marginBottom: 16 },
  ok: { background: "rgba(0,201,167,.12)", border: `1px solid ${C.teal}`, color: "#8FF0DC", borderRadius: 12, padding: "12px 16px", fontSize: 14, lineHeight: 1.5, marginBottom: 16 },
};
const COUNTRIES = [
  { code: "US", label: "Estados Unidos", status: "real", note: "Precios reales de Best Buy (electrónica, EE. UU.). eBay queda pendiente: la cuenta anterior fue cerrada." },
  { code: "MX", label: "México", status: "pending", note: "Mercado Libre México: pendiente de conectar la app con la cuenta de Rubén. Aún no hay precios reales aquí." },
  { code: "CO", label: "Colombia", status: "pending", note: "Mercado Libre Colombia: pendiente de conectar la app con la cuenta de Rubén." },
  { code: "AR", label: "Argentina", status: "pending", note: "Mercado Libre Argentina: pendiente de conectar la app con la cuenta de Rubén." },
  { code: "PE", label: "Perú", status: "pending", note: "Mercado Libre Perú: pendiente de conectar la app con la cuenta de Rubén." },
  { code: "CL", label: "Chile", status: "pending", note: "Mercado Libre Chile: pendiente de conectar la app con la cuenta de Rubén." },
  { code: "EC", label: "Ecuador", status: "pending", note: "Mercado Libre Ecuador: pendiente de conectar la app con la cuenta de Rubén." },
  { code: "UY", label: "Uruguay", status: "pending", note: "Mercado Libre Uruguay: pendiente de conectar la app con la cuenta de Rubén." },
  { code: "BR", label: "Brasil", status: "pending", note: "Mercado Livre Brasil: pendiente de conectar la app con la cuenta de Rubén." },
  { code: "ES", label: "España", status: "pending", note: "eBay España: pendiente de una cuenta de desarrollador nueva." },
  { code: "VE", label: "Venezuela", status: "none", note: "Venezuela: sin fuente real gratuita verificada por ahora. No mostramos precios inventados." },
];
const fmt = (n, cur) => (cur ? cur + " " : "$") + Number(n || 0).toFixed(2);

export default function MarketModule({ onSave }) {
  const [product, setProduct] = useState("");
  const [country, setCountry] = useState("US");
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState("");
  const selected = COUNTRIES.find((c) => c.code === country);
  const analyze = async () => {
    if (!product.trim()) { setMsg("Escribe primero el producto que quieres buscar."); return; }
    setLoading(true); setMsg(""); setResult(null);
    try {
      const r = await fetch("/api/mercado?q=" + encodeURIComponent(product.trim()) + "&country=" + country);
      const data = await r.json();
      if (!r.ok) setMsg(data.error || "No se pudo consultar la fuente de precios.");
      else if (!data.items || data.items.length === 0) setMsg("La fuente real no devolvió productos para esa búsqueda. Prueba con palabras más generales o en inglés para Best Buy (ej.: wireless headphones).");
      else setResult(data);
    } catch (e) { setMsg("No se pudo conectar con la fuente de precios. Inténtalo de nuevo."); }
    setLoading(false);
  };
  return (
    <div>
      <h2 style={{ margin: "0 0 6px", fontSize: 26 }}>📊 Análisis de Mercado</h2>
      <p style={{ color: C.muted, margin: "0 0 18px", lineHeight: 1.5 }}>Precios reales donde ya hay fuente conectada. Donde no la hay, te lo decimos claro: nada de números inventados.</p>
      <div style={selected.status === "real" ? S.ok : S.banner}>{selected.status === "real" ? "✅ " : selected.status === "none" ? "⛔ " : "⏳ "}{selected.note}</div>
      {msg && <div style={S.banner}>{msg}</div>}
      <div style={S.card}>
        <div style={S.grid}>
          <div><label style={S.label}>Producto (para Best Buy, mejor en inglés)</label><input style={S.input} value={product} onChange={(e) => setProduct(e.target.value)} placeholder="Ej.: wireless headphones" onKeyDown={(e) => { if (e.key === "Enter") analyze(); }} /></div>
          <div><label style={S.label}>País de venta</label><select style={S.input} value={country} onChange={(e) => { setCountry(e.target.value); setResult(null); setMsg(""); }}>{COUNTRIES.map((c) => <option key={c.code} value={c.code}>{c.label}{c.status === "real" ? " — precios reales" : c.status === "none" ? " — sin fuente real" : " — pendiente"}</option>)}</select></div>
        </div>
        <button style={{ ...S.btn, marginTop: 16 }} onClick={analyze} disabled={loading}>{loading ? "Buscando precios reales…" : "Buscar precios"}</button>
      </div>
      {result && (
        <div style={S.card}>
          <div style={S.ok}>✅ Precios reales de {result.source} · {result.total} resultados en la tienda · mostrando {result.items.length}</div>
          <div style={S.grid}>
            {[['Precio promedio', fmt(result.stats.avg, result.currency)], ['Precio mediano', fmt(result.stats.median, result.currency)], ['Más barato', fmt(result.stats.min, result.currency)], ['Más caro (de los mostrados)', fmt(result.stats.max, result.currency)]].map(([k, val]) => (
              <div key={k} style={{ background: "#0D1B2A", borderRadius: 12, padding: 14 }}><div style={{ color: C.muted, fontSize: 13 }}>{k}</div><div style={{ fontSize: 22, fontWeight: 800, marginTop: 4 }}>{val}</div></div>
            ))}
          </div>
          <div style={{ marginTop: 16 }}>
            {result.items.slice(0, 10).map((i, idx) => (
              <div key={idx} style={{ display: "flex", justifyContent: "space-between", gap: 12, padding: "10px 0", borderTop: `1px solid ${C.border}`, flexWrap: "wrap" }}>
                <a href={i.url} target="_blank" rel="noreferrer" style={{ color: C.ghost, textDecoration: "none", flex: "1 1 320px" }}>{i.title}{i.rating ? <span style={{ color: C.muted }}> · ⭐ {i.rating} ({i.reviews})</span> : null}</a>
                <strong style={{ color: C.teal }}>{fmt(i.price, i.currency)}{i.regularPrice && i.regularPrice > i.price ? <span style={{ color: C.muted, fontWeight: 400 }}> antes {fmt(i.regularPrice, i.currency)}</span> : null}</strong>
              </div>
            ))}
          </div>
          <button style={{ ...S.btn2, marginTop: 18 }} onClick={async () => setMsg(await onSave("productos_analizados", product + " (" + selected.label + " · " + result.source + ")", { product, country, result }))}>💾 Guardar este análisis en mi cuenta</button>
        </div>
      )}
    </div>
  );
}
