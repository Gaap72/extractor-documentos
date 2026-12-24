// SPDX-FileCopyrightText: 2026 Genaro Aurelio Antonio Pacheco (Gaap72)
// SPDX-License-Identifier: MIT
// https://github.com/Gaap72/extractor-documentos · gaap72-fp-c2be3ec6cb

import {
  esTipoImagen,
  formatearTamanoBytes,
  prepararArchivo,
} from "./archivo.js";
import { formatearRangoPaginas } from "./citas.js";
import { EJEMPLOS_DEMO, type EjemploDemo } from "./demos.js";
import {
  exportarCsv,
  exportarJson,
  formatearTextoPortapapeles,
} from "./exportar.js";
import { interpolar, obtenerDiccionario, traducirError } from "./i18n.js";
import { extraerDocumento } from "./peticion.js";
import { obtenerCamposPlantilla } from "./plantillas.js";
import {
  ErrorExtractor,
  MODELOS_DISPONIBLES,
  MODELO_POR_DEFECTO,
  type DocumentoPreparado,
  type Idioma,
  type ModeloId,
  type ResultadoExtraccion,
  type TipoPlantilla,
} from "./tipos.js";

// Estado en memoria: la clave API nunca sale de esta variable ni se persiste
interface EstadoApp {
  idioma: Idioma;
  claveApi: string;
  mostrarClave: boolean;
  modelo: ModeloId;
  plantilla: TipoPlantilla;
  camposPersonalizados: string;
  documento: DocumentoPreparado | null;
  urlVistaPreviaImagen: string | null;
  extrayendo: boolean;
  errorActual: ErrorExtractor | null;
  avisoExportacion: "copiado_fallback" | null;
  demoActivaId: string;
  resultadoActual: ResultadoExtraccion | null;
}

const estado: EstadoApp = {
  idioma: "es",
  claveApi: "",
  mostrarClave: false,
  modelo: MODELO_POR_DEFECTO,
  plantilla: "factura",
  camposPersonalizados: "proveedor, fecha, folio, subtotal, impuestos, total",
  documento: null,
  urlVistaPreviaImagen: null,
  extrayendo: false,
  errorActual: null,
  avisoExportacion: null,
  demoActivaId: EJEMPLOS_DEMO[0]?.id ?? "factura-servicios",
  resultadoActual: EJEMPLOS_DEMO[0]?.resultado ?? null,
};

function obtenerElemento<T extends HTMLElement>(id: string): T {
  const el = document.getElementById(id);
  if (!el) {
    throw new Error(`Elemento requerido no encontrado: #${id}`);
  }
  return el as T;
}

function crearElemento<K extends keyof HTMLElementTagNameMap>(
  etiqueta: K,
  clase?: string,
  texto?: string
): HTMLElementTagNameMap[K] {
  const el = document.createElement(etiqueta);
  if (clase) {
    el.className = clase;
  }
  if (texto !== undefined) {
    el.textContent = texto;
  }
  return el;
}

function liberarVistaPrevia(): void {
  if (estado.urlVistaPreviaImagen) {
    URL.revokeObjectURL(estado.urlVistaPreviaImagen);
    estado.urlVistaPreviaImagen = null;
  }
}

