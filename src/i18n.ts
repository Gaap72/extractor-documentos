// SPDX-FileCopyrightText: 2026 Genaro Aurelio Antonio Pacheco (Gaap72)
// SPDX-License-Identifier: MIT
// https://github.com/Gaap72/extractor-documentos · gaap72-fp-c2be3ec6cb

import type {
  CodigoAdvertencia,
  CodigoAdvertenciaGlobal,
  CodigoError,
  ErrorExtractor,
  EstadoValidacion,
  Idioma,
} from "./tipos.js";

export interface DiccionarioUi {
  readonly tituloPagina: string;
  readonly subtituloHero: string;
  readonly enlaceLectorCfdiTexto: string;
  readonly botonIdioma: string;
  readonly botonIdiomaAria: string;
  readonly badgeSoloNavegador: string;

  // Modos
  readonly seccionModosTitulo: string;
  readonly modoPdfTitulo: string;
  readonly modoPdfDesc: string;
  readonly modoImagenTitulo: string;
  readonly modoImagenDesc: string;
  readonly notaTecnicaModos: string;

  // Demos
  readonly seccionDemoTitulo: string;
  readonly seccionDemoDesc: string;
  readonly demoEtiquetaGrabado: string;
  readonly demoVerDocumento: string;
  readonly demoVerResultados: string;
  readonly demoBannerGrabado: string;

  // Configuración y clave API
  readonly seccionExtractorTitulo: string;
  readonly claveApiEtiqueta: string;
  readonly claveApiPlaceholder: string;
  readonly claveApiMostrar: string;
  readonly claveApiOcultar: string;
  readonly claveApiLimpiar: string;
  readonly claveApiEstadoVacia: string;
  readonly claveApiEstadoMemoria: string;
  readonly privacidadTitulo: string;
  readonly privacidadTexto: string;
  readonly privacidadLimiteGasto: string;

  // Modelo y plantilla
  readonly modeloEtiqueta: string;
  readonly modeloRecomendado: string;
  readonly modeloPrecioDetalle: string;
  readonly plantillaEtiqueta: string;
  readonly plantillaRecibo: string;
  readonly plantillaFactura: string;
  readonly plantillaPersonalizada: string;
  readonly camposPersonalizadosEtiqueta: string;
  readonly camposPersonalizadosPlaceholder: string;
  readonly camposPersonalizadosAyuda: string;

  // Archivo
  readonly zonaSubidaEtiqueta: string;
  readonly zonaSubidaInstruccion: string;
  readonly zonaSubidaBoton: string;
  readonly zonaSubidaFormatos: string;
  readonly archivoQuitar: string;
  readonly modoDetectadoPdf: string;
  readonly modoDetectadoImagen: string;
  readonly botonExtraer: string;
  readonly botonExtrayendo: string;

  // Resultados
  readonly seccionResultadosTitulo: string;
  readonly resultadoVacio: string;
  readonly botonExportarJson: string;
  readonly botonExportarCsv: string;
  readonly botonCopiar: string;
  readonly copiadoOk: string;
  readonly copiadoFallbackBoton: string;
  readonly copiadoFallbackAviso: string;
  readonly anuncioResultadosListos: string;
  readonly colCampo: string;
  readonly colValor: string;
  readonly colValidacion: string;
  readonly colCita: string;
  readonly valorOriginalPrefijo: string;
  readonly sinDato: string;
  readonly imagenSinCitas: string;
  readonly sinCitaEnPdf: string;
  readonly tablaConceptosTitulo: string;
  readonly colDescripcion: string;
  readonly colCantidad: string;
  readonly colImporte: string;
  readonly resumenAritmeticoOk: string;
  readonly resumenAritmeticoError: string;
  readonly tokensUsados: string;
  readonly pieNota: string;

  // Estados y advertencias
  readonly estados: Readonly<Record<EstadoValidacion, string>>;
  readonly advertenciasCampo: Readonly<Record<CodigoAdvertencia, string>>;
  readonly advertenciasGlobales: Readonly<Record<CodigoAdvertenciaGlobal, string>>;
  readonly errores: Readonly<Record<CodigoError, string>>;
}

