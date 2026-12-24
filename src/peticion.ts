// SPDX-FileCopyrightText: 2026 Genaro Aurelio Antonio Pacheco (Gaap72)
// SPDX-License-Identifier: MIT
// https://github.com/Gaap72/extractor-documentos · gaap72-fp-c2be3ec6cb

import { construirPromptCitas, parsearRespuestaCitas } from "./citas.js";
import {
  construirEsquemaJson,
  construirPromptEstructurado,
  parsearRespuestaEstructurada,
} from "./estructurado.js";
import { incluyeConceptos } from "./plantillas.js";
import {
  ErrorExtractor,
  URL_API_ANTHROPIC,
  VERSION_API_ANTHROPIC,
  type DefinicionCampo,
  type DocumentoPreparado,
  type Idioma,
  type ModeloId,
  type RespuestaApiAnthropic,
  type ResultadoExtraccion,
  type TipoPlantilla,
} from "./tipos.js";
import { validarExtraccion } from "./validacion.js";

export type FuncionFetch = (
  input: string | URL | Request,
  init?: RequestInit
) => Promise<Response>;

export interface OpcionesPeticion {
  readonly documento: DocumentoPreparado;
  readonly campos: readonly DefinicionCampo[];
  readonly plantilla: TipoPlantilla;
  readonly modelo: ModeloId;
  readonly idioma?: Idioma;
}

export function construirCabeceras(claveApi: string): Record<string, string> {
  return {
    "x-api-key": claveApi.trim(),
    "anthropic-version": VERSION_API_ANTHROPIC,
    "content-type": "application/json",
    "anthropic-dangerous-direct-browser-access": "true",
  };
}

/**
 * Construye el cuerpo POST para /v1/messages según el modo del documento:
 * - PDF: document con citations.enabled = true y prompt "una línea por campo" (sin output_config)
 * - Imagen: image antes del texto y output_config.format json_schema (sin citations)
 * Nunca envía temperature, top_p ni top_k (la versión 2026-10-21 los rechaza con 400).
 */
export function construirCuerpoPeticion(
  opciones: OpcionesPeticion
): Record<string, unknown> {
  const { documento, campos, plantilla, modelo, idioma = "es" } = opciones;

  if (campos.length === 0) {
    throw new ErrorExtractor("campos_vacios");
  }

  if (documento.modo === "citas") {
    return {
      model: modelo,
      max_tokens: 2048,
      messages: [
        {
          role: "user",
          content: [
            {
              type: "document",
              source: {
                type: "base64",
                media_type: "application/pdf",
                data: documento.base64,
              },
              citations: { enabled: true },
              title: documento.nombre,
            },
            {
              type: "text",
              text: construirPromptCitas(campos),
            },
          ],
        },
      ],
    };
  }

  const conConceptos = incluyeConceptos(plantilla, "json");

  return {
    model: modelo,
    max_tokens: 4096,
    messages: [
      {
        role: "user",
        content: [
          {
            type: "image",
            source: {
              type: "base64",
              media_type: documento.tipoMime,
              data: documento.base64,
            },
          },
          {
            type: "text",
            text: construirPromptEstructurado(campos, conConceptos, idioma),
          },
        ],
      },
    ],
    output_config: {
      format: {
        type: "json_schema",
        schema: construirEsquemaJson(campos, conConceptos, idioma),
      },
    },
  };
}

async function leerMensajeErrorApi(respuesta: Response): Promise<string | undefined> {
  try {
    const texto = await respuesta.text();
    if (!texto) {
      return undefined;
    }
    const parsed: unknown = JSON.parse(texto);
    if (parsed && typeof parsed === "object") {
      const raiz = parsed as Record<string, unknown>;
      const err = raiz.error;
      if (err && typeof err === "object") {
        const msg = (err as Record<string, unknown>).message;
        if (typeof msg === "string" && msg.trim()) {
          return msg.trim();
        }
      }
      if (typeof raiz.message === "string" && raiz.message.trim()) {
        return raiz.message.trim();
      }
    }
    return texto.slice(0, 300);
  } catch {
    return undefined;
  }
}

