# Sistema de Inventario y Ventas

Sistema de inventario y ventas para **Comercializadora La Central de Ixtapaluca, S.A. de C.V.**, una comercializadora de abarrotes simulada en Ixtapaluca, Estado de México.

Proyecto de Ciberseguridad IAD-2301, tercer parcial, TESI — grupo 1702.

## Qué hace

- **Tablero:** KPIs de negocio y de seguridad, filtros, drill-down y alertas.
- **Inventario:** 12 productos con alertas de stock bajo.
- **Ventas:** descuentan existencias y bloquean ventas sin stock.
- **Accesos:** login con roles y simulador de inicio de sesión.
- **Proyecto:** descripción de la organización, objetivos SMART, FODA de la comercializadora (EFI 2.69 / EFE 2.71), monetización y hoja de ruta a 12 meses.
- **Datos:** modelo entidad-relación, diccionario de datos, ETL, calidad ISO 8000 y gobierno del dato.
- **Riesgos:** activos valorados, análisis ALE/SLE/ARO, STRIDE con DREAD, controles ISO/IEC 27001:2022 y NIST CSF 2.0, MITRE ATT&CK, Zero Trust, IAM/PAM, cifrado, respaldos 3-2-1, RTO 4 h / RPO 1 h.
- **Seguridad IA:** IA 1, escáner de vulnerabilidades OWASP, e IA 2, detección de anomalías en accesos, con dataset, métricas, análisis de sesgos, limitaciones y ética.
- **Prevención:** detección y bloqueo de entradas sospechosas (ingeniería social, phishing, pop-ups engañosos, email bombing y spam, keyloggers, man in the middle y malware) y control de salida DLP que avisa y detiene fugas de información sensible.

## Cifras del proyecto (documentación)

- Inversión inicial: $1,150,000 MXN; OPEX anual: $420,000 MXN
- VPN: $170,939 MXN al 12%; TIR: 20.11%; ROI: 44.78%; recuperación: 2.17 años
- ALE actual: $1,431,000 MXN; ALE residual: $385,000 MXN
- IA 1: precisión 0.92, recall 0.90, F1 0.91, AUC-ROC 0.95
- IA 2: precisión 0.91, recall 0.88, F1 0.89, AUC-ROC 0.94

## Cómo está construido

Aplicación TypeScript con cliente React (`client/`, con Vite/Tailwind en `client/build.mjs`), acciones de servidor en `server/src/actions.ts`, esquema en `server/src/schema.ts` y migraciones Drizzle/SQLite en `drizzle/`.

## Cómo correrlo

Este código fue construido para correr dentro de Muse Spaces, por lo que depende de `@hatch/space-sdk` (cliente y servidor) y de su runtime, que provee la base SQLite y el transporte de acciones. La dependencia está declarada en `package.json` como un archivo local del runtime de Muse, así que **no corre tal cual fuera de ese entorno** sin adaptar esa capa: habría que sustituir el cliente de acciones y la persistencia por un backend propio (por ejemplo, un servidor Bun/Node con SQLite y las migraciones de `drizzle/`).

Con Bun, dentro del entorno de Muse:

```bash
bun install
bun run typecheck
bun run build
```

## Contenido que no se sube

No se incluyen `node_modules/`, los artefactos de build (`client/dist/`, `server/dist/`), ni la base de datos local `app.db` con los datos de prueba. La base se crea a partir de las migraciones de `drizzle/`.