const ES: DiccionarioUi = {
  tituloPagina: "Extractor de documentos",
  subtituloHero:
    "Convierte recibos, facturas y comprobantes en PDF o imagen en datos estructurados usando la API de Claude, directamente desde tu navegador.",
  enlaceLectorCfdiTexto: "¿Facturas en XML (CFDI)? Prueba lector-cfdi",
  botonIdioma: "English",
  botonIdiomaAria: "Cambiar idioma a inglés",
  badgeSoloNavegador: "100 % en el navegador · Sin servidor intermedio",

  seccionModosTitulo: "Dos modos automáticos según el archivo",
  modoPdfTitulo: "PDF → Modo con citas",
  modoPdfDesc:
    "Usa el método de una línea por campo con citations activado. Cada dato muestra el fragmento citado y su página.",
  modoImagenTitulo: "Imagen → Modo JSON estructurado",
  modoImagenDesc:
    "Usa output_config.format (json_schema) e incluye la lista de conceptos en recibos y facturas. Las imágenes no admiten citas.",
  notaTecnicaModos:
    "La API de Anthropic no permite combinar citas y salidas JSON estructuradas en la misma petición, y las imágenes no admiten citas. La aplicación elige el modo adecuado automáticamente.",

  seccionDemoTitulo: "Modo demo sin clave API",
  seccionDemoDesc:
    "Explora tres documentos ficticios con resultados grabados a mano en el mismo formato que produce el extractor.",
  demoEtiquetaGrabado: "Ejemplo grabado",
  demoVerDocumento: "Documento de ejemplo",
  demoVerResultados: "Cargar resultado de ejemplo",
  demoBannerGrabado:
    "Resultados de ejemplo grabados (modo demo, sin llamada a la API).",

  seccionExtractorTitulo: "Extraer un documento propio",
  claveApiEtiqueta: "Clave API de Anthropic (solo en memoria)",
  claveApiPlaceholder: "sk-ant-...",
  claveApiMostrar: "Mostrar",
  claveApiOcultar: "Ocultar",
  claveApiLimpiar: "Borrar",
  claveApiEstadoVacia: "Sin clave cargada",
  claveApiEstadoMemoria: "En memoria (se borra al cerrar la pestaña)",
  privacidadTitulo: "Privacidad de tus documentos y tu clave",
  privacidadTexto:
    "Tu clave nunca se guarda en localStorage, sessionStorage, cookies ni en la URL. El archivo se envía directamente desde tu navegador a api.anthropic.com y a ningún otro servidor (reforzado con Content-Security-Policy).",
  privacidadLimiteGasto:
    "Recomendación: crea una clave específica con límite de gasto mensual bajo en la consola de Anthropic.",

  modeloEtiqueta: "Modelo de Claude",
  modeloRecomendado: "Recomendado",
  modeloPrecioDetalle: "USD / MTok entrada · salida",
  plantillaEtiqueta: "Plantilla de campos",
  plantillaRecibo: "Recibo o ticket",
  plantillaFactura: "Factura",
  plantillaPersonalizada: "Personalizada",
  camposPersonalizadosEtiqueta: "Campos a extraer (separados por coma o salto de línea)",
  camposPersonalizadosPlaceholder: "proveedor, fecha, numero_orden, subtotal, total",
  camposPersonalizadosAyuda:
    "Usa nombres claros. Si incluyes palabras como fecha, rfc, subtotal o total se validarán automáticamente.",

  zonaSubidaEtiqueta: "Documento (PDF o imagen)",
  zonaSubidaInstruccion: "Arrastra un PDF o una foto aquí, o elige un archivo",
  zonaSubidaBoton: "Elegir archivo",
  zonaSubidaFormatos:
    "PDF sin contraseña (hasta 23 MB y 100 páginas) · JPG, PNG, GIF o WebP (hasta 10 MB y 8000×8000 px)",
  archivoQuitar: "Quitar archivo",
  modoDetectadoPdf: "Modo automático: PDF con citas de página",
  modoDetectadoImagen: "Modo automático: Imagen en JSON estructurado (sin citas)",
  botonExtraer: "Extraer datos con Claude",
  botonExtrayendo: "Analizando documento…",

  seccionResultadosTitulo: "Resultados extraídos",
  resultadoVacio:
    "Selecciona un ejemplo de demostración o sube tu propio documento para ver los datos estructurados aquí.",
  botonExportarJson: "Descargar JSON",
  botonExportarCsv: "Descargar CSV",
  botonCopiar: "Copiar texto",
  copiadoOk: "Copiado al portapapeles",
  copiadoFallbackBoton: "Descargado (.txt)",
  copiadoFallbackAviso:
    "El navegador bloqueó el acceso al portapapeles; se descargó extraccion.txt con el texto.",
  anuncioResultadosListos:
    "Resultados listos para {archivo}: {cantidad} campos.",
  colCampo: "Campo",
  colValor: "Valor",
  colValidacion: "Validación",
  colCita: "Cita y página",
  valorOriginalPrefijo: "Original:",
  sinDato: "Sin dato",
  imagenSinCitas: "Las imágenes no admiten citas",
  sinCitaEnPdf: "Sin cita en la respuesta",
  tablaConceptosTitulo: "Conceptos extraídos",
  colDescripcion: "Descripción",
  colCantidad: "Cantidad",
  colImporte: "Importe",
  resumenAritmeticoOk:
    "Cuadre aritmético correcto: subtotal + impuestos − retenciones coincide con el total.",
  resumenAritmeticoError:
    "Descuadre detectado: subtotal + impuestos − retenciones ({esperado}) difiere del total ({reportado}) en {diferencia}.",
  tokensUsados: "Tokens consumidos: {entrada} entrada / {salida} salida",
  pieNota:
    "Proyecto de código abierto bajo licencia MIT · Sin telemetría ni almacenamiento de datos.",

  estados: {
    valido: "Válido",
    advertencia: "Revisar",
    sin_valor: "Sin dato",
    sin_cita: "Sin cita",
  },
  advertenciasCampo: {
    sin_valor: "No se encontró valor en el documento",
    sin_cita: "El modelo devolvió el dato sin cita de página",
    rfc_invalido: "Formato de RFC no válido (se esperan 12 o 13 caracteres SAT)",
    fecha_no_reconocida: "No se pudo normalizar la fecha a formato ISO (AAAA-MM-DD)",
    importe_invalido: "No se pudo interpretar el importe como número",
    descuadre_total: "No coincide con subtotal + impuestos − retenciones",
  },
  advertenciasGlobales: {
    descuadre_total:
      "Atención: la suma de subtotal + impuestos − retenciones no coincide con el total (tolerancia 0.01).",
    pdf_sin_citas:
      "El PDF no devolvió citas. Si se trata de un PDF escaneado sin capa de texto, la API no puede citar fragmentos.",
    campos_sin_cita:
      "Algunos campos con valor no incluyeron cita de página; verifica esos valores manualmente.",
  },
  errores: {
    clave_invalida:
      "Error 401: la clave API no es válida o fue revocada. Verifica tu clave en la consola de Anthropic.",
    limite_peticiones:
      "Error 429: se superó el límite de peticiones o de cuota de la cuenta. Espera un momento e inténtalo de nuevo.",
    peticion_demasiado_grande:
      "Error 413: la petición supera el límite de tamaño de la API de Anthropic (32 MB incluyendo la codificación base64). Reduce el tamaño del archivo e inténtalo de nuevo.",
    error_servidor:
      "Error del servidor de Anthropic (5xx). Es un problema temporal del proveedor; vuelve a intentarlo en unos segundos.",
    solicitud_invalida: "Error {estado} en la petición a la API: {detalle}",
    error_red:
      "No se pudo conectar con api.anthropic.com. Comprueba tu conexión a internet o posibles bloqueadores de red.",
    rechazo_modelo:
      "El modelo rechazó procesar el documento (stop_reason: refusal). Revisa el contenido del archivo.",
    limite_tokens:
      "La respuesta se cortó al alcanzar el límite de tokens (stop_reason: max_tokens). No se parseó para evitar datos incompletos.",
    stop_inesperado:
      "La respuesta terminó con un motivo inesperado (stop_reason: {detalle}).",
    archivo_demasiado_grande:
      "El archivo supera el tamaño máximo permitido ({limite}).",
    imagen_dimensiones_excedidas:
      "La imagen supera las dimensiones máximas permitidas ({limite}). Detectado: {detalle}.",
    tipo_no_admitido:
      "Tipo de archivo no admitido. Sube un PDF o una imagen JPG, PNG, GIF o WebP.",
    json_invalido:
      "No se pudo leer el JSON estructurado devuelto por el modelo ({detalle}).",
    campos_vacios:
      "Escribe al menos un campo en la plantilla personalizada antes de extraer.",
    falta_clave:
      "Introduce tu clave API de Anthropic para analizar un documento propio, o usa el modo demo.",
    error_lectura_archivo:
      "No se pudo leer el archivo seleccionado. Vuelve a elegirlo e inténtalo de nuevo.",
  },
};

