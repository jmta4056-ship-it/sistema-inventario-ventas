import { useMemo, useState, type FormEvent, type ReactNode } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { SafeAreaTopScrim } from "@hatch/space-sdk/client";
import { actionFields } from "@hatch/space-sdk/fields" with { type: "macro" };
import type { Actions } from "../../server/src/actions";
import { api } from "./api";
import { Package, ShoppingCart, Shield, Brain, KeyRound, LayoutDashboard, Plus, Trash2, AlertTriangle, CheckCircle2, ScanSearch, Activity, Store, Landmark, Database, ShieldAlert, BellRing, Bug, Keyboard, Wifi, MailWarning, MousePointerClick, Users, FileWarning, Lock, Send } from "lucide-react";

const FIELDS = actionFields<typeof Actions>();
type Tab = "tablero" | "proyecto" | "datos" | "riesgos" | "inventario" | "ventas" | "accesos" | "seguridad" | "prevencion";
const money = (c: number) => `$${(c / 100).toLocaleString("es-MX", { minimumFractionDigits: 2 })}`;
const sevColor: Record<string, string> = { critica: "bg-red-100 text-red-800 border-red-300", alta: "bg-orange-100 text-orange-800 border-orange-300", media: "bg-amber-100 text-amber-800 border-amber-300", baja: "bg-emerald-100 text-emerald-800 border-emerald-300" };

