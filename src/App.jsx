import { useState, useEffect } from "react";
import { supabase } from "./supabaseClient.js";import MarketModuleReal from "./MarketModule.jsx";

const C = { navy: "#0D1B2A", teal: "#00C9A7", amber: "#F5A623", slate: "#1E2F45", ghost: "#F0F4F8", muted: "#8CA3B8", red: "#FF5C5C", card: "#162233", border: "#1E3A52" };
const S = {
  page: { minHeight: "100vh", background: C.navy, color: C.ghost, fontFamily: "Inter, system-ui, sans-serif" },
  wrap: { maxWidth: 1100, margin: "0 auto", padding: "20px 16px 48px" },
  card: { background: C.card, border: `1px solid ${C.border}`, borderRadius: 16, padding: 20, marginBottom: 16 },
  label: { display: "block", fontSize: 13, color: C.muted, marginBottom: 6, fontWeight: 600 },
  input: { width: "100%", boxSizing: "border-box", background: "#0D1B2A", border: `1px solid ${C.border}`, borderRadius: 10, color: C.ghost, padding: "12px 14px", fontSize: 16, outline: "none" },
  btn: { background: C.teal, color: "#04241D", border: "none", borderRadius: 10, padding: "12px 20px", fontWeight: 700, fontSize: 15, cursor: "pointer" },
  btn2: { background: "transparent", color: C.teal, border: `1px solid ${C.teal}`, borderRadius: 10, padding: "11px 18px", fontWeight: 700, fontSize: 15, cursor: "pointer" },
  grid: { display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(220px,1fr))", gap: 14 },
  banner: { background: "rgba(245,166,35,.12)", border: `1px solid ${C.amber}`, color: "#FFD88A", borderRadius: 12, padding: "12px 16px", fontSize: 14, lineHeight: 1.5, marginBottom: 16 },
  ok: { background: "rgba(0,201,167,.12)", border: `1px solid ${C.teal}`, color: "#8FF0DC", borderRadius: 12, padding: "12px 16px", fontSize: 14, lineHeight: 1.5, marginBottom: 16 },
  h2: { margin: "0 0 6px", fontSize: 26 },
  sub: { color: C.muted, margin: "0 0 18px", lineHeight: 1.5 },
};
const num = (x) => { const n = parseFloat(String(x).replace(",", ".")); return isNaN(n) ? 0 : n; };
const money = (n) => "$" + (isNaN(n) ? "0.00" : n.toFixed(2));
const cleanDecimal = (val) => {
  
  let s = String(val).replace(",", ".").replace(/[^0-9.]/g, "");
  const parts = s.split(".");
  if (parts.length > 2) s = parts[0] + "." + parts.slice(1).join("");
  const [a, b] = s.split(".");
  return b !== undefined ? a + "." + b.slice(0, 2) : s;
};

function DecimalField({ label, value, onChange, placeholder }) {
  return (
    <div>
      <label style={S.label}>{label}</label>
      <input style={S.input} type="text" inputMode="decimal" autoComplete="off" placeholder={placeholder || "0.00"}
        value={value} onChange={(e) => onChange(cleanDecimal(e.target.value))} />
    </div>
  );
}
function TextField({ label, value, onChange, placeholder, type }) {
  return (
    <div>
      <label style={S.label}>{label}</label>
      <input style={S.input} type={type || "text"} placeholder={placeholder || ""} value={value} onChange={(e) => onChange(e.target.value)} />
    </div>
  );
}
function Msg({ text }) { return text ? <div style={S.ok}>{text}</div> : null; }

const authError = (m) => {
  if (!m) return "";
  if (m.includes("Invalid login credentials")) return "Correo o contraseña incorrectos.";
  if (m.includes("already registered")) return "Ese correo ya tiene una cuenta. Inicia sesión.";
  if (m.includes("Email not confirmed")) return "Tu correo aún no está confirmado. Revisa tu bandeja de entrada.";
  if (m.includes("at least 6")) return "La contraseña debe tener al menos 6 caracteres.";
  if (m.includes("rate limit") || m.includes("too many")) return "Demasiados intentos. Espera unos minutos e inténtalo de nuevo.";
  return m;
};

