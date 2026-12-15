import { useState, useEffect, useRef } from "react";

// ─── DESIGN TOKENS ────────────────────────────────────────────────────────────
// Palette: Deep navy (#0D1B2A), Electric teal (#00C9A7), Warm amber (#F5A623),
//          Slate (#1E2F45), Ghost white (#F0F4F8), Muted (#6B7A8D)
// Type: Display = "Syne" (bold, tight), Body = "Inter", Data = monospace
// Signature: Animated "profitability pulse" — the margin gauge fills in real-time
//            as you type, giving instant visual feedback like a heartbeat monitor
// ──────────────────────────────────────────────────────────────────────────────

const COLORS = {
  navy: "#0D1B2A",
  teal: "#00C9A7",
  tealDark: "#00A589",
  amber: "#F5A623",
  slate: "#1E2F45",
  ghost: "#F0F4F8",
  muted: "#6B7A8D",
  red: "#FF5C5C",
  green: "#00C9A7",
  cardBg: "#162233",
  border: "#1E3A52",
};

const TABS = [
  { id: "market", label: "📊 Mercado", short: "Mercado" },
  { id: "calc", label: "🧮 Rentabilidad", short: "Calc" },
  { id: "compare", label: "⚖️ Proveedores", short: "Compare" },
  { id: "tracking", label: "📦 Tracking", short: "Track" },
];

// ─── MOCK API CALLS (simulated with realistic delays) ─────────────────────────
const mockMarketSearch = async (product, country) => {
  await new Promise((r) => setTimeout(r, 1800));
  const base = Math.floor(Math.random() * 30) + 15;
  return {
    product,
    country,
    platforms: getPlatforms(country),
    avgPrice: base,
    minPrice: base - 5,
    maxPrice: base + 20,
    volume: ["Alto", "Medio", "Alto"][Math.floor(Math.random() * 3)],
    trend: ["+12%", "+8%", "+21%", "+5%"][Math.floor(Math.random() * 4)],
    seasonality: getSeasonality(product),
    maxBuyPrice: ((base * 0.4) / 1.18).toFixed(2),
    competition: ["Baja", "Media", "Alta"][Math.floor(Math.random() * 3)],
  };
};

const getPlatforms = (country) => {
  const map = {
    "Estados Unidos": ["Amazon", "eBay", "Walmart"],
    Venezuela: ["Mercado Libre", "Facebook Marketplace", "TuMercado"],
    México: ["Mercado Libre", "Amazon MX", "OLX"],
    Colombia: ["Mercado Libre", "OLX", "Rappi"],
    Argentina: ["Mercado Libre", "OLX", "Facebook"],
    Perú: ["Mercado Libre", "OLX", "Ripley"],
    Chile: ["Mercado Libre", "Falabella", "Ripley"],
    España: ["Amazon ES", "Wallapop", "eBay ES"],
  };
  return map[country] || ["Mercado Libre", "Facebook Marketplace", "OLX"];
};

const getSeasonality = (product) => {
  const p = product.toLowerCase();
  if (p.includes("inflat") || p.includes("tire"))
    return { type: "Todo el año", peak: "Oct–Feb", score: 85 };
  if (p.includes("navidad") || p.includes("christmas"))
    return { type: "Estacional", peak: "Nov–Dic", score: 95 };
  if (p.includes("fan") || p.includes("ventilador"))
    return { type: "Estacional", peak: "Abr–Ago", score: 78 };
  if (p.includes("power") || p.includes("banco"))
    return { type: "Todo el año", peak: "Jun–Dic", score: 80 };
  return { type: "Todo el año", peak: "Todo el año", score: 70 };
};

const mockTracking = async (code) => {
  await new Promise((r) => setTimeout(r, 1400));
  const statuses = [
    { step: "Pedido confirmado", date: "2024-11-01", done: true, location: "Shenzhen, China" },
    { step: "En almacén proveedor", date: "2024-11-03", done: true, location: "Guangzhou, China" },
    { step: "Despachado por aduana China", date: "2024-11-05", done: true, location: "Shanghai, China" },
    { step: "En tránsito internacional", date: "2024-11-08", done: true, location: "En vuelo" },
    { step: "Llegó al país destino", date: "2024-11-12", done: Math.random() > 0.4, location: "Aduana destino" },
    { step: "En reparto local", date: "2024-11-14", done: false, location: "Pendiente" },
    { step: "Entregado", date: "2024-11-16", done: false, location: "Pendiente" },
  ];
  return { code, carrier: "DHL Express", eta: "14–16 Nov 2024", statuses };
};