function descargarTexto(
  contenido: string,
  nombreArchivo: string,
  tipoMime: string
): void {
  const blob = new Blob([contenido], { type: tipoMime });
  const url = URL.createObjectURL(blob);
  const enlace = document.createElement("a");
  enlace.href = url;
  enlace.download = nombreArchivo;
  document.body.appendChild(enlace);
  enlace.click();
  enlace.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function nombreBaseSinExtension(nombre: string): string {
  const punto = nombre.lastIndexOf(".");
  const base = punto > 0 ? nombre.slice(0, punto) : nombre;
  return base.replace(/[^a-zA-Z0-9_-]+/g, "-").replace(/^-+|-+$/g, "") || "extraccion";
}

function formatearNumero(valor: number, idioma: Idioma): string {
  return new Intl.NumberFormat(idioma === "en" ? "en-US" : "es-MX", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(valor);
}

function actualizarTextosEstaticos(): void {
  const dic = obtenerDiccionario(estado.idioma);
  document.documentElement.lang = estado.idioma;
  document.title = dic.tituloPagina;

  const nodos = document.querySelectorAll<HTMLElement>("[data-i18n]");
  for (const nodo of nodos) {
    const clave = nodo.dataset.i18n as keyof typeof dic | undefined;
    if (!clave) {
      continue;
    }
    const valor = dic[clave];
    if (typeof valor === "string") {
      nodo.textContent = valor;
    }
  }

  const btnIdioma = obtenerElemento<HTMLButtonElement>("btn-idioma");
  btnIdioma.textContent = dic.botonIdioma;
  btnIdioma.setAttribute("aria-label", dic.botonIdiomaAria);

  const inputClave = obtenerElemento<HTMLInputElement>("input-clave-api");
  inputClave.placeholder = dic.claveApiPlaceholder;

  const btnMostrarClave = obtenerElemento<HTMLButtonElement>("btn-mostrar-clave");
  btnMostrarClave.textContent = estado.mostrarClave
    ? dic.claveApiOcultar
    : dic.claveApiMostrar;
  btnMostrarClave.setAttribute("aria-pressed", String(estado.mostrarClave));

  const textareaPersonalizada = obtenerElemento<HTMLTextAreaElement>(
    "input-campos-personalizados"
  );
  textareaPersonalizada.placeholder = dic.camposPersonalizadosPlaceholder;

  renderizarSelectorModelos();
  renderizarEstadoClave();
  renderizarVistaPreviaArchivo();
  renderizarDemos();
  renderizarError();
  renderizarAvisoExportacion();
  renderizarResultados();
  actualizarEstadoBotonExtraer();
}

function renderizarSelectorModelos(): void {
  const dic = obtenerDiccionario(estado.idioma);
  const select = obtenerElemento<HTMLSelectElement>("select-modelo");
  select.replaceChildren();

  for (const modelo of MODELOS_DISPONIBLES) {
    const opcion = document.createElement("option");
    opcion.value = modelo.id;
    const etiquetaRec = modelo.recomendado ? ` · ${dic.modeloRecomendado}` : "";
    opcion.textContent = `${modelo.nombre} (${modelo.id})${etiquetaRec} — $${modelo.precioEntradaUsd.toFixed(2)} / $${modelo.precioSalidaUsd.toFixed(2)} ${dic.modeloPrecioDetalle}`;
    opcion.selected = modelo.id === estado.modelo;
    select.appendChild(opcion);
  }
}

function renderizarEstadoClave(): void {
  const dic = obtenerDiccionario(estado.idioma);
  const indicador = obtenerElemento<HTMLSpanElement>("estado-clave-api");
  const btnLimpiar = obtenerElemento<HTMLButtonElement>("btn-limpiar-clave");
  const tieneClave = estado.claveApi.trim().length > 0;

  indicador.textContent = tieneClave
    ? dic.claveApiEstadoMemoria
    : dic.claveApiEstadoVacia;
  indicador.classList.toggle("estado-clave-activa", tieneClave);
  btnLimpiar.disabled = !tieneClave;
}

function actualizarVisibilidadPlantilla(): void {
  const contenedor = obtenerElemento<HTMLDivElement>(
    "contenedor-campos-personalizados"
  );
  contenedor.hidden = estado.plantilla !== "personalizada";
}

function renderizarVistaPreviaArchivo(): void {
  const dic = obtenerDiccionario(estado.idioma);
  const contenedor = obtenerElemento<HTMLDivElement>("vista-previa-archivo");
  const zonaSubida = obtenerElemento<HTMLDivElement>("zona-subida");

  if (!estado.documento) {
    contenedor.hidden = true;
    contenedor.replaceChildren();
    zonaSubida.classList.remove("zona-con-archivo");
    return;
  }

  zonaSubida.classList.add("zona-con-archivo");
  contenedor.hidden = false;
  contenedor.replaceChildren();

  const doc = estado.documento;
  const fila = crearElemento("div", "preview-fila");

  if (esTipoImagen(doc.tipoMime) && estado.urlVistaPreviaImagen) {
    const img = document.createElement("img");
    img.src = estado.urlVistaPreviaImagen;
    img.alt = doc.nombre;
    img.className = "preview-miniatura";
    fila.appendChild(img);
  } else {
    const insigniaPdf = crearElemento("div", "preview-icono-pdf", "PDF");
    insigniaPdf.setAttribute("aria-hidden", "true");
    fila.appendChild(insigniaPdf);
  }

  const info = crearElemento("div", "preview-info");
  info.appendChild(crearElemento("strong", "preview-nombre", doc.nombre));

  const detallesTexto = [
    formatearTamanoBytes(doc.tamanoBytes),
    doc.tipoMime,
    doc.anchoPx && doc.altoPx ? `${doc.anchoPx}×${doc.altoPx} px` : null,
  ]
    .filter((parte): parte is string => Boolean(parte))
    .join(" · ");
  info.appendChild(crearElemento("span", "preview-meta", detallesTexto));

  const badgeModo = crearElemento(
    "span",
    doc.modo === "citas" ? "badge badge-citas" : "badge badge-json",
    doc.modo === "citas" ? dic.modoDetectadoPdf : dic.modoDetectadoImagen
  );
  info.appendChild(badgeModo);
  fila.appendChild(info);

  const btnQuitar = crearElemento(
    "button",
    "btn btn-secundario btn-chico",
    dic.archivoQuitar
  );
  btnQuitar.type = "button";
  btnQuitar.addEventListener("click", () => {
    liberarVistaPrevia();
    estado.documento = null;
    estado.errorActual = null;
    const inputArchivo = obtenerElemento<HTMLInputElement>("input-archivo");
    inputArchivo.value = "";
    renderizarVistaPreviaArchivo();
    renderizarError();
    actualizarEstadoBotonExtraer();
  });
  fila.appendChild(btnQuitar);

  contenedor.appendChild(fila);
}

function renderizarDocumentoDemo(demo: EjemploDemo): HTMLElement {
  const contenedor = crearElemento("div", "demo-documento-lienzo");

  for (const pagina of demo.paginasHtml) {
    const hoja = crearElemento("article", "demo-hoja");

    const encabezado = crearElemento("header", "demo-hoja-encabezado");
    encabezado.appendChild(crearElemento("h4", "demo-hoja-titulo", pagina.titulo));
    encabezado.appendChild(
      crearElemento("p", "demo-hoja-subtitulo", pagina.subtitulo)
    );
    hoja.appendChild(encabezado);

    const lista = crearElemento("dl", "demo-hoja-lista");
    for (const linea of pagina.lineas) {
      const fila = crearElemento(
        "div",
        linea.destacada ? "demo-hoja-fila demo-hoja-fila-destacada" : "demo-hoja-fila"
      );
      fila.appendChild(crearElemento("dt", undefined, linea.etiqueta));
      fila.appendChild(crearElemento("dd", undefined, linea.valor));
      lista.appendChild(fila);
    }
    hoja.appendChild(lista);

    if (pagina.conceptos && pagina.conceptos.length > 0) {
      const tabla = crearElemento("table", "demo-hoja-tabla");
      const thead = document.createElement("thead");
      const trHead = document.createElement("tr");
      const dic = obtenerDiccionario(estado.idioma);
      trHead.appendChild(crearElemento("th", undefined, dic.colDescripcion));
      trHead.appendChild(crearElemento("th", "col-num", dic.colCantidad));
      trHead.appendChild(crearElemento("th", "col-num", dic.colImporte));
      thead.appendChild(trHead);
      tabla.appendChild(thead);

      const tbody = document.createElement("tbody");
      for (const concepto of pagina.conceptos) {
        const tr = document.createElement("tr");
        tr.appendChild(crearElemento("td", undefined, concepto.descripcion));
        tr.appendChild(crearElemento("td", "col-num", concepto.cantidad));
        tr.appendChild(crearElemento("td", "col-num", concepto.importe));
        tbody.appendChild(tr);
      }
      tabla.appendChild(tbody);
      hoja.appendChild(tabla);
    }

    if (pagina.pie) {
      hoja.appendChild(crearElemento("footer", "demo-hoja-pie", pagina.pie));
    }

    contenedor.appendChild(hoja);
  }

  return contenedor;
}

function renderizarDemos(): void {
  const dic = obtenerDiccionario(estado.idioma);
  const listaBotones = obtenerElemento<HTMLDivElement>("lista-demos");
  const contenedorDoc = obtenerElemento<HTMLDivElement>("vista-documento-demo");

  listaBotones.replaceChildren();

  let demoActiva = EJEMPLOS_DEMO[0];

  for (const demo of EJEMPLOS_DEMO) {
    const activa = demo.id === estado.demoActivaId;
    if (activa) {
      demoActiva = demo;
    }

    const tarjeta = crearElemento(
      "button",
      activa ? "demo-tarjeta demo-tarjeta-activa" : "demo-tarjeta"
    );
    tarjeta.type = "button";
    tarjeta.setAttribute("aria-pressed", String(activa));

    const encabezado = crearElemento("div", "demo-tarjeta-top");
    encabezado.appendChild(
      crearElemento(
        "span",
        demo.modo === "citas" ? "badge badge-citas" : "badge badge-json",
        estado.idioma === "en" ? demo.tipoDocumentoEn : demo.tipoDocumentoEs
      )
    );
    encabezado.appendChild(
      crearElemento("span", "badge badge-demo", dic.demoEtiquetaGrabado)
    );
    tarjeta.appendChild(encabezado);

    tarjeta.appendChild(
      crearElemento(
        "strong",
        "demo-tarjeta-titulo",
        estado.idioma === "en" ? demo.tituloEn : demo.tituloEs
      )
    );
    tarjeta.appendChild(
      crearElemento(
        "span",
        "demo-tarjeta-desc",
        estado.idioma === "en" ? demo.descripcionEn : demo.descripcionEs
      )
    );

    tarjeta.addEventListener("click", () => {
      estado.demoActivaId = demo.id;
      estado.resultadoActual = demo.resultado;
      estado.errorActual = null;
      estado.avisoExportacion = null;
      renderizarDemos();
      renderizarError();
      renderizarAvisoExportacion();
      renderizarResultados();
      anunciarResultados(demo.resultado);
    });

    listaBotones.appendChild(tarjeta);
  }

  contenedorDoc.replaceChildren();
  if (demoActiva) {
    const encabezadoDoc = crearElemento("div", "demo-doc-cabecera");
    encabezadoDoc.appendChild(
      crearElemento("h3", "demo-doc-titulo", dic.demoVerDocumento)
    );
    const btnCargar = crearElemento(
      "button",
      "btn btn-secundario btn-chico",
      dic.demoVerResultados
    );
    btnCargar.type = "button";
    btnCargar.addEventListener("click", () => {
      estado.resultadoActual = demoActiva.resultado;
      estado.errorActual = null;
      estado.avisoExportacion = null;
      renderizarError();
      renderizarAvisoExportacion();
      renderizarResultados();
      anunciarResultados(demoActiva.resultado);
      obtenerElemento<HTMLElement>("seccion-resultados").scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    });
    encabezadoDoc.appendChild(btnCargar);
    contenedorDoc.appendChild(encabezadoDoc);
    contenedorDoc.appendChild(renderizarDocumentoDemo(demoActiva));
  }
}

function renderizarError(): void {
  const caja = obtenerElemento<HTMLDivElement>("alerta-error");
  if (!estado.errorActual) {
    caja.hidden = true;
    caja.textContent = "";
    return;
  }
  caja.hidden = false;
  caja.textContent = traducirError(estado.errorActual, estado.idioma);
}

function renderizarAvisoExportacion(): void {
  const caja = obtenerElemento<HTMLDivElement>("aviso-exportacion");
  if (estado.avisoExportacion === "copiado_fallback") {
    const dic = obtenerDiccionario(estado.idioma);
    caja.hidden = false;
    caja.textContent = dic.copiadoFallbackAviso;
    return;
  }
  caja.hidden = true;
  caja.textContent = "";
}

function anunciarResultados(resultado: ResultadoExtraccion): void {
  const dic = obtenerDiccionario(estado.idioma);
  const anuncio = obtenerElemento<HTMLParagraphElement>("anuncio-resultados");
  anuncio.textContent = interpolar(dic.anuncioResultadosListos, {
    archivo: resultado.nombreArchivo,
    cantidad: resultado.campos.length,
  });
}

function actualizarEstadoBotonExtraer(): void {
  const dic = obtenerDiccionario(estado.idioma);
  const btn = obtenerElemento<HTMLButtonElement>("btn-extraer");
  btn.textContent = estado.extrayendo ? dic.botonExtrayendo : dic.botonExtraer;
  btn.disabled = estado.extrayendo || !estado.documento;
  btn.setAttribute("aria-busy", String(estado.extrayendo));
}

function renderizarResultados(): void {
  const dic = obtenerDiccionario(estado.idioma);
  const contenedor = obtenerElemento<HTMLDivElement>("contenedor-resultados");
  const acciones = obtenerElemento<HTMLDivElement>("acciones-exportacion");

  contenedor.replaceChildren();

  const res = estado.resultadoActual;
  if (!res) {
    acciones.hidden = true;
    contenedor.appendChild(crearElemento("p", "texto-vacio", dic.resultadoVacio));
    return;
  }

  acciones.hidden = false;

  // Banner claro de modo demo
  if (res.esDemo) {
    const bannerDemo = crearElemento("div", "banner banner-demo", dic.demoBannerGrabado);
    contenedor.appendChild(bannerDemo);
  }

  // Metadatos del resultado
  const barraMeta = crearElemento("div", "resultado-meta");
  barraMeta.appendChild(crearElemento("span", "meta-archivo", res.nombreArchivo));
  barraMeta.appendChild(
    crearElemento(
      "span",
      res.modo === "citas" ? "badge badge-citas" : "badge badge-json",
      res.modo === "citas" ? dic.modoPdfTitulo : dic.modoImagenTitulo
    )
  );
  barraMeta.appendChild(crearElemento("span", "badge badge-neutro", res.modelo));
  if (res.usoTokens) {
    barraMeta.appendChild(
      crearElemento(
        "span",
        "meta-tokens",
        interpolar(dic.tokensUsados, {
          entrada: res.usoTokens.entrada,
          salida: res.usoTokens.salida,
        })
      )
    );
  }
  contenedor.appendChild(barraMeta);

  // Resumen aritmético
  if (res.resumenAritmetico.aplicable) {
    const arit = res.resumenAritmetico;
    const textoArit = arit.coincide
      ? dic.resumenAritmeticoOk
      : interpolar(dic.resumenAritmeticoError, {
          esperado: formatearNumero(arit.totalEsperado ?? 0, estado.idioma),
          reportado: formatearNumero(arit.totalReportado ?? 0, estado.idioma),
          diferencia: formatearNumero(arit.diferencia ?? 0, estado.idioma),
        });
    contenedor.appendChild(
      crearElemento(
        "div",
        arit.coincide ? "banner banner-ok" : "banner banner-alerta",
        textoArit
      )
    );
  }

  // Otras advertencias globales (PDF escaneado sin citas o campos sin cita)
  for (const codigo of res.advertenciasGlobales) {
    if (codigo === "descuadre_total") {
      continue; // Ya mostrado con números exactos arriba
    }
    contenedor.appendChild(
      crearElemento(
        "div",
        "banner banner-alerta",
        dic.advertenciasGlobales[codigo]
      )
    );
  }

  // Tabla principal de campos
  const envoltorioTabla = crearElemento("div", "tabla-scroll");
  const tabla = crearElemento("table", "tabla-resultados");

  const thead = document.createElement("thead");
  const filaHead = document.createElement("tr");
  filaHead.appendChild(crearElemento("th", undefined, dic.colCampo));
  filaHead.appendChild(crearElemento("th", undefined, dic.colValor));
  filaHead.appendChild(crearElemento("th", undefined, dic.colValidacion));
  filaHead.appendChild(crearElemento("th", undefined, dic.colCita));
  thead.appendChild(filaHead);
  tabla.appendChild(thead);

  const tbody = document.createElement("tbody");

  for (const campo of res.campos) {
    const tr = document.createElement("tr");

    // Columna: Campo
    const tdCampo = crearElemento("td", "celda-campo");
    const etiqueta = estado.idioma === "en" ? campo.etiquetaEn : campo.etiquetaEs;
    tdCampo.appendChild(crearElemento("strong", undefined, etiqueta));
    tdCampo.appendChild(crearElemento("code", "clave-campo", campo.clave));
    tr.appendChild(tdCampo);

    // Columna: Valor
    const tdValor = crearElemento("td", "celda-valor");
    if (campo.valorNormalizado === null) {
      tdValor.appendChild(crearElemento("span", "texto-atenuado", dic.sinDato));
    } else {
      const textoNormalizado =
        typeof campo.valorNormalizado === "number"
          ? formatearNumero(campo.valorNormalizado, estado.idioma)
          : campo.valorNormalizado;
      tdValor.appendChild(crearElemento("span", "valor-principal", textoNormalizado));

      if (
        campo.valorOriginal !== null &&
        campo.valorOriginal !== String(campo.valorNormalizado) &&
        campo.valorOriginal !== textoNormalizado
      ) {
        tdValor.appendChild(
          crearElemento(
            "span",
            "valor-original",
            `${dic.valorOriginalPrefijo} ${campo.valorOriginal}`
          )
        );
      }
    }
    tr.appendChild(tdValor);

    // Columna: Validación
    const tdEstado = crearElemento("td", "celda-estado");
    tdEstado.appendChild(
      crearElemento(
        "span",
        `badge badge-estado-${campo.estado}`,
        dic.estados[campo.estado]
      )
    );
    if (campo.advertencias.length > 0) {
      const listaAdv = crearElemento("ul", "lista-advertencias");
      for (const adv of campo.advertencias) {
        listaAdv.appendChild(
          crearElemento("li", undefined, dic.advertenciasCampo[adv.codigo])
        );
      }
      tdEstado.appendChild(listaAdv);
    }
    tr.appendChild(tdEstado);

    // Columna: Citas y página
    const tdCita = crearElemento("td", "celda-cita");
    if (res.modo === "json") {
      tdCita.appendChild(
        crearElemento("span", "texto-atenuado texto-italica", dic.imagenSinCitas)
      );
    } else if (campo.citas.length > 0) {
      for (const cita of campo.citas) {
        const bloque = crearElemento("div", "bloque-cita");
        bloque.appendChild(
          crearElemento(
            "span",
            "badge badge-pagina",
            formatearRangoPaginas(cita, estado.idioma)
          )
        );
        bloque.appendChild(
          crearElemento("blockquote", "texto-citado", cita.textoCitado)
        );
        tdCita.appendChild(bloque);
      }
    } else if (campo.valorOriginal !== null) {
      tdCita.appendChild(
        crearElemento("span", "texto-advertencia", dic.sinCitaEnPdf)
      );
    } else {
      tdCita.appendChild(crearElemento("span", "texto-atenuado", "—"));
    }
    tr.appendChild(tdCita);

    tbody.appendChild(tr);
  }

  tabla.appendChild(tbody);
  envoltorioTabla.appendChild(tabla);
  contenedor.appendChild(envoltorioTabla);

  // Tabla secundaria de conceptos (modo JSON para recibo/factura)
  if (res.conceptos.length > 0) {
    const seccionConceptos = crearElemento("div", "seccion-conceptos");
    seccionConceptos.appendChild(
      crearElemento("h3", "subtitulo-tabla", dic.tablaConceptosTitulo)
    );

    const scrollConceptos = crearElemento("div", "tabla-scroll");
    const tablaConceptos = crearElemento("table", "tabla-resultados");
    const theadC = document.createElement("thead");
    const trC = document.createElement("tr");
    trC.appendChild(crearElemento("th", undefined, dic.colDescripcion));
    trC.appendChild(crearElemento("th", "col-num", dic.colCantidad));
    trC.appendChild(crearElemento("th", "col-num", dic.colImporte));
    theadC.appendChild(trC);
    tablaConceptos.appendChild(theadC);

    const tbodyC = document.createElement("tbody");
    for (const concepto of res.conceptos) {
      const fila = document.createElement("tr");
      fila.appendChild(crearElemento("td", undefined, concepto.descripcion));
      fila.appendChild(
        crearElemento(
          "td",
          "col-num",
          concepto.cantidad !== null ? String(concepto.cantidad) : "—"
        )
      );
      fila.appendChild(
        crearElemento(
          "td",
          "col-num",
          concepto.importe !== null
            ? formatearNumero(concepto.importe, estado.idioma)
            : "—"
        )
      );
      tbodyC.appendChild(fila);
    }
    tablaConceptos.appendChild(tbodyC);
    scrollConceptos.appendChild(tablaConceptos);
    seccionConceptos.appendChild(scrollConceptos);
    contenedor.appendChild(seccionConceptos);
  }
}

async function manejarSeleccionArchivo(archivo: File | null): Promise<void> {
  if (!archivo) {
    return;
  }
  estado.errorActual = null;
  try {
    const preparado = await prepararArchivo(archivo);
    liberarVistaPrevia();
    estado.documento = preparado;
    if (esTipoImagen(preparado.tipoMime)) {
      estado.urlVistaPreviaImagen = URL.createObjectURL(archivo);
    }
  } catch (error) {
    liberarVistaPrevia();
    estado.documento = null;
    obtenerElemento<HTMLInputElement>("input-archivo").value = "";
    estado.errorActual =
      error instanceof ErrorExtractor
        ? error
        : new ErrorExtractor("error_lectura_archivo");
  }
  renderizarVistaPreviaArchivo();
  renderizarError();
  actualizarEstadoBotonExtraer();
}

async function ejecutarExtraccion(): Promise<void> {
  if (!estado.documento || estado.extrayendo) {
    return;
  }

  estado.errorActual = null;

  if (!estado.claveApi.trim()) {
    estado.errorActual = new ErrorExtractor("falta_clave");
    renderizarError();
    obtenerElemento<HTMLInputElement>("input-clave-api").focus();
    return;
  }

  const campos = obtenerCamposPlantilla(
    estado.plantilla,
    estado.camposPersonalizados
  );
  if (campos.length === 0) {
    estado.errorActual = new ErrorExtractor("campos_vacios");
    renderizarError();
    return;
  }

  estado.extrayendo = true;
  renderizarError();
  actualizarEstadoBotonExtraer();

  try {
    const resultado = await extraerDocumento({
      claveApi: estado.claveApi,
      documento: estado.documento,
      campos,
      plantilla: estado.plantilla,
      modelo: estado.modelo,
      idioma: estado.idioma,
    });
    estado.resultadoActual = resultado;
    estado.avisoExportacion = null;
    renderizarAvisoExportacion();
    renderizarResultados();
    anunciarResultados(resultado);
    obtenerElemento<HTMLElement>("seccion-resultados").scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  } catch (error) {
    estado.errorActual =
      error instanceof ErrorExtractor
        ? error
        : new ErrorExtractor("error_red", {
            detalle: error instanceof Error ? error.message : String(error),
          });
    renderizarError();
  } finally {
    estado.extrayendo = false;
    actualizarEstadoBotonExtraer();
  }
}

function inicializarEventos(): void {
  // Idioma
  obtenerElemento<HTMLButtonElement>("btn-idioma").addEventListener("click", () => {
    estado.idioma = estado.idioma === "es" ? "en" : "es";
    actualizarTextosEstaticos();
  });

  // Clave API solo en memoria
  const inputClave = obtenerElemento<HTMLInputElement>("input-clave-api");
  inputClave.addEventListener("input", () => {
    estado.claveApi = inputClave.value;
    if (estado.errorActual?.codigo === "falta_clave") {
      estado.errorActual = null;
      renderizarError();
    }
    renderizarEstadoClave();
  });

  obtenerElemento<HTMLButtonElement>("btn-mostrar-clave").addEventListener(
    "click",
    () => {
      estado.mostrarClave = !estado.mostrarClave;
      inputClave.type = estado.mostrarClave ? "text" : "password";
      actualizarTextosEstaticos();
    }
  );

  obtenerElemento<HTMLButtonElement>("btn-limpiar-clave").addEventListener(
    "click",
    () => {
      estado.claveApi = "";
      inputClave.value = "";
      renderizarEstadoClave();
      inputClave.focus();
    }
  );

  // Borrado defensivo al salir de la pestaña
  window.addEventListener("pagehide", () => {
    estado.claveApi = "";
    inputClave.value = "";
    liberarVistaPrevia();
  });

  // Modelo
  const selectModelo = obtenerElemento<HTMLSelectElement>("select-modelo");
  selectModelo.addEventListener("change", () => {
    estado.modelo = selectModelo.value as ModeloId;
  });

  // Plantilla
  const radiosPlantilla = document.querySelectorAll<HTMLInputElement>(
    'input[name="plantilla"]'
  );
  for (const radio of radiosPlantilla) {
    radio.addEventListener("change", () => {
      if (radio.checked) {
        estado.plantilla = radio.value as TipoPlantilla;
        actualizarVisibilidadPlantilla();
      }
    });
  }

  const textareaPersonalizada = obtenerElemento<HTMLTextAreaElement>(
    "input-campos-personalizados"
  );
  textareaPersonalizada.value = estado.camposPersonalizados;
  textareaPersonalizada.addEventListener("input", () => {
    estado.camposPersonalizados = textareaPersonalizada.value;
  });

  // Subida de archivos y arrastrar/soltar
  const inputArchivo = obtenerElemento<HTMLInputElement>("input-archivo");
  const btnElegirArchivo = obtenerElemento<HTMLButtonElement>(
    "btn-elegir-archivo"
  );
  const zonaSubida = obtenerElemento<HTMLDivElement>("zona-subida");

  btnElegirArchivo.addEventListener("click", () => {
    inputArchivo.click();
  });

  inputArchivo.addEventListener("change", () => {
    const archivo = inputArchivo.files?.[0] ?? null;
    void manejarSeleccionArchivo(archivo);
  });

  zonaSubida.addEventListener("dragover", (evento) => {
    evento.preventDefault();
    zonaSubida.classList.add("zona-arrastrando");
  });

  zonaSubida.addEventListener("dragleave", () => {
    zonaSubida.classList.remove("zona-arrastrando");
  });

  zonaSubida.addEventListener("drop", (evento) => {
    evento.preventDefault();
    zonaSubida.classList.remove("zona-arrastrando");
    const archivo = evento.dataTransfer?.files?.[0] ?? null;
    void manejarSeleccionArchivo(archivo);
  });

  // Extraer
  obtenerElemento<HTMLButtonElement>("btn-extraer").addEventListener("click", () => {
    void ejecutarExtraccion();
  });

  // Exportar JSON
  obtenerElemento<HTMLButtonElement>("btn-exportar-json").addEventListener(
    "click",
    () => {
      if (!estado.resultadoActual) {
        return;
      }
      const base = nombreBaseSinExtension(estado.resultadoActual.nombreArchivo);
      descargarTexto(
        exportarJson(estado.resultadoActual),
        `${base}.json`,
        "application/json;charset=utf-8"
      );
    }
  );

  // Exportar CSV (añade BOM UTF-8 al archivo para compatibilidad con Excel)
  obtenerElemento<HTMLButtonElement>("btn-exportar-csv").addEventListener(
    "click",
    () => {
      if (!estado.resultadoActual) {
        return;
      }
      const base = nombreBaseSinExtension(estado.resultadoActual.nombreArchivo);
      const csv = "\uFEFF" + exportarCsv(estado.resultadoActual, estado.idioma);
      descargarTexto(csv, `${base}.csv`, "text/csv;charset=utf-8");
    }
  );

  // Copiar al portapapeles
  const btnCopiar = obtenerElemento<HTMLButtonElement>("btn-copiar");
  btnCopiar.addEventListener("click", async () => {
    if (!estado.resultadoActual) {
      return;
    }
    const dic = obtenerDiccionario(estado.idioma);
    const texto = formatearTextoPortapapeles(
      estado.resultadoActual,
      estado.idioma
    );
    try {
      await navigator.clipboard.writeText(texto);
      estado.avisoExportacion = null;
      renderizarAvisoExportacion();
      btnCopiar.textContent = dic.copiadoOk;
      setTimeout(() => {
        btnCopiar.textContent = obtenerDiccionario(estado.idioma).botonCopiar;
      }, 2000);
    } catch {
      descargarTexto(texto, "extraccion.txt", "text/plain;charset=utf-8");
      estado.avisoExportacion = "copiado_fallback";
      renderizarAvisoExportacion();
      btnCopiar.textContent = dic.copiadoFallbackBoton;
      setTimeout(() => {
        btnCopiar.textContent = obtenerDiccionario(estado.idioma).botonCopiar;
      }, 3000);
    }
  });
}

function iniciar(): void {
  actualizarVisibilidadPlantilla();
  inicializarEventos();
  actualizarTextosEstaticos();
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", iniciar);
} else {
  iniciar();
}

// Crédito de autoría en la consola.
console.info('extractor-documentos · © 2026 Gaap72 · https://github.com/Gaap72/extractor-documentos · gaap72-fp-c2be3ec6cb');