function AuthModal({ mode0, recovery, onClose }) {
  const [mode, setMode] = useState(recovery ? "reset" : mode0 || "login");
  const [nombre, setNombre] = useState("");
  const [email, setEmail] = useState("");
  const [pass, setPass] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const submit = async () => {
    if (!supabase) { setMsg("Falta configurar la conexión con Supabase."); return; }
    setBusy(true); setMsg("");
    try {
      if (mode === "register") {
        const { data, error } = await supabase.auth.signUp({ email, password: pass, options: { data: { full_name: nombre }, emailRedirectTo: window.location.origin } });
        if (error) setMsg(authError(error.message));
        else if (data.session) { setMsg("¡Cuenta creada! Ya estás dentro."); setTimeout(onClose, 900); }
        else setMsg("Cuenta creada. Te enviamos un correo de confirmación a " + email + "; ábrelo para activar tu cuenta y luego inicia sesión.");
      } else if (mode === "login") {
        const { error } = await supabase.auth.signInWithPassword({ email, password: pass });
        if (error) setMsg(authError(error.message));
        else { setMsg("¡Hola de nuevo!"); setTimeout(onClose, 700); }
      } else if (mode === "forgot") {
        const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: window.location.origin });
        setMsg(error ? authError(error.message) : "Si ese correo tiene cuenta, te enviamos un enlace para crear una contraseña nueva.");
      } else if (mode === "reset") {
        const { error } = await supabase.auth.updateUser({ password: pass });
        if (error) setMsg(authError(error.message));
        else { setMsg("Contraseña actualizada. Ya puedes usar tu cuenta."); setTimeout(onClose, 1000); }
      }
    } catch (e) { setMsg("Algo falló. Inténtalo de nuevo."); }
    setBusy(false);
  };
  const titles = { login: "Iniciar sesión", register: "Crear tu cuenta gratis", forgot: "Recuperar contraseña", reset: "Nueva contraseña" };
  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(4,12,20,.78)", display: "flex", alignItems: "center", justifyContent: "center", padding: 16, zIndex: 50 }}>
      <div style={{ ...S.card, width: "100%", maxWidth: 420, margin: 0 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <h2 style={{ margin: 0, fontSize: 22 }}>{titles[mode]}</h2>
          <button onClick={onClose} style={{ background: "none", border: "none", color: C.muted, fontSize: 22, cursor: "pointer" }}>×</button>
        </div>
        <p style={{ color: C.muted, lineHeight: 1.5, fontSize: 14 }}>Tu cuenta guarda tus productos, cálculos y proveedores. Solo tú puedes verlos.</p>
        <Msg text={msg} />
        <div style={{ display: "grid", gap: 14 }}>
          {mode === "register" && <TextField label="Tu nombre" value={nombre} onChange={setNombre} placeholder="Ej.: María" />}
          {mode !== "reset" && <TextField label="Correo electrónico" type="email" value={email} onChange={setEmail} placeholder="tu@correo.com" />}
          {mode !== "forgot" && <TextField label={mode === "reset" ? "Contraseña nueva" : "Contraseña"} type="password" value={pass} onChange={setPass} placeholder="Mínimo 6 caracteres" />}
          <button style={S.btn} disabled={busy} onClick={submit}>{busy ? "Un momento…" : titles[mode]}</button>
        </div>
        <div style={{ marginTop: 16, fontSize: 14, color: C.muted, display: "grid", gap: 8 }}>
          {mode === "login" && <span>¿No tienes cuenta? <a href="#" style={{ color: C.teal }} onClick={(e) => { e.preventDefault(); setMode("register"); }}>Créala gratis</a></span>}
          {mode === "register" && <span>¿Ya tienes cuenta? <a href="#" style={{ color: C.teal }} onClick={(e) => { e.preventDefault(); setMode("login"); }}>Inicia sesión</a></span>}
          {mode === "login" && <a href="#" style={{ color: C.teal }} onClick={(e) => { e.preventDefault(); setMode("forgot"); }}>Olvidé mi contraseña</a>}
          {mode === "forgot" && <a href="#" style={{ color: C.teal }} onClick={(e) => { e.preventDefault(); setMode("login"); }}>Volver a iniciar sesión</a>}
        </div>
      </div>
    </div>
  );
}