// ─── STYLES ───────────────────────────────────────────────────────────────────
const S = {
  app: {
    minHeight: "100vh",
    background: COLORS.navy,
    fontFamily: "'Inter', -apple-system, sans-serif",
    color: COLORS.ghost,
  },
  header: {
    background: COLORS.slate,
    borderBottom: `1px solid ${COLORS.border}`,
    padding: "0 24px",
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    height: 64,
    position: "sticky",
    top: 0,
    zIndex: 100,
  },
  logo: {
    fontFamily: "'Syne', 'Inter', sans-serif",
    fontWeight: 800,
    fontSize: 20,
    color: COLORS.teal,
    letterSpacing: "-0.5px",
    display: "flex",
    alignItems: "center",
    gap: 8,
  },
  badge: {
    background: COLORS.amber,
    color: COLORS.navy,
    fontSize: 10,
    fontWeight: 700,
    padding: "2px 7px",
    borderRadius: 20,
    letterSpacing: 0.5,
  },
  tabs: {
    display: "flex",
    gap: 0,
    background: COLORS.slate,
    borderBottom: `1px solid ${COLORS.border}`,
    overflowX: "auto",
    scrollbarWidth: "none",
  },
  tab: (active) => ({
    padding: "14px 20px",
    fontSize: 13,
    fontWeight: 600,
    cursor: "pointer",
    border: "none",
    background: "transparent",
    color: active ? COLORS.teal : COLORS.muted,
    borderBottom: active ? `2px solid ${COLORS.teal}` : "2px solid transparent",
    whiteSpace: "nowrap",
    transition: "all 0.2s",
  }),
  main: {
    maxWidth: 760,
    margin: "0 auto",
    padding: "28px 20px 60px",
  },
  card: {
    background: COLORS.cardBg,
    border: `1px solid ${COLORS.border}`,
    borderRadius: 16,
    padding: 24,
    marginBottom: 20,
  },
  label: {
    fontSize: 12,
    fontWeight: 600,
    color: COLORS.muted,
    letterSpacing: 0.8,
    textTransform: "uppercase",
    marginBottom: 8,
    display: "block",
  },
  input: {
    width: "100%",
    background: COLORS.slate,
    border: `1px solid ${COLORS.border}`,
    borderRadius: 10,
    padding: "12px 16px",
    color: COLORS.ghost,
    fontSize: 15,
    outline: "none",
    boxSizing: "border-box",
    transition: "border-color 0.2s",
  },
  select: {
    width: "100%",
    background: COLORS.slate,
    border: `1px solid ${COLORS.border}`,
    borderRadius: 10,
    padding: "12px 16px",
    color: COLORS.ghost,
    fontSize: 15,
    outline: "none",
    boxSizing: "border-box",
    appearance: "none",
    cursor: "pointer",
  },
  btn: (variant = "primary") => ({
    background: variant === "primary" ? COLORS.teal : variant === "amber" ? COLORS.amber : "transparent",
    color: variant === "primary" ? COLORS.navy : variant === "amber" ? COLORS.navy : COLORS.teal,
    border: variant === "outline" ? `1.5px solid ${COLORS.teal}` : "none",
    borderRadius: 10,
    padding: "13px 24px",
    fontWeight: 700,
    fontSize: 14,
    cursor: "pointer",
    letterSpacing: 0.3,
    transition: "opacity 0.15s, transform 0.1s",
    display: "inline-flex",
    alignItems: "center",
    gap: 8,
  }),
  grid: (cols) => ({
    display: "grid",
    gridTemplateColumns: `repeat(${cols}, 1fr)`,
    gap: 16,
  }),
  stat: {
    background: COLORS.slate,
    border: `1px solid ${COLORS.border}`,
    borderRadius: 12,
    padding: "16px 18px",
  },
  statVal: {
    fontSize: 26,
    fontWeight: 800,
    fontFamily: "monospace",
    color: COLORS.teal,
    letterSpacing: -1,
  },
  statLabel: {
    fontSize: 11,
    color: COLORS.muted,
    fontWeight: 600,
    textTransform: "uppercase",
    letterSpacing: 0.6,
    marginTop: 4,
  },
  h2: {
    fontSize: 20,
    fontWeight: 800,
    fontFamily: "'Syne', 'Inter', sans-serif",
    marginBottom: 20,
    marginTop: 0,
    letterSpacing: -0.5,
  },
  h3: {
    fontSize: 14,
    fontWeight: 700,
    color: COLORS.muted,
    textTransform: "uppercase",
    letterSpacing: 0.8,
    marginBottom: 14,
    marginTop: 0,
  },
  tag: (color) => ({
    display: "inline-block",
    background: color + "22",
    color: color,
    borderRadius: 20,
    padding: "3px 12px",
    fontSize: 12,
    fontWeight: 700,
    border: `1px solid ${color}44`,
  }),
  progressWrap: {
    background: COLORS.border,
    borderRadius: 99,
    height: 8,
    overflow: "hidden",
    marginTop: 6,
  },
  row: {
    display: "flex",
    gap: 16,
    alignItems: "flex-start",
  },
};