export async function enviarPeticionAnthropic(
  claveApi: string,
  cuerpo: Record<string, unknown>,
  fetchImpl: FuncionFetch = fetch
): Promise<RespuestaApiAnthropic> {
  if (!claveApi.trim()) {
    throw new ErrorExtractor("falta_clave");
  }

  let respuesta: Response;
  try {
    respuesta = await fetchImpl(URL_API_ANTHROPIC, {
      method: "POST",
      headers: construirCabeceras(claveApi),
      body: JSON.stringify(cuerpo),
    });
  } catch (error) {
    throw new ErrorExtractor("error_red", {
      detalle: error instanceof Error ? error.message : String(error),
    });
  }

  if (!respuesta.ok) {
    const detalle = await leerMensajeErrorApi(respuesta);
    if (respuesta.status === 401) {
      throw new ErrorExtractor("clave_invalida", {
        estadoHttp: 401,
        detalle,
      });
    }
    if (respuesta.status === 413) {
      throw new ErrorExtractor("peticion_demasiado_grande", {
        estadoHttp: 413,
        detalle,
      });
    }
    if (respuesta.status === 429) {
      throw new ErrorExtractor("limite_peticiones", {
        estadoHttp: 429,
        detalle,
      });
    }
    if (respuesta.status >= 500) {
      throw new ErrorExtractor("error_servidor", {
        estadoHttp: respuesta.status,
        detalle,
      });
    }
    throw new ErrorExtractor("solicitud_invalida", {
      estadoHttp: respuesta.status,
      detalle,
    });
  }

  let datos: unknown;
  try {
    datos = await respuesta.json();
  } catch (error) {
    throw new ErrorExtractor("json_invalido", {
      detalle: error instanceof Error ? error.message : String(error),
    });
  }

  if (!datos || typeof datos !== "object" || !Array.isArray((datos as RespuestaApiAnthropic).content)) {
    throw new ErrorExtractor("json_invalido", {
      detalle: "Respuesta inesperada de la API",
    });
  }

  return datos as RespuestaApiAnthropic;
}

export interface OpcionesExtraccion extends OpcionesPeticion {
  readonly claveApi: string;
  readonly fetchImpl?: FuncionFetch;
}

export async function extraerDocumento(
  opciones: OpcionesExtraccion
): Promise<ResultadoExtraccion> {
  const cuerpo = construirCuerpoPeticion(opciones);
  const respuesta = await enviarPeticionAnthropic(
    opciones.claveApi,
    cuerpo,
    opciones.fetchImpl
  );

  const usoTokens =
    typeof respuesta.usage?.input_tokens === "number" &&
    typeof respuesta.usage?.output_tokens === "number"
      ? {
          entrada: respuesta.usage.input_tokens,
          salida: respuesta.usage.output_tokens,
        }
      : undefined;

  if (opciones.documento.modo === "citas") {
    const mapa = parsearRespuestaCitas(respuesta, opciones.campos);
    const valoresCrudos: Record<
      string,
      { valor: string | number | null; citas: readonly import("./tipos.js").CitaPagina[] }
    > = {};

    for (const campo of opciones.campos) {
      const encontrado = mapa.get(campo.clave);
      valoresCrudos[campo.clave] = {
        valor: encontrado?.valorOriginal ?? null,
        citas: encontrado?.citas ?? [],
      };
    }

    return validarExtraccion({
      modo: "citas",
      plantilla: opciones.plantilla,
      modelo: opciones.modelo,
      nombreArchivo: opciones.documento.nombre,
      esDemo: false,
      definiciones: opciones.campos,
      valoresCrudos,
      usoTokens,
    });
  }

  const conConceptos = incluyeConceptos(opciones.plantilla, "json");
  const { valores, conceptos } = parsearRespuestaEstructurada(
    respuesta,
    opciones.campos,
    conConceptos
  );

  const valoresCrudos: Record<string, { valor: string | number | null }> = {};
  for (const campo of opciones.campos) {
    valoresCrudos[campo.clave] = { valor: valores[campo.clave] ?? null };
  }

  return validarExtraccion({
    modo: "json",
    plantilla: opciones.plantilla,
    modelo: opciones.modelo,
    nombreArchivo: opciones.documento.nombre,
    esDemo: false,
    definiciones: opciones.campos,
    valoresCrudos,
    conceptos,
    usoTokens,
  });
}