const PLATFORMS = { "Estados Unidos": ["Amazon", "eBay", "Walmart"], "México": ["Mercado Libre", "Amazon MX", "Liverpool"], "Colombia": ["Mercado Libre", "Éxito", "Falabella"], "Venezuela": ["Mercado Libre", "Facebook Marketplace", "TuMercado"], "España": ["Amazon ES", "Wallapop", "eBay ES"] };
function MarketModule({ onSave }) {
  const [form, setForm] = useState({ product: "", country: "Estados Unidos", state: "", zip: "" });
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState("");
  const set = (k, val) => setForm((f) => ({ ...f, [k]: val }));
  const analyze = () => {
    if (!form.product.trim()) { setMsg("Escribe primero el producto que quieres analizar."); return; }
    setMsg(""); setLoading(true);
    setTimeout(() => {
      const base = 15 + Math.floor(Math.random() * 30);
      setResult({ ejemplo: true, product: form.product, country: form.country, platforms: PLATFORMS[form.country] || PLATFORMS["Estados Unidos"], avgPrice: base, minPrice: Math.max(1, base - 5), maxPrice: base + 20, volume: ["Alto", "Medio"][Math.floor(Math.random() * 2)], trend: ["+12%", "+8%", "+21%", "+5%"][Math.floor(Math.random() * 4)], competition: ["Baja", "Media", "Alta"][Math.floor(Math.random() * 3)], maxBuyPrice: ((base * 0.4) / 1.18).toFixed(2), seasonality: [40, 55, 48, 62, 70, 85, 78, 66, 58, 72, 90, 100] });
      setLoading(false);
    }, 900);
  };
  return (
    <div>
      <h2 style={S.h2}>📊 Análisis de Mercado</h2>
      <p style={S.sub}>Busca un producto y mira cómo se vendería en tu país.</p>
      <div style={S.banner}><strong>Datos de ejemplo:</strong> esta pestaña aún no está conectada a una fuente real de precios de mercado. Los números que verás son simulados para mostrar cómo funcionará; no tomes decisiones de compra con ellos.</div>
      <Msg text={msg} />
      <div style={S.card}>
        <div style={S.grid}>
          <TextField label="Producto" value={form.product} onChange={(x) => set("product", x)} placeholder="Ej.: Auriculares Bluetooth" />
          <div><label style={S.label}>País de venta</label><select style={S.input} value={form.country} onChange={(e) => set("country", e.target.value)}>{Object.keys(PLATFORMS).map((c) => <option key={c}>{c}</option>)}</select></div>
          <TextField label="Estado / región (opcional)" value={form.state} onChange={(x) => set("state", x)} placeholder="Ej.: Florida" />
          <TextField label="Código postal (opcional)" value={form.zip} onChange={(x) => set("zip", x)} placeholder="Ej.: 33101" />
        </div>
        <button style={{ ...S.btn, marginTop: 16 }} onClick={analyze} disabled={loading}>{loading ? "Analizando…" : "Analizar producto"}</button>
      </div>
      {result && (
        <div style={S.card}>
          <div style={S.banner}>Ejemplo simulado para «{result.product}» en {result.country}. Plataformas donde se vendería: {result.platforms.join(", ")}.</div>
          <div style={S.grid}>
            {[['Precio promedio (ejemplo)', money(result.avgPrice)], ['Rango de precios', money(result.minPrice) + " – " + money(result.maxPrice)], ['Volumen de ventas', result.volume], ['Tendencia', result.trend], ['Competencia', result.competition], ['Precio máx. de compra sugerido', money(num(result.maxBuyPrice))]].map(([k, val]) => (
              <div key={k} style={{ background: "#0D1B2A", borderRadius: 12, padding: 14 }}><div style={{ color: C.muted, fontSize: 13 }}>{k}</div><div style={{ fontSize: 22, fontWeight: 800, marginTop: 4 }}>{val}</div></div>
            ))}
          </div>
          <div style={{ marginTop: 18 }}><div style={S.label}>Estacionalidad (ejemplo)</div>
            <div style={{ display: "flex", gap: 4, alignItems: "flex-end", height: 70 }}>{result.seasonality.map((h, i) => <div key={i} style={{ flex: 1, height: h + "%", background: C.teal, borderRadius: 4, opacity: 0.45 + h / 200 }} />)}</div>
          </div>
          <button style={{ ...S.btn2, marginTop: 18 }} onClick={async () => setMsg(await onSave("productos_analizados", result.product + " (" + result.country + ")", { form, result }))}>💾 Guardar este análisis en mi cuenta</button>
        </div>
      )}
    </div>
  );
}