// ─── COMPONENTS ───────────────────────────────────────────────────────────────

function Spinner() {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "20px 0", color: COLORS.teal, fontSize: 14, fontWeight: 600 }}>
      <div style={{
        width: 20, height: 20, borderRadius: "50%",
        border: `2.5px solid ${COLORS.border}`,
        borderTopColor: COLORS.teal,
        animation: "spin 0.8s linear infinite",
      }} />
      Analizando datos de mercado...
      <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
    </div>
  );
}

function PulseGauge({ value, max = 100, label, color = COLORS.teal }) {
  const pct = Math.min((value / max) * 100, 100);
  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
        <span style={{ fontSize: 12, color: COLORS.muted, fontWeight: 600 }}>{label}</span>
        <span style={{ fontSize: 13, fontWeight: 800, color, fontFamily: "monospace" }}>{Math.round(value)}{max === 100 ? "%" : ""}</span>
      </div>
      <div style={S.progressWrap}>
        <div style={{
          height: "100%", borderRadius: 99,
          background: `linear-gradient(90deg, ${color}88, ${color})`,
          width: `${pct}%`,
          transition: "width 0.6s cubic-bezier(.4,0,.2,1)",
        }} />
      </div>
    </div>
  );
}

// ─── MODULE 1: MARKET ANALYZER ────────────────────────────────────────────────
function MarketModule() {
  const [form, setForm] = useState({ product: "", country: "Estados Unidos", state: "", zip: "" });
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);

  const COUNTRIES = ["Estados Unidos","Venezuela","México","Colombia","Argentina","Perú","Chile","España","Ecuador","Bolivia","Paraguay","Uruguay","Panamá","Costa Rica","Guatemala","Honduras","República Dominicana","Brasil","Otro"];

  const search = async () => {
    if (!form.product.trim()) return;
    setLoading(true);
    setResult(null);
    const r = await mockMarketSearch(form.product, form.country);
    setLoading(false);
    setResult(r);
  };

  return (
    <div>
      <p style={{ color: COLORS.muted, fontSize: 14, marginTop: 0, marginBottom: 24 }}>
        Escribe el producto que quieres importar. Te mostramos precios reales de tu mercado, volumen de ventas y el precio máximo al que debes comprarlo para ser rentable.
      </p>

      <div style={S.card}>
        <div style={{ marginBottom: 16 }}>
          <label style={S.label}>Producto</label>
          <input style={S.input} placeholder="Ej: Smart Watch, Power Bank, Tire Inflator..."
            value={form.product} onChange={e => setForm({ ...form, product: e.target.value })}
            onKeyDown={e => e.key === "Enter" && search()}
          />
        </div>
        <div style={{ ...S.grid(2), marginBottom: 16 }}>
          <div>
            <label style={S.label}>País</label>
            <select style={S.select} value={form.country} onChange={e => setForm({ ...form, country: e.target.value })}>
              {COUNTRIES.map(c => <option key={c}>{c}</option>)}
            </select>
          </div>
          <div>
            <label style={S.label}>Estado / Provincia</label>
            <input style={S.input} placeholder="Ej: Florida, CDMX..." value={form.state} onChange={e => setForm({ ...form, state: e.target.value })} />
          </div>
        </div>
        <div style={{ marginBottom: 20 }}>
          <label style={S.label}>ZIP / Código Postal (opcional)</label>
          <input style={S.input} placeholder="34205" value={form.zip} onChange={e => setForm({ ...form, zip: e.target.value })} />
        </div>
        <button style={{ ...S.btn("primary"), width: "100%", justifyContent: "center", fontSize: 15 }} onClick={search}>
          🔍 Analizar mercado
        </button>
      </div>

      {loading && <div style={S.card}><Spinner /></div>}

      {result && (
        <>
          <div style={{ ...S.card, borderColor: COLORS.teal + "44" }}>
            <h3 style={{ ...S.h3, color: COLORS.teal }}>📊 Resultados — {result.product} en {result.country}</h3>

            <div style={{ ...S.grid(3), marginBottom: 20 }}>
              <div style={S.stat}>
                <div style={S.statVal}>${result.avgPrice}</div>
                <div style={S.statLabel}>Precio promedio</div>
              </div>
              <div style={S.stat}>
                <div style={{ ...S.statVal, color: COLORS.red }}>${result.minPrice}</div>
                <div style={S.statLabel}>Precio mínimo</div>
              </div>
              <div style={S.stat}>
                <div style={{ ...S.statVal, color: COLORS.amber }}>${result.maxPrice}</div>
                <div style={S.statLabel}>Precio máximo</div>
              </div>
            </div>

            <div style={{ marginBottom: 16 }}>
              <PulseGauge value={result.seasonality.score} label="Demanda actual del producto" color={COLORS.teal} />
            </div>

            <div style={{ ...S.grid(2), marginBottom: 16, gap: 12 }}>
              <div style={{ ...S.stat, display: "flex", flexDirection: "column", gap: 4 }}>
                <span style={S.statLabel}>Volumen de ventas</span>
                <span style={S.tag(result.volume === "Alto" ? COLORS.teal : result.volume === "Medio" ? COLORS.amber : COLORS.red)}>{result.volume}</span>
              </div>
              <div style={{ ...S.stat, display: "flex", flexDirection: "column", gap: 4 }}>
                <span style={S.statLabel}>Tendencia</span>
                <span style={{ fontSize: 20, fontWeight: 800, color: COLORS.teal, fontFamily: "monospace" }}>{result.trend}</span>
              </div>
              <div style={{ ...S.stat, display: "flex", flexDirection: "column", gap: 4 }}>
                <span style={S.statLabel}>Temporada pico</span>
                <span style={{ fontSize: 15, fontWeight: 700, color: COLORS.ghost }}>{result.seasonality.peak}</span>
              </div>
              <div style={{ ...S.stat, display: "flex", flexDirection: "column", gap: 4 }}>
                <span style={S.statLabel}>Tipo de demanda</span>
                <span style={S.tag(result.seasonality.type === "Todo el año" ? COLORS.teal : COLORS.amber)}>{result.seasonality.type}</span>
              </div>
            </div>

            <div style={{ ...S.stat, marginBottom: 16, background: COLORS.teal + "11", borderColor: COLORS.teal + "33" }}>
              <div style={{ fontSize: 12, color: COLORS.teal, fontWeight: 700, marginBottom: 4, textTransform: "uppercase", letterSpacing: 0.6 }}>
                💡 Precio máximo de compra (con 60% de margen)
              </div>
              <div style={{ fontSize: 32, fontWeight: 900, fontFamily: "monospace", color: COLORS.teal }}>
                ${result.maxBuyPrice}
              </div>
              <div style={{ fontSize: 12, color: COLORS.muted, marginTop: 4 }}>
                Incluye producto + envío desde China para mantener rentabilidad
              </div>
            </div>

            <div>
              <div style={S.statLabel}>Plataformas activas en {result.country}</div>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 8 }}>
                {result.platforms.map(p => (
                  <span key={p} style={{ ...S.tag(COLORS.muted), background: COLORS.slate }}>{p}</span>
                ))}
              </div>
            </div>
          </div>

          <div style={{ ...S.card, background: COLORS.amber + "11", borderColor: COLORS.amber + "33" }}>
            <div style={{ fontSize: 12, color: COLORS.amber, fontWeight: 700, textTransform: "uppercase", letterSpacing: 0.6, marginBottom: 8 }}>
              ⚡ Alerta de competencia
            </div>
            <div style={{ fontSize: 14, color: COLORS.ghost, lineHeight: 1.6 }}>
              Competencia <strong style={{ color: result.competition === "Baja" ? COLORS.teal : result.competition === "Media" ? COLORS.amber : COLORS.red }}>{result.competition}</strong> en {result.country}. {result.competition === "Baja" ? "Buen momento para entrar al mercado." : result.competition === "Media" ? "Diferénciate con precio o packaging." : "Necesitas diferenciación clara para competir."}
            </div>
          </div>
        </>
      )}
    </div>
  );
}

