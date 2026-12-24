// SPDX-FileCopyrightText: 2026 Genaro Aurelio Antonio Pacheco (Gaap72)
// SPDX-License-Identifier: MIT
// https://github.com/Gaap72/extractor-documentos · gaap72-fp-c2be3ec6cb

import { verificarStopReason } from "./estructurado.js";
import type {
  BloqueTextoApi,
  CitaApiCruda,
  CitaPagina,
  DefinicionCampo,
  Idioma,
  RespuestaApiAnthropic,
} from "./tipos.js";

const VALORES_VACIOS: ReadonlySet<string> = new Set([
  "",
  "null",
  "none",
  "n/a",
  "na",
  "no aplica",
  "no encontrado",
  "no especificado",
  "sin dato",
  "ninguno",
  "-",
  "—",
]);

/**
 * Método documentado por Anthropic para combinar extracción de campos con citas
 * (ya que citations y output_config.format no pueden combinarse en la misma petición).
 */
export function construirPromptCitas(
  campos: readonly DefinicionCampo[]
): string {
  const listaCampos = campos.map((c) => c.clave).join(", ");
  return (
    `Extrae estos campos del documento: ${listaCampos}. ` +
    `Responde con una línea por campo con el formato "campo: valor", y cita el documento en cada línea. ` +
    `Después de los dos puntos, escribe solo el valor, sin explicaciones ni comillas.`
  );
}

export function normalizarCita(cita: CitaApiCruda): CitaPagina | null {
  if (
    cita.type !== "page_location" ||
    typeof cita.cited_text !== "string" ||
    typeof cita.start_page_number !== "number" ||
    typeof cita.end_page_number !== "number"
  ) {
    return null;
  }
  return {
    tipo: "page_location",
    textoCitado: cita.cited_text.trim(),
    paginaInicio: cita.start_page_number,
    paginaFinExclusiva: cita.end_page_number,
  };
}

/**
 * Formatea el rango de páginas de una cita page_location.
 * start_page_number empieza en 1 y end_page_number es exclusivo.
 */
export function formatearRangoPaginas(
  cita: CitaPagina,
  idioma: Idioma = "es"
): string {
  const finInclusivo = Math.max(cita.paginaInicio, cita.paginaFinExclusiva - 1);
  if (cita.paginaInicio === finInclusivo) {
    return idioma === "en" ? `p. ${cita.paginaInicio}` : `pág. ${cita.paginaInicio}`;
  }
  return idioma === "en"
    ? `pp. ${cita.paginaInicio}–${finInclusivo}`
    : `págs. ${cita.paginaInicio}–${finInclusivo}`;
}

export interface ResultadoLineaCitada {
  readonly claveOriginal: string;
  readonly valorOriginal: string | null;
  readonly citas: readonly CitaPagina[];
}

interface SegmentoBloque {
  readonly inicio: number;
  readonly fin: number;
  readonly citas: readonly CitaPagina[];
}

function normalizarNombreComparacion(texto: string): string {
  return texto
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
}

function deduplicarCitas(citas: readonly CitaPagina[]): CitaPagina[] {
  const vistas = new Set<string>();
  const resultado: CitaPagina[] = [];
  for (const cita of citas) {
    const huella = `${cita.paginaInicio}:${cita.paginaFinExclusiva}:${cita.textoCitado}`;
    if (vistas.has(huella)) {
      continue;
    }
    vistas.add(huella);
    resultado.push(cita);
  }
  return resultado;
}

function limpiarValorLinea(valorCrudo: string): string | null {
  const limpio = valorCrudo.trim();
  if (VALORES_VACIOS.has(limpio.toLowerCase())) {
    return null;
  }
  return limpio;
}

/**
 * Parsea la respuesta en modo citas siguiendo el algoritmo documentado:
 * 1. Concatenar los bloques de texto en orden y cortar por saltos de línea.
 * 2. Asignar a cada línea las citas de los bloques que contienen parte de su texto.
 * 3. Descartar líneas sin dos puntos.
 * 4. Partir cada línea en el primer ":" y quitar espacios.
 */