function CalcModule({ v, setV, onSave }) {
  const [nombre, setNombre] = useState("");
  const [msg, setMsg] = useState("");
  const set = (field, val) => setV((prev) => ({ ...prev, [field]: val }));
  const totalCost = num(v.productCost) + num(v.shipping) + num(v.customs) + num(v.otherFees);
  const margin = Math.min(95, Math.max(0, num(v.targetMargin)));
  const minSalePrice = margin < 100 ? totalCost / (1 - margin / 100) : 0;
  const sale = num(v.salePrice);
  const profit = sale - totalCost;
  const realMargin = sale > 0 ? (profit / sale) * 100 : 0;
  const roi = totalCost > 0 ? (profit / totalCost) * 100 : 0;
  const verdict = sale === 0 ? "Escribe tu precio de venta para ver el resultado." : profit <= 0 ? "⚠️ Con ese precio perderías dinero. Sube el precio o baja los costos." : realMargin >= 40 ? "✅ Margen saludable. Buen candidato a importar." : realMargin >= 20 ? "🟡 Margen justo. Revisa si puedes bajar costos." : "⚠️ Margen muy bajo para el riesgo de importar.";
  return (
    <div>
      <h2 style={S.h2}>🧮 Calculadora de Rentabilidad</h2>
      <p style={S.sub}>Cálculo real con tus números: escribe cada costo por separado (acepta decimales, ej.: 12.50) y mira tu ganancia al instante.</p>
      <Msg text={msg} />
      <div style={S.card}>
        <div style={S.grid}>
          <DecimalField label="Costo del producto ($)" value={v.productCost} onChange={(x) => set("productCost", x)} />
          <DecimalField label="Envío por unidad ($)" value={v.shipping} onChange={(x) => set("shipping", x)} />
          <DecimalField label="Aduana / aranceles ($)" value={v.customs} onChange={(x) => set("customs", x)} />
          <DecimalField label="Otros gastos ($)" value={v.otherFees} onChange={(x) => set("otherFees", x)} />
        </div>
        <div style={{ ...S.grid, marginTop: 14 }}>
          <div><label style={S.label}>Margen que quieres ganar: {margin}%</label>
            <input type="range" min="0" max="90" step="1" value={margin} onChange={(e) => set("targetMargin", e.target.value)} style={{ width: "100%" }} /></div>
          <DecimalField label="Tu precio de venta ($)" value={v.salePrice} onChange={(x) => set("salePrice", x)} placeholder="Ej.: 35.00" />
        </div>
      </div>
      <div style={S.card}>
        <div style={S.grid}>
          {[['Costo total por unidad', money(totalCost)], ['Precio mínimo para tu margen', money(minSalePrice)], ['Ganancia por unidad', money(profit)], ['Margen real', realMargin.toFixed(1) + "%"], ['ROI (retorno sobre costo)', roi.toFixed(1) + "%"]].map(([k, val]) => (
            <div key={k} style={{ background: "#0D1B2A", borderRadius: 12, padding: 14 }}><div style={{ color: C.muted, fontSize: 13 }}>{k}</div><div style={{ fontSize: 22, fontWeight: 800, marginTop: 4, color: k.includes("Ganancia") ? (profit > 0 ? C.teal : C.red) : C.ghost }}>{val}</div></div>
          ))}
        </div>
        <p style={{ lineHeight: 1.6 }}>{verdict}</p>
        <p style={{ color: C.muted, fontSize: 13, lineHeight: 1.6 }}>Cómo se calcula: costo total = producto + envío + aduana + otros. Precio mínimo = costo total ÷ (1 − margen). Ganancia = precio de venta − costo total.</p>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "flex-end" }}>
          <div style={{ flex: "1 1 220px" }}><TextField label="Nombre para guardar (opcional)" value={nombre} onChange={setNombre} placeholder="Ej.: Auriculares lote 100" /></div>
          <button style={S.btn} onClick={async () => setMsg(await onSave("calculos_rentabilidad", nombre || "Cálculo " + money(totalCost) + " → " + money(sale), { v, totalCost, minSalePrice, profit, realMargin, roi }))}>💾 Guardar cálculo</button>
        </div>
      </div>
    </div>
  );
}