const EN: DiccionarioUi = {
  tituloPagina: "Document Extractor",
  subtituloHero:
    "Turn receipts, invoices, and proofs of payment (PDF or photos) into structured data with the Claude API, directly in your browser.",
  enlaceLectorCfdiTexto: "XML invoices (CFDI)? Try lector-cfdi",
  botonIdioma: "Español",
  botonIdiomaAria: "Switch language to Spanish",
  badgeSoloNavegador: "100% client-side · No backend server",

  seccionModosTitulo: "Two automatic modes based on file type",
  modoPdfTitulo: "PDF → Citations mode",
  modoPdfDesc:
    "Uses the one-line-per-field method with citations enabled. Every field displays its quoted text and page number.",
  modoImagenTitulo: "Image → Structured JSON mode",
  modoImagenDesc:
    "Uses output_config.format (json_schema) and includes line items for receipts and invoices. Images do not support citations.",
  notaTecnicaModos:
    "The Anthropic API does not allow combining citations with structured JSON outputs in the same request, and images do not support citations. The app picks the right mode automatically.",

  seccionDemoTitulo: "Demo mode (no API key needed)",
  seccionDemoDesc:
    "Explore three fictional documents with hand-recorded results in the exact format produced by the extractor.",
  demoEtiquetaGrabado: "Recorded example",
  demoVerDocumento: "Sample document",
  demoVerResultados: "Load recorded result",
  demoBannerGrabado:
    "Recorded example results (demo mode, no API request was made).",

  seccionExtractorTitulo: "Extract your own document",
  claveApiEtiqueta: "Anthropic API key (in memory only)",
  claveApiPlaceholder: "sk-ant-...",
  claveApiMostrar: "Show",
  claveApiOcultar: "Hide",
  claveApiLimpiar: "Clear",
  claveApiEstadoVacia: "No key loaded",
  claveApiEstadoMemoria: "In memory only (cleared when tab closes)",
  privacidadTitulo: "Privacy of your documents and key",
  privacidadTexto:
    "Your API key is never stored in localStorage, sessionStorage, cookies, or the URL. Files go directly from your browser to api.anthropic.com and nowhere else (enforced via Content-Security-Policy).",
  privacidadLimiteGasto:
    "Tip: create a dedicated API key with a low monthly spending limit in the Anthropic console.",

  modeloEtiqueta: "Claude model",
  modeloRecomendado: "Recommended",
  modeloPrecioDetalle: "USD / MTok input · output",
  plantillaEtiqueta: "Field template",
  plantillaRecibo: "Receipt / ticket",
  plantillaFactura: "Invoice",
  plantillaPersonalizada: "Custom",
  camposPersonalizadosEtiqueta: "Fields to extract (comma or newline separated)",
  camposPersonalizadosPlaceholder: "vendor, date, order_number, subtotal, total",
  camposPersonalizadosAyuda:
    "Use clear names. Fields named date, rfc, subtotal, or total are normalized and validated automatically.",

  zonaSubidaEtiqueta: "Document (PDF or image)",
  zonaSubidaInstruccion: "Drop a PDF or photo here, or choose a file",
  zonaSubidaBoton: "Choose file",
  zonaSubidaFormatos:
    "Unencrypted PDF (up to 23 MB and 100 pages) · JPG, PNG, GIF, or WebP (up to 10 MB and 8000×8000 px)",
  archivoQuitar: "Remove file",
  modoDetectadoPdf: "Automatic mode: PDF with page citations",
  modoDetectadoImagen: "Automatic mode: Image with structured JSON (no citations)",
  botonExtraer: "Extract data with Claude",
  botonExtrayendo: "Analyzing document…",

  seccionResultadosTitulo: "Extracted results",
  resultadoVacio:
    "Pick a demo example or upload your own document to inspect structured data here.",
  botonExportarJson: "Download JSON",
  botonExportarCsv: "Download CSV",
  botonCopiar: "Copy text",
  copiadoOk: "Copied to clipboard",
  copiadoFallbackBoton: "Downloaded (.txt)",
  copiadoFallbackAviso:
    "Your browser blocked clipboard access; downloaded extraccion.txt instead.",
  anuncioResultadosListos:
    "Results ready for {archivo}: {cantidad} fields.",
  colCampo: "Field",
  colValor: "Value",
  colValidacion: "Validation",
  colCita: "Citation & page",
  valorOriginalPrefijo: "Raw:",
  sinDato: "Missing",
  imagenSinCitas: "Images do not support citations",
  sinCitaEnPdf: "No citation returned",
  tablaConceptosTitulo: "Extracted line items",
  colDescripcion: "Description",
  colCantidad: "Quantity",
  colImporte: "Amount",
  resumenAritmeticoOk:
    "Arithmetic check passed: subtotal + taxes − withholdings matches total.",
  resumenAritmeticoError:
    "Arithmetic mismatch: subtotal + taxes − withholdings ({esperado}) differs from total ({reportado}) by {diferencia}.",
  tokensUsados: "Tokens used: {entrada} input / {salida} output",
  pieNota: "Open-source project under the MIT License · No telemetry or tracking.",

  estados: {
    valido: "Valid",
    advertencia: "Check",
    sin_valor: "Missing",
    sin_cita: "Uncited",
  },
  advertenciasCampo: {
    sin_valor: "No value found in the document",
    sin_cita: "The model returned a value without a page citation",
    rfc_invalido: "Invalid RFC format (expected 12 or 13 Mexican SAT characters)",
    fecha_no_reconocida: "Could not normalize date to ISO format (YYYY-MM-DD)",
    importe_invalido: "Could not parse amount as a number",
    descuadre_total: "Does not match subtotal + taxes − withholdings",
  },
  advertenciasGlobales: {
    descuadre_total:
      "Warning: subtotal + taxes − withholdings does not match total (0.01 tolerance).",
    pdf_sin_citas:
      "No citations were returned for this PDF. Scanned PDFs without an embedded text layer cannot be cited by the API.",
    campos_sin_cita:
      "Some extracted fields did not include a page citation; double-check those values.",
  },
  errores: {
    clave_invalida:
      "Error 401: invalid or revoked API key. Check your key in the Anthropic console.",
    limite_peticiones:
      "Error 429: rate limit or account quota exceeded. Wait a moment and try again.",
    peticion_demasiado_grande:
      "Error 413: the request exceeds the Anthropic API size limit (32 MB including base64 encoding). Reduce the file size and try again.",
    error_servidor:
      "Anthropic server error (5xx). This is a temporary upstream issue; please retry shortly.",
    solicitud_invalida: "API request error ({estado}): {detalle}",
    error_red:
      "Could not reach api.anthropic.com. Check your internet connection or network blockers.",
    rechazo_modelo:
      "The model refused to process this document (stop_reason: refusal).",
    limite_tokens:
      "The response was cut off at max_tokens (stop_reason: max_tokens). Parsing was skipped to prevent truncated data.",
    stop_inesperado:
      "The response ended with an unexpected stop_reason: {detalle}.",
    archivo_demasiado_grande:
      "File exceeds the maximum allowed size ({limite}).",
    imagen_dimensiones_excedidas:
      "Image exceeds maximum allowed dimensions ({limite}). Detected: {detalle}.",
    tipo_no_admitido:
      "Unsupported file type. Upload a PDF or a JPG, PNG, GIF, or WebP image.",
    json_invalido:
      "Could not parse the structured JSON returned by the model ({detalle}).",
    campos_vacios:
      "Enter at least one field in the custom template before extracting.",
    falta_clave:
      "Enter your Anthropic API key to process your own file, or try the demo mode.",
    error_lectura_archivo:
      "Could not read the selected file. Please choose it again.",
  },
};

const DICCIONARIOS: Readonly<Record<Idioma, DiccionarioUi>> = { es: ES, en: EN };

export function obtenerDiccionario(idioma: Idioma): DiccionarioUi {
  return DICCIONARIOS[idioma];
}

export function interpolar(
  plantilla: string,
  valores: Readonly<Record<string, string | number>>
): string {
  return plantilla.replace(/\{(\w+)\}/g, (_coincidencia, clave: string) => {
    const reemplazo = valores[clave];
    return reemplazo !== undefined ? String(reemplazo) : `{${clave}}`;
  });
}

export function traducirError(error: ErrorExtractor, idioma: Idioma): string {
  const dic = obtenerDiccionario(idioma);
  const plantilla = dic.errores[error.codigo];
  return interpolar(plantilla, {
    estado: error.estadoHttp ?? 400,
    detalle:
      error.detalle ??
      (idioma === "en" ? "no additional details" : "sin detalle adicional"),
    limite: error.limiteTexto ?? "",
  });
}
