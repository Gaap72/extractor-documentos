# extractor-documentos

[![CI](https://github.com/Gaap72/extractor-documentos/actions/workflows/ci.yml/badge.svg)](https://github.com/Gaap72/extractor-documentos/actions/workflows/ci.yml)
[![Licencia: MIT](https://img.shields.io/badge/licencia-MIT-blue.svg)](./LICENSE)

Aplicación web en TypeScript que convierte fotos o PDF de recibos, facturas y comprobantes en datos estructurados usando la API de Claude, mostrando de qué fragmento y página sale cada dato. Funciona completamente en el navegador, sin servidor intermedio.

- **Demo en vivo (con modo demo sin clave API):** [https://gaap72.github.io/extractor-documentos/](https://gaap72.github.io/extractor-documentos/) *(requiere tener GitHub Pages activado desde la carpeta `/docs` en la configuración del repositorio)*
- **Proyecto complementario para XML:** si ya cuentas con facturas electrónicas en XML (CFDI), consulta [lector-cfdi](https://github.com/Gaap72/lector-cfdi). `extractor-documentos` cubre el caso contrario: comprobantes en papel fotografiados o en PDF.

![Demo de extractor-documentos: datos de una factura en PDF con la cita y la página de cada valor](docs/captura.png)

## Uso

1. **Abre la demo** en tu navegador (puedes explorar primero los 3 ejemplos grabados sin necesidad de clave API).
2. **Pega tu clave API de Anthropic** (queda únicamente en memoria mientras la pestaña esté abierta).
3. **Suelta un PDF o una foto** (JPG, PNG, GIF o WebP), elige la plantilla y pulsa **Extraer datos con Claude**.

## Cómo funciona: dos modos automáticos

La API de Anthropic impone dos restricciones importantes: **no se pueden combinar citas (`citations`) con salidas JSON estructuradas (`output_config.format`) en la misma petición** (devuelve HTTP `400`), y **las imágenes no admiten citas**. Por eso la aplicación detecta el tipo de archivo y selecciona automáticamente el método adecuado:

```text
Archivo subido por el usuario
   │
   ├── PDF (application/pdf)
   │     └─► Modo "con citas"
   │           • Bloque document con citations: { enabled: true }
   │           • Prompt "una línea por campo" (campo: valor)
   │           • Parser de bloques de texto + citas page_location (página inicio/fin exclusiva)
   │           • Resultado: cada campo muestra el texto citado y su página
   │
   └── Imagen (JPG, PNG, GIF, WebP)
         └─► Modo "JSON estructurado"
               • Bloque image antes del texto
               • output_config.format (json_schema estricto, additionalProperties: false)
               • Incluye lista de conceptos en recibos y facturas
               • Resultado: campos y conceptos estructurados (indicando que las imágenes no admiten citas)
```


## Características principales

- **Plantillas de campos:**
  - *Recibo o ticket*: comercio, RFC, fecha, folio, subtotal, impuestos, total, moneda y forma de pago (+ lista de conceptos en modo JSON).
  - *Factura*: emisor, RFC emisor, receptor, RFC receptor, fecha, folio o UUID, subtotal, IVA, retenciones, total y moneda (+ lista de conceptos en modo JSON).
  - *Personalizada*: el usuario define los campos que necesita (con inferencia automática de validación para fechas, RFC e importes).
- **Normalización y validación en el cliente:**
  - Convierte importes monetarios a número y fechas comunes a formato ISO (`AAAA-MM-DD`).
  - Valida el formato de RFC mexicano (12 caracteres para persona moral y 13 para persona física, incluyendo fecha interna).
  - Comprueba que `subtotal + impuestos − retenciones` coincida con el `total` (tolerancia de `0.01`).
  - Señala campos sin valor y campos devueltos sin cita en modo PDF.
- **Exportación segura:** descarga en JSON, descarga en CSV con protección contra inyección de fórmulas (antepone `'` a textos que empiecen por `=`, `+`, `-` o `@`) y copia al portapapeles.
- **Modo demo sin clave API:** incluye tres comprobantes ficticios mostrados como HTML (una factura de servicios con el RFC de prueba del SAT `EKU9003173C9`, un ticket de cafetería con conceptos y un comprobante de dos páginas con descuadre aritmético deliberado) con resultados grabados en el mismo formato que produce el extractor.
- **Modelos disponibles:** `claude-haiku-5-5` por defecto (recomendado para extracción; 0.10 / 0.50 USD por MTok hasta 100k tokens de prompt) y `claude-sonnet-5-6` como opción (2 / 10 USD por MTok).
- **Interfaz accesible y bilingüe:** español e inglés (incluidos todos los mensajes de error), tema claro/oscuro automático (`prefers-color-scheme`), diseño responsive y foco visible en todos los controles.

## Privacidad de la clave API y de los documentos

- La clave API se guarda **únicamente en memoria** mientras la pestaña está abierta y se limpia al cerrarla (`pagehide`). Nunca se almacena en `localStorage`, `sessionStorage`, cookies ni en la URL.
- El campo de la clave vive fuera de cualquier `<form>` y utiliza atributos (`autocomplete="off"`, `data-lpignore="true"`, `data-1p-ignore="true"`) para desalentar que el navegador o un gestor ofrezca guardarla.
- La página incluye una política `Content-Security-Policy` en `<meta>` con `connect-src https://api.anthropic.com` y `form-action 'none'`: tus documentos viajan directamente desde tu navegador a `api.anthropic.com` y a ningún otro servidor.
- **Recomendación:** crea una clave dedicada en la consola de Anthropic con un límite de gasto mensual bajo.

## Desarrollo local

Requisitos: Node.js 22 o 24 (sin dependencias en tiempo de ejecución; solo `typescript` y `vitest` en desarrollo).

```bash
npm install
npm run typecheck
npm test
npm run build
```

Los módulos en `src/` se compilan a JavaScript estándar ES2022 en `docs/js/` (sin bundler). Para probar la interfaz localmente, sirve la carpeta `docs/` con cualquier servidor estático (por ejemplo `python -m http.server -d docs 8080`) y abre `http://localhost:8080/`.

## Pruebas

La suite en `tests/` usa Vitest sin acceso a red (con `fetch` simulado) y verifica:

- Construcción de peticiones para PDF e imagen (cabeceras, versión `2026-10-21`, sin `temperature`/`top_p`/`top_k`, orden documento/imagen antes del texto).
- Cumplimiento del subconjunto JSON Schema de Anthropic (`additionalProperties: false`, todas las propiedades en `required`, `anyOf` en lugar de `oneOf`, sin `minimum`/`maximum`).
- Parser de citas "una línea por campo" con citas repartidas entre varios bloques de texto, líneas sin `:`, valores con `:` (como horas) y rangos de página con `end_page_number` exclusivo.
- Parseo JSON estructurado únicamente cuando `stop_reason` es `end_turn`.
- Normalización de importes/fechas, validación de RFC, cuadre aritmético y detección de PDF sin citas.
- Exportación CSV con caracteres especiales y protección contra inyección de fórmulas.
- Manejo de errores (`401`, `413`, `429`, `5xx`, `4xx`, fallo de red, `refusal`, `max_tokens`, `stop_reason` inesperado, respuesta JSON inválida, archivo demasiado grande y tipo no admitido) e integridad de traducciones ES/EN.

## Limitaciones honestas

- **PDF escaneados sin capa de texto:** la API de Anthropic no puede citar fragmentos de un PDF que solo contiene imágenes escaneadas sin texto incrustado; la aplicación avisa si recibe un PDF sin citas.
- **Imágenes sin citas:** es una limitación de la API; en imágenes solo se usa el modo JSON estructurado.
- **Citas no garantizadas:** en el modo "una línea por campo", el modelo puede omitir una cita en alguna línea; la aplicación marca esos campos como *Sin cita* para revisión manual.
- **PDF protegidos con contraseña:** no están admitidos por la API.
- **Acceso directo desde el navegador:** requiere tu propia clave API de Anthropic y la cabecera `anthropic-dangerous-direct-browser-access: true`; para flujos multiusuario o en producción empresarial conviene mover las llamadas a un backend propio.
- **Límites de archivo:** hasta 10 MB y 8000×8000 px para imágenes; hasta 23 MB y 100 páginas para PDF (el límite de 23 MB deja margen para que la petición en base64 no supere los 32 MB admitidos por la API).

## Licencia

[MIT](./LICENSE) © 2026 Genaro Aurelio Antonio Pacheco.

## Uso y atribución

Puedes usar este código bajo la licencia MIT, también en proyectos comerciales. La condición es conservar el aviso de copyright y el texto de la licencia. Si te sirve, se agradece una mención con enlace a [este repositorio](https://github.com/Gaap72/extractor-documentos).

Los archivos llevan un encabezado de autoría y un identificador de origen (`gaap72-fp-c2be3ec6cb`) que solo sirve para reconocer copias: es texto fijo y no recopila ni envía datos. Más en [NOTICE](NOTICE) y [CITATION.cff](CITATION.cff).

---

## English

**extractor-documentos** is a client-side TypeScript web application that converts photos or PDFs of receipts, invoices, and proofs of payment into structured data using the Claude API, showing the exact quoted snippet and page number for each extracted field. It runs entirely in the browser with no backend server.

- **Live demo (with no-API-key demo mode):** [https://gaap72.github.io/extractor-documentos/](https://gaap72.github.io/extractor-documentos/) *(requires enabling GitHub Pages from the `/docs` folder in repository settings)*
- **Companion XML project:** if you work with Mexican XML invoices (CFDI), see [lector-cfdi](https://github.com/Gaap72/lector-cfdi). `extractor-documentos` complements it by handling paper photos and PDFs.

### Quick start

1. **Open the demo** in your browser (you can inspect the 3 recorded examples first without an API key).
2. **Paste your Anthropic API key** (stored in memory only while the tab stays open).
3. **Drop a PDF or photo** (JPG, PNG, GIF, or WebP), pick a template, and click **Extract data with Claude**.

### How it works: two automatic modes

The Anthropic API has two constraints: **citations and structured JSON outputs (`output_config.format`) cannot be combined in the same request** (returns HTTP `400`), and **images do not support citations**. The app automatically chooses the right pipeline from the uploaded file type:

- **PDF (`application/pdf`) → Citations mode:** sends a `document` block with `citations: { enabled: true }` and uses Anthropic's documented one-line-per-field prompt (`field: value`), mapping text block spans back to each line so every extracted value displays its quoted text and page number (`page_location`, accounting for exclusive `end_page_number`).
- **Image (`JPG`, `PNG`, `GIF`, `WebP`) → Structured JSON mode:** places the `image` block before the text prompt and uses `output_config.format` (`json_schema` with `additionalProperties: false`, every property in `required`, `anyOf` with `null`, and no `oneOf`/`minimum`/`maximum`). Receipts and invoices also extract a `conceptos` (line items) list. The UI explicitly notes that images do not support citations.

### Key features

- **Templates:** *Receipt / ticket*, *Invoice*, and *Custom* fields.
- **Client-side normalization and validation:** normalizes currency amounts to numbers and common date formats to ISO (`YYYY-MM-DD`), checks Mexican SAT RFC format (12 or 13 characters), verifies `subtotal + taxes − withholdings = total` within a `0.01` tolerance, and flags missing values or uncited PDF fields.
- **Safe exports:** download JSON, download CSV with spreadsheet formula-injection protection (prefixes `'` to text cells starting with `=`, `+`, `-`, or `@`), and copy formatted text to the clipboard.
- **Demo mode (no API key required):** three fictional HTML documents (a service invoice using official SAT test RFC `EKU9003173C9`, a coffee shop receipt with line items, and a 2-page document with a deliberate total mismatch) backed by hand-recorded results in the exact same format as live extractions.
- **Models:** `claude-haiku-5-5` by default (recommended for extraction; $0.10 / $0.50 per MTok up to 100k prompt tokens) and `claude-sonnet-5-6` as an option ($2 / $10 per MTok).
- **Accessible & bilingual UI:** full Spanish and English interface (including all error messages), automatic light/dark mode (`prefers-color-scheme`), responsive tables, and visible keyboard focus indicators.

### API key & document privacy

- Your API key lives **in memory only** while the tab is open and is cleared on `pagehide`. It is never written to `localStorage`, `sessionStorage`, cookies, or the URL.
- The key input sits outside any `<form>` element and uses attributes (`autocomplete="off"`, `data-lpignore="true"`, `data-1p-ignore="true"`) to discourage browsers and password managers from offering to save it.
- A strict `<meta>` `Content-Security-Policy` locks `connect-src` to `https://api.anthropic.com` and sets `form-action 'none'`: files are sent directly from your browser to Anthropic and nowhere else.
- **Tip:** use a dedicated API key with a low monthly spending limit.

### Local development & testing

Requires Node.js 22 or 24 (zero runtime dependencies; only `typescript` and `vitest` for development).

```bash
npm install
npm run typecheck
npm test
npm run build
```

TypeScript sources in `src/` compile directly to ES2022 modules in `docs/js/`. Serve `docs/` with any static file server (for example `python -m http.server -d docs 8080`) to run the web app locally.

The offline Vitest suite in `tests/` mocks `fetch` to cover PDF and image request payloads (including `anthropic-version: 2026-10-21`, browser CORS header, and absence of `temperature`/`top_p`/`top_k`), recursive Anthropic JSON Schema compliance, multi-block citation parsing, `stop_reason` checks, normalization/validation rules, CSV formula-injection protection, and HTTP/network/file error handling.

### Honest limitations

- **Scanned PDFs without an embedded text layer** cannot be cited by the Anthropic API; the app warns when a PDF returns no citations.
- **Images do not support citations**, so image uploads always use structured JSON mode.
- **Citations are not guaranteed on every line** in one-line-per-field mode; uncited fields are clearly highlighted for manual review.
- **Password-protected PDFs** are not supported by the API.
- **Direct browser access** requires your own Anthropic API key and the `anthropic-dangerous-direct-browser-access: true` header; multi-user or production deployments should route API calls through a backend service.
- **File limits:** up to 10 MB and 8000×8000 px for images; up to 23 MB and 100 pages for PDFs (23 MB leaves headroom so the base64-encoded request stays under the API's 32 MB limit).

### License

[MIT](./LICENSE) © 2026 Genaro Aurelio Antonio Pacheco.

### Use and attribution

You may use this code under the MIT License, including in commercial projects, as long as you keep the copyright notice and the license text. If you find it useful, a mention linking to [this repository](https://github.com/Gaap72/extractor-documentos) is appreciated.

Files carry an authorship header and an origin identifier (`gaap72-fp-c2be3ec6cb`) whose only purpose is to recognize copies: it is fixed text and neither collects nor sends data. See [NOTICE](NOTICE) and [CITATION.cff](CITATION.cff).