const EXAMPLE_SUPPLIERS = [
  { id: 1, nombre: "Shenzhen Tech Co.", plataforma: "Alibaba", precio: "4.20", moq: "100", envio: "85.00", dias: "15", rating: "4.8", compared: true },
  { id: 2, nombre: "Guangzhou Trade Ltd.", plataforma: "DHgate", precio: "3.85", moq: "50", envio: "62.50", dias: "20", rating: "4.5", compared: true },
  { id: 3, nombre: "Yiwu Wholesale", plataforma: "1688", precio: "3.40", moq: "200", envio: "120.00", dias: "25", rating: "4.6", compared: true },
];
function CompareModule({ suppliers, setSuppliers, onSave }) {
  const [nombre, setNombre] = useState("");
  const [msg, setMsg] = useState("");
  const update = (id, field, val) => setSuppliers((list) => list.map((s) => (s.id === id ? { ...s, [field]: val } : s)));
  const unitTotal = (s) => num(s.precio) + (num(s.moq) > 0 ? num(s.envio) / num(s.moq) : 0);
  const compared = suppliers.filter((s) => s.compared);
  const best = compared.length ? Math.min(...compared.map(unitTotal)) : null;
  return (
    <div>
      <h2 style={S.h2}>⚖️ Comparador de Proveedores</h2>
      <p style={S.sub}>Edita los datos con las cotizaciones reales que te den tus proveedores. El costo por unidad incluye el envío repartido entre el pedido mínimo.</p>
      <div style={S.banner}>Los 3 proveedores iniciales son <strong>ejemplos editables</strong>. Sustitúyelos por tus cotizaciones reales y guarda la comparación en tu cuenta.</div>
      <Msg text={msg} />
      {suppliers.map((s) => (
        <div key={s.id} style={{ ...S.card, borderColor: best !== null && s.compared && unitTotal(s) === best ? C.teal : C.border }}>
          <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 8, marginBottom: 12 }}>
            <strong>{s.nombre || "Proveedor"} · {s.plataforma} {best !== null && s.compared && unitTotal(s) === best ? "🏆 Mejor costo" : ""}</strong>
            <span style={{ color: C.teal, fontWeight: 800 }}>{money(unitTotal(s))} / unidad puesta en destino</span>
          </div>
          <div style={S.grid}>
            <TextField label="Proveedor" value={s.nombre} onChange={(x) => update(s.id, "nombre", x)} />
            <TextField label="Plataforma" value={s.plataforma} onChange={(x) => update(s.id, "plataforma", x)} />
            <DecimalField label="Precio por unidad ($)" value={s.precio} onChange={(x) => update(s.id, "precio", x)} />
            <DecimalField label="Pedido mínimo (unidades)" value={s.moq} onChange={(x) => update(s.id, "moq", x)} />
            <DecimalField label="Envío total del pedido ($)" value={s.envio} onChange={(x) => update(s.id, "envio", x)} />
            <DecimalField label="Días de entrega" value={s.dias} onChange={(x) => update(s.id, "dias", x)} />
            <DecimalField label="Valoración (0-5)" value={s.rating} onChange={(x) => update(s.id, "rating", x)} />
          </div>
          <div style={{ display: "flex", gap: 16, marginTop: 14, flexWrap: "wrap" }}>
            <label style={{ fontSize: 14 }}><input type="checkbox" checked={s.compared} onChange={(e) => update(s.id, "compared", e.target.checked)} /> Incluir en la comparación</label>
            <button style={{ background: "none", border: "none", color: C.red, cursor: "pointer", fontSize: 14 }} onClick={() => setSuppliers((list) => list.filter((x) => x.id !== s.id))}>Eliminar</button>
          </div>
        </div>
      ))}
      <div style={S.card}>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "flex-end" }}>
          <button style={S.btn2} onClick={() => setSuppliers((list) => [...list, { id: Date.now(), nombre: "", plataforma: "", precio: "", moq: "", envio: "", dias: "", rating: "", compared: true }])}>➕ Añadir proveedor</button>
          <div style={{ flex: "1 1 220px" }}><TextField label="Nombre de la comparación" value={nombre} onChange={setNombre} placeholder="Ej.: Auriculares agosto" /></div>
          <button style={S.btn} onClick={async () => setMsg(await onSave("comparaciones_proveedores", nombre || "Comparación de " + suppliers.length + " proveedores", { suppliers }))}>💾 Guardar comparación</button>
        </div>
      </div>
    </div>
  );
}