// ─── MODULE 2: PROFITABILITY CALCULATOR ───────────────────────────────────────
function CalcModule() {
  const [v, setV] = useState({
    productCost: "",
    shipping: "",
    customs: "",
    otherFees: "",
    targetMargin: "60",
    salePrice: "",
  });

  const n = (x) => parseFloat(x) || 0;
  const totalCost = n(v.productCost) + n(v.shipping) + n(v.customs) + n(v.otherFees);
  const margin = n(v.targetMargin);
  const minSalePrice = totalCost > 0 ? (totalCost / (1 - margin / 100)).toFixed(2) : 0;
  const profit = n(v.salePrice) - totalCost;
  const realMargin = n(v.salePrice) > 0 ? ((profit / n(v.salePrice)) * 100).toFixed(1) : 0;
  const roi = totalCost > 0 && n(v.salePrice) > 0 ? ((profit / totalCost) * 100).toFixed(1) : 0;
  const isGood = realMargin >= 40;

  const Field = ({ label, key, placeholder }) => (
    <div>
      <label style={S.label}>{label}</label>
      <div style={{ position: "relative" }}>
        <span style={{ position: "absolute", left: 14, top: "50%", transform: "translateY(-50%)", color: COLORS.muted, fontSize: 16, fontWeight: 700 }}>$</span>
        <input style={{ ...S.input, paddingLeft: 28 }} type="number" placeholder={placeholder}
          value={v[key]} onChange={e => setV({ ...v, [key]: e.target.value })} />
      </div>
    </div>
  );

  return (
    <div>
      <p style={{ color: COLORS.muted, fontSize: 14, marginTop: 0, marginBottom: 24 }}>
        Ingresa todos los costos de tu importación. La calculadora te dice en tiempo real si el negocio es rentable y cuál es tu precio mínimo de venta.
      </p>

      <div style={S.card}>
        <h3 style={S.h3}>Costos de importación</h3>
        <div style={{ ...S.grid(2), marginBottom: 16, gap: 14 }}>
          <Field label="Precio del producto (China)" key="productCost" placeholder="12.50" />
          <Field label="Flete / Envío internacional" key="shipping" placeholder="4.00" />
          <Field label="Aranceles / Aduana" key="customs" placeholder="2.00" />
          <Field label="Otros fees (PayPal, plataforma...)" key="otherFees" placeholder="1.00" />
        </div>

        {totalCost > 0 && (
          <div style={{ ...S.stat, marginBottom: 16, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span style={{ fontSize: 14, color: COLORS.muted, fontWeight: 600 }}>Costo total por unidad</span>
            <span style={{ fontSize: 24, fontWeight: 900, fontFamily: "monospace", color: COLORS.amber }}>${totalCost.toFixed(2)}</span>
          </div>
        )}

        <div style={{ marginBottom: 16 }}>
          <label style={S.label}>Margen de ganancia que quieres: <strong style={{ color: COLORS.teal }}>{v.targetMargin}%</strong></label>
          <input type="range" min="10" max="90" value={v.targetMargin}
            onChange={e => setV({ ...v, targetMargin: e.target.value })}
            style={{ width: "100%", accentColor: COLORS.teal, cursor: "pointer" }} />
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, color: COLORS.muted }}>
            <span>10%</span><span>50%</span><span>90%</span>
          </div>
        </div>

        <div style={{ marginBottom: 20 }}>
          <label style={S.label}>Tu precio de venta real (opcional)</label>
          <div style={{ position: "relative" }}>
            <span style={{ position: "absolute", left: 14, top: "50%", transform: "translateY(-50%)", color: COLORS.muted, fontSize: 16, fontWeight: 700 }}>$</span>
            <input style={{ ...S.input, paddingLeft: 28 }} type="number" placeholder="35.00"
              value={v.salePrice} onChange={e => setV({ ...v, salePrice: e.target.value })} />
          </div>
        </div>
      </div>

      {totalCost > 0 && (
        <div style={{ ...S.card, borderColor: isGood ? COLORS.teal + "44" : COLORS.amber + "44" }}>
          <h3 style={{ ...S.h3, color: isGood ? COLORS.teal : COLORS.amber }}>
            {isGood ? "✅ Negocio rentable" : "⚠️ Revisa tus números"}
          </h3>

          <div style={{ ...S.grid(2), marginBottom: 20, gap: 12 }}>
            <div style={{ ...S.stat, gridColumn: "1 / -1", background: COLORS.teal + "11", borderColor: COLORS.teal + "33" }}>
              <div style={{ fontSize: 12, color: COLORS.teal, fontWeight: 700, textTransform: "uppercase", letterSpacing: 0.6, marginBottom: 4 }}>
                Precio mínimo de venta (con {v.targetMargin}% margen)
              </div>
              <div style={{ fontSize: 36, fontWeight: 900, fontFamily: "monospace", color: COLORS.teal }}>${minSalePrice}</div>
            </div>

            {n(v.salePrice) > 0 && (
              <>
                <div style={S.stat}>
                  <div style={{ ...S.statVal, color: profit > 0 ? COLORS.teal : COLORS.red }}>${profit.toFixed(2)}</div>
                  <div style={S.statLabel}>Ganancia por unidad</div>
                </div>
                <div style={S.stat}>
                  <div style={{ ...S.statVal, color: roi > 0 ? COLORS.teal : COLORS.red }}>{roi}%</div>
                  <div style={S.statLabel}>ROI</div>
                </div>
              </>
            )}
          </div>

          {n(v.salePrice) > 0 && (
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <PulseGauge value={parseFloat(realMargin)} label="Margen real" color={parseFloat(realMargin) >= 40 ? COLORS.teal : COLORS.red} />
              <PulseGauge value={Math.min(parseFloat(roi), 100)} label="ROI (cap 100% para visualización)" color={COLORS.amber} />
            </div>
          )}

          <div style={{ marginTop: 20, padding: 14, background: COLORS.slate, borderRadius: 10, fontSize: 13, color: COLORS.ghost, lineHeight: 1.7 }}>
            💬 <strong>Consejo:</strong> Para 100 unidades, tu inversión total sería <strong style={{ color: COLORS.amber }}>${(totalCost * 100).toFixed(0)}</strong> y tu ingreso potencial a precio mínimo sería <strong style={{ color: COLORS.teal }}>${(parseFloat(minSalePrice) * 100).toFixed(0)}</strong>.
          </div>
        </div>
      )}
    </div>
  );
}