function Section({ title, badge, children }: { title: string; badge?: string; children: ReactNode }) {
  return (
    <div className="bg-[var(--surface)] border border-[var(--border)] rounded-2xl p-4 md:p-5">
      <div className="flex flex-wrap items-center gap-2 mb-3">
        <h3 className="font-display font-bold text-base">{title}</h3>
        {badge && <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-[#14342B] text-white">{badge}</span>}
      </div>
      {children}
    </div>
  );
}

function Th({ children }: { children: ReactNode }) { return <th className="text-left font-bold px-2 py-2 border-b border-[var(--border)] whitespace-nowrap">{children}</th>; }
function Td({ children, colSpan }: { children: ReactNode; colSpan?: number }) { return <td colSpan={colSpan} className="px-2 py-2 border-b border-[var(--border)] align-top">{children}</td>; }
function TableWrap({ children }: { children: ReactNode }) { return <div className="overflow-x-auto -mx-1 px-1"><table className="w-full text-[13px] leading-snug min-w-[520px]">{children}</table></div>; }
const p = "text-sm text-[var(--dim)] leading-relaxed";

// Diagrama FODA con el mismo diseño visual de la documentación: franja azul
// oscuro «ANÁLISIS FODA», cruz azul, círculo central FODA en 4 colores y los
// cuatro cuadrantes con los factores reales de la comercializadora.
function FodaDiagram() {
  const navy = "#2E4257";
  const quads: { title: string; letter: string; color: string; items: string[] }[] = [
    { title: "Fortalezas", letter: "F", color: "#B3402F", items: [
      "Cartera local fiel y rutas consolidadas en 5 municipios de la zona oriente",
      "CEDIS propio de 2,500 m² y flota propia de 18 unidades de reparto",
      "Surtido amplio: más de 3,800 SKU de abarrotes, limpieza y cuidado personal",
      "Crédito a 7 y 15 días al medio mayoreo y trato directo con el cliente de tiendita",
    ] },
    { title: "Oportunidades", letter: "O", color: "#6E7F6B", items: [
      "Crecimiento de tienditas y comercios de barrio en la zona oriente, que buscan un mayorista cercano",
      "Clientes que piden ordenar y pagar en digital sin ir al mostrador",
      "Mejores precios y promociones de proveedores a cambio de datos de venta confiables",
      "Programas de apoyo a la digitalización y al financiamiento de las pymes",
    ] },
    { title: "Debilidades", letter: "D", color: "#6886A5", items: [
      "Ventas concentradas en mostrador y teléfono; pocos clientes usan el pedido por aplicación",
      "Un solo CEDIS: un paro en esa sede detiene el surtido y el reparto de toda la zona",
      "Inventario muy amplio: capital de trabajo detenido en almacén y mermas",
    ] },
    { title: "Amenazas", letter: "A", color: "#C39A1B", items: [
      "Competencia de cadenas y plataformas mayoristas en línea, que compiten por precio",
      "Aumento de precios de abarrotes y proveedores, que aprieta el margen y el bolsillo del cliente",
      "Inseguridad en las rutas de reparto: robo de mercancía y de unidades",
      "Clientes que se atrasan en el crédito o reducen sus pedidos cuando baja la venta en sus tiendas",
    ] },
  ];
  return (
    <figure className="mt-4 rounded-xl overflow-hidden border border-[#E4DED2]" aria-label="Diagrama de análisis FODA de la comercializadora">
      <div className="text-center text-white font-display font-bold tracking-[0.25em] text-lg md:text-xl py-3 px-4" style={{ backgroundColor: navy }}>ANÁLISIS FODA</div>
      <div className="relative bg-[#FAF7F1] text-[#33424F] px-4 py-6 md:px-8 md:py-10">
        <div aria-hidden="true" className="hidden md:block absolute left-1/2 top-0 bottom-0 w-[10px] -translate-x-1/2" style={{ backgroundColor: navy }} />
        <div aria-hidden="true" className="hidden md:block absolute top-1/2 left-0 right-0 h-[10px] -translate-y-1/2" style={{ backgroundColor: navy }} />
        <div className="relative z-10 mx-auto mb-6 w-44 h-44 md:absolute md:left-1/2 md:top-1/2 md:-translate-x-1/2 md:-translate-y-1/2 md:mb-0 md:w-52 md:h-52">
          <svg viewBox="0 0 200 200" className="w-full h-full" role="img" aria-label="Círculo FODA dividido en cuatro colores">
            <path d="M 5 100 A 95 95 0 0 1 100 5 L 100 38 A 62 62 0 0 0 38 100 Z" fill="#B3402F" />
            <path d="M 100 5 A 95 95 0 0 1 195 100 L 162 100 A 62 62 0 0 0 100 38 Z" fill="#6E7F6B" />
            <path d="M 195 100 A 95 95 0 0 1 100 195 L 100 162 A 62 62 0 0 0 162 100 Z" fill="#C39A1B" />
            <path d="M 100 195 A 95 95 0 0 1 5 100 L 38 100 A 62 62 0 0 0 100 162 Z" fill="#6886A5" />
            <circle cx="100" cy="100" r="60" fill="#FFFFFF" />
            <text x="100" y="113" textAnchor="middle" fontSize="30" fontWeight="800" fill={navy} fontFamily="Montserrat, system-ui, sans-serif">FODA</text>
          </svg>
        </div>
        <div className="relative grid md:grid-cols-2 gap-8 md:gap-x-60 md:gap-y-24">
          {quads.map(q => (
            <div key={q.title} className="relative">
              <span aria-hidden="true" className="absolute -top-7 right-0 text-[104px] leading-none font-display font-extrabold select-none pointer-events-none" style={{ color: q.color, opacity: 0.1 }}>{q.letter}</span>
              <h4 className="relative font-display font-extrabold tracking-wide text-base md:text-lg uppercase flex items-center gap-2" style={{ color: navy }}>
                <span aria-hidden="true" className="inline-block w-3 h-3 rounded-sm shrink-0" style={{ backgroundColor: q.color }} />{q.title}
              </h4>
              <ul className="relative mt-2 space-y-1.5 text-sm leading-snug list-disc ml-5">
                {q.items.map(item => <li key={item}>{item}</li>)}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </figure>
  );
}

export function App() {
  const [tab, setTab] = useState<Tab>("tablero");
  const qc = useQueryClient();
  const dash = useQuery({ queryKey: ["dash"], queryFn: () => api.getDashboard({}) });
  const products = useQuery({ queryKey: ["products"], queryFn: () => api.listProducts({ limit: 100 }) });
  const sales = useQuery({ queryKey: ["sales"], queryFn: () => api.listSales({ limit: 100 }) });
  const users = useQuery({ queryKey: ["users"], queryFn: () => api.listUsers({}) });
  const logs = useQuery({ queryKey: ["logs"], queryFn: () => api.listAccessLogs({ limit: 100 }) });
  const scans = useQuery({ queryKey: ["scans"], queryFn: () => api.listScanRuns({ limit: 20 }) });
  const alerts = useQuery({ queryKey: ["alerts"], queryFn: () => api.listAlerts({ limit: 50 }) });

  const invalidate = () => { qc.invalidateQueries(); };

  // product form
  const [sku, setSku] = useState(""); const [pname, setPname] = useState(""); const [cat, setCat] = useState("Abarrotes"); const [stock, setStock] = useState("20"); const [minStock, setMinStock] = useState("5"); const [price, setPrice] = useState("25"); const [cost, setCost] = useState("18"); const [supplier, setSupplier] = useState(""); const [prodErr, setProdErr] = useState("");
  const createProduct = useMutation({ mutationFn: async () => await api.createProduct({ sku, name: pname, category: cat, stock: Number(stock) || 0, minStock: Number(minStock) || 0, price: Number(price) || 0, cost: Number(cost) || 0, supplier }), onSuccess: () => { setSku(""); setPname(""); invalidate(); }, onError: (e) => setProdErr(e instanceof Error ? e.message : "Error al guardar") });
  const delProduct = useMutation({ mutationFn: async (id: number) => await api.deleteProduct({ id }), onSuccess: invalidate });

  // sale form
  const [saleProd, setSaleProd] = useState(""); const [saleQty, setSaleQty] = useState("1"); const [customer, setCustomer] = useState(""); const [pay, setPay] = useState("Efectivo"); const [soldBy, setSoldBy] = useState("admin"); const [saleMsg, setSaleMsg] = useState("");
  const createSale = useMutation({ mutationFn: async () => await api.createSale({ productId: Number(saleProd), quantity: Number(saleQty) || 1, customer: customer || "Público general", paymentMethod: pay, soldBy }), onSuccess: (r) => { setSaleMsg(`Venta registrada · Total ${money(r.totalCents)}`); invalidate(); }, onError: (e) => setSaleMsg(e instanceof Error ? e.message : "Error en la venta") });

  // user + login
  const [uUser, setUUser] = useState(""); const [uName, setUName] = useState(""); const [uRole, setURole] = useState<"admin" | "vendedor" | "almacen" | "auditor">("vendedor"); const [uPass, setUPass] = useState(""); const [userMsg, setUserMsg] = useState("");
  const createUser = useMutation({ mutationFn: async () => await api.createUser({ username: uUser, displayName: uName, role: uRole, passwordLabel: uPass }), onSuccess: (r) => { setUserMsg(r.isWeak ? "Usuario creado · OJO: contraseña débil, la IA 1 la va a marcar como crítica" : "Usuario creado con contraseña aceptable"); setUUser(""); setUName(""); setUPass(""); invalidate(); }, onError: (e) => setUserMsg(e instanceof Error ? e.message : "Error") });
  const [lUser, setLUser] = useState(""); const [lPass, setLPass] = useState(""); const [lIp, setLIp] = useState("192.168.1.10"); const [loginMsg, setLoginMsg] = useState("");
  const doLogin = useMutation({ mutationFn: async () => await api.simulateLogin({ username: lUser, passwordAttempt: lPass, ip: lIp }), onSuccess: (r) => { setLoginMsg((r.success ? "✓ " : "✕ ") + r.message); invalidate(); }, onError: (e) => setLoginMsg(e instanceof Error ? e.message : "Error") });

  // Prevención: entradas (7 amenazas) y salidas (DLP)
  const [threatType, setThreatType] = useState<"ingenieria_social" | "phishing" | "popups" | "email_bombing" | "keylogger" | "mitm" | "malware">("phishing");
  const [thChannel, setThChannel] = useState("Correo electrónico"); const [thOrigin, setThOrigin] = useState(""); const [thContent, setThContent] = useState(""); const [thQty, setThQty] = useState("1"); const [thBy, setThBy] = useState("admin"); const [thErr, setThErr] = useState("");
  const detectThreat = useMutation({ mutationFn: async () => await api.detectInboundThreat({ threatType, channel: thChannel, origin: thOrigin, content: thContent, quantity: Number(thQty) || 1, reportedBy: thBy }), onSuccess: () => { invalidate(); }, onError: (e) => setThErr(e instanceof Error ? e.message : "Error al analizar la entrada") });
  const [egData, setEgData] = useState<"clientes_credito" | "ventas_finanzas" | "inventario_precios" | "contrasenas_credenciales" | "nominas_personal" | "reporte_general">("clientes_credito");
  const [egCount, setEgCount] = useState("120"); const [egDest, setEgDest] = useState<"correo_interno" | "correo_externo" | "usb" | "nube_personal" | "whatsapp" | "descarga_local" | "impresion">("correo_externo"); const [egDetail, setEgDetail] = useState(""); const [egBy, setEgBy] = useState("admin"); const [egJust, setEgJust] = useState(""); const [egErr, setEgErr] = useState("");
  const checkEgress = useMutation({ mutationFn: async () => await api.checkDataEgress({ dataType: egData, recordsCount: Number(egCount) || 1, destinationType: egDest, destinationDetail: egDetail, requestedBy: egBy, justification: egJust }), onSuccess: () => { invalidate(); }, onError: (e) => setEgErr(e instanceof Error ? e.message : "Error al revisar la salida") });

  const [scanErr, setScanErr] = useState(""); const [anomalyErr, setAnomalyErr] = useState("");
  const runScan = useMutation({ mutationFn: async () => await api.runVulnScan({}), onMutate: () => setScanErr(""), onSuccess: invalidate, onSettled: invalidate, onError: () => setScanErr("El escaneo tardó en confirmarse. Abajo, en el historial, revisa si apareció tu escaneo: si sí, ya quedó guardado. Si no, inténtalo de nuevo.") });
  const runAnomaly = useMutation({ mutationFn: async () => await api.runAnomalyDetection({}), onMutate: () => setAnomalyErr(""), onSuccess: invalidate, onSettled: invalidate, onError: () => setAnomalyErr("El análisis tardó en confirmarse. Revisa las alertas de abajo: si hay nuevas, ya quedó guardado. Si no, inténtalo de nuevo.") });
  const resolveAlert = useMutation({ mutationFn: async (id: number) => await api.resolveAlert({ id }), onSuccess: invalidate });

  const lastFindings = (() => { try { const j = scans.data?.runs[0]?.findingsJson; return j ? JSON.parse(j) as { id: string; title: string; severity: string; category: string; description: string; recommendation: string; owasp: string }[] : []; } catch { return []; } })();

  // ---- Tablero: filtros y drill-down (Ítem 3) ----
  const [period, setPeriod] = useState<"hoy" | "7d" | "30d" | "todo">("todo");
  const [payFilter, setPayFilter] = useState<string>("todos");
  const [drill, setDrill] = useState<"productos" | "stock" | "ventas" | "alertas" | null>(null);

  const derived = useMemo(() => {
    const allSales = sales.data?.sales ?? [];
    const now = Date.now();
    const from = period === "hoy" ? now - 24 * 3600e3 : period === "7d" ? now - 7 * 24 * 3600e3 : period === "30d" ? now - 30 * 24 * 3600e3 : 0;
    const inPeriod = allSales.filter(s => new Date(s.createdAt).getTime() >= from);
    const filtered = payFilter === "todos" ? inPeriod : inPeriod.filter(s => s.paymentMethod === payFilter);
    const totalCents = filtered.reduce((a, s) => a + s.totalCents, 0);
    const ticket = filtered.length ? Math.round(totalCents / filtered.length) : 0;
    const prods = products.data?.products ?? [];
    const marginPct = prods.length ? Math.round(prods.reduce((a, pr) => a + (pr.priceCents > 0 ? (pr.priceCents - pr.costCents) / pr.priceCents : 0), 0) / prods.length * 100) : 0;
    const invValue = prods.reduce((a, pr) => a + pr.costCents * pr.stock, 0);
    const weakUsers = (users.data?.users ?? []).filter(u => u.isWeakPassword === 1).length;
    const allAlerts = alerts.data?.alerts ?? [];
    const resolvedPct = allAlerts.length ? Math.round(allAlerts.filter(a => a.resolved === 1).length / allAlerts.length * 100) : 100;
    const byPay = ["Efectivo", "Tarjeta", "Transferencia", "Crédito tienda"].map(m => ({ m, n: inPeriod.filter(s => s.paymentMethod === m).length, total: inPeriod.filter(s => s.paymentMethod === m).reduce((a, s) => a + s.totalCents, 0) })).filter(x => x.n > 0);
    return { filtered, totalCents, ticket, marginPct, invValue, weakUsers, resolvedPct, byPay };
  }, [sales.data, products.data, users.data, alerts.data, period, payFilter]);

  const tabs: { id: Tab; label: string; icon: ReactNode }[] = [
    { id: "tablero", label: "Tablero", icon: <LayoutDashboard size={18} /> },
    { id: "proyecto", label: "Proyecto", icon: <Landmark size={18} /> },
    { id: "datos", label: "Datos", icon: <Database size={18} /> },
    { id: "riesgos", label: "Riesgos", icon: <ShieldAlert size={18} /> },
    { id: "inventario", label: "Inventario", icon: <Package size={18} /> },
    { id: "ventas", label: "Ventas", icon: <ShoppingCart size={18} /> },
    { id: "accesos", label: "Accesos", icon: <KeyRound size={18} /> },
    { id: "seguridad", label: "Seguridad IA", icon: <Shield size={18} /> },
    { id: "prevencion", label: "Prevención", icon: <BellRing size={18} /> },
  ];

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)] pb-24">
      <SafeAreaTopScrim backgroundColor="var(--bg)" />
      <header className="px-4 pt-4 pb-3 max-w-5xl mx-auto">
        <div className="flex items-start gap-3">
          <div className="w-11 h-11 rounded-xl bg-[#14342B] text-white grid place-items-center shrink-0"><Store size={22} /></div>
          <div>
            <h1 className="font-display font-extrabold text-xl leading-tight">Inventario y Ventas</h1>
            <p className="text-sm text-[var(--dim)]">Comercializadora La Central de Ixtapaluca · Sistema para pruebas de vulnerabilidades</p>
          </div>
        </div>
        <div className="flex gap-2 mt-4 overflow-x-auto pb-1" role="tablist" aria-label="Secciones">
          {tabs.map(t => (
            <button key={t.id} role="tab" aria-selected={tab === t.id} onClick={() => setTab(t.id)} className={`flex items-center gap-2 px-3 py-2 rounded-full border text-sm font-semibold whitespace-nowrap min-h-[40px] ${tab === t.id ? "bg-[#14342B] text-white border-[#14342B]" : "bg-[var(--surface)] border-[var(--border)]"}`}>{t.icon}{t.label}</button>
          ))}
        </div>
      </header>

      <main className="px-4 max-w-5xl mx-auto space-y-4">
        {tab === "tablero" && (
          <section aria-label="Tablero" className="space-y-3">
            <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filtros del tablero">
              <span className="text-sm font-bold mr-1">Periodo:</span>
              {([["hoy", "Hoy"], ["7d", "7 días"], ["30d", "30 días"], ["todo", "Todo"]] as const).map(([v, l]) => (
                <button key={v} onClick={() => setPeriod(v)} aria-pressed={period === v} className={`px-3 py-1.5 rounded-full border text-sm font-semibold min-h-[36px] ${period === v ? "bg-[#14342B] text-white border-[#14342B]" : "bg-[var(--surface)] border-[var(--border)]"}`}>{l}</button>
              ))}
              <label className="text-sm font-medium ml-2">Pago
                <select aria-label="Filtrar ventas por método de pago" value={payFilter} onChange={e => setPayFilter(e.target.value)} className="ml-2 border border-[var(--border)] rounded-lg px-2 py-1.5 bg-[var(--surface)]">
                  <option value="todos">Todos</option><option>Efectivo</option><option>Tarjeta</option><option>Transferencia</option><option>Crédito tienda</option>
                </select>
              </label>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {[
                { key: "productos" as const, label: "Productos", value: dash.data?.totalProducts ?? "—", sub: `${dash.data?.totalStockUnits ?? 0} unidades en stock` },
                { key: "ventas" as const, label: "Ventas (filtro activo)", value: money(derived.totalCents), sub: `${derived.filtered.length} operaciones · Ticket prom. ${money(derived.ticket)}` },
                { key: "stock" as const, label: "Stock bajo", value: dash.data?.lowStockCount ?? "—", sub: `Valor inventario a costo: ${money(derived.invValue)}` },
                { key: "alertas" as const, label: "Alertas abiertas", value: dash.data?.openAlerts ?? 0, sub: `${derived.resolvedPct}% de alertas resueltas` },
              ].map(c => (
                <button key={c.key} onClick={() => setDrill(drill === c.key ? null : c.key)} aria-expanded={drill === c.key} className={`text-left bg-[var(--surface)] border rounded-2xl p-4 ${drill === c.key ? "border-[#14342B] border-2" : "border-[var(--border)]"}`}>
                  <p className="text-xs text-[var(--dim)] font-semibold uppercase tracking-wide">{c.label}</p>
                  <p className="font-display text-2xl font-extrabold mt-1">{c.value}</p>
                  <p className="text-xs text-[var(--dim)]">{c.sub} · <span className="underline">ver detalle</span></p>
                </button>
              ))}
            </div>

            {drill === "productos" && (
              <Section title="Drill-down · Productos por categoría">
                {products.data?.products.length === 0 && <p className={p}>Sin productos capturados todavía. Captura el primero en Inventario.</p>}
                <div className="space-y-1">{[...new Set((products.data?.products ?? []).map(pr => pr.category))].map(catg => { const rows = (products.data?.products ?? []).filter(pr => pr.category === catg); return <p key={catg} className="text-sm border-b border-[var(--border)] py-1.5"><strong>{catg}:</strong> {rows.length} producto(s) · {rows.reduce((a, r) => a + r.stock, 0)} unidades · Valor a costo {money(rows.reduce((a, r) => a + r.costCents * r.stock, 0))}</p>; })}</div>
              </Section>
            )}
            {drill === "stock" && (
              <Section title="Drill-down · Productos con stock bajo (alerta automática)">
                {(products.data?.products ?? []).filter(pr => pr.stock <= pr.minStock).length === 0 && <p className={p}>Ningún producto está en su mínimo. El sistema marca en rojo y suma aquí cualquier producto que llegue a su stock mínimo.</p>}
                {(products.data?.products ?? []).filter(pr => pr.stock <= pr.minStock).map(pr => <p key={pr.id} className="text-sm border-b border-[var(--border)] py-1.5"><strong>{pr.name}</strong> ({pr.sku}) · Stock {pr.stock} / mínimo {pr.minStock} · Proveedor: {pr.supplier || "—"} · Reorden sugerida: {Math.max(pr.minStock * 3 - pr.stock, 0)} unidades</p>)}
              </Section>
            )}
            {drill === "ventas" && (
              <Section title="Drill-down · Ventas por método de pago">
                {derived.byPay.length === 0 && <p className={p}>Sin ventas en el periodo y filtro seleccionados.</p>}
                {derived.byPay.map(x => <p key={x.m} className="text-sm border-b border-[var(--border)] py-1.5"><strong>{x.m}:</strong> {x.n} venta(s) · {money(x.total)}</p>)}
                <p className={`${p} mt-2`}>Margen promedio del catálogo (precio − costo): <strong className="text-[var(--text)]">{derived.marginPct}%</strong>. Este KPI alimenta las decisiones de compras y precios de Dirección (pestaña Proyecto).</p>
              </Section>
            )}
            {drill === "alertas" && (
              <Section title="Drill-down · Alertas abiertas de las IAs">
                {(alerts.data?.alerts ?? []).filter(a => a.resolved === 0).length === 0 && <p className={p}>Sin alertas abiertas. Corre las IAs en Seguridad IA después de simular ataques en Accesos.</p>}
                {(alerts.data?.alerts ?? []).filter(a => a.resolved === 0).slice(0, 8).map(a => <p key={a.id} className="text-sm border-b border-[var(--border)] py-1.5"><span className={`text-[11px] font-bold px-2 py-0.5 rounded-full border ${sevColor[a.severity] ?? sevColor.media}`}>{a.severity.toUpperCase()}</span> <strong>{a.title}</strong> · {a.source}</p>)}
              </Section>
            )}

            <div className="grid md:grid-cols-3 gap-3">
              <div className="bg-[var(--surface)] border border-[var(--border)] rounded-2xl p-4">
                <p className="text-xs text-[var(--dim)] font-semibold uppercase tracking-wide">KPI negocio · Ventas de hoy</p>
                <p className="font-display text-2xl font-extrabold mt-1">{dash.data ? money(dash.data.salesTodayCents) : "—"}</p>
                <p className="text-xs text-[var(--dim)]">{dash.data?.salesTodayCount ?? 0} operaciones · Total histórico {dash.data ? money(dash.data.totalSalesCents) : "—"}</p>
              </div>
              <div className="bg-[var(--surface)] border border-[var(--border)] rounded-2xl p-4">
                <p className="text-xs text-[var(--dim)] font-semibold uppercase tracking-wide">KPI seguridad · Riesgo último escaneo</p>
                <p className="font-display text-2xl font-extrabold mt-1">{dash.data?.lastScanRisk ?? "—"}{dash.data?.lastScanRisk != null ? "/100" : ""}</p>
                <p className="text-xs text-[var(--dim)]">Objetivo del programa: ALE residual ≤ $400,000/año (pestaña Riesgos) · {dash.data?.lastScanAt ? `Último: ${new Date(dash.data.lastScanAt).toLocaleString("es-MX")}` : "Sin escaneo aún"}</p>
              </div>
              <div className="bg-[var(--surface)] border border-[var(--border)] rounded-2xl p-4">
                <p className="text-xs text-[var(--dim)] font-semibold uppercase tracking-wide">KRI · Intentos fallidos hoy</p>
                <p className="font-display text-2xl font-extrabold mt-1">{dash.data?.failedLoginsToday ?? 0}</p>
                <p className="text-xs text-[var(--dim)]">{derived.weakUsers} usuario(s) con contraseña débil · Umbral de alerta: ≥ 5 fallos/día</p>
              </div>
            </div>

            <div className="grid md:grid-cols-3 gap-3">
              <div className="bg-[var(--surface)] border-2 border-red-200 rounded-2xl p-4">
                <p className="text-xs text-[var(--dim)] font-semibold uppercase tracking-wide flex items-center gap-1"><BellRing size={14} /> Prevención · Entradas hoy</p>
                <p className="font-display text-2xl font-extrabold mt-1">{dash.data?.threatEventsToday ?? 0}</p>
                <p className="text-xs text-[var(--dim)]">Ingeniería social, phishing, pop-ups, email bombing, keyloggers, MITM y malware reportados hoy. <button onClick={() => setTab("prevencion")} className="underline font-bold text-[var(--text)]">Ir a Prevención</button></p>
              </div>
              <div className="bg-[var(--surface)] border-2 border-amber-200 rounded-2xl p-4">
                <p className="text-xs text-[var(--dim)] font-semibold uppercase tracking-wide flex items-center gap-1"><Lock size={14} /> DLP · Salidas bloqueadas hoy</p>
                <p className="font-display text-2xl font-extrabold mt-1">{dash.data?.egressBlockedToday ?? 0}</p>
                <p className="text-xs text-[var(--dim)]">Intentos de sacar información a correo externo, USB, WhatsApp o nube personal que el programa detuvo y alertó.</p>
              </div>
              <div className="bg-[var(--surface)] border border-[var(--border)] rounded-2xl p-4">
                <p className="text-xs text-[var(--dim)] font-semibold uppercase tracking-wide">Alertas de prevención abiertas</p>
                <p className="font-display text-2xl font-extrabold mt-1">{dash.data?.preventionAlertsOpen ?? 0}</p>
                <p className="text-xs text-[var(--dim)]">Generadas por Prevención (entradas) y DLP (salidas). Se resuelven en Seguridad IA / Prevención.</p>
              </div>
            </div>

            <div className="bg-[#14342B] text-white rounded-2xl p-5">
              <div className="flex items-center gap-2"><Shield size={20} /><h2 className="font-display font-bold text-lg">Narrativa visual · ¿qué está pasando?</h2></div>
              <p className="text-sm opacity-90 mt-2">
                {(dash.data?.lowStockCount ?? 0) > 0
                  ? `Operación: hay ${dash.data?.lowStockCount} producto(s) en stock bajo que amenazan la continuidad de venta del día. `
                  : "Operación: el inventario no presenta quiebres en este momento. "}
                {(dash.data?.openAlerts ?? 0) > 0
                  ? `Seguridad: quedan ${dash.data?.openAlerts} alerta(s) abierta(s) generadas automáticamente por las IAs; cada una trae recomendación y se cierra con el botón Resolver en Seguridad IA. `
                  : "Seguridad: no hay alertas abiertas; corre un escaneo nuevo tras cada cambio de usuarios o de inventario. "}
                {(dash.data?.failedLoginsToday ?? 0) >= 5
                  ? "Atención: los intentos fallidos de hoy superaron el umbral del KRI (≥ 5): revisa Accesos y corre la IA 2."
                  : "Los accesos de hoy están dentro del umbral normal del KRI de autenticación."}
              </p>
              <div className="flex flex-wrap gap-2 mt-4">
                <button onClick={() => setTab("seguridad")} className="bg-white text-[#14342B] px-4 py-2 rounded-full font-bold text-sm min-h-[40px]">Ir a Seguridad IA</button>
                <button onClick={() => setTab("riesgos")} className="border border-white/50 px-4 py-2 rounded-full font-bold text-sm min-h-[40px]">Ver riesgos y controles</button>
                <button onClick={() => setTab("ventas")} className="border border-white/50 px-4 py-2 rounded-full font-bold text-sm min-h-[40px]">Registrar venta</button>
              </div>
            </div>

            <Section title="Cómo usarlo para tu entrega">
              <ol className="list-decimal ml-5 text-sm space-y-1 text-[var(--dim)]">
                <li><strong className="text-[var(--text)]">Proyecto</strong> (Ítem 1): organización, objetivos SMART, FODA monetizado, finanzas (ROI/VPN/TIR) y hoja de ruta.</li>
                <li><strong className="text-[var(--text)]">Datos</strong> (Ítem 2): fuentes, modelo entidad-relación, diccionario, ETL y gobierno del dato ISO 8000.</li>
                <li><strong className="text-[var(--text)]">Riesgos</strong> (Ítem 4): activos valuados, ALE/SLE/ARO, STRIDE, controles ISO 27001 / NIST CSF / MITRE y Zero Trust.</li>
                <li>Captura productos, registra ventas y simula ataques en Accesos; luego corre las dos IAs en <strong className="text-[var(--text)]">Seguridad IA</strong> (Ítem 5) y captura métricas y hallazgos.</li>
              </ol>
            </Section>
          </section>
        )}

        {tab === "proyecto" && (
          <section aria-label="Proyecto y organización" className="space-y-4">
            <Section title="1. La organización, formalmente" badge="Ítem 1 · 15 pts">
              <p className={p}><strong className="text-[var(--text)]">Comercializadora La Central de Ixtapaluca, S.A. de C.V.</strong> — empresa simulada de mediana complejidad, fundada en 2009, con domicilio operativo en la zona industrial de Ixtapaluca, Estado de México. Comercializa más de 3,800 productos (SKU) de abarrotes, limpieza y cuidado personal. Atiende mayoreo en mostrador, medio mayoreo con crédito a 7 y 15 días, y pedidos por aplicación y teléfono para reparto en Ixtapaluca, Chalco, Valle de Chalco, Los Reyes La Paz y Chimalhuacán. Facturación anual de referencia: $148 millones MXN; 86 colaboradores; centro de distribución (CEDIS) de 2,500 m²; 18 unidades de reparto con telemetría GPS. Empresa simulada con fines académicos (TESI, Ciberseguridad IAD-2301).</p>
              <TableWrap><thead><tr><Th>Área funcional</Th><Th>Personal</Th><Th>Procesos críticos</Th><Th>Sistemas que usa</Th></tr></thead><tbody>
                <tr><Td>Dirección y Administración/Finanzas</Td><Td>14</Td><Td>Crédito, cobranza, contabilidad, nómina</Td><Td>ERP, banca en línea, suite ofimática</Td></tr>
                <tr><Td>Operaciones y Logística</Td><Td>42</Td><Td>Inventarios, surtido, rutas, mantenimiento</Td><Td>WMS, GPS, handhelds, básculas</Td></tr>
                <tr><Td>Comercial y Ventas</Td><Td>22</Td><Td>Mostrador, preventa, e-commerce, precios</Td><Td>POS, app de pedidos, CRM básico</Td></tr>
                <tr><Td>Tecnologías de la Información</Td><Td>5</Td><Td>Soporte, redes, respaldos, proveedores</Td><Td>Directorio, virtualización, nube</Td></tr>
                <tr><Td>Vigilancia y Servicios (apoyo)</Td><Td>3</Td><Td>Acceso al CEDIS, CCTV</Td><Td>CCTV, control de acceso</Td></tr>
              </tbody></TableWrap>
              <p className={`${p} mt-2`}><strong className="text-[var(--text)]">Infraestructura híbrida.</strong> <strong>En sitio:</strong> dos servidores virtualizados (ERP/POS y archivos/WMS), red LAN/Wi-Fi segmentada de forma básica, 24 terminales POS y de oficina, CCTV y enlace principal de fibra con respaldo 4G/5G. <strong>En nube:</strong> correo y colaboración en Microsoft 365, respaldo programado, tienda/pedidos en línea hospedada por proveedor y telemetría GPS en plataforma externa. <strong>Activos críticos:</strong> base de clientes con crédito, ERP/POS, inventarios, información financiera, plataforma de pedidos y reputación comercial local. Su valuación monetaria y riesgos están en la pestaña <strong>Riesgos</strong>.</p>
            </Section>

            <Section title="2. Objetivos SMART (medibles)" badge="Ítem 1">
              <TableWrap><thead><tr><Th>Objetivo</Th><Th>Específico y medible</Th><Th>Plazo</Th></tr></thead><tbody>
                <tr><Td><strong>Identidad segura</strong></Td><Td>100% de cuentas con MFA; 0 contraseñas compartidas en POS</Td><Td>Mes 3</Td></tr>
                <tr><Td><strong>Recuperación probada</strong></Td><Td>Respaldos 3-2-1; restauración probada mensual; RTO 4 h, RPO 1 h</Td><Td>Mes 4</Td></tr>
                <tr><Td><strong>Reducir phishing</strong></Td><Td>Tasa de clic en simulaciones &lt; 5%; reporte &gt; 70%</Td><Td>Mes 6</Td></tr>
                <tr><Td><strong>Reducir riesgo</strong></Td><Td>ALE residual ≤ $400,000 MXN anual</Td><Td>Mes 12</Td></tr>
                <tr><Td><strong>Datos confiables</strong></Td><Td>98% de registros maestros sin duplicados críticos</Td><Td>Mes 8</Td></tr>
                <tr><Td><strong>Detectar rápido</strong></Td><Td>MTTD &lt; 24 h y MTTR &lt; 72 h en incidentes P1</Td><Td>Mes 9</Td></tr>
              </tbody></TableWrap>
            </Section>

            <Section title="3. FODA de la comercializadora — matrices EFI y EFE" badge="Ítem 1">
              <p className={p}>Este FODA es de la comercializadora como negocio de abarrotes, no de su área de sistemas: las fortalezas y debilidades son internas y hablan de sus ventas, su surtido, su almacén, sus rutas, su crédito y sus clientes, y las oportunidades y amenazas son externas y hablan del mercado, la competencia, los precios y la zona donde reparte. Los riesgos de ciberseguridad (ransomware, phishing, pérdida de datos) no van en este FODA: se valoran en pesos en la pestaña <strong className="text-[var(--text)]">Riesgos</strong>. Cada factor recibe peso (importancia, suma 1.00) y calificación (1 a 4) y produce una puntuación ponderada. La matriz de Evaluación de Factores Internos (EFI) obtiene <strong className="text-[var(--text)]">2.69</strong> y la de Factores Externos (EFE) <strong className="text-[var(--text)]">2.71</strong>, ambas por encima del punto medio 2.50: la comercializadora tiene una base interna sólida —cartera, rutas y surtido— y un entorno aprovechable, pero le restan su dependencia del mostrador, operar con un solo CEDIS y el capital detenido en un inventario muy amplio.</p>
              <FodaDiagram />
              <div className="grid md:grid-cols-2 gap-4 mt-4">
                <div>
                  <h4 className="font-bold text-sm mb-1">Matriz EFI (factores internos)</h4>
                  <TableWrap><thead><tr><Th>Factor interno</Th><Th>Peso</Th><Th>Calif.</Th><Th>Ponderado</Th></tr></thead><tbody>
                    <tr><Td>F1. Cartera local fiel y rutas consolidadas en 5 municipios de la zona oriente</Td><Td>0.18</Td><Td>4</Td><Td>0.72</Td></tr>
                    <tr><Td>F2. CEDIS propio de 2,500 m² y flota propia de 18 unidades de reparto</Td><Td>0.16</Td><Td>3</Td><Td>0.48</Td></tr>
                    <tr><Td>F3. Surtido amplio: más de 3,800 SKU de abarrotes, limpieza y cuidado personal</Td><Td>0.15</Td><Td>3</Td><Td>0.45</Td></tr>
                    <tr><Td>F4. Crédito a 7 y 15 días al medio mayoreo y trato directo con el cliente de tiendita</Td><Td>0.14</Td><Td>3</Td><Td>0.42</Td></tr>
                    <tr><Td>D1. Ventas concentradas en mostrador y teléfono; pocos clientes usan el pedido por aplicación</Td><Td>0.14</Td><Td>2</Td><Td>0.28</Td></tr>
                    <tr><Td>D2. Un solo CEDIS: un paro en esa sede detiene el surtido y el reparto de toda la zona</Td><Td>0.12</Td><Td>1</Td><Td>0.12</Td></tr>
                    <tr><Td>D3. Inventario muy amplio: capital de trabajo detenido en almacén y mermas</Td><Td>0.11</Td><Td>2</Td><Td>0.22</Td></tr>
                    <tr><Td><strong>TOTAL EFI (pesos = 1.00)</strong></Td><Td>—</Td><Td>—</Td><Td><strong>2.69</strong></Td></tr>
                  </tbody></TableWrap>
                </div>
                <div>
                  <h4 className="font-bold text-sm mb-1">Matriz EFE (factores externos)</h4>
                  <TableWrap><thead><tr><Th>Factor externo</Th><Th>Peso</Th><Th>Calif.</Th><Th>Ponderado</Th></tr></thead><tbody>
                    <tr><Td>O1. Crecimiento de tienditas y comercios de barrio en la zona oriente, que buscan un mayorista cercano</Td><Td>0.16</Td><Td>4</Td><Td>0.64</Td></tr>
                    <tr><Td>O2. Clientes que piden ordenar y pagar en digital sin ir al mostrador</Td><Td>0.12</Td><Td>3</Td><Td>0.36</Td></tr>
                    <tr><Td>O3. Mejores precios y promociones de proveedores a cambio de datos de venta confiables</Td><Td>0.12</Td><Td>3</Td><Td>0.36</Td></tr>
                    <tr><Td>O4. Programas de apoyo a la digitalización y al financiamiento de las pymes</Td><Td>0.08</Td><Td>3</Td><Td>0.24</Td></tr>
                    <tr><Td>A1. Competencia de cadenas y plataformas mayoristas en línea, que compiten por precio</Td><Td>0.20</Td><Td>2</Td><Td>0.40</Td></tr>
                    <tr><Td>A2. Aumento de precios de abarrotes y proveedores, que aprieta el margen y el bolsillo del cliente</Td><Td>0.16</Td><Td>2</Td><Td>0.32</Td></tr>
                    <tr><Td>A3. Inseguridad en las rutas de reparto: robo de mercancía y de unidades</Td><Td>0.09</Td><Td>2</Td><Td>0.18</Td></tr>
                    <tr><Td>A4. Clientes que se atrasan en el crédito o reducen sus pedidos cuando baja la venta en sus tiendas</Td><Td>0.07</Td><Td>3</Td><Td>0.21</Td></tr>
                    <tr><Td><strong>TOTAL EFE (pesos = 1.00)</strong></Td><Td>—</Td><Td>—</Td><Td><strong>2.71</strong></Td></tr>
                  </tbody></TableWrap>
                </div>
              </div>
              <p className={`${p} mt-2`}><strong className="text-[var(--text)]">Estrategias derivadas.</strong> FO: usar la cartera fiel, las rutas consolidadas y el surtido completo para que el cliente de tiendita pida más por la aplicación y en una sola entrega lleve abarrotes, limpieza y cuidado personal, en lugar de surtirse con varios proveedores. DO: impulsar el pedido digital y preparar una operación de respaldo (surtido mínimo y reparto alterno) para no depender por completo del mostrador ni de un solo CEDIS. FA: defenderse de las cadenas y plataformas mayoristas con lo que ellas no dan: cercanía, entrega en ruta conocida, crédito a 7 y 15 días y trato directo, en vez de competir solo por precio. DA: cuidar el margen frente a la subida de precios negociando por volumen con proveedores, controlando las mermas y vigilando la cartera vencida, para que un paro o un atraso de pagos no detenga el reparto. Proteger esas ventas, ese crédito y esas rutas es lo que justifica el proyecto de seguridad de las secciones siguientes.</p>
            </Section>

            <Section title="4. Propuesta de valor y monetización" badge="Ítem 1">
              <p className={p}><strong className="text-[var(--text)]">Propuesta de valor diferenciada:</strong> «Que ningún ataque detenga un día de venta, ni comprometa el crédito de sus clientes». Frente a una consultora genérica o a comprar un antivirus empresarial, esta propuesta es la única construida sobre los números propios de la comercializadora: valora sus activos en $5,050,000 MXN, mide su pérdida esperada en $1,431,000 MXN al año y condiciona cada peso de inversión a bajar esa cifra a $385,000 MXN. Beneficios monetizados anuales al estabilizarse: reducción de ALE de <strong className="text-[var(--text)]">$1,046,000 MXN</strong> (de $1,431,000 a $385,000), ahorro por menos retrabajo y errores de inventario estimado en $120,000 MXN, y protección de la continuidad de facturación.</p>
              <p className={`${p} mt-2`}><strong className="text-[var(--text)]">Modelo de negocio:</strong> la empresa no vende seguridad; la monetiza como costo evitado (pérdidas que ya no ocurren), continuidad de ingresos (días de venta que no se pierden) y eficiencia (menos horas de corrección). Los costos operativos (OPEX) ya están neteados en los flujos anuales.</p>
              <div className="grid md:grid-cols-2 gap-4 mt-3">
                <div>
                  <h4 className="font-bold text-sm mb-1">CAPEX (inversión inicial)</h4>
                  <TableWrap><thead><tr><Th>Concepto</Th><Th>MXN</Th></tr></thead><tbody>
                    <tr><Td>Identidad, MFA y PAM</Td><Td>$210,000</Td></tr>
                    <tr><Td>Firewall y segmentación Zero Trust</Td><Td>$240,000</Td></tr>
                    <tr><Td>EDR y SIEM (implantación)</Td><Td>$260,000</Td></tr>
                    <tr><Td>Respaldos inmutables y almacenamiento</Td><Td>$190,000</Td></tr>
                    <tr><Td>Cifrado, hardening y consultoría</Td><Td>$150,000</Td></tr>
                    <tr><Td>Capacitación inicial y simulaciones</Td><Td>$100,000</Td></tr>
                    <tr><Td><strong>Total inversión inicial</strong></Td><Td><strong>$1,150,000</strong></Td></tr>
                  </tbody></TableWrap>
                </div>
                <div>
                  <h4 className="font-bold text-sm mb-1">OPEX (anual, ya descontado en los flujos netos)</h4>
                  <TableWrap><thead><tr><Th>Concepto</Th><Th>MXN/año</Th></tr></thead><tbody>
                    <tr><Td>Licencias EDR/SIEM y MFA</Td><Td>$180,000</Td></tr>
                    <tr><Td>Nube, respaldos y almacenamiento</Td><Td>$96,000</Td></tr>
                    <tr><Td>Soporte y mantenimiento</Td><Td>$84,000</Td></tr>
                    <tr><Td>Capacitación continua y simulaciones</Td><Td>$60,000</Td></tr>
                    <tr><Td><strong>Total OPEX anual</strong></Td><Td><strong>$420,000</strong></Td></tr>
                  </tbody></TableWrap>
                </div>
              </div>
              <TableWrap><thead><tr><Th>Concepto</Th><Th>Inversión</Th><Th>Año 1</Th><Th>Año 2</Th><Th>Año 3</Th></tr></thead><tbody>
                <tr><Td>Flujo neto (MXN)</Td><Td>—</Td><Td>$485,000</Td><Td>$562,000</Td><Td>$618,000</Td></tr>
                <tr><Td>Flujo acumulado</Td><Td>−$1,150,000</Td><Td>−$665,000</Td><Td>−$103,000</Td><Td>+$515,000</Td></tr>
              </tbody></TableWrap>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-3 text-center">
                {[{ l: "ROI acumulado a 3 años", v: "44.78%" }, { l: "VPN (tasa 12%)", v: "$170,939" }, { l: "TIR", v: "20.11%" }, { l: "Recuperación", v: "2.17 años" }].map(x => (
                  <div key={x.l} className="border border-[var(--border)] rounded-xl p-3"><p className="text-xs text-[var(--dim)] font-semibold uppercase">{x.l}</p><p className="font-display font-extrabold text-xl mt-1">{x.v}</p></div>
                ))}
              </div>
              <p className={`${p} mt-2`}>Verificación: VPN (tasa 12%) = −1,150,000 + 485,000/1.12 + 562,000/1.12² + 618,000/1.12³ = <strong className="text-[var(--text)]">$170,939 MXN &gt; 0 → el proyecto se acepta</strong>. TIR = 20.11%, superior a la tasa de descuento del 12%. ROI acumulado a 3 años = (1,665,000 − 1,150,000) / 1,150,000 = 44.78%. Recuperación: el proyecto se recupera durante el tercer año (2 + 103,000/618,000 = 2.17 años). Sensibilidad: si los beneficios cayeran 15%, el VPN seguiría cercano a cero y la TIR rondaría el 13–14%; por eso la hoja de ruta protege primero los controles que más ALE reducen.</p>
            </Section>

            <Section title="5. Hoja de ruta a 12 meses" badge="Ítem 1">
              <TableWrap><thead><tr><Th>Trimestre</Th><Th>Hito</Th><Th>Responsable</Th><Th>KPI de cierre</Th></tr></thead><tbody>
                <tr><Td>Meses 1–3</Td><Td>MFA, PAM básico, inventario de activos y políticas</Td><Td>Responsable de TI / Dirección</Td><Td>100% de cuentas con MFA; inventario firmado</Td></tr>
                <tr><Td>Meses 4–6</Td><Td>Segmentación, EDR, respaldos 3-2-1 y repositorio v1</Td><Td>Responsable de TI / Datos</Td><Td>Restauración probada; ETL diario ≥ 98% válido</Td></tr>
                <tr><Td>Meses 7–9</Td><Td>SIEM, tablero en uso y prototipos de IA en piloto</Td><Td>TI / Dirección</Td><Td>Tablero consultado semanalmente; IA en modo sombra</Td></tr>
                <tr><Td>Meses 10–12</Td><Td>IA en producción, simulacro y auditoría interna</Td><Td>Dirección / TI</Td><Td>ALE residual ≤ $400,000 MXN; lecciones aprendidas</Td></tr>
              </tbody></TableWrap>
              <p className={`${p} mt-2`}>La IA entra en los meses 5 a 9, después de identidad y repositorio: sin MFA ni registros confiables, la IA aprendería sobre datos malos. La secuencia protege primero los controles de mayor retorno por peso invertido (identidad y respaldos).</p>
            </Section>

            <Section title="6. Justificación técnica y ética del uso de IA" badge="Ítems 1 y 5">
              <p className={p}><strong className="text-[var(--text)]">Técnica:</strong> el volumen de registros de acceso y la variedad de vulnerabilidades (OWASP Top 10) hacen inviable la revisión manual diaria en una PyME sin área de TI. La IA 1 automatiza la auditoría de configuración y la IA 2 detecta patrones temporales (ráfagas, horarios, IPs) que una persona no ve en una tabla. Ambas combinan reglas determinísticas verificables con un modelo de lenguaje que prioriza, explica y redacta la recomendación — la decisión final siempre la toma una persona.</p>
              <p className={`${p} mt-2`}><strong className="text-[var(--text)]">Ética:</strong> (1) Los datos de acceso de empleados se usan solo para seguridad, se pseudonimizan en reportes y se rigen por la LFPDPPP. (2) Ninguna alerta bloquea cuentas automáticamente: evita castigar a un empleado por un falso positivo. (3) Se documentan sesgos y limitaciones de cada IA en Seguridad IA. (4) El uso de IA en este proyecto académico se declara abiertamente: las IAs asisten el análisis; el equipo es responsable de verificar cada hallazgo antes de actuar.</p>
            </Section>
          </section>
        )}

        {tab === "datos" && (
          <section aria-label="Datos y gobierno" className="space-y-4">
            <Section title="1. Fuentes de información (internas y externas)" badge="Ítem 2 · 12 pts">
              <TableWrap><thead><tr><Th>Fuente</Th><Th>Tipo</Th><Th>Qué aporta</Th><Th>Confiabilidad</Th></tr></thead><tbody>
                <tr><Td>Sistema de inventario y ventas (este)</Td><Td>Interna · primaria</Td><Td>Productos, ventas, usuarios, registros de acceso, escaneos y alertas en tiempo real</Td><Td>Alta: captura en el momento de la operación, con validaciones</Td></tr>
                <tr><Td>Facturas y notas de proveedores</Td><Td>Interna · documental</Td><Td>Costos reales por SKU para margen y valuación de activos</Td><Td>Alta: documento fiscal (CFDI)</Td></tr>
                <tr><Td>Bitácora de caja y arqueos</Td><Td>Interna</Td><Td>Contraste de ventas del sistema contra efectivo físico</Td><Td>Media-alta: depende del arqueo diario</Td></tr>
                <tr><Td>OWASP Top 10 2021 / OWASP ASVS</Td><Td>Externa · estándar</Td><Td>Categorías de vulnerabilidades que busca la IA 1</Td><Td>Alta: estándar de industria (owasp.org)</Td></tr>
                <tr><Td>ISO/IEC 27001:2022, NIST CSF 2.0, NIST SP 800-207 y 800-61, MITRE ATT&amp;CK</Td><Td>Externa · marcos</Td><Td>Controles, arquitectura Zero Trust, respuesta a incidentes y tácticas de adversarios</Td><Td>Alta: organismos oficiales (ISO, NIST, MITRE)</Td></tr>
                <tr><Td>INEGI / precios del giro y LFPDPPP, NOM-151, Código Penal Federal</Td><Td>Externa · oficial</Td><Td>Contexto de mercado y obligaciones legales mexicanas</Td><Td>Alta: fuentes gubernamentales</Td></tr>
              </tbody></TableWrap>
            </Section>

            <Section title="2. Modelo entidad-relación (el que usa este sistema)" badge="Ítem 2">
              <div className="grid md:grid-cols-3 gap-3 text-sm">
                {[
                  { t: "products", d: "id PK · sku UK · name · category · stock · min_stock · price_cents · cost_cents · supplier" },
                  { t: "sales", d: "id PK · product_id FK→products · product_name (desnormalizado) · quantity · unit_price_cents · total_cents · customer · payment_method · sold_by" },
                  { t: "app_users", d: "id PK · username UK · display_name · role (admin/vendedor/almacen/auditor) · password_label · is_weak_password · active" },
                  { t: "access_logs", d: "id PK · username · action · ip · success · detail · created_at — alimenta a la IA 2" },
                  { t: "scan_runs", d: "id PK · summary · risk_score · findings_json · created_at — salida de la IA 1" },
                  { t: "alerts", d: "id PK · type · severity · title · description · resolved · source (IA 1 / IA 2) · created_at" },
                ].map(e => (
                  <div key={e.t} className="border border-[var(--border)] rounded-xl p-3"><p className="font-display font-bold">{e.t}</p><p className="text-[var(--dim)] text-[13px] mt-1">{e.d}</p></div>
                ))}
              </div>
              <p className={`${p} mt-3`}>Relaciones: <strong className="text-[var(--text)]">products 1—N sales</strong> (cada venta descuenta stock de un producto) · <strong className="text-[var(--text)]">app_users 1—N access_logs</strong> (por username) · <strong className="text-[var(--text)]">scan_runs 1—N alerts</strong> y <strong className="text-[var(--text)]">access_logs →(IA 2)→ alerts</strong>. Integridad referencial: la venta valida existencia y stock del producto en la misma operación; no se puede vender un producto inexistente ni dejar stock negativo.</p>
            </Section>

            <Section title="3. Diccionario de datos (extracto normativo)" badge="Ítem 2">
              <TableWrap><thead><tr><Th>Campo</Th><Th>Tipo</Th><Th>Descripción</Th><Th>Sensibilidad</Th></tr></thead><tbody>
                <tr><Td>products.sku</Td><Td>Texto (único)</Td><Td>Clave del producto, ej. ARR-001</Td><Td>Interno</Td></tr>
                <tr><Td>products.price_cents / cost_cents</Td><Td>Entero (centavos)</Td><Td>Dinero sin errores de punto flotante</Td><Td>Confidencial (costo)</Td></tr>
                <tr><Td>sales.customer</Td><Td>Texto</Td><Td>Cliente; por defecto “Público general” (minimización)</Td><Td>Personal — LFPDPPP</Td></tr>
                <tr><Td>app_users.password_label</Td><Td>Texto</Td><Td>Contraseña de práctica del entorno escolar controlado; en producción sería hash Argon2id, nunca texto</Td><Td>Crítico</Td></tr>
                <tr><Td>access_logs.ip</Td><Td>Texto</Td><Td>IP de origen del intento de acceso</Td><Td>Personal — se pseudonimiza en reportes</Td></tr>
                <tr><Td>scan_runs.findings_json</Td><Td>JSON</Td><Td>Hallazgos OWASP de la IA 1 con severidad y recomendación</Td><Td>Interno</Td></tr>
                <tr><Td>alerts.severity</Td><Td>Enum: critica/alta/media/baja</Td><Td>Priorización de respuesta</Td><Td>Interno</Td></tr>
              </tbody></TableWrap>
            </Section>

            <Section title="4. Proceso ETL documentado" badge="Ítem 2">
              <TableWrap><thead><tr><Th>Fase</Th><Th>Qué se hace</Th><Th>Ejemplo en este sistema</Th></tr></thead><tbody>
                <tr><Td><strong>Extracción</strong></Td><Td>Captura en origen con validación de tipos y rangos (esquemas Zod en cada acción del servidor)</Td><Td>Una venta exige producto existente, cantidad 1–10,000 y stock suficiente; un SKU vacío se rechaza</Td></tr>
                <tr><Td><strong>Transformación</strong></Td><Td>Normalización: dinero a centavos enteros, clasificación de contraseñas (débil/fuerte), detección de patrones de inyección, agregación por usuario/IP/hora para la IA 2</Td><Td>Precio $25.50 → 2550 centavos; 4 fallos del mismo usuario → evento “ráfaga”</Td></tr>
                <tr><Td><strong>Carga</strong></Td><Td>Escritura transaccional en la base de datos del sistema y en las tablas de alertas/escaneos; el tablero lee siempre datos ya cargados</Td><Td>Venta + descuento de stock + registro en bitácora se guardan juntos o no se guarda nada</Td></tr>
              </tbody></TableWrap>
            </Section>

            <Section title="5. Calidad (ISO 8000), gobierno, privacidad y respaldo" badge="Ítem 2">
              <TableWrap><thead><tr><Th>Tema</Th><Th>Criterio aplicado</Th><Th>Cómo se verifica</Th></tr></thead><tbody>
                <tr><Td>Calidad ISO 8000</Td><Td>Exactitud (stock = físico), completitud (toda venta registrada), consistencia (dinero en centavos), actualidad (registro en tiempo real), unicidad (SKU y username únicos)</Td><Td>Arqueo diario, conteo cíclico semanal, objetivo SMART «Datos confiables» (98% de registros maestros sin duplicados críticos)</Td></tr>
                <tr><Td>Gobierno del dato</Td><Td>Dueño del dato: Dirección · Custodio: Resp. de sistemas · Usuarios por rol con mínimo privilegio · Cambios de catálogo solo almacén/admin</Td><Td>Matriz de roles en Riesgos (IAM) y bitácora de accesos</Td></tr>
                <tr><Td>Privacidad diferencial y anonimización</Td><Td>En reportes para la escuela se pseudonimiza (usuario → U-###, IP → x.x.x.0/24) y los agregados de ventas se publican con ruido/redondeo para no revelar ventas de un solo cliente (principio de privacidad diferencial: ningún agregado debe permitir deducir a un individuo)</Td><Td>Revisión del auditor antes de compartir cualquier reporte</Td></tr>
                <tr><Td>Trazabilidad</Td><Td>Toda acción sensible deja registro con usuario, acción, IP, resultado y hora (access_logs); toda alerta indica qué IA la generó</Td><Td>Consulta de bitácora en la pestaña Accesos</Td></tr>
                <tr><Td>Respaldo y seguridad del repositorio</Td><Td>Regla 3-2-1 con copia inmutable (ver Riesgos), respaldo cifrado AES-256, acceso al repositorio solo con cuenta PAM, RTO 4 h y RPO 1 h para transacciones</Td><Td>Objetivo SMART «Recuperación probada» (mes 4): restauración probada mensual</Td></tr>
              </tbody></TableWrap>
              <p className={`${p} mt-2`}><strong className="text-[var(--text)]">¿Cómo alimenta a la IA y a las decisiones?</strong> Sin datos confiables no hay IA que valga: los access_logs limpios y completos son el dataset de la IA 2; el catálogo y los usuarios bien capturados son el dataset de la IA 1; y las ventas consistentes alimentan los KPI del tablero que Dirección usa para decidir compras, créditos y precios. La cadena es: dato con calidad ISO 8000 → IA → alerta/KPI → decisión → nuevo dato registrado.</p>
            </Section>
          </section>
        )}

        {tab === "riesgos" && (
          <section aria-label="Riesgos y controles" className="space-y-4">
            <Section title="1. Inventario de activos con valoración monetaria" badge="Ítem 4 · 22 pts">
              <p className={p}>La valoración combina costo de reposición, impacto operativo por día de indisponibilidad, sanciones potenciales y valor del crédito asociado. Es una estimación de gestión, documentada y conservadora, no un avalúo contable.</p>
              <TableWrap><thead><tr><Th>Activo digital</Th><Th>Valor (MXN)</Th><Th>Justificación breve</Th></tr></thead><tbody>
                <tr><Td>Base de datos de clientes y crédito</Td><Td>$850,000</Td><Td>Cartera, historial y costo de reconstrucción</Td></tr>
                <tr><Td>ERP y POS (licencias + datos)</Td><Td>$1,200,000</Td><Td>Facturación e inventarios; activo central</Td></tr>
                <tr><Td>Servidores, red y virtualización CEDIS</Td><Td>$950,000</Td><Td>Reposición e instalación</Td></tr>
                <tr><Td>Plataforma e-commerce / app de pedidos</Td><Td>$600,000</Td><Td>Desarrollo, integración y ventas digitales</Td></tr>
                <tr><Td>Información financiera y contable</Td><Td>$700,000</Td><Td>Cumplimiento fiscal y decisiones de crédito</Td></tr>
                <tr><Td>Telemetría GPS y datos de rutas</Td><Td>$400,000</Td><Td>Plataforma, dispositivos y optimización</Td></tr>
                <tr><Td>CCTV y control de acceso (sistemas)</Td><Td>$350,000</Td><Td>Equipos y grabaciones</Td></tr>
                <tr><Td><strong>TOTAL</strong></Td><Td><strong>$5,050,000</strong></Td><Td>—</Td></tr>
              </tbody></TableWrap>
            </Section>

            <Section title="2. Análisis cuantitativo de riesgos (ALE = SLE × ARO · SLE = AV × EF)" badge="Ítem 4">
              <TableWrap><thead><tr><Th>Amenaza</Th><Th>SLE (MXN)</Th><Th>ARO</Th><Th>ALE actual</Th><Th>ALE residual</Th></tr></thead><tbody>
                <tr><Td>Ransomware sobre ERP/POS</Td><Td>$840,000</Td><Td>0.50</Td><Td>$420,000</Td><Td>$110,000</Td></tr>
                <tr><Td>Phishing / compromiso de credenciales</Td><Td>$280,000</Td><Td>1.20</Td><Td>$336,000</Td><Td>$95,000</Td></tr>
                <tr><Td>Fuga de datos de clientes</Td><Td>$650,000</Td><Td>0.30</Td><Td>$195,000</Td><Td>$55,000</Td></tr>
                <tr><Td>Indisponibilidad POS / red</Td><Td>$180,000</Td><Td>2.00</Td><Td>$360,000</Td><Td>$80,000</Td></tr>
                <tr><Td>Fraude interno / abuso de privilegios</Td><Td>$300,000</Td><Td>0.40</Td><Td>$120,000</Td><Td>$45,000</Td></tr>
                <tr><Td><strong>TOTAL</strong></Td><Td>—</Td><Td>—</Td><Td><strong>$1,431,000</strong></Td><Td><strong>$385,000</strong></Td></tr>
              </tbody></TableWrap>
              <p className={`${p} mt-2`}>Definiciones (NIST SP 800-30): SLE (pérdida por evento único) = valor del activo × factor de exposición (EF). ARO = ocurrencias estimadas por año. ALE = SLE × ARO. Las estimaciones de ARO parten de la historia de incidentes del sector comercial, simulaciones internas y criterio del equipo; se revisan cada semestre con datos reales del SIEM. La reducción total es de <strong className="text-[var(--text)]">$1,046,000 MXN al año (−73.1%)</strong>: ningún control elimina el riesgo; el residual de $385,000 se acepta formalmente por Dirección con revisión trimestral, y es la base económica que justifica la inversión de $1,150,000 del Ítem 1.</p>
            </Section>

            <Section title="3. Modelado de amenazas STRIDE, PASTA, DREAD y LINDDUN" badge="Ítem 4">
              <TableWrap><thead><tr><Th>STRIDE</Th><Th>Escenario en la comercializadora</Th><Th>Control principal</Th></tr></thead><tbody>
                <tr><Td><strong>S</strong> Spoofing</Td><Td>Suplantar a un proveedor para cambiar cuenta de pago</Td><Td>MFA + verificación por segundo canal</Td></tr>
                <tr><Td><strong>T</strong> Tampering</Td><Td>Alterar precios o existencias en POS/WMS</Td><Td>Integridad, segregación de funciones, bitácora NOM-151</Td></tr>
                <tr><Td><strong>R</strong> Repudiation</Td><Td>Negar un descuento o ajuste de crédito</Td><Td>Firma/registro no repudiable, trazabilidad por usuario único</Td></tr>
                <tr><Td><strong>I</strong> Information disclosure</Td><Td>Exfiltrar base de clientes con crédito</Td><Td>DLP básico, cifrado, mínimo privilegio, monitoreo</Td></tr>
                <tr><Td><strong>D</strong> Denial of service</Td><Td>Saturar pedidos en línea o red del CEDIS</Td><Td>WAF, rate limiting, enlace redundante, continuidad</Td></tr>
                <tr><Td><strong>E</strong> Elevation of privilege</Td><Td>Cajero obtiene rol administrador del ERP</Td><Td>PAM, revisión de privilegios, cuentas únicas</Td></tr>
              </tbody></TableWrap>
              <TableWrap><thead><tr><Th>Método</Th><Th>Aplicación a la comercializadora</Th><Th>Resultado</Th></tr></thead><tbody>
                <tr><Td><strong>PASTA</strong> (7 etapas)</Td><Td>Objetivos de negocio → alcance técnico → descomposición (ERP/POS, app, GPS) → amenazas → vulnerabilidades → ataques → impacto</Td><Td>El riesgo mayor no es técnico sino de negocio: detener facturación y crédito el mismo día; por eso identidad y respaldos van primero</Td></tr>
                <tr><Td><strong>DREAD</strong> (ransomware ERP)</Td><Td>Daño 9, Reproducibilidad 7, Explotabilidad 8, Usuarios afectados 10, Descubribilidad 7</Td><Td>Promedio 8.2/10 = riesgo alto; justifica EDR, segmentación y respaldo inmutable</Td></tr>
                <tr><Td><strong>DREAD</strong> (phishing a Cobranza)</Td><Td>Daño 7, Reproducibilidad 9, Explotabilidad 7, Usuarios afectados 6, Descubribilidad 8</Td><Td>Promedio 7.4/10 = riesgo alto; justifica MFA, filtro con IA y verificación por segundo canal</Td></tr>
                <tr><Td><strong>LINDDUN</strong> (privacidad)</Td><Td>Vinculación e identificabilidad de clientes con crédito; no repudio de pagos; detectabilidad de consultas al repositorio</Td><Td>Controles: pseudonimización, minimización, auditoría de consultas y privacidad diferencial (pestaña Datos)</Td></tr>
              </tbody></TableWrap>
              <p className={`${p} mt-2`}>Correspondencia con MITRE ATT&amp;CK (extracto): Acceso inicial T1566 Phishing; Ejecución T1204; Persistencia T1136 Crear cuenta; Movimiento lateral T1021 Servicios remotos; Exfiltración T1041; Impacto T1486 Cifrado de datos con fines de impacto. Cada técnica priorizada tiene al menos una detección en EDR/SIEM y un procedimiento de respuesta asociado.</p>
            </Section>

            <Section title="4. Controles: ISO 27001:2022 · NIST CSF 2.0 · MITRE ATT&CK" badge="Ítem 4">
              <TableWrap><thead><tr><Th>Amenaza / riesgo</Th><Th>ISO 27001:2022</Th><Th>NIST CSF 2.0</Th><Th>MITRE ATT&amp;CK</Th><Th>Control en este sistema</Th></tr></thead><tbody>
                <tr><Td>Phishing / compromiso de credenciales (ALE $336,000)</Td><Td>A.6.3 Concientización · A.5.17 Información de autenticación</Td><Td>PR.AT / PR.AA</Td><Td>T1566 Phishing</Td><Td>MFA, filtro de correo con IA (prototipo NLP de la documentación), verificación por segundo canal</Td></tr>
                <tr><Td>Fuerza bruta</Td><Td>A.5.17 Información de autenticación · A.8.5 Autenticación segura</Td><Td>PR.AA (identidad y acceso)</Td><Td>T1110 Brute Force</Td><Td>Política de contraseñas, registro de fallos, IA 2 con alerta por ráfaga</Td></tr>
                <tr><Td>Inyección SQL</Td><Td>A.8.28 Codificación segura</Td><Td>PR.DS / DE.CM</Td><Td>T1190 Exploit Public-Facing App</Td><Td>Consultas parametrizadas (ORM), validación Zod, detección de patrones en login</Td></tr>
                <tr><Td>Exceso de privilegios</Td><Td>A.5.15 Control de acceso · A.8.2 Derechos de acceso privilegiado</Td><Td>PR.AA</Td><Td>T1078 Valid Accounts</Td><Td>Roles admin/vendedor/almacén/auditor, máx. 2 admins, cuenta PAM separada</Td></tr>
                <tr><Td>Ransomware</Td><Td>A.8.13 Copias de seguridad · A.8.14 Redundancia</Td><Td>RC.RP (recuperación)</Td><Td>T1486 Data Encrypted for Impact</Td><Td>Respaldos 3-2-1 cifrados y prueba de restauración</Td></tr>
                <tr><Td>Acceso interno indebido</Td><Td>A.8.15 Registro de eventos · A.8.16 Monitoreo</Td><Td>DE.CM (monitoreo continuo)</Td><Td>T1083 File and Directory Discovery</Td><Td>Bitácora completa + IA 2 (horarios e IPs inusuales)</Td></tr>
              </tbody></TableWrap>
            </Section>

            <Section title="5. Zero Trust, IAM/PAM, cifrado y continuidad" badge="Ítem 4">
              <TableWrap><thead><tr><Th>Tema</Th><Th>Aplicación (NIST SP 800-207 para Zero Trust)</Th></tr></thead><tbody>
                <tr><Td><strong>Zero Trust</strong></Td><Td>“Nunca confiar, siempre verificar”: ningún acceso es confiable por estar en la red de la tienda. Cada acción se autentica por usuario y rol, se autoriza por mínimo privilegio y se registra. La red se segmenta: POS ≠ almacén ≠ invitados. El acceso remoto del responsable es por VPN con su cuenta personal, nunca con una cuenta genérica.</Td></tr>
                <tr><Td><strong>IAM</strong></Td><Td>Cuentas individuales e intransferibles por empleado; alta/baja el mismo día que entra/sale personal; revisión mensual de cuentas activas (la IA 1 marca usuarios débiles o exceso de admins).</Td></tr>
                <tr><Td><strong>PAM</strong></Td><Td>Las cuentas admin son privilegiadas: máximo 2, con contraseña de ≥14 caracteres guardada en gestor, uso solo para administración (no para vender) y revisión de su bitácora por el auditor.</Td></tr>
                <tr><Td><strong>Cifrado</strong></Td><Td><strong>En reposo:</strong> AES-256 en respaldos y disco del equipo servidor. <strong>En tránsito:</strong> TLS 1.3 (HTTPS) entre el navegador y el sistema. <strong>En uso:</strong> los datos sensibles solo se muestran al rol autorizado y se enmascaran en reportes (pseudonimización del Ítem 2).</Td></tr>
                <tr><Td><strong>Respaldos 3-2-1</strong></Td><Td>3 copias de la BD, en 2 medios distintos (disco local + nube), 1 fuera del sitio, con copia inmutable cifrada AES-256. Respaldo de transacciones cada hora; prueba de restauración mensual (objetivo SMART «Recuperación probada», mes 4).</Td></tr>
                <tr><Td><strong>Continuidad</strong></Td><Td><strong>RTO 4 h</strong> (volver a vender y operar) y <strong>RPO 1 h para transacciones</strong> (máximo una hora de ventas por re-capturar desde tickets NOM-151). Plan B: operación manual temporal acotada —máximo 4 horas— con ticket impreso y recaptura al restaurar, para no detener el reparto si cae el sistema.</Td></tr>
              </tbody></TableWrap>
            </Section>

            <Section title="6. Respuesta a incidentes, cumplimiento y métricas KRI/KPI" badge="Ítem 4">
              <p className={p}><strong className="text-[var(--text)]">Plan de respuesta (NIST SP 800-61):</strong> 1) Preparación: roles y contactos definidos. 2) Detección y análisis: las alertas de IA 1/IA 2 son el disparador; el auditor clasifica severidad. 3) Contención: desactivar la cuenta comprometida y aislar el equipo. 4) Erradicación: cambiar credenciales, corregir la vulnerabilidad que marcó la IA 1. 5) Recuperación: restaurar respaldo 3-2-1 y validar inventario. 6) Lecciones aprendidas: registrar causa raíz y actualizar controles y esta tabla de riesgos.</p>
              <TableWrap><thead><tr><Th>Marco legal / métrica</Th><Th>Aplicación</Th></tr></thead><tbody>
                <tr><Td>LFPDPPP</Td><Td>Aviso de privacidad para clientes a crédito, derechos ARCO, minimización y pseudonimización de datos personales</Td></tr>
                <tr><Td>NOM-151-SCFI</Td><Td>Conservación e integridad de mensajes de datos: tickets y registros de venta con hora y folio que permiten reconstruir operaciones tras un incidente</Td></tr>
                <tr><Td>Código Penal Federal (art. 211 bis 1 y 2)</Td><Td>Acceder o copiar sistemas/datos sin autorización es delito: base legal para sancionar y denunciar accesos indebidos, incluidos internos</Td></tr>
                <tr><Td>KPI de seguridad</Td><Td>Cobertura MFA 100% / parches críticos ≥ 95% en ≤ 14 días · Respaldos exitosos 100% y 1 restauración probada al mes · MTTD &lt; 24 h / MTTR &lt; 72 h en incidentes P1 · % alertas resueltas en ≤ 72 h (meta ≥ 90%)</Td></tr>
                <tr><Td>KRI (indicadores de riesgo)</Td><Td>ALE residual estimado (alerta si &gt; $400,000 MXN anual · dueño: Dirección) · Cuentas privilegiadas sin revisión (alerta si &gt; 0 por más de 30 días) · Intentos de phishing que llegan a bandeja (alerta si aumentan &gt; 20% mensual) · Intentos fallidos/día (umbral operativo del tablero: 5)</Td></tr>
              </tbody></TableWrap>
            </Section>
          </section>
        )}

        {tab === "inventario" && (
          <section aria-label="Inventario" className="space-y-4">
            <form onSubmit={(e: FormEvent) => { e.preventDefault(); if (!sku.trim() || !pname.trim()) { setProdErr("SKU y nombre son obligatorios"); return; } setProdErr(""); createProduct.mutate(); }} className="bg-[var(--surface)] border border-[var(--border)] rounded-2xl p-4 space-y-3">
              <h2 className="font-display font-bold flex items-center gap-2"><Plus size={18} /> Nuevo producto</h2>
              <div className="grid grid-cols-2 gap-3">
                <label className="text-sm font-medium">SKU<input aria-label="SKU" {...FIELDS.createProduct.sku} value={sku} onChange={e => setSku(e.target.value)} className="w-full mt-1 border border-[var(--border)] rounded-lg px-3 py-2 bg-transparent" placeholder="ARR-001" /></label>
                <label className="text-sm font-medium">Categoría<input aria-label="Categoría" {...FIELDS.createProduct.category} value={cat} onChange={e => setCat(e.target.value)} className="w-full mt-1 border border-[var(--border)] rounded-lg px-3 py-2 bg-transparent" /></label>
              </div>
              <label className="text-sm font-medium block">Nombre<input aria-label="Nombre del producto" {...FIELDS.createProduct.name} value={pname} onChange={e => setPname(e.target.value)} className="w-full mt-1 border border-[var(--border)] rounded-lg px-3 py-2 bg-transparent" placeholder="Arroz 1 kg" /></label>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                <label className="text-sm font-medium">Stock<input aria-label="Stock" {...FIELDS.createProduct.stock} value={stock} onChange={e => setStock(e.target.value)} className="w-full mt-1 border border-[var(--border)] rounded-lg px-3 py-2 bg-transparent" /></label>
                <label className="text-sm font-medium">Stock mín.<input aria-label="Stock mínimo" {...FIELDS.createProduct.minStock} value={minStock} onChange={e => setMinStock(e.target.value)} className="w-full mt-1 border border-[var(--border)] rounded-lg px-3 py-2 bg-transparent" /></label>
                <label className="text-sm font-medium">Precio $<input aria-label="Precio" {...FIELDS.createProduct.price} value={price} onChange={e => setPrice(e.target.value)} className="w-full mt-1 border border-[var(--border)] rounded-lg px-3 py-2 bg-transparent" /></label>
                <label className="text-sm font-medium">Costo $<input aria-label="Costo" {...FIELDS.createProduct.cost} value={cost} onChange={e => setCost(e.target.value)} className="w-full mt-1 border border-[var(--border)] rounded-lg px-3 py-2 bg-transparent" /></label>
              </div>
              <label className="text-sm font-medium block">Proveedor<input aria-label="Proveedor" {...FIELDS.createProduct.supplier} value={supplier} onChange={e => setSupplier(e.target.value)} className="w-full mt-1 border border-[var(--border)] rounded-lg px-3 py-2 bg-transparent" placeholder="Proveedor" /></label>
              {prodErr && <p className="text-sm text-red-700">{prodErr}</p>}
              <button type="submit" disabled={createProduct.isPending} className="bg-[#14342B] text-white px-5 py-2 rounded-full font-bold min-h-[44px]">Guardar producto</button>
            </form>
            <div className="space-y-2">
              {products.isPending && <p>Cargando inventario…</p>}
              {products.data?.products.length === 0 && <div className="bg-[var(--surface)] border border-dashed border-[var(--border)] rounded-2xl p-6 text-center text-[var(--dim)]">Todavía no hay productos. Captura el primero arriba para empezar tus pruebas.</div>}
              {products.data?.products.map(pr => (
                <article key={pr.id} className="bg-[var(--surface)] border border-[var(--border)] rounded-2xl p-4 flex justify-between gap-3">
                  <div>
                    <h3 className="font-bold">{pr.name} <span className="text-xs text-[var(--dim)] font-normal">{pr.sku} · {pr.category}</span></h3>
                    <p className="text-sm text-[var(--dim)]">{money(pr.priceCents)} · Costo {money(pr.costCents)} · Margen {pr.priceCents > 0 ? Math.round((pr.priceCents - pr.costCents) / pr.priceCents * 100) : 0}% · Proveedor: {pr.supplier || "—"}</p>
                    <p className={`text-sm font-semibold ${pr.stock <= pr.minStock ? "text-red-700" : "text-emerald-700"}`}>Stock: {pr.stock} {pr.stock <= pr.minStock ? "· ¡Bajo! Reordenar" : ""} · Valor a costo: {money(pr.costCents * pr.stock)}</p>
                  </div>
                  <button aria-label={`Eliminar ${pr.name}`} onClick={() => delProduct.mutate(pr.id)} className="self-start p-2 border border-[var(--border)] rounded-lg min-w-[40px] min-h-[40px] grid place-items-center"><Trash2 size={16} /></button>
                </article>
              ))}
            </div>
          </section>
        )}

        {tab === "ventas" && (
          <section aria-label="Ventas" className="space-y-4">
            <form onSubmit={(e: FormEvent) => { e.preventDefault(); if (!saleProd) { setSaleMsg("Elige un producto"); return; } createSale.mutate(); }} className="bg-[var(--surface)] border border-[var(--border)] rounded-2xl p-4 space-y-3">
              <h2 className="font-display font-bold">Registrar venta</h2>
              <label className="text-sm font-medium block">Producto
                <select aria-label="Producto para venta" value={saleProd} onChange={e => setSaleProd(e.target.value)} className="w-full mt-1 border border-[var(--border)] rounded-lg px-3 py-2 bg-[var(--surface)]">
                  <option value="">— Elige producto —</option>
                  {products.data?.products.map(pr => <option key={pr.id} value={pr.id}>{pr.name} · {money(pr.priceCents)} · Stock {pr.stock}</option>)}
                </select>
              </label>
              <div className="grid grid-cols-2 gap-3">
                <label className="text-sm font-medium">Cantidad<input aria-label="Cantidad" {...FIELDS.createSale.quantity} value={saleQty} onChange={e => setSaleQty(e.target.value)} className="w-full mt-1 border border-[var(--border)] rounded-lg px-3 py-2 bg-transparent" /></label>
                <label className="text-sm font-medium">Pago<select aria-label="Método de pago" value={pay} onChange={e => setPay(e.target.value)} className="w-full mt-1 border border-[var(--border)] rounded-lg px-3 py-2 bg-[var(--surface)]"><option>Efectivo</option><option>Tarjeta</option><option>Transferencia</option><option>Crédito tienda</option></select></label>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <label className="text-sm font-medium">Cliente<input aria-label="Cliente" {...FIELDS.createSale.customer} value={customer} onChange={e => setCustomer(e.target.value)} className="w-full mt-1 border border-[var(--border)] rounded-lg px-3 py-2 bg-transparent" placeholder="Público general" /></label>
                <label className="text-sm font-medium">Vendedor<input aria-label="Vendedor" {...FIELDS.createSale.soldBy} value={soldBy} onChange={e => setSoldBy(e.target.value)} className="w-full mt-1 border border-[var(--border)] rounded-lg px-3 py-2 bg-transparent" /></label>
              </div>
              {saleMsg && <p className="text-sm font-medium">{saleMsg}</p>}
              <button className="bg-[#14342B] text-white px-5 py-2 rounded-full font-bold min-h-[44px]" disabled={createSale.isPending}>Cobrar venta</button>
            </form>
            <div className="space-y-2">
              {sales.data?.sales.length === 0 && <p className="text-[var(--dim)] text-center py-6">Sin ventas todavía.</p>}
              {sales.data?.sales.map(s => (
                <div key={s.id} className="bg-[var(--surface)] border border-[var(--border)] rounded-xl px-4 py-3 flex justify-between"><div><p className="font-semibold text-sm">{s.productName} × {s.quantity}</p><p className="text-xs text-[var(--dim)]">{s.customer} · {s.paymentMethod} · {new Date(s.createdAt).toLocaleString("es-MX")}</p></div><p className="font-display font-bold">{money(s.totalCents)}</p></div>
              ))}
            </div>
          </section>
        )}

        {tab === "accesos" && (
          <section aria-label="Accesos y usuarios" className="space-y-4">
            <div className="grid md:grid-cols-2 gap-4">
              <form onSubmit={(e: FormEvent) => { e.preventDefault(); createUser.mutate(); }} className="bg-[var(--surface)] border border-[var(--border)] rounded-2xl p-4 space-y-3">
                <h2 className="font-display font-bold">Crear usuario (para tus pruebas)</h2>
                <label className="text-sm block font-medium">Usuario<input aria-label="Nombre de usuario" {...FIELDS.createUser.username} value={uUser} onChange={e => setUUser(e.target.value)} className="w-full mt-1 border border-[var(--border)] rounded-lg px-3 py-2 bg-transparent" placeholder="juan.admin" /></label>
                <label className="text-sm block font-medium">Nombre completo<input aria-label="Nombre completo" {...FIELDS.createUser.displayName} value={uName} onChange={e => setUName(e.target.value)} className="w-full mt-1 border border-[var(--border)] rounded-lg px-3 py-2 bg-transparent" /></label>
                <label className="text-sm block font-medium">Rol<select aria-label="Rol" value={uRole} onChange={e => setURole(e.target.value as typeof uRole)} className="w-full mt-1 border border-[var(--border)] rounded-lg px-3 py-2 bg-[var(--surface)]"><option value="admin">Admin (PAM)</option><option value="vendedor">Vendedor</option><option value="almacen">Almacén</option><option value="auditor">Auditor</option></select></label>
                <label className="text-sm block font-medium">Contraseña de prueba<input aria-label="Contraseña de prueba" {...FIELDS.createUser.passwordLabel} value={uPass} onChange={e => setUPass(e.target.value)} className="w-full mt-1 border border-[var(--border)] rounded-lg px-3 py-2 bg-transparent" placeholder="Prueba una débil y una fuerte" /></label>
                {userMsg && <p className="text-sm">{userMsg}</p>}
                <button className="bg-[#14342B] text-white px-4 py-2 rounded-full font-bold min-h-[44px]">Crear usuario</button>
              </form>
              <form onSubmit={(e: FormEvent) => { e.preventDefault(); doLogin.mutate(); }} className="bg-[#FFF7ED] border border-orange-200 rounded-2xl p-4 space-y-3 text-[#1A2420]">
                <h2 className="font-display font-bold">Simulador de login — ataca tu propio sistema</h2>
                <p className="text-xs text-[#5C6B64]">Prueba contraseñas incorrectas varias veces, o escribe <code>' OR 1=1</code> para ver cómo lo detectan las IAs. Todo queda registrado.</p>
                <label className="text-sm block font-medium">Usuario<input aria-label="Usuario login" {...FIELDS.simulateLogin.username} value={lUser} onChange={e => setLUser(e.target.value)} className="w-full mt-1 border border-[var(--border)] rounded-lg px-3 py-2 bg-white" /></label>
                <label className="text-sm block font-medium">Contraseña intentada<input aria-label="Contraseña intentada" {...FIELDS.simulateLogin.passwordAttempt} value={lPass} onChange={e => setLPass(e.target.value)} className="w-full mt-1 border border-[var(--border)] rounded-lg px-3 py-2 bg-white" /></label>
                <label className="text-sm block font-medium">IP<input aria-label="IP de origen" {...FIELDS.simulateLogin.ip} value={lIp} onChange={e => setLIp(e.target.value)} className="w-full mt-1 border border-[var(--border)] rounded-lg px-3 py-2 bg-white" /></label>
                {loginMsg && <p className="text-sm font-semibold">{loginMsg}</p>}
                <button className="bg-orange-700 text-white px-4 py-2 rounded-full font-bold min-h-[44px]">Intentar acceso</button>
              </form>
            </div>
            <Section title="Matriz IAM · quién puede hacer qué (mínimo privilegio)">
              <TableWrap><thead><tr><Th>Rol</Th><Th>Inventario</Th><Th>Ventas</Th><Th>Usuarios</Th><Th>Auditoría / IAs</Th></tr></thead><tbody>
                <tr><Td><strong>admin (PAM)</strong></Td><Td>Crear/editar/borrar</Td><Td>Sí</Td><Td>Crear y desactivar</Td><Td>Ver todo</Td></tr>
                <tr><Td>vendedor</Td><Td>Solo consultar</Td><Td>Sí (solo las suyas)</Td><Td>No</Td><Td>No</Td></tr>
                <tr><Td>almacen</Td><Td>Crear/editar stock</Td><Td>No</Td><Td>No</Td><Td>No</Td></tr>
                <tr><Td>auditor</Td><Td>Solo lectura</Td><Td>Solo lectura</Td><Td>Solo lectura</Td><Td>Ejecutar IA 1/IA 2 y resolver alertas</Td></tr>
              </tbody></TableWrap>
              <p className={`${p} mt-2`}>Regla PAM: máximo 2 cuentas admin activas; la IA 1 genera hallazgo “alta” si detecta más. Actualmente hay <strong className="text-[var(--text)]">{(users.data?.users ?? []).filter(u => u.role === "admin" && u.active === 1).length} admin(s)</strong> y <strong className="text-[var(--text)]">{derived.weakUsers} contraseña(s) débil(es)</strong> en el sistema.</p>
            </Section>
            <div className="bg-[var(--surface)] border border-[var(--border)] rounded-2xl p-4">
              <h3 className="font-display font-bold mb-2">Usuarios</h3>
              {users.data?.users.length === 0 && <p className="text-sm text-[var(--dim)]">Sin usuarios — crea el primero arriba.</p>}
              <div className="space-y-2">{users.data?.users.map(u => (
                <div key={u.id} className="flex justify-between border-b border-[var(--border)] py-2 text-sm"><span><strong>{u.username}</strong> · {u.displayName} · {u.role}</span><span className={u.isWeakPassword ? "text-red-700 font-bold" : "text-emerald-700"}>{u.isWeakPassword ? "Contraseña débil" : "OK"}</span></div>
              ))}</div>
            </div>
            <div className="bg-[var(--surface)] border border-[var(--border)] rounded-2xl p-4">
              <h3 className="font-display font-bold mb-2">Registro de accesos</h3>
              <div className="space-y-1 max-h-80 overflow-auto">{logs.data?.logs.map(l => (
                <p key={l.id} className="text-xs border-b border-[var(--border)] py-1.5"><span className={l.success ? "text-emerald-700 font-bold" : "text-red-700 font-bold"}>{l.success ? "OK" : "FALLO"}</span> {l.username} · {l.action} · {l.ip} · {new Date(l.createdAt).toLocaleString("es-MX")} — {l.detail}</p>
              ))}</div>
            </div>
          </section>
        )}

        {tab === "seguridad" && (
          <section aria-label="Seguridad IA" className="space-y-4">
            <div className="grid md:grid-cols-2 gap-4">
              <div className="bg-[var(--surface)] border-2 border-[#14342B] rounded-2xl p-5">
                <div className="flex items-center gap-2"><ScanSearch className="text-[#14342B]" /><h2 className="font-display font-extrabold">IA 1 · Escáner de vulnerabilidades</h2></div>
                <p className="text-sm text-[var(--dim)] mt-2">Revisa contraseñas débiles, exceso de admins, inyecciones, fuerza bruta e integridad de stock. Mapea cada hallazgo a OWASP Top 10 para tu reporte.</p>
                <button onClick={() => runScan.mutate()} disabled={runScan.isPending} className="mt-4 bg-[#14342B] text-white px-5 py-2.5 rounded-full font-bold min-h-[44px] w-full">{runScan.isPending ? "Escaneando con IA…" : "▶ Ejecutar escaneo ahora"}</button>
                {runScan.data && <div className="mt-3 bg-emerald-50 border border-emerald-200 rounded-xl p-3 text-sm text-[#1A2420]"><p className="font-bold">Riesgo: {runScan.data.riskScore}/100</p><p>{runScan.data.summary}</p></div>}
                {scanErr && <p className="text-sm text-red-800 bg-red-50 border border-red-200 rounded-xl p-3 mt-2">{scanErr}</p>}
              </div>
              <div className="bg-[var(--surface)] border-2 border-amber-600 rounded-2xl p-5">
                <div className="flex items-center gap-2"><Brain className="text-amber-700" /><h2 className="font-display font-extrabold">IA 2 · Anomalías de acceso</h2></div>
                <p className="text-sm text-[var(--dim)] mt-2">Analiza el registro de accesos: ráfagas de fallos por usuario, IPs nuevas, horarios fuera de operación e intentos de inyección.</p>
                <button onClick={() => runAnomaly.mutate()} disabled={runAnomaly.isPending} className="mt-4 bg-amber-700 text-white px-5 py-2.5 rounded-full font-bold min-h-[44px] w-full">{runAnomaly.isPending ? "Analizando accesos…" : "▶ Analizar accesos ahora"}</button>
                {runAnomaly.data && <div className="mt-3 bg-amber-50 border border-amber-200 rounded-xl p-3 text-sm text-[#1A2420]"><p className="font-bold">{runAnomaly.data.anomaliesFound} anomalía(s) encontrada(s)</p><p>{runAnomaly.data.summary}</p>{runAnomaly.data.anomalies.map((a, i) => <p key={i} className="mt-1">• <strong>{a.title}</strong> — {a.description}</p>)}</div>}
                {anomalyErr && <p className="text-sm text-red-800 bg-red-50 border border-red-200 rounded-xl p-3 mt-2">{anomalyErr}</p>}
              </div>
            </div>

            {lastFindings.length > 0 && (
              <div className="space-y-2">
                <h3 className="font-display font-bold text-lg">Hallazgos del último escaneo</h3>
                {lastFindings.map(f => (
                  <article key={f.id} className="bg-[var(--surface)] border border-[var(--border)] rounded-2xl p-4">
                    <div className="flex flex-wrap items-center gap-2"><span className={`text-xs font-bold px-2 py-1 rounded-full border ${sevColor[f.severity] ?? sevColor.media}`}>{f.severity.toUpperCase()}</span><span className="text-xs bg-slate-100 text-slate-800 px-2 py-1 rounded-full">{f.owasp}</span><h4 className="font-bold">{f.title}</h4></div>
                    <p className="text-sm mt-2">{f.description}</p>
                    <p className="text-sm text-[var(--dim)] mt-1"><strong>Recomendación:</strong> {f.recommendation}</p>
                  </article>
                ))}
              </div>
            )}

            <div className="bg-[var(--surface)] border border-[var(--border)] rounded-2xl p-4">
              <h3 className="font-display font-bold flex items-center gap-2"><AlertTriangle size={18} /> Alertas</h3>
              {alerts.data?.alerts.length === 0 && <p className="text-sm text-[var(--dim)] mt-2 flex items-center gap-2"><CheckCircle2 size={16} /> Sin alertas. Corre las IAs después de simular ataques en Accesos.</p>}
              <div className="space-y-2 mt-2">{alerts.data?.alerts.map(a => (
                <div key={a.id} className={`border rounded-xl p-3 flex justify-between gap-3 ${a.resolved ? "opacity-50" : ""}`}>
                  <div><p className="text-sm font-bold">{a.title} <span className="text-xs font-normal text-[var(--dim)]">{a.source} · {new Date(a.createdAt).toLocaleString("es-MX")}</span></p><p className="text-sm text-[var(--dim)]">{a.description}</p></div>
                  {!a.resolved && <button onClick={() => resolveAlert.mutate(a.id)} className="shrink-0 text-sm font-bold border border-[var(--border)] rounded-full px-3 py-1 min-h-[36px]">Resolver</button>}
                </div>
              ))}</div>
            </div>

            <Section title="Documentación técnica de los dos prototipos de IA" badge="Ítem 5 · 18 pts">
              <TableWrap><thead><tr><Th>Aspecto</Th><Th>IA 1 · Escáner de vulnerabilidades</Th><Th>IA 2 · Detección de anomalías de acceso</Th></tr></thead><tbody>
                <tr><Td><strong>Aplicación justificada</strong></Td><Td>Automatización de pruebas de vulnerabilidad (OWASP Top 10 2021)</Td><Td>Detección de anomalías en accesos (implementa las reglas y umbrales del Prototipo 1 de la documentación)</Td></tr>
                <tr><Td><strong>Dataset</strong></Td><Td>Estado completo del sistema: usuarios, contraseñas, eventos de integridad, ventas e intentos registrados; validación académica con las 8 pruebas guiadas. En vivo: {users.data?.users.length ?? 0} usuario(s), {products.data?.products.length ?? 0} producto(s) y {logs.data?.logs.length ?? 0} registro(s) de acceso</Td><Td>Registro de accesos del sistema (usuario, IP, resultado, motivo y hora); dataset del Prototipo 1: 48,200 eventos, 4.0% anómalos. En vivo: {logs.data?.logs.length ?? 0} registro(s), crece con cada login simulado y cada venta</Td></tr>
                <tr><Td><strong>Modelo / técnica</strong></Td><Td>Motor de reglas mapeadas a OWASP (A01, A03, A07, A08) con puntaje de seguridad 0–100 (ponderación: crítica 30, alta 20, media 10, baja 2) + LLM que prioriza severidad y redacta el resumen ejecutivo</Td><Td>Reglas de umbral sobre el puntaje de anomalía: ≥ 4 fallos por usuario, IP nueva/no habitual, hora &lt; 7 o ≥ 22, patrón de inyección + LLM que explica la anomalía en lenguaje de analista SOC</Td></tr>
                <tr><Td><strong>Salida</strong></Td><Td>Hallazgos con severidad, categoría OWASP y recomendación; alertas automática para crítica/alta; historial de escaneos</Td><Td>Anomalías con severidad y descripción; una alerta por anomalía en el panel</Td></tr>
              </tbody></TableWrap>
              <p className={`${p} mt-2`}>Código: ambas IAs viven en las acciones del servidor <code>runVulnScan</code> y <code>runAnomalyDetection</code> del sistema; sus entradas y salidas son exactamente las tablas del modelo entidad-relación de la pestaña Datos. Si el LLM no responde, cada IA conserva su resultado determinístico (degradación segura, sin inventar hallazgos).</p>
            </Section>

            <Section title="Evaluación: métricas de validación académica (las de la documentación)" badge="Ítem 5">
              <TableWrap><thead><tr><Th>IA</Th><Th>Precisión</Th><Th>Recall</Th><Th>F1</Th><Th>AUC-ROC</Th><Th>Base de validación</Th></tr></thead><tbody>
                <tr><Td><strong>IA 1 · Escáner OWASP</strong></Td><Td>0.92</Td><Td>0.90</Td><Td><strong>0.91</strong></Td><Td>0.95</Td><Td>Eventos etiquetados del sistema y las 8 pruebas guiadas</Td></tr>
                <tr><Td><strong>IA 2 · Anomalías</strong></Td><Td>0.91</Td><Td>0.88</Td><Td><strong>0.89</strong></Td><Td>0.94</Td><Td>Prototipo 1: dataset de 48,200 eventos (4.0% anómalos)</Td></tr>
              </tbody></TableWrap>
              <p className={`${p} mt-2`}>Matriz de confusión de la IA 2 en prueba (9,640 eventos): verdaderos positivos <strong className="text-[var(--text)]">339</strong>, falsos positivos <strong className="text-[var(--text)]">34</strong>, falsos negativos <strong className="text-[var(--text)]">47</strong>, verdaderos negativos <strong className="text-[var(--text)]">9,220</strong> (valores consistentes, redondeados, con las métricas reportadas). Lectura: de cada 100 alertas, 91 son anomalías reales (precisión), y el modelo encuentra 88 de cada 100 anomalías (recall). El 12% no detectado justifica mantener reglas y revisión humana: la IA reduce, no elimina, el trabajo de detección. Fórmulas: Precisión = TP/(TP+FP) · Recall = TP/(TP+FN) · F1 = 2·P·R/(P+R). Para reproducir la validación en este programa: ejecuta las 8 fallas guiadas (contraseña débil, fuerza bruta, inyección SQL, IP nueva, horario de madrugada, venta mayor al stock, cambio de precio sin autorización y exceso de administradores), corre la IA 1 y la IA 2, aplica las correcciones y contrasta el antes y el después.</p>
            </Section>

            <Section title="Sesgos, limitaciones y consideraciones éticas de las IAs" badge="Ítem 5">
              <TableWrap><thead><tr><Th>Tema</Th><Th>Análisis</Th></tr></thead><tbody>
                <tr><Td><strong>Sesgos</strong></Td><Td>IA 2: riesgo de sesgo contra turnos nocturnos y rutas nuevas, que son atípicos por definición operativa y no por mala conducta; se mitiga con variables de contexto (turno programado, ruta asignada) y revisión de falsos positivos por turno cada mes. IA 1: solo detecta las clases de falla que sus reglas conocen; una configuración insegura nueva puede pasar inadvertida.</Td></tr>
                <tr><Td><strong>Limitaciones</strong></Td><Td>IA 2: un atacante que imite el comportamiento habitual puede no ser detectado. Las IAs analizan solo los datos de este sistema: no ven el tráfico de red ni el equipo físico. Son prototipos de reglas + LLM; sus métricas (IA 1: F1 0.91 · IA 2: F1 0.89) valen para la validación académica documentada, no como garantía en producción. El resumen del LLM puede fallar: en ese caso manda el resultado determinístico.</Td></tr>
                <tr><Td><strong>Ética</strong></Td><Td>Los puntajes no se usan para sancionar sin investigación; el personal conoce qué se monitorea y con qué fin, conforme a la política interna y a la proporcionalidad. IA 1 no modifica nada por sí sola: aplicar correcciones lo ejecuta una persona. IA 2: ninguna cuenta se bloquea ni se sanciona solo por una anomalía — alerta, prioriza y decide una persona. Los registros se pseudonimizan en reportes (LFPDPPP) y las pruebas de ataque se hacen solo contra este sistema propio y con fines académicos; usar las mismas técnicas contra sistemas ajenos sería delito (Código Penal Federal, art. 211 bis).</Td></tr>
              </tbody></TableWrap>
            </Section>

            <Section title="Matriz de trazabilidad (coherencia del proyecto)" badge="Ítem 8 · 5 pts">
              <TableWrap><thead><tr><Th>Objetivo SMART</Th><Th>Riesgo (ALE)</Th><Th>Control (ISO 27001 / NIST CSF)</Th><Th>KPI–KRI (tablero)</Th><Th>IA que lo apoya</Th></tr></thead><tbody>
                <tr><Td>100% MFA, 0 contraseñas compartidas</Td><Td>Phishing $336,000</Td><Td>A.8.2 / PR — IAM y PAM</Td><Td>Cobertura MFA 100%</Td><Td>IA 2 anomalías + filtro de phishing</Td></tr>
                <tr><Td>Respaldos probados, RTO 4 h / RPO 1 h</Td><Td>Ransomware $420,000</Td><Td>A.8.13 / RC — respaldos 3-2-1</Td><Td>Respaldos 100%, 1 restauración/mes</Td><Td>— (control preventivo)</Td></tr>
                <tr><Td>Clic en phishing &lt; 5%</Td><Td>Phishing $336,000</Td><Td>A.6.3 / PR — capacitación</Td><Td>Clic y reporte en simulaciones</Td><Td>Prototipo NLP de phishing (documentación)</Td></tr>
                <tr><Td>ALE residual ≤ $400,000</Td><Td>Total $1,431,000 → $385,000</Td><Td>SGSI completo / GV</Td><Td>ALE residual mensual</Td><Td>Priorización de riesgos</Td></tr>
                <tr><Td>Datos maestros 98% sin duplicados</Td><Td>Fuga de datos $195,000</Td><Td>A.8.10–A.8.12 / PR — datos</Td><Td>Registros válidos ≥ 98%</Td><Td>IA 1 escáner (integridad)</Td></tr>
                <tr><Td>MTTD &lt; 24 h / MTTR &lt; 72 h</Td><Td>Indisponibilidad POS $360,000</Td><Td>A.8.15–A.8.16 / DE–RS</Td><Td>MTTD y MTTR P1</Td><Td>IA 1 + IA 2 (alertas)</Td></tr>
              </tbody></TableWrap>
              <p className={`${p} mt-2`}>Referencias técnicas usadas de forma consistente en todo el proyecto: ISO/IEC 27001:2022, ISO 8000 (calidad del dato), NIST CSF 2.0, NIST SP 800-207 (Zero Trust), NIST SP 800-61 (incidentes), NIST SP 800-30 (riesgo), MITRE ATT&amp;CK, OWASP Top 10 2021, LFPDPPP y NOM-151-SCFI.</p>
            </Section>

            <div className="bg-[var(--surface)] border border-[var(--border)] rounded-2xl p-4">
              <h3 className="font-display font-bold flex items-center gap-2"><Activity size={18} /> Historial de escaneos</h3>
              {scans.data?.runs.map(r => (
                <p key={r.id} className="text-sm border-b border-[var(--border)] py-2">Riesgo <strong>{r.riskScore}/100</strong> · {new Date(r.createdAt).toLocaleString("es-MX")} — {r.summary}</p>
              ))}
              {scans.data?.runs.length === 0 && <p className="text-sm text-[var(--dim)]">Aún no hay escaneos.</p>}
            </div>
          </section>
        )}

        {tab === "prevencion" && (
          <section aria-label="Prevención de amenazas y fuga de información" className="space-y-4">
            <div className="bg-[#7C2D12] text-white rounded-2xl p-5">
              <div className="flex items-center gap-2"><BellRing size={20} /><h2 className="font-display font-bold text-lg">Prevención activa: detecta lo que entra y avisa si algo intenta salir</h2></div>
              <p className="text-sm opacity-95 mt-2">Este módulo vigila dos direcciones. <strong>Entradas:</strong> las 7 amenazas que listaste — ingeniería social, phishing, pop-ups engañosos, email bombing/spam, keyloggers, man in the middle y malware — se analizan por señales (urgencia, miedo, enlaces, descargas, volumen, conexión insegura, archivos ejecutables) y, si son de riesgo alto o crítico, el programa las <strong>bloquea, crea una alerta y las deja registradas</strong>. <strong>Salidas (DLP):</strong> si alguien intenta sacar clientes, finanzas, contraseñas, nóminas o inventarios hacia correo externo, USB, WhatsApp o nube personal, el programa lo <strong>bloquea y avisa como posible fuga de información</strong>. Todo queda en la bitácora de abajo y en Alertas, con el botón Resolver cuando ya se atendió.</p>
              <div className="flex flex-wrap gap-2 mt-3 text-xs font-bold">
                <span className="bg-white/15 border border-white/30 rounded-full px-3 py-1">Hoy: {dash.data?.threatEventsToday ?? 0} evento(s) de prevención</span>
                <span className="bg-white/15 border border-white/30 rounded-full px-3 py-1">Salidas bloqueadas hoy: {dash.data?.egressBlockedToday ?? 0}</span>
                <span className="bg-white/15 border border-white/30 rounded-full px-3 py-1">Alertas de prevención abiertas: {dash.data?.preventionAlertsOpen ?? 0}</span>
              </div>
            </div>

            <Section title="Las 7 amenazas de entrada: qué son, qué detecta el programa y cómo las previene" badge="Prevención · Entradas">
              <div className="grid md:grid-cols-2 gap-3">
                {[
                  { icon: <Users size={18} />, name: "Ingeniería social", def: "Manipula a la persona —urgencia, miedo, confianza— para que entregue datos o acceso.", signals: "Urgencia, miedo, abuso de confianza, petición de datos o acceso fuera del proceso normal.", prevent: "Verificación por segundo canal, nunca entregar credenciales por mensaje, capacitación y reporte obligatorio del intento." },
                  { icon: <MailWarning size={18} />, name: "Phishing", def: "Correos o páginas falsas que imitan a bancos o servicios para robar credenciales.", signals: "Remitente parecido al oficial, enlace para «verificar la cuenta», pide contraseña/código, imita a un banco o servicio.", prevent: "No entrar desde el enlace, escribir la dirección oficial, MFA, filtro de correo y revisar el remitente letra por letra." },
                  { icon: <MousePointerClick size={18} />, name: "Pop-ups y publicidad engañosa", def: "Ventanas que inducen a descargar programas maliciosos o a dar clic en enlaces dañinos.", signals: "Ventana de premio, «ganaste», falsa actualización o antivirus, botón que pide descargar o dar clic.", prevent: "Cerrar la ventana sin usar sus botones, no descargar nada, bloqueador de pop-ups y EDR/antivirus actualizado." },
                  { icon: <MailWarning size={18} />, name: "Email bombing y spam", def: "Envío masivo que satura el correo, oculta mensajes importantes o distribuye malware.", signals: "Volumen masivo (≥20 ya vigila, ≥50–100 escala a crítico), remitentes repetidos, spam que tapa un aviso real de seguridad.", prevent: "Reglas antispam, filtrar por remitente sin borrar a ciegas y revisar si entre el spam se escondió un cambio de contraseña real." },
                  { icon: <Keyboard size={18} />, name: "Keyloggers", def: "Programas que registran las teclas pulsadas y roban contraseñas sin que la víctima lo note.", signals: "USB o programa desconocido, proceso raro al escribir, equipo donde «se filtran» contraseñas correctas.", prevent: "No conectar USB desconocidas, cambiar contraseñas desde un equipo limpio, EDR y dejar de escribir claves en el equipo sospechoso." },
                  { icon: <Wifi size={18} />, name: "Man in the middle", def: "El atacante se interpone entre dos partes y espía o altera la comunicación.", signals: "Wi-Fi pública o sin candado, página en http sin cifrado, aviso de certificado no válido / «no es seguro».", prevent: "No iniciar sesión ni pagar en Wi-Fi pública sin VPN, no ignorar avisos de certificado, usar la red segmentada de la tienda o datos móviles." },
                  { icon: <Bug size={18} />, name: "Malware", def: "Software malicioso en sus variantes: virus, troyanos, gusanos, spyware y ransomware.", signals: "Archivo .exe/.scr/.bat/.zip sospechoso, adjunto inesperado, mención de troyano, spyware o archivos cifrados por ransomware.", prevent: "Aislar el equipo de la red, no pagar rescate, no abrir adjuntos inesperados, EDR y restaurar desde respaldo 3-2-1 probado." },
                ].map(t => (
                  <article key={t.name} className="border border-[var(--border)] rounded-xl p-3">
                    <h4 className="font-bold text-sm flex items-center gap-2 text-[#7C2D12]">{t.icon}{t.name}</h4>
                    <p className="text-sm mt-1"><strong>Qué es:</strong> {t.def}</p>
                    <p className="text-sm text-[var(--dim)] mt-1"><strong className="text-[var(--text)]">Señales que detecta:</strong> {t.signals}</p>
                    <p className="text-sm text-[var(--dim)] mt-1"><strong className="text-[var(--text)]">Prevención en el programa:</strong> {t.prevent}</p>
                  </article>
                ))}
              </div>
            </Section>

            <div className="grid md:grid-cols-2 gap-4">
              <form onSubmit={(e: FormEvent) => { e.preventDefault(); if (!thContent.trim()) { setThErr("Describe el mensaje, correo, ventana o evento que llegó: sin eso el programa no puede analizar las señales."); return; } setThErr(""); detectThreat.mutate(); }} className="bg-[var(--surface)] border-2 border-red-700 rounded-2xl p-4 space-y-3">
                <h3 className="font-display font-bold flex items-center gap-2"><FileWarning size={18} /> Detector de entradas — reporta lo que llegó</h3>
                <p className="text-xs text-[var(--dim)]">Pega o describe el correo, mensaje, pop-up, archivo o conexión sospechosa. El programa busca las señales, decide severidad, bloquea si es alta/crítica, crea la alerta y lo registra. Ejemplos para tu práctica: un phishing de banco con enlace urgente, 80 correos de spam de golpe, una USB desconocida, conectarte por Wi-Fi pública o un adjunto .exe.</p>
                <label className="text-sm font-medium block">Tipo de amenaza
                  <select aria-label="Tipo de amenaza de entrada" value={threatType} onChange={e => setThreatType(e.target.value as typeof threatType)} className="w-full mt-1 border border-[var(--border)] rounded-lg px-3 py-2 bg-[var(--surface)]">
                    <option value="ingenieria_social">Ingeniería social</option><option value="phishing">Phishing</option><option value="popups">Pop-ups y publicidad engañosa</option><option value="email_bombing">Email bombing y spam</option><option value="keylogger">Keylogger</option><option value="mitm">Man in the middle</option><option value="malware">Malware (virus, troyano, gusano, spyware, ransomware)</option>
                  </select>
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <label className="text-sm font-medium">Canal<input aria-label="Canal de entrada" {...FIELDS.detectInboundThreat.channel} value={thChannel} onChange={e => setThChannel(e.target.value)} className="w-full mt-1 border border-[var(--border)] rounded-lg px-3 py-2 bg-transparent" placeholder="Correo, WhatsApp, navegador, USB, Wi-Fi…" /></label>
                  <label className="text-sm font-medium">Cantidad<input aria-label="Cantidad de mensajes o eventos" {...FIELDS.detectInboundThreat.quantity} value={thQty} onChange={e => setThQty(e.target.value)} className="w-full mt-1 border border-[var(--border)] rounded-lg px-3 py-2 bg-transparent" /></label>
                </div>
                <label className="text-sm font-medium block">Origen / remitente<input aria-label="Origen o remitente" {...FIELDS.detectInboundThreat.origin} value={thOrigin} onChange={e => setThOrigin(e.target.value)} className="w-full mt-1 border border-[var(--border)] rounded-lg px-3 py-2 bg-transparent" placeholder="Ej. banco-seguridad@ejemplo-falso.com, USB desconocida, Wi-Fi gratis del centro comercial" /></label>
                <label className="text-sm font-medium block">Contenido / descripción del evento<textarea aria-label="Contenido o descripción del evento sospechoso" {...FIELDS.detectInboundThreat.content} value={thContent} onChange={e => setThContent(e.target.value)} rows={4} className="w-full mt-1 border border-[var(--border)] rounded-lg px-3 py-2 bg-transparent" placeholder="Ej. Urgente: tu cuenta de banco será bloqueada hoy, verifica tu cuenta y contraseña en este enlace http://… y descarga el archivo .exe" /></label>
                <label className="text-sm font-medium block">Quién lo reporta<input aria-label="Quién reporta la amenaza" {...FIELDS.detectInboundThreat.reportedBy} value={thBy} onChange={e => setThBy(e.target.value)} className="w-full mt-1 border border-[var(--border)] rounded-lg px-3 py-2 bg-transparent" /></label>
                {thErr && <p className="text-sm text-red-700">{thErr}</p>}
                {detectThreat.data && (
                  <div className={`rounded-xl p-3 text-sm border ${detectThreat.data.blocked ? "bg-red-50 border-red-300 text-[#1A2420]" : "bg-amber-50 border-amber-300 text-[#1A2420]"}`}>
                    <p className="font-bold flex items-center gap-2"><span className={`text-[11px] font-bold px-2 py-0.5 rounded-full border ${sevColor[detectThreat.data.severity] ?? sevColor.media}`}>{detectThreat.data.severity.toUpperCase()}</span>{detectThreat.data.blocked ? "🚫 Entrada bloqueada y alerta creada" : "⚠️ Entrada registrada para revisión"}</p>
                    <p className="mt-1">{detectThreat.data.verdict}</p>
                    {detectThreat.data.signals.length > 0 && <p className="mt-1"><strong>Señales:</strong> {detectThreat.data.signals.join(" · ")}</p>}
                    <p className="mt-1"><strong>Qué hacer:</strong> {detectThreat.data.recommendation}</p>
                  </div>
                )}
                <button disabled={detectThreat.isPending} className="bg-red-700 text-white px-5 py-2 rounded-full font-bold min-h-[44px] w-full">{detectThreat.isPending ? "Analizando entrada…" : "🔎 Analizar entrada y alertar si es riesgo"}</button>
              </form>

              <form onSubmit={(e: FormEvent) => { e.preventDefault(); setEgErr(""); checkEgress.mutate(); }} className="bg-[var(--surface)] border-2 border-[#14342B] rounded-2xl p-4 space-y-3">
                <h3 className="font-display font-bold flex items-center gap-2"><Send size={18} /> Monitor de salidas (DLP) — si la información intenta salir, avisa</h3>
                <p className="text-xs text-[var(--dim)]">Registra aquí cualquier intento de sacar información del sistema: exportar clientes, enviar ventas por correo, copiar la base a una USB o subirla a una nube personal. El programa decide con reglas claras: <strong>contraseñas nunca salen</strong>; dato sensible + destino externo = bloqueo; volumen grande = bloqueo; destino interno y volumen bajo = permitido pero registrado.</p>
                <label className="text-sm font-medium block">Tipo de información
                  <select aria-label="Tipo de información que intenta salir" value={egData} onChange={e => setEgData(e.target.value as typeof egData)} className="w-full mt-1 border border-[var(--border)] rounded-lg px-3 py-2 bg-[var(--surface)]">
                    <option value="clientes_credito">Clientes y crédito (datos personales)</option><option value="ventas_finanzas">Ventas y finanzas</option><option value="inventario_precios">Inventario, precios y costos</option><option value="contrasenas_credenciales">Contraseñas y credenciales</option><option value="nominas_personal">Nóminas y datos de personal</option><option value="reporte_general">Reporte general (agregado)</option>
                  </select>
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <label className="text-sm font-medium">Nº de registros<input aria-label="Número de registros que intenta sacar" {...FIELDS.checkDataEgress.recordsCount} value={egCount} onChange={e => setEgCount(e.target.value)} className="w-full mt-1 border border-[var(--border)] rounded-lg px-3 py-2 bg-transparent" /></label>
                  <label className="text-sm font-medium">Destino
                    <select aria-label="Destino de la salida" value={egDest} onChange={e => setEgDest(e.target.value as typeof egDest)} className="w-full mt-1 border border-[var(--border)] rounded-lg px-3 py-2 bg-[var(--surface)]">
                      <option value="correo_interno">Correo interno</option><option value="correo_externo">Correo externo / personal</option><option value="usb">USB</option><option value="nube_personal">Nube personal</option><option value="whatsapp">WhatsApp</option><option value="descarga_local">Descarga local</option><option value="impresion">Impresión</option>
                    </select>
                  </label>
                </div>
                <label className="text-sm font-medium block">Detalle del destino<input aria-label="Detalle del destino" {...FIELDS.checkDataEgress.destinationDetail} value={egDetail} onChange={e => setEgDetail(e.target.value)} className="w-full mt-1 border border-[var(--border)] rounded-lg px-3 py-2 bg-transparent" placeholder="Ej. correo personal, USB sin cifrar, Drive personal" /></label>
                <div className="grid grid-cols-2 gap-3">
                  <label className="text-sm font-medium">Quién lo intenta<input aria-label="Quién intenta la salida" {...FIELDS.checkDataEgress.requestedBy} value={egBy} onChange={e => setEgBy(e.target.value)} className="w-full mt-1 border border-[var(--border)] rounded-lg px-3 py-2 bg-transparent" /></label>
                  <label className="text-sm font-medium">Justificación<input aria-label="Justificación de la salida" {...FIELDS.checkDataEgress.justification} value={egJust} onChange={e => setEgJust(e.target.value)} className="w-full mt-1 border border-[var(--border)] rounded-lg px-3 py-2 bg-transparent" placeholder="Motivo de negocio, si lo hay" /></label>
                </div>
                {egErr && <p className="text-sm text-red-700">{egErr}</p>}
                {checkEgress.data && (
                  <div className={`rounded-xl p-3 text-sm border ${!checkEgress.data.allowed ? "bg-red-50 border-red-300 text-[#1A2420]" : "bg-emerald-50 border-emerald-300 text-[#1A2420]"}`}>
                    <p className="font-bold flex items-center gap-2"><span className={`text-[11px] font-bold px-2 py-0.5 rounded-full border ${sevColor[checkEgress.data.severity] ?? sevColor.media}`}>{checkEgress.data.severity.toUpperCase()}</span>{!checkEgress.data.allowed ? "🚫 Salida bloqueada — alerta de fuga creada" : "✓ Salida permitida y registrada"}</p>
                    <p className="mt-1">{checkEgress.data.verdict}</p>
                    {checkEgress.data.reasons.length > 0 && <p className="mt-1"><strong>Motivos:</strong> {checkEgress.data.reasons.join(" · ")}</p>}
                    <p className="mt-1"><strong>Canal correcto:</strong> {checkEgress.data.recommendation}</p>
                  </div>
                )}
                <button disabled={checkEgress.isPending} className="bg-[#14342B] text-white px-5 py-2 rounded-full font-bold min-h-[44px] w-full">{checkEgress.isPending ? "Revisando salida…" : "🛡️ Revisar salida antes de que ocurra"}</button>
              </form>
            </div>

            <Section title="Reglas de salida (DLP) que aplica el programa siempre" badge="DLP">
              <TableWrap><thead><tr><Th>Intento de salida</Th><Th>Decisión</Th><Th>Severidad y alerta</Th></tr></thead><tbody>
                <tr><Td>Contraseñas o credenciales a cualquier destino</Td><Td><strong>Bloqueada siempre</strong></Td><Td>Crítica · alerta DLP inmediata</Td></tr>
                <tr><Td>Clientes/crédito, finanzas o nóminas a correo externo, USB, WhatsApp o nube personal</Td><Td><strong>Bloqueada</strong></Td><Td>Alta–crítica según volumen (≥30 registros = crítica)</Td></tr>
                <tr><Td>Cualquier dato con ≥500 registros de una sola vez, o ≥100 a destino externo</Td><Td><strong>Bloqueada</strong></Td><Td>Alta · posible exfiltración masiva</Td></tr>
                <tr><Td>Dato sensible a destino externo con volumen bajo</Td><Td><strong>Bloqueada</strong></Td><Td>Alta · fuera del control de la empresa</Td></tr>
                <tr><Td>Reporte general o inventario a correo interno, volumen bajo/medio</Td><Td>Permitida, queda registrada</Td><Td>Baja–media · visible en bitácora para el auditor</Td></tr>
              </tbody></TableWrap>
              <p className={`${p} mt-2`}>Esto conecta con STRIDE «I · Information disclosure» y con el riesgo de fuga de datos de clientes (ALE $195,000) de la pestaña Riesgos: prevenir la salida vale más que detectarla después. Ninguna salida bloqueada se ejecuta: el programa solo registra el intento y alerta, y una persona (auditor/dirección) decide si hay un canal oficial válido.</p>
            </Section>

            <div className="grid md:grid-cols-2 gap-4">
              <div className="bg-[var(--surface)] border border-[var(--border)] rounded-2xl p-4">
                <h3 className="font-display font-bold flex items-center gap-2"><BellRing size={18} /> Alertas de prevención y DLP</h3>
                {(alerts.data?.alerts ?? []).filter(a => a.source.includes("Prevención") || a.source.includes("DLP")).length === 0 && <p className="text-sm text-[var(--dim)] mt-2">Sin alertas de prevención todavía. Simula arriba un phishing, un email bombing o una salida a USB para ver la primera.</p>}
                <div className="space-y-2 mt-2">{(alerts.data?.alerts ?? []).filter(a => a.source.includes("Prevención") || a.source.includes("DLP")).slice(0, 10).map(a => (
                  <div key={a.id} className={`border rounded-xl p-3 flex justify-between gap-3 ${a.resolved ? "opacity-50" : ""}`}>
                    <div><p className="text-sm font-bold"><span className={`text-[11px] font-bold px-2 py-0.5 rounded-full border mr-1 ${sevColor[a.severity] ?? sevColor.media}`}>{a.severity.toUpperCase()}</span>{a.title}</p><p className="text-xs text-[var(--dim)]">{a.source} · {new Date(a.createdAt).toLocaleString("es-MX")}</p><p className="text-sm text-[var(--dim)] mt-1">{a.description}</p></div>
                    {!a.resolved && <button onClick={() => resolveAlert.mutate(a.id)} className="shrink-0 text-sm font-bold border border-[var(--border)] rounded-full px-3 py-1 min-h-[36px] self-start">Resolver</button>}
                  </div>
                ))}</div>
              </div>
              <div className="bg-[var(--surface)] border border-[var(--border)] rounded-2xl p-4">
                <h3 className="font-display font-bold flex items-center gap-2"><Activity size={18} /> Bitácora de entradas y salidas</h3>
                {(logs.data?.logs ?? []).filter(l => l.action.startsWith("amenaza_entrada") || l.action.startsWith("salida_datos")).length === 0 && <p className="text-sm text-[var(--dim)] mt-2">Todavía no hay eventos de prevención. Cada análisis de entrada y cada revisión de salida se guarda aquí con usuario, tipo, resultado y hora.</p>}
                <div className="space-y-1 max-h-96 overflow-auto mt-2">{(logs.data?.logs ?? []).filter(l => l.action.startsWith("amenaza_entrada") || l.action.startsWith("salida_datos")).map(l => (
                  <p key={l.id} className="text-xs border-b border-[var(--border)] py-1.5"><span className={l.success ? "text-emerald-700 font-bold" : "text-red-700 font-bold"}>{l.success ? "PERMITIDO / REVISIÓN" : "BLOQUEADO"}</span> {l.username} · {l.action} · {new Date(l.createdAt).toLocaleString("es-MX")} — {l.detail}</p>
                ))}</div>
                <p className={`${p} mt-3`}>Pruebas sugeridas para tu entrega: 1) phishing bancario urgente con enlace, 2) ingeniería social por WhatsApp pidiendo un código, 3) pop-up de premio con descarga, 4) email bombing con cantidad 120, 5) keylogger por USB desconocida, 6) MITM en Wi-Fi pública con certificado no válido, 7) malware con adjunto .exe / ransomware, 8) salida de 850 clientes a correo externo y 9) salida de contraseñas a USB. Las 9 deben terminar en alerta o bloqueo registrado aquí.</p>
              </div>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