const CARRIERS = [
  { name: "USPS", url: (c) => "https://tools.usps.com/go/TrackConfirmAction?tLabels=" + encodeURIComponent(c) },
  { name: "DHL", url: (c) => "https://www.dhl.com/us-en/home/tracking.html?tracking-id=" + encodeURIComponent(c) },
  { name: "FedEx", url: (c) => "https://www.fedex.com/fedextrack/?trknbr=" + encodeURIComponent(c) },
  { name: "UPS", url: (c) => "https://www.ups.com/track?tracknum=" + encodeURIComponent(c) },
  { name: "17TRACK (varios países)", url: (c) => "https://www.17track.net/en/track?nums=" + encodeURIComponent(c) },
];
function TrackingModule({ onSave }) {
  const [code, setCode] = useState("");
  const [showExample, setShowExample] = useState(false);
  const [msg, setMsg] = useState("");
  return (
    <div>
      <h2 style={S.h2}>📦 Tracking de Envíos</h2>
      <p style={S.sub}>Escribe tu código de seguimiento y consúltalo en la página oficial de la transportadora (datos reales, gratis).</p>
      <div style={S.banner}>Todavía no hay una fuente gratuita que traiga el estado dentro de esta página sin una clave de pago, así que no inventamos estados: te llevamos a la fuente oficial con tu código ya puesto.</div>
      <Msg text={msg} />
      <div style={S.card}>
        <TextField label="Código de seguimiento" value={code} onChange={setCode} placeholder="Ej.: 9400111899562123456789" />
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginTop: 16 }}>
          {CARRIERS.map((c) => (
            <button key={c.name} style={S.btn2} onClick={() => { if (!code.trim()) { setMsg("Escribe primero tu código de seguimiento."); return; } window.open(c.url(code.trim()), "_blank"); }}>Ver en {c.name} ↗</button>
          ))}
          <button style={S.btn} onClick={async () => { if (!code.trim()) { setMsg("Escribe primero tu código de seguimiento."); return; } setMsg(await onSave("tracking_guardados", code.trim(), { code: code.trim() })); }}>💾 Guardar código</button>
        </div>
      </div>
      <div style={S.card}>
        <button style={S.btn2} onClick={() => setShowExample(!showExample)}>{showExample ? "Ocultar ejemplo" : "Ver cómo se verá (ejemplo)"}</button>
        {showExample && (
          <div style={{ marginTop: 16 }}>
            <div style={S.banner}>Ejemplo ilustrativo: estos estados son inventados para mostrar el diseño, no son de un envío real.</div>
            {["✅ Entregado", "🚚 En reparto", "🏭 En centro de distribución", "✈️ Salió del país de origen", "📦 Recibido por la transportadora"].map((s) => <div key={s} style={{ padding: "10px 0", borderBottom: `1px solid ${C.border}` }}>{s}</div>)}
          </div>
        )}
      </div>
    </div>
  );
}