// ─── MODULE 3: SUPPLIER COMPARATOR ────────────────────────────────────────────
function CompareModule() {
  const [suppliers, setSuppliers] = useState([
    { id: 1, name: "Proveedor A", price: "", moq: "", shipping: "", days: "", rating: "" },
    { id: 2, name: "Proveedor B", price: "", moq: "", shipping: "", days: "", rating: "" },
  ]);
  const [compared, setCompared] = useState(false);

  const update = (id, field, val) => setSuppliers(suppliers.map(s => s.id === id ? { ...s, [field]: val } : s));
  const addSupplier = () => {
    if (suppliers.length < 4) setSuppliers([...suppliers, { id: Date.now(), name: `Proveedor ${String.fromCharCode(64 + suppliers.length + 1)}`, price: "", moq: "", shipping: "", days: "", rating: "" }]);
  };

  const scores = suppliers.map(s => {
    const p = parseFloat(s.price) || 0;
    const ship = parseFloat(s.shipping) || 0;
    const days = parseFloat(s.days) || 30;
    const rating = parseFloat(s.rating) || 3;
    const total = p + ship;
    return { ...s, total, score: total > 0 ? Math.round((rating / 5) * 40 + (30 / days) * 30 + Math.max(0, 30 - total) * 0.5) : null };
  });

  const best = scores.reduce((a, b) => (b.score > a.score ? b : a), scores[0]);

  return (
    <div>
      <p style={{ color: COLORS.muted, fontSize: 14, marginTop: 0, marginBottom: 24 }}>
        Agrega los datos de cada proveedor y compáralos de un vistazo. ImportaInteligente calcula un score considerando precio, envío, tiempo y reputación.
      </p>

      {suppliers.map((s, i) => (
        <div key={s.id} style={{ ...S.card, borderColor: compared && best.id === s.id ? COLORS.teal + "66" : S.card.borderColor }}>
          {compared && best.id === s.id && (
            <div style={{ ...S.tag(COLORS.teal), marginBottom: 12, fontSize: 11 }}>⭐ MEJOR OPCIÓN</div>
          )}
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
            <input style={{ ...S.input, width: "60%", fontWeight: 700, fontSize: 16 }} value={s.name} onChange={e => update(s.id, "name", e.target.value)} />
            {suppliers.length > 2 && <button onClick={() => setSuppliers(suppliers.filter(x => x.id !== s.id))} style={{ background: "none", border: "none", color: COLORS.red, cursor: "pointer", fontSize: 20 }}>×</button>}
          </div>
          <div style={{ ...S.grid(2), gap: 12 }}>
            {[
              { label: "Precio unitario ($)", field: "price", placeholder: "8.50" },
              { label: "MOQ (unidades mínimas)", field: "moq", placeholder: "50" },
              { label: "Costo de envío ($)", field: "shipping", placeholder: "3.00" },
              { label: "Días de entrega", field: "days", placeholder: "15" },
            ].map(f => (
              <div key={f.field}>
                <label style={S.label}>{f.label}</label>
                <input style={S.input} type="number" placeholder={f.placeholder} value={s[f.field]} onChange={e => update(s.id, f.field, e.target.value)} />
              </div>
            ))}
            <div style={{ gridColumn: "1 / -1" }}>
              <label style={S.label}>Rating del proveedor (1–5)</label>
              <input type="range" min="1" max="5" step="0.5" value={s.rating || 3} onChange={e => update(s.id, "rating", e.target.value)} style={{ width: "100%", accentColor: COLORS.teal, cursor: "pointer" }} />
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, color: COLORS.muted }}>
                <span>⭐ 1</span><span>⭐⭐⭐ 3</span><span>⭐⭐⭐⭐⭐ 5</span>
              </div>
            </div>
          </div>
          {compared && scores[i].score !== null && (
            <div style={{ marginTop: 16 }}>
              <PulseGauge value={scores[i].score} label="Score ImportaInteligente" color={best.id === s.id ? COLORS.teal : COLORS.muted} />
              <div style={{ marginTop: 8, fontSize: 13, color: COLORS.muted }}>
                Costo total por unidad: <strong style={{ color: COLORS.amber }}>${scores[i].total.toFixed(2)}</strong>
              </div>
            </div>
          )}
        </div>
      ))}

      <div style={{ display: "flex", gap: 12 }}>
        {suppliers.length < 4 && (
          <button style={S.btn("outline")} onClick={addSupplier}>+ Agregar proveedor</button>
        )}
        <button style={{ ...S.btn("primary"), flex: 1, justifyContent: "center" }} onClick={() => setCompared(true)}>
          ⚖️ Comparar proveedores
        </button>
      </div>
    </div>
  );
}

