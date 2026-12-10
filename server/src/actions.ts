import { defineAction, z, type ActionsModule } from "@hatch/space-sdk";
import { desc, eq } from "drizzle-orm";
import type { BatchItem } from "drizzle-orm/batch";
import * as schema from "./schema";

const findingSchema = z.object({
  id: z.string(),
  title: z.string(),
  severity: z.enum(["critica", "alta", "media", "baja"]),
  category: z.string(),
  description: z.string(),
  recommendation: z.string(),
  owasp: z.string(),
});

function isWeak(pw: string) {
  const weak = ["123456", "password", "admin", "1234", "qwerty", "abcd1234", "comercial123"];
  return weak.includes(pw.toLowerCase()) || pw.length < 8;
}

export const Actions = {
  getDashboard: defineAction({
    description: "Obtiene métricas del tablero: productos, ventas, stock bajo y alertas.",
    request: z.object({}),
    response: z.object({
      totalProducts: z.number(),
      totalStockUnits: z.number(),
      lowStockCount: z.number(),
      salesTodayCount: z.number(),
      salesTodayCents: z.number(),
      totalSalesCents: z.number(),
      openAlerts: z.number(),
      failedLoginsToday: z.number(),
      lastScanRisk: z.number().nullable(),
      lastScanAt: z.string().nullable(),
      threatEventsToday: z.number(),
      egressBlockedToday: z.number(),
      preventionAlertsOpen: z.number(),
    }),
    async handler(ctx) {
      const db = ctx.db<typeof schema>();
      const products = await db.select().from(schema.products);
      const sales = await db.select().from(schema.sales);
      const alerts = await db.select().from(schema.alerts).where(eq(schema.alerts.resolved, 0));
      const logs = await db.select().from(schema.accessLogs).orderBy(desc(schema.accessLogs.id)).limit(200);
      const scans = await db.select().from(schema.scanRuns).orderBy(desc(schema.scanRuns.id)).limit(1);
      const today = new Date(); today.setHours(0,0,0,0);
      const salesToday = sales.filter(s => s.createdAt >= today);
      const failedToday = logs.filter(l => l.success === 0 && l.createdAt >= today);
      const allLogs = await db.select().from(schema.accessLogs).orderBy(desc(schema.accessLogs.id)).limit(500);
      const allAlerts = await db.select().from(schema.alerts).where(eq(schema.alerts.resolved, 0));
      const threatToday = allLogs.filter(l => (l.action.startsWith("amenaza_entrada") || l.action.startsWith("salida_datos")) && l.createdAt >= today);
      const egressBlocked = allLogs.filter(l => l.action === "salida_datos_bloqueada" && l.createdAt >= today);
      return {
        totalProducts: products.length,
        totalStockUnits: products.reduce((a,p)=>a+p.stock,0),
        lowStockCount: products.filter(p=>p.stock <= p.minStock).length,
        salesTodayCount: salesToday.length,
        salesTodayCents: salesToday.reduce((a,s)=>a+s.totalCents,0),
        totalSalesCents: sales.reduce((a,s)=>a+s.totalCents,0),
        openAlerts: alerts.length,
        failedLoginsToday: failedToday.length,
        lastScanRisk: scans[0]?.riskScore ?? null,
        lastScanAt: scans[0]?.createdAt.toISOString() ?? null,
        threatEventsToday: threatToday.length,
        egressBlockedToday: egressBlocked.length,
        preventionAlertsOpen: allAlerts.filter(a => a.source.includes("Prevención") || a.source.includes("DLP")).length,
      };
    },
  }),

  listProducts: defineAction({
    description: "Lista productos del inventario.",
    request: z.object({ limit: z.number().int().positive().max(200).default(100) }),
    response: z.object({ products: z.array(z.object({ id: z.number(), sku: z.string(), name: z.string(), category: z.string(), stock: z.number(), minStock: z.number(), priceCents: z.number(), costCents: z.number(), supplier: z.string(), createdAt: z.string() })) }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      const rows = await db.select().from(schema.products).orderBy(desc(schema.products.id)).limit(args.limit);
      return { products: rows.map(r=>({ id:r.id, sku:r.sku, name:r.name, category:r.category, stock:r.stock, minStock:r.minStock, priceCents:r.priceCents, costCents:r.costCents, supplier:r.supplier, createdAt:r.createdAt.toISOString() })) };
    },
  }),

  createProduct: defineAction({
    description: "Crea un producto en el inventario.",
    request: z.object({ sku: z.string().trim().min(1).max(40), name: z.string().trim().min(1).max(120), category: z.string().trim().min(1).max(60), stock: z.number().int().min(0).max(100000), minStock: z.number().int().min(0).max(10000), price: z.number().min(0).max(1000000), cost: z.number().min(0).max(1000000), supplier: z.string().trim().max(120) }),
    response: z.object({ id: z.number() }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      const [row] = await db.insert(schema.products).values({ sku: args.sku, name: args.name, category: args.category, stock: args.stock, minStock: args.minStock, priceCents: Math.round(args.price*100), costCents: Math.round(args.cost*100), supplier: args.supplier }).returning({ id: schema.products.id });
      if (!row) throw new Error("No se pudo crear el producto");
      ctx.invalidateQueries();
      return { id: row.id };
    },
  }),

  updateProduct: defineAction({
    description: "Actualiza stock o datos de un producto.",
    request: z.object({ id: z.number().int().positive(), stock: z.number().int().min(0).max(100000).optional(), price: z.number().min(0).optional(), name: z.string().trim().min(1).max(120).optional() }),
    response: z.object({ ok: z.literal(true) }),
    async handler(ctx, args): Promise<{ ok: true }> {
      const db = ctx.db<typeof schema>();
      const patch: Record<string, unknown> = {};
      if (args.stock !== undefined) patch.stock = args.stock;
      if (args.price !== undefined) patch.priceCents = Math.round(args.price*100);
      if (args.name !== undefined) patch.name = args.name;
      if (Object.keys(patch).length) await db.update(schema.products).set(patch).where(eq(schema.products.id, args.id));
      ctx.invalidateQueries();
      return { ok: true as const };
    },
  }),

  deleteProduct: defineAction({
    description: "Elimina un producto del inventario.",
    request: z.object({ id: z.number().int().positive() }),
    response: z.object({ ok: z.literal(true) }),
    async handler(ctx, args): Promise<{ ok: true }> {
      const db = ctx.db<typeof schema>();
      await db.delete(schema.products).where(eq(schema.products.id, args.id));
      ctx.invalidateQueries();
      return { ok: true as const };
    },
  }),

  listSales: defineAction({
    description: "Lista ventas recientes.",
    request: z.object({ limit: z.number().int().positive().max(200).default(100) }),
    response: z.object({ sales: z.array(z.object({ id: z.number(), productId: z.number(), productName: z.string(), quantity: z.number(), unitPriceCents: z.number(), totalCents: z.number(), customer: z.string(), paymentMethod: z.string(), soldBy: z.string(), createdAt: z.string() })) }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      const rows = await db.select().from(schema.sales).orderBy(desc(schema.sales.id)).limit(args.limit);
      return { sales: rows.map(r=>({ id:r.id, productId:r.productId, productName:r.productName, quantity:r.quantity, unitPriceCents:r.unitPriceCents, totalCents:r.totalCents, customer:r.customer, paymentMethod:r.paymentMethod, soldBy:r.soldBy, createdAt:r.createdAt.toISOString() })) };
    },
  }),

  createSale: defineAction({
    description: "Registra una venta y descuenta stock.",
    request: z.object({ productId: z.number().int().positive(), quantity: z.number().int().positive().max(10000), customer: z.string().trim().max(120), paymentMethod: z.string().trim().min(1).max(40), soldBy: z.string().trim().min(1).max(60) }),
    response: z.object({ id: z.number(), totalCents: z.number() }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      const [prod] = await db.select().from(schema.products).where(eq(schema.products.id, args.productId)).limit(1);
      if (!prod) throw new Error("Producto no encontrado");
      if (prod.stock < args.quantity) throw new Error(`Stock insuficiente: quedan ${prod.stock} unidades de ${prod.name}`);
      const total = prod.priceCents * args.quantity;
      await db.update(schema.products).set({ stock: prod.stock - args.quantity }).where(eq(schema.products.id, prod.id));
      const [row] = await db.insert(schema.sales).values({ productId: prod.id, productName: prod.name, quantity: args.quantity, unitPriceCents: prod.priceCents, totalCents: total, customer: args.customer || "Público general", paymentMethod: args.paymentMethod, soldBy: args.soldBy }).returning({ id: schema.sales.id });
      if (!row) throw new Error("No se pudo registrar la venta");
      await db.insert(schema.accessLogs).values({ username: args.soldBy, action: "venta_registrada", ip: "192.168.1.10", success: 1, detail: `Venta #${row.id} ${prod.name} x${args.quantity}` });
      ctx.invalidateQueries();
      return { id: row.id, totalCents: total };
    },
  }),

  listUsers: defineAction({
    description: "Lista usuarios del sistema y sus roles.",
    request: z.object({}),
    response: z.object({ users: z.array(z.object({ id: z.number(), username: z.string(), displayName: z.string(), role: z.string(), passwordLabel: z.string(), isWeakPassword: z.number(), active: z.number(), createdAt: z.string() })) }),
    async handler(ctx) {
      const db = ctx.db<typeof schema>();
      const rows = await db.select().from(schema.appUsers).orderBy(desc(schema.appUsers.id));
      return { users: rows.map(r=>({ id:r.id, username:r.username, displayName:r.displayName, role:r.role, passwordLabel:r.passwordLabel, isWeakPassword:r.isWeakPassword, active:r.active, createdAt:r.createdAt.toISOString() })) };
    },
  }),

  createUser: defineAction({
    description: "Crea un usuario del sistema para pruebas de acceso.",
    request: z.object({ username: z.string().trim().min(2).max(40), displayName: z.string().trim().min(1).max(80), role: z.enum(["admin","vendedor","almacen","auditor"]), passwordLabel: z.string().trim().min(1).max(60) }),
    response: z.object({ id: z.number(), isWeak: z.boolean() }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      const weak = isWeak(args.passwordLabel);
      const [row] = await db.insert(schema.appUsers).values({ username: args.username, displayName: args.displayName, role: args.role, passwordLabel: args.passwordLabel, isWeakPassword: weak ? 1 : 0, active: 1 }).returning({ id: schema.appUsers.id });
      if (!row) throw new Error("No se pudo crear el usuario");
      ctx.invalidateQueries();
      return { id: row.id, isWeak: weak };
    },
  }),

  simulateLogin: defineAction({
    description: "Simula un intento de acceso y lo registra para detección de anomalías.",
    request: z.object({ username: z.string().trim().min(1).max(60), passwordAttempt: z.string().max(80), ip: z.string().trim().max(40) }),
    response: z.object({ success: z.boolean(), message: z.string() }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      const [user] = await db.select().from(schema.appUsers).where(eq(schema.appUsers.username, args.username)).limit(1);
      let success = false;
      let message = "";
      if (!user) { message = "Usuario no existe"; }
      else if (user.active === 0) { message = "Usuario desactivado"; }
      else if (user.passwordLabel === args.passwordAttempt) { success = true; message = `Acceso correcto — rol ${user.role}`; }
      else { message = "Contraseña incorrecta"; }
      // Detect injection attempt
      const inj = /('|--|;|or\s+1=1|union\s+select)/i.test(args.username + " " + args.passwordAttempt);
      if (inj) message += " · Patrón sospechoso de inyección detectado en la entrada";
      await db.insert(schema.accessLogs).values({ username: args.username, action: inj ? "login_inyeccion_sospechosa" : "login", ip: args.ip || "192.168.1.10", success: success ? 1 : 0, detail: message });
      ctx.invalidateQueries();
      return { success, message };
    },
  }),

  listAccessLogs: defineAction({
    description: "Lista el registro de accesos y acciones sensibles.",
    request: z.object({ limit: z.number().int().positive().max(200).default(100) }),
    response: z.object({ logs: z.array(z.object({ id: z.number(), username: z.string(), action: z.string(), ip: z.string(), success: z.number(), detail: z.string(), createdAt: z.string() })) }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      const rows = await db.select().from(schema.accessLogs).orderBy(desc(schema.accessLogs.id)).limit(args.limit);
      return { logs: rows.map(r=>({ id:r.id, username:r.username, action:r.action, ip:r.ip, success:r.success, detail:r.detail, createdAt:r.createdAt.toISOString() })) };
    },
  }),

  runVulnScan: defineAction({
    description: "IA 1: ejecuta escáner de vulnerabilidades sobre usuarios, accesos e inventario (OWASP).",
    request: z.object({}),
    response: z.object({ id: z.number(), riskScore: z.number(), summary: z.string(), findings: z.array(findingSchema) }),
    async handler(ctx) {
      const db = ctx.db<typeof schema>();
      const users = await db.select().from(schema.appUsers);
      const logs = await db.select().from(schema.accessLogs).orderBy(desc(schema.accessLogs.id)).limit(300);
      const products = await db.select().from(schema.products);
      const findings: z.infer<typeof findingSchema>[] = [];

      const weakUsers = users.filter(u=>u.isWeakPassword===1);
      if (weakUsers.length) findings.push({ id:"weak-pw", title:`${weakUsers.length} contraseña(s) débil(es)`, severity:"critica", category:"Autenticación", description:`Usuarios con contraseña débil o corta: ${weakUsers.map(u=>u.username).join(", ")}. En tu documentación esto es A07:2021 Fallas de identificación y autenticación.`, recommendation:"Exige mínimo 12 caracteres, mayúsculas, números y símbolos. Activa bloqueo tras 5 intentos.", owasp:"A07:2021" });
      const admins = users.filter(u=>u.role==="admin" && u.active===1);
      if (admins.length > 2) findings.push({ id:"many-admins", title:"Exceso de administradores", severity:"alta", category:"Control de acceso", description:`Hay ${admins.length} cuentas admin activas. Principio de mínimo privilegio violado (A01:2021).`, recommendation:"Deja máximo 2 admins y baja el resto a vendedor/almacén.", owasp:"A01:2021" });
      const injLogs = logs.filter(l=>l.action.includes("inyeccion"));
      if (injLogs.length) findings.push({ id:"injection", title:"Intentos de inyección SQL detectados", severity:"critica", category:"Inyección", description:`Se registraron ${injLogs.length} intento(s) con patrones como ' OR 1=1 en el login. A03:2021.`, recommendation:"Usa consultas parametrizadas (ya usas Drizzle), valida entradas y registra el origen.", owasp:"A03:2021" });
      const failed = logs.filter(l=>l.success===0);
      if (failed.length >= 5) findings.push({ id:"brute", title:"Posible fuerza bruta en login", severity:"alta", category:"Autenticación", description:`${failed.length} accesos fallidos registrados. Sin bloqueo, un atacante puede probar miles de contraseñas.`, recommendation:"Bloqueo temporal tras 5 fallos + CAPTCHA + alerta automática (IA 2).", owasp:"A07:2021" });
      const negStock = products.filter(p=>p.stock < 0);
      if (negStock.length) findings.push({ id:"neg-stock", title:"Stock negativo / integridad de datos", severity:"media", category:"Integridad", description:`${negStock.length} producto(s) con stock negativo: falla de integridad A08:2021.`, recommendation:"Valida stock >= cantidad en cada venta (ya implementado) y audita ajustes.", owasp:"A08:2021" });
      const noUsers = users.length === 0;
      if (noUsers) findings.push({ id:"no-users", title:"Sin usuarios creados — acceso sin control", severity:"alta", category:"Control de acceso", description:"No hay usuarios ni roles: cualquiera podría operar inventario y ventas sin trazabilidad.", recommendation:"Crea al menos un admin, un vendedor y un almacén desde la pestaña Accesos.", owasp:"A01:2021" });
      if (!findings.length) findings.push({ id:"ok", title:"Sin hallazgos críticos en esta corrida", severity:"baja", category:"General", description:"No se detectaron contraseñas débiles, inyecciones ni exceso de admins con los datos actuales. Sigue escaneando tras cada cambio.", recommendation:"Repite el escaneo después de crear usuarios de prueba con contraseñas débiles para tu práctica escolar.", owasp:"—" });

      const weights: Record<string, number> = { critica: 30, alta: 20, media: 10, baja: 2 };
      const riskScore = Math.min(100, findings.reduce((a,f)=>a+(weights[f.severity]??5),0));

      let summary = `Escaneo completado: ${findings.length} hallazgo(s), riesgo ${riskScore}/100.`;
      try {
        const ai = await ctx.inference.complete(`Eres un auditor de ciberseguridad para una comercializadora de abarrotes en Ixtapaluca. Resume en 2-3 frases en español, tono directo para un estudiante, estos hallazgos: ${findings.map(f=>`${f.title} (${f.severity})`).join("; ")}. Riesgo ${riskScore}/100.`, { schema: z.string(), timeout_secs: 12 });
        if (ai) summary = ai;
      } catch { /* fallback determinístico */ }

      const [row] = await db.insert(schema.scanRuns).values({ summary, riskScore, findingsJson: JSON.stringify(findings) }).returning({ id: schema.scanRuns.id });
      // create alerts for critica/alta in a single batch
      const alertStatements: BatchItem<"sqlite">[] = findings
        .filter(x=>x.severity==="critica"||x.severity==="alta")
        .map(f => db.insert(schema.alerts).values({ type:"vulnerabilidad", severity: f.severity, title: f.title, description: f.description, source:"IA 1 · Escáner" }));
      const [firstAlert, ...restAlerts] = alertStatements;
      if (firstAlert) await db.batch([firstAlert, ...restAlerts]);
      ctx.invalidateQueries();
      return { id: row?.id ?? 0, riskScore, summary, findings };
    },
  }),

  listScanRuns: defineAction({
    description: "Lista escaneos de vulnerabilidades anteriores.",
    request: z.object({ limit: z.number().int().positive().max(50).default(20) }),
    response: z.object({ runs: z.array(z.object({ id: z.number(), summary: z.string(), riskScore: z.number(), findingsJson: z.string(), createdAt: z.string() })) }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      const rows = await db.select().from(schema.scanRuns).orderBy(desc(schema.scanRuns.id)).limit(args.limit);
      return { runs: rows.map(r=>({ id:r.id, summary:r.summary, riskScore:r.riskScore, findingsJson:r.findingsJson, createdAt:r.createdAt.toISOString() })) };
    },
  }),

  runAnomalyDetection: defineAction({
    description: "IA 2: detecta anomalías en los accesos (ráfagas, horarios, IPs nuevas).",
    request: z.object({}),
    response: z.object({ anomaliesFound: z.number(), summary: z.string(), anomalies: z.array(z.object({ title: z.string(), severity: z.string(), description: z.string() })) }),
    async handler(ctx) {
      const db = ctx.db<typeof schema>();
      const logs = await db.select().from(schema.accessLogs).orderBy(desc(schema.accessLogs.id)).limit(500);
      const anomalies: { title: string; severity: string; description: string }[] = [];

      // group failed by username
      const byUser = new Map<string, number>();
      logs.filter(l=>l.success===0).forEach(l=>byUser.set(l.username,(byUser.get(l.username)??0)+1));
      byUser.forEach((count, user)=>{ if (count>=4) anomalies.push({ title:`Ráfaga de fallos: ${user}`, severity: count>=5?"critica":"alta", description:`${count} intentos fallidos para el usuario "${user}". Patrón típico de fuerza bruta o credential stuffing.` }); });
      const byIp = new Map<string, number>();
      logs.forEach(l=>byIp.set(l.ip,(byIp.get(l.ip)??0)+1));
      const knownIps = new Set(["192.168.1.10","192.168.1.11","10.0.0.5"]);
      byIp.forEach((count, ip)=>{ if (!knownIps.has(ip) && count>=2) anomalies.push({ title:`IP poco habitual: ${ip}`, severity:"media", description:`${count} accesos desde ${ip}, fuera de las IPs habituales de la tienda/CEDIS.` }); });
      const offHours = logs.filter(l=>{ const h = l.createdAt.getHours(); return h < 7 || h >= 22; });
      if (offHours.length) anomalies.push({ title:"Accesos fuera de horario", severity:"media", description:`${offHours.length} acceso(s) fuera del horario de operación de la comercializadora (antes de las 07:00 o desde las 22:00).` });
      const inj = logs.filter(l=>l.action.includes("inyeccion"));
      if (inj.length) anomalies.push({ title:"Entradas con patrón de inyección", severity:"critica", description:`${inj.length} intento(s) con sintaxis sospechosa en usuario/contraseña.` });

      let summary = anomalies.length ? `Se detectaron ${anomalies.length} anomalía(s) en ${logs.length} registros de acceso.` : `Sin anomalías en ${logs.length} registros. El patrón de acceso se ve normal.`;
      try {
        const ai = await ctx.inference.complete(`Eres un analista SOC. En 2 frases en español explica estas anomalías de acceso de una tienda de abarrotes: ${anomalies.map(a=>a.title).join("; ") || "ninguna"}. Total registros: ${logs.length}.`, { schema: z.string(), timeout_secs: 12 });
        if (ai) summary = ai;
      } catch {}

      const anomalyStatements: BatchItem<"sqlite">[] = anomalies.map(a => {
        const sev = (["critica","alta","media","baja"].includes(a.severity) ? a.severity : "media") as "critica"|"alta"|"media"|"baja";
        return db.insert(schema.alerts).values({ type:"anomalia_acceso", severity: sev, title: a.title, description: a.description, source:"IA 2 · Anomalías" });
      });
      const [firstAnomaly, ...restAnomalies] = anomalyStatements;
      if (firstAnomaly) await db.batch([firstAnomaly, ...restAnomalies]);
      ctx.invalidateQueries();
      return { anomaliesFound: anomalies.length, summary, anomalies };
    },
  }),

  listAlerts: defineAction({
    description: "Lista alertas de seguridad generadas por las IAs.",
    request: z.object({ limit: z.number().int().positive().max(100).default(50) }),
    response: z.object({ alerts: z.array(z.object({ id: z.number(), type: z.string(), severity: z.string(), title: z.string(), description: z.string(), resolved: z.number(), source: z.string(), createdAt: z.string() })) }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      const rows = await db.select().from(schema.alerts).orderBy(desc(schema.alerts.id)).limit(args.limit);
      return { alerts: rows.map(r=>({ id:r.id, type:r.type, severity:r.severity, title:r.title, description:r.description, resolved:r.resolved, source:r.source, createdAt:r.createdAt.toISOString() })) };
    },
  }),

  resolveAlert: defineAction({
    description: "Marca una alerta como resuelta.",
    request: z.object({ id: z.number().int().positive() }),
    response: z.object({ ok: z.literal(true) }),
    async handler(ctx, args): Promise<{ ok: true }> {
      const db = ctx.db<typeof schema>();
      await db.update(schema.alerts).set({ resolved: 1 }).where(eq(schema.alerts.id, args.id));
      ctx.invalidateQueries();
      return { ok: true as const };
    },
  }),

  detectInboundThreat: defineAction({
    description: "Detecta una entrada sospechosa (ingeniería social, phishing, pop-ups, email bombing, keylogger, MITM o malware), genera alerta y la registra.",
    request: z.object({
      threatType: z.enum(["ingenieria_social", "phishing", "popups", "email_bombing", "keylogger", "mitm", "malware"]),
      channel: z.string().trim().min(1).max(60),
      origin: z.string().trim().max(120),
      content: z.string().trim().min(1).max(1200),
      quantity: z.number().int().min(1).max(100000),
      reportedBy: z.string().trim().min(1).max(60),
    }),
    response: z.object({
      blocked: z.boolean(),
      severity: z.enum(["critica", "alta", "media", "baja"]),
      verdict: z.string(),
      signals: z.array(z.string()),
      recommendation: z.string(),
      alertCreated: z.boolean(),
    }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      const text = `${args.origin} ${args.content} ${args.channel}`.toLowerCase();
      const signals: string[] = [];
      const has = (...words: string[]) => words.some(w => text.includes(w));
      if (has("urgente", "urgencia", "inmediato", "última oportunidad", "ultima oportunidad", "hoy mismo", "expira", "suspendid")) signals.push("Urgencia / presión de tiempo");
      if (has("miedo", "amenaza", "problema legal", "cuenta bloqueada", "cuenta suspendida")) signals.push("Miedo o amenaza para presionar");
      if (has("contraseña", "contrasena", "password", "credencial", "pin", "token", "código de verificación", "codigo de verificacion")) signals.push("Pide contraseña, credencial o código");
      if (has("banco", "verifica tu cuenta", "inicia sesión", "inicia sesion", "actualiza tus datos")) signals.push("Imita a un banco o servicio / pide validar la cuenta");
      if (has("http://", "https://", "haz clic", "da clic", "enlace", "link")) signals.push("Trae enlace o pide dar clic");
      if (has("descarga", "descargar", "instala", "instalador", ".exe", ".scr", ".bat", ".zip", ".rar", ".js", "adjunto")) signals.push("Pide descargar / instalar o trae archivo ejecutable");
      if (has("ganaste", "premio", "gratis", "regalo", "oferta increíble", "oferta increible")) signals.push("Promesa de premio o ganancia (gancho)");
      if (has("wifi pública", "wifi publica", "wifi gratis", "sin candado", "http sin", "certificado no válido", "certificado no valido", "no es seguro")) signals.push("Conexión insegura / posible intercepción (MITM)");
      if (has("usb desconocida", "usb que encontr", "teclado", "registra las teclas", "keylogger", "proceso desconocido")) signals.push("Indicio de registro de teclas / dispositivo desconocido");
      if (has("virus", "troyano", "gusano", "spyware", "ransomware", "malware", "cifró mis archivos", "cifro mis archivos")) signals.push("Mención o indicio de malware / ransomware");
      if (args.threatType === "email_bombing" && args.quantity >= 20) signals.push(`Volumen masivo: ${args.quantity} correos/mensajes`);
      if (args.threatType === "email_bombing" && has("spam", "masivo", "satura", "cientos de correos", "miles de correos")) signals.push("Patrón de saturación / spam");
      if (args.threatType === "popups" && has("ventana", "pop-up", "popup", "publicidad", "anuncio")) signals.push("Ventana / publicidad engañosa detectada");

      const labels: Record<string, string> = { ingenieria_social: "Ingeniería social", phishing: "Phishing", popups: "Pop-ups y publicidad engañosa", email_bombing: "Email bombing y spam", keylogger: "Keylogger", mitm: "Man in the middle", malware: "Malware" };
      const label = labels[args.threatType] ?? args.threatType;
      const baseByType: Record<string, number> = { ingenieria_social: 20, phishing: 25, popups: 15, email_bombing: 15, keylogger: 30, mitm: 25, malware: 30 };
      let score = (baseByType[args.threatType] ?? 15) + signals.length * 12;
      if (args.threatType === "email_bombing") score += args.quantity >= 100 ? 30 : args.quantity >= 50 ? 20 : args.quantity >= 20 ? 10 : 0;
      if (args.threatType === "malware" && has(".exe", ".scr", ".bat", "ransomware")) score += 15;
      if (args.threatType === "mitm" && has("wifi", "certificado", "http")) score += 10;
      const severity: "critica" | "alta" | "media" | "baja" = score >= 65 ? "critica" : score >= 45 ? "alta" : score >= 28 ? "media" : "baja";
      const blocked = severity === "critica" || severity === "alta";
      const recommendations: Record<string, string> = {
        ingenieria_social: "No entregues datos ni acceso por presión. Verifica por un segundo canal (llama tú al número oficial) y reporta el intento. Ningún banco ni jefe pide contraseñas por mensaje.",
        phishing: "No des clic ni inicies sesión desde ese enlace. Escribe tú la dirección oficial, revisa el remitente letra por letra y activa MFA. Borra el correo y avisa a TI.",
        popups: "Cierra la ventana desde el administrador de tareas / pestaña, nunca desde el botón del anuncio. No descargues nada y corre el antivirus/EDR.",
        email_bombing: "No borres todo a ciegas: entre el spam puede venir el aviso real de un cambio de contraseña. Filtra por remitente, activa reglas antispam y revisa movimientos recientes de la cuenta.",
        keylogger: "Deja de escribir contraseñas en ese equipo. Desconecta el dispositivo/USB desconocido, cambia las contraseñas desde otro equipo limpio y pide revisión con EDR.",
        mitm: "Sal de esa red, no inicies sesión ni pagues en Wi-Fi pública sin VPN. Si el navegador avisa del certificado, no continúes. Usa datos móviles o la red segmentada de la tienda.",
        malware: "Aísla el equipo de la red (sin apagarlo si hay ransomware en curso), no pagues rescate, avisa a TI y restaura desde el respaldo 3-2-1 probado.",
      };
      const recommendation = recommendations[args.threatType] ?? "Reporta el evento y no interactúes con el contenido.";
      const verdict = `${blocked ? "ENTRADA BLOQUEADA" : "ENTRADA MARCADA PARA REVISIÓN"} · ${label}: ${signals.length} señal(es) detectada(s). ${blocked ? "El programa generó una alerta y dejó el evento registrado: no se debe interactuar con este contenido." : "Quedó registrado para vigilancia; si se repite o sube el volumen, escalará a alerta alta."}`;
      const alertCreated = severity !== "baja";
      await db.insert(schema.accessLogs).values({ username: args.reportedBy, action: `amenaza_entrada_${args.threatType}`, ip: "192.168.1.10", success: blocked ? 0 : 1, detail: `${label} por ${args.channel} · Origen: ${args.origin || "no indicado"} · Señales: ${signals.join("; ") || "sin señales de texto, marcado por tipo reportado"} · Cantidad: ${args.quantity}` });
      if (alertCreated) {
        await db.insert(schema.alerts).values({ type: `amenaza_${args.threatType}`, severity, title: `${blocked ? "🚫 Entrada bloqueada" : "⚠️ Entrada sospechosa"}: ${label}`, description: `Canal: ${args.channel}. Origen: ${args.origin || "no indicado"}. Señales: ${signals.join("; ") || "marcado por tipo reportado"}. Contenido reportado: ${args.content.slice(0, 280)} — Recomendación: ${recommendation}`, source: "Prevención · Entradas" });
      }
      ctx.invalidateQueries();
      return { blocked, severity, verdict, signals, recommendation, alertCreated };
    },
  }),

  checkDataEgress: defineAction({
    description: "Revisa si información intenta salir del sistema (DLP): bloquea y alerta salidas sensibles a destinos externos, USB o nube personal.",
    request: z.object({
      dataType: z.enum(["clientes_credito", "ventas_finanzas", "inventario_precios", "contrasenas_credenciales", "nominas_personal", "reporte_general"]),
      recordsCount: z.number().int().min(1).max(1000000),
      destinationType: z.enum(["correo_interno", "correo_externo", "usb", "nube_personal", "whatsapp", "descarga_local", "impresion"]),
      destinationDetail: z.string().trim().max(160),
      requestedBy: z.string().trim().min(1).max(60),
      justification: z.string().trim().max(300),
    }),
    response: z.object({
      allowed: z.boolean(),
      severity: z.enum(["critica", "alta", "media", "baja"]),
      verdict: z.string(),
      reasons: z.array(z.string()),
      recommendation: z.string(),
      alertCreated: z.boolean(),
    }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      const reasons: string[] = [];
      const external = ["correo_externo", "usb", "nube_personal", "whatsapp"].includes(args.destinationType);
      const sensitive = ["clientes_credito", "contrasenas_credenciales", "nominas_personal", "ventas_finanzas"].includes(args.dataType);
      if (args.dataType === "contrasenas_credenciales") reasons.push("Las contraseñas / credenciales nunca salen del sistema, a ningún destino");
      if (sensitive && external) reasons.push("Dato sensible con destino externo o personal (fuera del control de la comercializadora)");
      if (args.recordsCount >= 500) reasons.push(`Volumen masivo: ${args.recordsCount} registros de una sola vez`);
      else if (args.recordsCount >= 100) reasons.push(`Volumen alto: ${args.recordsCount} registros`);
      else if (args.recordsCount >= 30 && sensitive) reasons.push(`Volumen considerable de dato sensible: ${args.recordsCount} registros`);
      if (external && !args.justification.trim()) reasons.push("Salida externa sin justificación registrada");
      if (args.destinationType === "usb") reasons.push("USB: medio extraíble sin cifrado verificado");
      if (args.destinationType === "nube_personal") reasons.push("Nube personal: la empresa pierde control y trazabilidad del archivo");

      let severity: "critica" | "alta" | "media" | "baja" = "baja";
      if (args.dataType === "contrasenas_credenciales") severity = "critica";
      else if (sensitive && external && args.recordsCount >= 30) severity = "critica";
      else if (sensitive && external) severity = "alta";
      else if (args.recordsCount >= 500) severity = "alta";
      else if (external || args.recordsCount >= 100) severity = "media";
      const isBlocked = severity === "critica" || severity === "alta" || (external && sensitive) || (external && args.recordsCount >= 100);
      const finalAllowed = !isBlocked;
      const dataLabels: Record<string, string> = { clientes_credito: "Clientes y crédito", ventas_finanzas: "Ventas y finanzas", inventario_precios: "Inventario y precios/costos", contrasenas_credenciales: "Contraseñas y credenciales", nominas_personal: "Nóminas y datos de personal", reporte_general: "Reporte general" };
      const destLabels: Record<string, string> = { correo_interno: "correo interno", correo_externo: "correo externo", usb: "USB", nube_personal: "nube personal", whatsapp: "WhatsApp", descarga_local: "descarga local", impresion: "impresión" };
      const verdict = isBlocked
        ? `SALIDA BLOQUEADA · ${dataLabels[args.dataType]} (${args.recordsCount} registros) hacia ${destLabels[args.destinationType]}${args.destinationDetail ? ` (${args.destinationDetail})` : ""}. Se generó alerta de fuga de información y el intento quedó registrado con usuario, dato, destino y hora.`
        : `SALIDA PERMITIDA CON REGISTRO · ${dataLabels[args.dataType]} (${args.recordsCount} registros) hacia ${destLabels[args.destinationType]}. Quedó en bitácora para auditoría; si el volumen o el destino cambian, se bloqueará.`;
      const recommendation = isBlocked
        ? "Usa el canal oficial: comparte el reporte desde el sistema con el rol auditor/dirección, con datos pseudonimizados (sin contraseñas ni datos personales completos) y con aprobación registrada. Nunca por correo externo, USB sin cifrar, WhatsApp o nube personal."
        : "Mantén el archivo dentro de los canales oficiales, no lo reenvíes a cuentas personales y borra las copias temporales. El auditor puede ver este movimiento en la bitácora.";
      const alertCreated = isBlocked || severity === "media";
      await db.insert(schema.accessLogs).values({ username: args.requestedBy, action: isBlocked ? "salida_datos_bloqueada" : "salida_datos_permitida", ip: "192.168.1.10", success: isBlocked ? 0 : 1, detail: `${dataLabels[args.dataType]} x${args.recordsCount} → ${destLabels[args.destinationType]} ${args.destinationDetail} · Motivos: ${reasons.join("; ") || "dentro de política"} · Justificación: ${args.justification || "—"}` });
      if (alertCreated) {
        await db.insert(schema.alerts).values({ type: "fuga_informacion_dlp", severity, title: `${isBlocked ? "🚫 Salida de información BLOQUEADA" : "⚠️ Salida de información vigilada"}: ${dataLabels[args.dataType]}`, description: `${args.requestedBy} intentó enviar ${args.recordsCount} registro(s) hacia ${destLabels[args.destinationType]}${args.destinationDetail ? ` (${args.destinationDetail})` : ""}. Motivos: ${reasons.join("; ") || "volumen/destino bajo vigilancia"}. ${recommendation}`, source: "DLP · Salidas" });
      }
      ctx.invalidateQueries();
      return { allowed: finalAllowed, severity, verdict, reasons, recommendation, alertCreated };
    },
  }),
} satisfies ActionsModule;
