// SPDX-FileCopyrightText: 2026 Genaro Aurelio Antonio Pacheco (Gaap72)
// SPDX-License-Identifier: MIT
// https://github.com/Gaap72/extractor-documentos · gaap72-fp-c2be3ec6cb

import {
  ErrorExtractor,
  type ConceptoExtraido,
  type DefinicionCampo,
  type Idioma,
  type RespuestaApiAnthropic,
} from "./tipos.js";

export interface EsquemaJsonObjeto {
  readonly type: "object";
  readonly additionalProperties: false;
  readonly properties: Readonly<Record<string, unknown>>;
  readonly required: readonly string[];
}

function construirPropiedadCampo(
  campo: DefinicionCampo,
  idioma: Idioma
): Record<string, unknown> {
  const tipoBase = campo.tipo === "importe" ? "number" : "string";
  const propiedad: Record<string, unknown> = {
    anyOf: [{ type: tipoBase }, { type: "null" }],
  };
  const descripcion =
    idioma === "en"
      ? (campo.descripcionEn ?? campo.descripcionEs)
      : campo.descripcionEs;
  if (descripcion) {
    propiedad.description = descripcion;
  }
  return propiedad;
}

/**
 * Construye un JSON Schema compatible con output_config.format de Anthropic:
 * - additionalProperties: false en cada objeto
 * - todas las propiedades en required (usando anyOf con null para opcionales)
 * - sin oneOf ni minimum/maximum
 */
export function construirEsquemaJson(
  campos: readonly DefinicionCampo[],
  incluirConceptos: boolean,
  idioma: Idioma = "es"
): EsquemaJsonObjeto {
  const properties: Record<string, unknown> = {};
  const required: string[] = [];

  for (const campo of campos) {
    properties[campo.clave] = construirPropiedadCampo(campo, idioma);
    required.push(campo.clave);
  }

  if (incluirConceptos) {
    const enIngles = idioma === "en";
    properties.conceptos = {
      type: "array",
      description: enIngles
        ? "List of line items, products, or services detailed in the document"
        : "Lista de conceptos, productos o servicios detallados en el documento",
      items: {
        type: "object",
        additionalProperties: false,
        properties: {
          descripcion: {
            type: "string",
            description: enIngles
              ? "Product or service description"
              : "Descripción del producto o servicio",
          },
          cantidad: {
            anyOf: [{ type: "number" }, { type: "null" }],
            description: enIngles
              ? "Quantity of units if shown"
              : "Cantidad de unidades si aparece",
          },
          importe: {
            anyOf: [{ type: "number" }, { type: "null" }],
            description: enIngles
              ? "Line item total amount"
              : "Importe total de la línea",
          },
        },
        required: ["descripcion", "cantidad", "importe"],
      },
    };
    required.push("conceptos");
  }

  return {
    type: "object",
    additionalProperties: false,
    properties,
    required,
  };
}

export function construirPromptEstructurado(
  campos: readonly DefinicionCampo[],
  incluirConceptos: boolean,
  idioma: Idioma = "es"
): string {
  const listaCampos = campos
    .map((c) => `${c.clave} (${idioma === "en" ? c.etiquetaEn : c.etiquetaEs})`)
    .join(", ");

  if (idioma === "en") {
    const notaConceptos = incluirConceptos
      ? " Also extract the line items in 'conceptos' (description, quantity, amount), or an empty array if none are listed."
      : "";
    return (
      `Extract the following fields from the document image: ${listaCampos}. ` +
      `Use null for any field not clearly visible in the image. ` +
      `Return monetary amounts as numbers without currency symbols and dates in YYYY-MM-DD format when possible.${notaConceptos}`
    );
  }

  const notaConceptos = incluirConceptos
    ? " Extrae también los renglones o artículos en 'conceptos' (descripción, cantidad e importe), o un arreglo vacío si no aparecen."
    : "";

  return (
    `Extrae los siguientes campos de la imagen del documento: ${listaCampos}. ` +
    `Usa null para cualquier campo que no aparezca con claridad en la imagen. ` +
    `Devuelve los importes como números sin símbolo de moneda y las fechas en formato AAAA-MM-DD cuando sea posible.${notaConceptos}`
  );
}

export interface ResultadoCrudoEstructurado {
  readonly valores: Readonly<Record<string, string | number | null>>;
  readonly conceptos: readonly ConceptoExtraido[];
}

export function verificarStopReason(stopReason: string | null): void {
  if (stopReason === "end_turn") {
    return;
  }
  if (stopReason === "refusal") {
    throw new ErrorExtractor("rechazo_modelo");
  }
  if (stopReason === "max_tokens") {
    throw new ErrorExtractor("limite_tokens");
  }
  throw new ErrorExtractor("stop_inesperado", {
    detalle: stopReason ?? "null",
  });
}

function limpiarValorTexto(valor: unknown): string | number | null {
  if (valor === null || valor === undefined) {
    return null;
  }
  if (typeof valor === "number") {
    return Number.isFinite(valor) ? valor : null;
  }
  if (typeof valor === "string") {
    const limpio = valor.trim();
    return limpio.length > 0 ? limpio : null;
  }
  return String(valor);
}

function parsearConceptos(crudo: unknown): ConceptoExtraido[] {
  if (!Array.isArray(crudo)) {
    return [];
  }
  const conceptos: ConceptoExtraido[] = [];
  for (const elemento of crudo) {
    if (!elemento || typeof elemento !== "object") {
      continue;
    }
    const registro = elemento as Record<string, unknown>;
    const descripcion =
      typeof registro.descripcion === "string"
        ? registro.descripcion.trim()
        : "";
    if (!descripcion) {
      continue;
    }
    const cantidad =
      typeof registro.cantidad === "number" && Number.isFinite(registro.cantidad)
        ? registro.cantidad
        : null;
    const importe =
      typeof registro.importe === "number" && Number.isFinite(registro.importe)
        ? registro.importe
        : null;
    conceptos.push({ descripcion, cantidad, importe });
  }
  return conceptos;
}

export function parsearRespuestaEstructurada(
  respuesta: RespuestaApiAnthropic,
  campos: readonly DefinicionCampo[],
  incluirConceptos: boolean
): ResultadoCrudoEstructurado {
  // Solo se parsea el JSON si stop_reason es "end_turn"
  verificarStopReason(respuesta.stop_reason);

  const texto = respuesta.content
    .filter(
      (bloque): bloque is { type: "text"; text: string } =>
        bloque.type === "text" && typeof bloque.text === "string"
    )
    .map((bloque) => bloque.text)
    .join("")
    .trim();

  if (!texto) {
    throw new ErrorExtractor("json_invalido", { detalle: "Respuesta vacía" });
  }

  let objeto: unknown;
  try {
    objeto = JSON.parse(texto);
  } catch (error) {
    throw new ErrorExtractor("json_invalido", {
      detalle: error instanceof Error ? error.message : String(error),
    });
  }

  if (!objeto || typeof objeto !== "object" || Array.isArray(objeto)) {
    throw new ErrorExtractor("json_invalido", {
      detalle: "La respuesta no es un objeto JSON",
    });
  }

  const registro = objeto as Record<string, unknown>;
  const valores: Record<string, string | number | null> = {};

  for (const campo of campos) {
    valores[campo.clave] = limpiarValorTexto(registro[campo.clave]);
  }

  const conceptos = incluirConceptos ? parsearConceptos(registro.conceptos) : [];

  return { valores, conceptos };
}