// ─── MODULE 4: TRACKING ───────────────────────────────────────────────────────
function TrackingModule() {
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [saved, setSaved] = useState([]);

  const track = async () => {
    if (!code.trim()) return;
    setLoading(true);
    setResult(null);
    const r = await mockTracking(code);
    setLoading(false);
    setResult(r);
    if (!saved.includes(code)) setSaved([...saved, code]);
  };

  const doneCount = result?.statuses.filter(s => s.done).length || 0;
  const totalSteps = result?.statuses.length || 1;
  const pct = (doneCount / totalSteps) * 100;

  return (
    <div>
      <p style={{ color: COLORS.muted, fontSize: 14, marginTop: 0, marginBottom: 24 }}>
        Pega el número de tracking que te dio tu proveedor. Hacemos el seguimiento en tiempo real con todos los carriers internacionales.
      </p>

      <div style={S.card}>
        <label style={S.label}>Número de tracking</label>
        <div style={{ display: "flex", gap: 12, marginBottom: 16 }}>
          <input style={{ ...S.input, flex: 1 }} placeholder="Ej: JD014600006352477954"
            value={code} onChange={e => setCode(e.target.value)}
            onKeyDown={e => e.key === "Enter" && track()} />
          <button style={S.btn("primary")} onClick={track}>Rastrear</button>
        </div>

        {saved.length > 0 && (
          <div>
            <label style={S.label}>Envíos guardados</label>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              {saved.map(c => (
                <button key={c} onClick={() => { setCode(c); }} style={{ ...S.tag(COLORS.muted), cursor: "pointer", background: COLORS.slate, border: `1px solid ${COLORS.border}` }}>
                  {c}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {loading && <div style={S.card}><Spinner /></div>}

      {result && (
        <div style={{ ...S.card, borderColor: COLORS.teal + "44" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 20 }}>
            <div>
              <h3 style={{ ...S.h3, marginBottom: 4 }}>{result.carrier}</h3>
              <div style={{ fontSize: 12, color: COLORS.muted, fontFamily: "monospace" }}>{result.code}</div>
            </div>
            <div style={{ textAlign: "right" }}>
              <div style={{ fontSize: 11, color: COLORS.muted, marginBottom: 2 }}>ETA estimado</div>
              <div style={{ fontSize: 14, fontWeight: 700, color: COLORS.amber }}>{result.eta}</div>
            </div>
          </div>

          <div style={{ marginBottom: 24 }}>
            <PulseGauge value={pct} label={`Progreso del envío — ${doneCount} de ${totalSteps} pasos`} color={COLORS.teal} />
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 0 }}>
            {result.statuses.map((s, i) => (
              <div key={i} style={{ display: "flex", gap: 14, paddingBottom: i < result.statuses.length - 1 ? 20 : 0, position: "relative" }}>
                <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
                  <div style={{
                    width: 28, height: 28, borderRadius: "50%", flexShrink: 0,
                    background: s.done ? COLORS.teal : COLORS.border,
                    display: "flex", alignItems: "center", justifyContent: "center",
                    fontSize: 14, fontWeight: 700, color: s.done ? COLORS.navy : COLORS.muted,
                    transition: "background 0.4s",
                    zIndex: 1,
                  }}>
                    {s.done ? "✓" : "○"}
                  </div>
                  {i < result.statuses.length - 1 && (
                    <div style={{ width: 2, flex: 1, minHeight: 20, background: s.done ? COLORS.teal + "55" : COLORS.border, marginTop: 4 }} />
                  )}
                </div>
                <div style={{ paddingTop: 4, paddingBottom: 8 }}>
                  <div style={{ fontSize: 14, fontWeight: 600, color: s.done ? COLORS.ghost : COLORS.muted }}>{s.step}</div>
                  <div style={{ fontSize: 12, color: COLORS.muted, marginTop: 2 }}>{s.location} · {s.date}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// ─── MAIN APP ─────────────────────────────────────────────────────────────────
export default function App() {
  const [tab, setTab] = useState("market");

  return (
    <div style={S.app}>
      <style>{`
        * { box-sizing: border-box; }
        body { margin: 0; }
        input[type=range] { accent-color: #00C9A7; }
        select option { background: #1E2F45; }
        ::-webkit-scrollbar { display: none; }
        @import url('https://fonts.googleapis.com/css2?family=Syne:wght@700;800&family=Inter:wght@400;500;600;700&display=swap');
      `}</style>

      {/* Header */}
      <header style={S.header}>
        <div style={S.logo}>
          <span style={{ fontSize: 22 }}>🌐</span>
          <span>ImportaInteligente</span>
        </div>
        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <span style={S.badge}>BETA</span>
          <span style={{ ...S.badge, background: COLORS.teal, color: COLORS.navy }}>MVP</span>
        </div>
      </header>

      {/* Hero strip */}
      <div style={{ background: `linear-gradient(135deg, ${COLORS.teal}15, ${COLORS.slate})`, borderBottom: `1px solid ${COLORS.border}`, padding: "16px 24px" }}>
        <div style={{ maxWidth: 760, margin: "0 auto" }}>
          <div style={{ fontSize: 13, color: COLORS.teal, fontWeight: 600, marginBottom: 2 }}>
            Tu brújula para importar desde China
          </div>
          <div style={{ fontSize: 12, color: COLORS.muted }}>
            Analiza el mercado → Calcula rentabilidad → Compara proveedores → Rastrea tu envío
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div style={S.tabs}>
        <div style={{ maxWidth: 760, margin: "0 auto", display: "flex", width: "100%" }}>
          {TABS.map(t => (
            <button key={t.id} style={S.tab(tab === t.id)} onClick={() => setTab(t.id)}>
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Content */}
      <main style={S.main}>
        <h2 style={S.h2}>
          {tab === "market" && "Análisis de Mercado"}
          {tab === "calc" && "Calculadora de Rentabilidad"}
          {tab === "compare" && "Comparador de Proveedores"}
          {tab === "tracking" && "Seguimiento de Envíos"}
        </h2>
        {tab === "market" && <MarketModule />}
        {tab === "calc" && <CalcModule />}
        {tab === "compare" && <CompareModule />}
        {tab === "tracking" && <TrackingModule />}
      </main>

      {/* Footer */}
      <div style={{ borderTop: `1px solid ${COLORS.border}`, padding: "16px 24px", textAlign: "center", fontSize: 12, color: COLORS.muted }}>
        ImportaInteligente © 2024 · La herramienta del importador inteligente · Próximamente en App Store y Play Store
      </div>
    </div>
  );
}