export function parsearLineasConCitas(
  bloques: readonly BloqueTextoApi[]
): ResultadoLineaCitada[] {
  const segmentos: SegmentoBloque[] = [];
  let textoCompleto = "";

  for (const bloque of bloques) {
    const inicio = textoCompleto.length;
    textoCompleto += bloque.text;
    const fin = textoCompleto.length;
    const citas = (bloque.citations ?? [])
      .map(normalizarCita)
      .filter((c): c is CitaPagina => c !== null);
    segmentos.push({ inicio, fin, citas });
  }

  const resultados: ResultadoLineaCitada[] = [];
  let cursor = 0;

  while (cursor <= textoCompleto.length) {
    const siguienteSalto = textoCompleto.indexOf("\n", cursor);
    const finLineaConCr =
      siguienteSalto === -1 ? textoCompleto.length : siguienteSalto;
    const finLinea =
      finLineaConCr > cursor && textoCompleto[finLineaConCr - 1] === "\r"
        ? finLineaConCr - 1
        : finLineaConCr;

    const textoLinea = textoCompleto.slice(cursor, finLinea);
    const indiceDosPuntos = textoLinea.indexOf(":");

    if (indiceDosPuntos !== -1) {
      const claveOriginal = textoLinea.slice(0, indiceDosPuntos).trim();
      const valorCrudo = textoLinea.slice(indiceDosPuntos + 1);

      if (claveOriginal.length > 0) {
        const citasLinea: CitaPagina[] = [];
        for (const segmento of segmentos) {
          if (
            segmento.citas.length > 0 &&
            segmento.inicio < finLinea &&
            segmento.fin > cursor
          ) {
            citasLinea.push(...segmento.citas);
          }
        }

        resultados.push({
          claveOriginal,
          valorOriginal: limpiarValorLinea(valorCrudo),
          citas: deduplicarCitas(citasLinea),
        });
      }
    }

    if (siguienteSalto === -1) {
      break;
    }
    cursor = siguienteSalto + 1;
  }

  return resultados;
}

export interface ValorCitadoCampo {
  readonly valorOriginal: string | null;
  readonly citas: readonly CitaPagina[];
}

export function parsearRespuestaCitas(
  respuesta: RespuestaApiAnthropic,
  campos: readonly DefinicionCampo[]
): ReadonlyMap<string, ValorCitadoCampo> {
  verificarStopReason(respuesta.stop_reason);

  const bloquesTexto = respuesta.content.filter(
    (bloque): bloque is BloqueTextoApi =>
      bloque.type === "text" && typeof bloque.text === "string"
  );

  const lineas = parsearLineasConCitas(bloquesTexto);

  // Mapa auxiliar para emparejar clave exacta, etiqueta en español o inglés
  const aliasAClave = new Map<string, string>();
  for (const campo of campos) {
    aliasAClave.set(normalizarNombreComparacion(campo.clave), campo.clave);
    aliasAClave.set(normalizarNombreComparacion(campo.etiquetaEs), campo.clave);
    aliasAClave.set(normalizarNombreComparacion(campo.etiquetaEn), campo.clave);
  }

  const resultados = new Map<string, ValorCitadoCampo>();
  for (const campo of campos) {
    resultados.set(campo.clave, { valorOriginal: null, citas: [] });
  }

  for (const linea of lineas) {
    const claveNormalizada = normalizarNombreComparacion(linea.claveOriginal);
    const claveDestino = aliasAClave.get(claveNormalizada);
    if (!claveDestino) {
      continue;
    }
    const existente = resultados.get(claveDestino);
    // Conserva la primera coincidencia con valor; si la anterior era nula, actualiza
    if (!existente || existente.valorOriginal === null) {
      resultados.set(claveDestino, {
        valorOriginal: linea.valorOriginal,
        citas: linea.citas,
      });
    }
  }

  return resultados;
}