const TABLES = [
  { id: "productos_analizados", label: "📊 Productos analizados" },
  { id: "calculos_rentabilidad", label: "🧮 Cálculos de rentabilidad" },
  { id: "comparaciones_proveedores", label: "⚖️ Comparaciones de proveedores" },
  { id: "tracking_guardados", label: "📦 Códigos de tracking" },
];
function SavedModule({ user, requireAuth, onLoadCalc, onLoadSuppliers }) {
  const [data, setData] = useState({});
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState("");
  const load = async () => {
    if (!supabase || !user) return;
    setLoading(true);
    const out = {};
    for (const t of TABLES) {
      const { data: rows, error } = await supabase.from(t.id).select("*").order("created_at", { ascending: false });
      out[t.id] = error ? [] : rows;
    }
    setData(out); setLoading(false);
  };
  useEffect(() => { load(); }, [user]);
  if (!user) return (<div><h2 style={S.h2}>💾 Mis guardados</h2><p style={S.sub}>Crea tu cuenta gratis para guardar productos, cálculos, proveedores y códigos de tracking. Solo tú podrás verlos.</p><button style={S.btn} onClick={requireAuth}>Crear cuenta / Iniciar sesión</button></div>);
  const remove = async (table, id) => { const { error } = await supabase.from(table).delete().eq("id", id); if (error) setMsg("No se pudo eliminar: " + error.message); else { setMsg("Eliminado."); load(); } };
  return (
    <div>
      <h2 style={S.h2}>💾 Mis guardados</h2>
      <p style={S.sub}>Todo lo que guardes con tu cuenta ({user.email}). Nadie más puede verlo.</p>
      <Msg text={msg} />
      {loading && <p style={{ color: C.muted }}>Cargando…</p>}
      {TABLES.map((t) => (
        <div key={t.id} style={S.card}>
          <h3 style={{ marginTop: 0 }}>{t.label}</h3>
          {(!data[t.id] || data[t.id].length === 0) && <p style={{ color: C.muted, margin: 0 }}>Todavía no tienes nada guardado aquí.</p>}
          {(data[t.id] || []).map((row) => (
            <div key={row.id} style={{ display: "flex", justifyContent: "space-between", gap: 10, flexWrap: "wrap", padding: "10px 0", borderTop: `1px solid ${C.border}` }}>
              <span><strong>{row.titulo}</strong> <span style={{ color: C.muted, fontSize: 13 }}>· {new Date(row.created_at).toLocaleDateString("es")}</span></span>
              <span style={{ display: "flex", gap: 12 }}>
                {t.id === "calculos_rentabilidad" && row.datos && row.datos.v && <button style={{ background: "none", border: "none", color: C.teal, cursor: "pointer" }} onClick={() => onLoadCalc(row.datos.v)}>Abrir en calculadora</button>}
                {t.id === "comparaciones_proveedores" && row.datos && row.datos.suppliers && <button style={{ background: "none", border: "none", color: C.teal, cursor: "pointer" }} onClick={() => onLoadSuppliers(row.datos.suppliers)}>Abrir comparación</button>}
                <button style={{ background: "none", border: "none", color: C.red, cursor: "pointer" }} onClick={() => remove(t.id, row.id)}>Eliminar</button>
              </span>
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}

const TABS = [
  { id: "market", label: "📊 Mercado" },
  { id: "calc", label: "🧮 Rentabilidad" },
  { id: "compare", label: "⚖️ Proveedores" },
  { id: "tracking", label: "📦 Tracking" },
  { id: "saved", label: "💾 Mis guardados" },
];
export default function App() {
  const [tab, setTab] = useState("market");
  const [user, setUser] = useState(null);
  const [authOpen, setAuthOpen] = useState(false);
  const [authMode, setAuthMode] = useState("login");
  const [recovery, setRecovery] = useState(false);
  const [calcV, setCalcV] = useState({ productCost: "", shipping: "", customs: "", otherFees: "", targetMargin: "60", salePrice: "" });
  const [suppliers, setSuppliers] = useState(EXAMPLE_SUPPLIERS);
  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => setUser(data.session ? data.session.user : null));
    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      setUser(session ? session.user : null);
      if (event === "PASSWORD_RECOVERY") { setRecovery(true); setAuthOpen(true); }
    });
    return () => sub.subscription.unsubscribe();
  }, []);
  const requireAuth = () => { setAuthMode("register"); setAuthOpen(true); };
  const save = async (table, titulo, datos) => {
    if (!supabase) return "Falta configurar la conexión con Supabase.";
    if (!user) { requireAuth(); return "Crea tu cuenta o inicia sesión y vuelve a pulsar Guardar: quedará en tu cuenta."; }
    const { error } = await supabase.from(table).insert({ titulo, datos });
    return error ? "No se pudo guardar: " + error.message : "Guardado en tu cuenta ✓ Lo verás en «Mis guardados».";
  };
  return (
    <div style={S.page}>
      <header style={{ borderBottom: `1px solid ${C.border}`, background: "#0A1622" }}>
        <div style={{ ...S.wrap, padding: "16px", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <div style={{ fontSize: 34 }}>🌎</div>
            <div><div style={{ fontSize: 22, fontWeight: 900 }}>Importa <span style={{ color: C.teal }}>Inteligente</span></div>
            <div style={{ color: C.muted, fontSize: 13 }}>Importa con datos, no con corazonadas</div></div>
          </div>
          <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
            {user ? (<>
              <span style={{ color: C.muted, fontSize: 14 }}>Hola, {(user.user_metadata && user.user_metadata.full_name) || user.email}</span>
              <button style={S.btn2} onClick={async () => { await supabase.auth.signOut(); setTab("market"); }}>Salir</button>
            </>) : (<>
              <button style={S.btn2} onClick={() => { setAuthMode("login"); setAuthOpen(true); }}>Iniciar sesión</button>
              <button style={S.btn} onClick={() => { setAuthMode("register"); setAuthOpen(true); }}>Crear cuenta gratis</button>
            </>)}
          </div>
        </div>
        <nav style={{ ...S.wrap, padding: "0 16px 14px", display: "flex", gap: 8, overflowX: "auto" }}>
          {TABS.map((t) => (
            <button key={t.id} onClick={() => setTab(t.id)} style={{ whiteSpace: "nowrap", borderRadius: 999, padding: "10px 18px", cursor: "pointer", fontWeight: 700, fontSize: 15, border: `1px solid ${tab === t.id ? C.teal : C.border}`, background: tab === t.id ? C.teal : "transparent", color: tab === t.id ? "#04241D" : C.ghost }}>{t.label}</button>
          ))}
        </nav>
      </header>
      <main style={S.wrap}>
        {tab === "market" && <MarketModuleReal onSave={save} />}
        {tab === "calc" && <CalcModule v={calcV} setV={setCalcV} onSave={save} />}
        {tab === "compare" && <CompareModule suppliers={suppliers} setSuppliers={setSuppliers} onSave={save} />}
        {tab === "tracking" && <TrackingModule onSave={save} />}
        {tab === "saved" && <SavedModule user={user} requireAuth={requireAuth} onLoadCalc={(v) => { setCalcV(v); setTab("calc"); }} onLoadSuppliers={(list) => { setSuppliers(list); setTab("compare"); }} />}
        <footer style={{ color: C.muted, fontSize: 13, lineHeight: 1.6, marginTop: 28 }}>
          Qué es real hoy: tu cuenta, tus guardados, la calculadora con tus números, el comparador con tus cotizaciones y la consulta de tracking en la transportadora oficial. Qué sigue de ejemplo: los datos de Mercado y la línea de tiempo de Tracking, marcados como ejemplo hasta conectar una fuente de datos real.
        </footer>
      </main>
      {authOpen && <AuthModal mode0={authMode} recovery={recovery} onClose={() => { setAuthOpen(false); setRecovery(false); }} />}
    </div>
  );
}
