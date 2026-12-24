// SPDX-FileCopyrightText: 2026 Genaro Aurelio Antonio Pacheco (Gaap72)
// SPDX-License-Identifier: MIT
// https://github.com/Gaap72/extractor-documentos · gaap72-fp-c2be3ec6cb

import { describe, expect, it, vi } from "vitest";
import {
  construirCabeceras,
  construirCuerpoPeticion,
  enviarPeticionAnthropic,
  extraerDocumento,
  type FuncionFetch,
} from "../src/peticion.js";
import { CAMPOS_FACTURA, CAMPOS_RECIBO } from "../src/plantillas.js";
import {
  ErrorExtractor,
  URL_API_ANTHROPIC,
  VERSION_API_ANTHROPIC,
  type DocumentoPreparado,
} from "../src/tipos.js";

const DOC_PDF: DocumentoPreparado = {
  nombre: "factura.pdf",
  tipoMime: "application/pdf",
  tamanoBytes: 1024,
  base64: "JVBERi0xLjQ=",
  modo: "citas",
};

const DOC_IMAGEN: DocumentoPreparado = {
  nombre: "ticket.jpg",
  tipoMime: "image/jpeg",
  tamanoBytes: 2048,
  base64: "/9j/4AAQSkZJRg==",
  modo: "json",
};

function crearRespuestaMock(
  status: number,
  cuerpo: unknown
): Response {
  const texto = typeof cuerpo === "string" ? cuerpo : JSON.stringify(cuerpo);
  return new Response(texto, {
    status,
    headers: { "content-type": "application/json" },
  });
}

describe("construcción de cabeceras y peticiones a Anthropic", () => {
  it("incluye las cabeceras verificadas exactas para navegador", () => {
    const cabeceras = construirCabeceras("  sk-ant-prueba  ");
    expect(cabeceras).toEqual({
      "x-api-key": "sk-ant-prueba",
      "anthropic-version": VERSION_API_ANTHROPIC,
      "content-type": "application/json",
      "anthropic-dangerous-direct-browser-access": "true",
    });
    expect(cabeceras["anthropic-version"]).toBe("2026-10-21");
  });

  it("construye petición PDF en modo citas sin output_config ni parámetros prohibidos", () => {
    const cuerpo = construirCuerpoPeticion({
      documento: DOC_PDF,
      campos: CAMPOS_FACTURA,
      plantilla: "factura",
      modelo: "claude-haiku-5-5",
    });

    expect(cuerpo.model).toBe("claude-haiku-5-5");
    expect(cuerpo).not.toHaveProperty("temperature");
    expect(cuerpo).not.toHaveProperty("top_p");
    expect(cuerpo).not.toHaveProperty("top_k");
    expect(cuerpo).not.toHaveProperty("output_config");

    const mensajes = cuerpo.messages as Array<{
      role: string;
      content: Array<Record<string, unknown>>;
    }>;
    expect(mensajes).toHaveLength(1);
    const contenido = mensajes[0]?.content ?? [];
    expect(contenido).toHaveLength(2);
    // Documento antes del texto
    expect(contenido[0]).toEqual({
      type: "document",
      source: {
        type: "base64",
        media_type: "application/pdf",
        data: DOC_PDF.base64,
      },
      citations: { enabled: true },
      title: "factura.pdf",
    });
    expect(contenido[1]?.type).toBe("text");
  });

  it("construye petición de imagen en modo JSON estructurado antes del texto y sin citations", () => {
    const cuerpo = construirCuerpoPeticion({
      documento: DOC_IMAGEN,
      campos: CAMPOS_RECIBO,
      plantilla: "recibo",
      modelo: "claude-sonnet-5-6",
    });

    expect(cuerpo.model).toBe("claude-sonnet-5-6");
    expect(cuerpo).not.toHaveProperty("temperature");
    expect(cuerpo).not.toHaveProperty("top_p");
    expect(cuerpo).not.toHaveProperty("top_k");

    const mensajes = cuerpo.messages as Array<{
      role: string;
      content: Array<Record<string, unknown>>;
    }>;
    const contenido = mensajes[0]?.content ?? [];
    expect(contenido).toHaveLength(2);
    // Imagen antes del texto y sin campo citations
    expect(contenido[0]).toEqual({
      type: "image",
      source: {
        type: "base64",
        media_type: "image/jpeg",
        data: DOC_IMAGEN.base64,
      },
    });
    expect(contenido[0]).not.toHaveProperty("citations");
    expect(contenido[1]?.type).toBe("text");

    const outputConfig = cuerpo.output_config as {
      format: { type: string; schema: Record<string, unknown> };
    };
    expect(outputConfig.format.type).toBe("json_schema");
    expect(outputConfig.format.schema).toBeDefined();
  });

  it("rechaza construir petición si no hay campos", () => {
    expect(() =>
      construirCuerpoPeticion({
        documento: DOC_PDF,
        campos: [],
        plantilla: "personalizada",
        modelo: "claude-haiku-5-5",
      })
    ).toThrowError(ErrorExtractor);
  });
});

describe("manejo de errores HTTP, red y stop_reason", () => {
  it("lanza falta_clave si la clave está vacía", async () => {
    const fetchMock = vi.fn() as unknown as FuncionFetch;
    await expect(
      enviarPeticionAnthropic("   ", {}, fetchMock)
    ).rejects.toMatchObject({ codigo: "falta_clave" });
  });

  it("traduce HTTP 401 a clave_invalida", async () => {
    const fetchMock: FuncionFetch = vi.fn(async () =>
      crearRespuestaMock(401, {
        type: "error",
        error: { type: "authentication_error", message: "invalid x-api-key" },
      })
    );
    await expect(
      enviarPeticionAnthropic("sk-ant-mala", {}, fetchMock)
    ).rejects.toMatchObject({ codigo: "clave_invalida", estadoHttp: 401 });
  });

  it("traduce HTTP 413 a peticion_demasiado_grande", async () => {
    const fetchMock: FuncionFetch = vi.fn(async () =>
      crearRespuestaMock(413, {
        error: { message: "request_too_large" },
      })
    );
    await expect(
      enviarPeticionAnthropic("sk-ant-ok", {}, fetchMock)
    ).rejects.toMatchObject({
      codigo: "peticion_demasiado_grande",
      estadoHttp: 413,
    });
  });

  it("traduce HTTP 429 a limite_peticiones", async () => {
    const fetchMock: FuncionFetch = vi.fn(async () =>
      crearRespuestaMock(429, {
        error: { message: "rate limit exceeded" },
      })
    );
    await expect(
      enviarPeticionAnthropic("sk-ant-ok", {}, fetchMock)
    ).rejects.toMatchObject({ codigo: "limite_peticiones", estadoHttp: 429 });
  });

  it("traduce HTTP 5xx a error_servidor", async () => {
    const fetchMock: FuncionFetch = vi.fn(async () =>
      crearRespuestaMock(503, { error: { message: "overloaded" } })
    );
    await expect(
      enviarPeticionAnthropic("sk-ant-ok", {}, fetchMock)
    ).rejects.toMatchObject({ codigo: "error_servidor", estadoHttp: 503 });
  });

  it("traduce HTTP 400 y otros 4xx a solicitud_invalida conservando código y mensaje", async () => {
    const fetch400: FuncionFetch = vi.fn(async () =>
      crearRespuestaMock(400, {
        error: { message: "PDF is password-protected" },
      })
    );
    await expect(
      enviarPeticionAnthropic("sk-ant-ok", {}, fetch400)
    ).rejects.toMatchObject({
      codigo: "solicitud_invalida",
      estadoHttp: 400,
      detalle: "PDF is password-protected",
    });

    const fetch403: FuncionFetch = vi.fn(async () =>
      crearRespuestaMock(403, {
        error: { message: "forbidden" },
      })
    );
    await expect(
      enviarPeticionAnthropic("sk-ant-ok", {}, fetch403)
    ).rejects.toMatchObject({
      codigo: "solicitud_invalida",
      estadoHttp: 403,
      detalle: "forbidden",
    });
  });

  it("lanza json_invalido si enviarPeticionAnthropic recibe JSON malformado o sin content", async () => {
    const fetchNoJson: FuncionFetch = vi.fn(async () =>
      crearRespuestaMock(200, "<html>no es json</html>")
    );
    await expect(
      enviarPeticionAnthropic("sk-ant-ok", {}, fetchNoJson)
    ).rejects.toMatchObject({ codigo: "json_invalido" });

    const fetchSinContent: FuncionFetch = vi.fn(async () =>
      crearRespuestaMock(200, { id: "msg_1", stop_reason: "end_turn" })
    );
    await expect(
      enviarPeticionAnthropic("sk-ant-ok", {}, fetchSinContent)
    ).rejects.toMatchObject({ codigo: "json_invalido" });
  });

  it("traduce fallo de red a error_red", async () => {
    const fetchMock: FuncionFetch = vi.fn(async () => {
      throw new TypeError("Failed to fetch");
    });
    await expect(
      enviarPeticionAnthropic("sk-ant-ok", {}, fetchMock)
    ).rejects.toMatchObject({ codigo: "error_red" });
  });

  it("rechaza stop_reason refusal y max_tokens en extraerDocumento", async () => {
    const fetchRefusal: FuncionFetch = vi.fn(async () =>
      crearRespuestaMock(200, {
        content: [{ type: "text", text: "No puedo ayudar" }],
        stop_reason: "refusal",
      })
    );
    await expect(
      extraerDocumento({
        claveApi: "sk-ant-ok",
        documento: DOC_IMAGEN,
        campos: CAMPOS_RECIBO,
        plantilla: "recibo",
        modelo: "claude-haiku-5-5",
        fetchImpl: fetchRefusal,
      })
    ).rejects.toMatchObject({ codigo: "rechazo_modelo" });

    const fetchMaxTokens: FuncionFetch = vi.fn(async () =>
      crearRespuestaMock(200, {
        content: [{ type: "text", text: '{"comercio": "Cafe' }],
        stop_reason: "max_tokens",
      })
    );
    await expect(
      extraerDocumento({
        claveApi: "sk-ant-ok",
        documento: DOC_IMAGEN,
        campos: CAMPOS_RECIBO,
        plantilla: "recibo",
        modelo: "claude-haiku-5-5",
        fetchImpl: fetchMaxTokens,
      })
    ).rejects.toMatchObject({ codigo: "limite_tokens" });

    const fetchStopInesperado: FuncionFetch = vi.fn(async () =>
      crearRespuestaMock(200, {
        content: [{ type: "text", text: "emisor: Ejemplo" }],
        stop_reason: "pause_turn",
      })
    );
    await expect(
      extraerDocumento({
        claveApi: "sk-ant-ok",
        documento: DOC_PDF,
        campos: CAMPOS_FACTURA,
        plantilla: "factura",
        modelo: "claude-haiku-5-5",
        fetchImpl: fetchStopInesperado,
      })
    ).rejects.toMatchObject({
      codigo: "stop_inesperado",
      detalle: "pause_turn",
    });
  });

  it("ejecuta el flujo completo para PDF con citas y verifica método, cabeceras y endpoint", async () => {
    const fetchMock = vi.fn(
      async (url: string | URL | Request, init?: RequestInit) => {
        expect(url).toBe(URL_API_ANTHROPIC);
        expect(init?.method).toBe("POST");
        expect(init?.headers).toEqual(construirCabeceras("sk-ant-test"));
        return crearRespuestaMock(200, {
          stop_reason: "end_turn",
          usage: { input_tokens: 450, output_tokens: 95 },
          content: [
            {
              type: "text",
              text: "emisor: ESCUELA KEMPER URGATE\nrfc_emisor: EKU9003173C9\n",
              citations: [
                {
                  type: "page_location",
                  cited_text: "ESCUELA KEMPER URGATE RFC EKU9003173C9",
                  start_page_number: 1,
                  end_page_number: 2,
                },
              ],
            },
            {
              type: "text",
              text: "subtotal: $100.00\niva: $16.00\ntotal: $116.00\nmoneda: MXN",
              citations: [
                {
                  type: "page_location",
                  cited_text: "Subtotal 100 IVA 16 Total 116 MXN",
                  start_page_number: 1,
                  end_page_number: 2,
                },
              ],
            },
          ],
        });
      }
    );

    const resultado = await extraerDocumento({
      claveApi: "sk-ant-test",
      documento: DOC_PDF,
      campos: CAMPOS_FACTURA,
      plantilla: "factura",
      modelo: "claude-haiku-5-5",
      fetchImpl: fetchMock as unknown as FuncionFetch,
    });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(resultado.modo).toBe("citas");
    expect(resultado.esDemo).toBe(false);
    expect(resultado.usoTokens).toEqual({ entrada: 450, salida: 95 });
    expect(resultado.resumenAritmetico.coincide).toBe(true);
    const campoRfc = resultado.campos.find((c) => c.clave === "rfc_emisor");
    expect(campoRfc?.valorNormalizado).toBe("EKU9003173C9");
    expect(campoRfc?.estado).toBe("valido");
    expect(campoRfc?.citas).toHaveLength(1);
  });

  it("ejecuta el flujo completo para imagen en modo JSON estructurado con conceptos", async () => {
    const fetchMock = vi.fn(async (url: string | URL | Request, init?: RequestInit) => {
      expect(url).toBe(URL_API_ANTHROPIC);
      expect(init?.method).toBe("POST");
      expect(init?.headers).toEqual(construirCabeceras("sk-ant-test"));
      const body = JSON.parse(String(init?.body)) as Record<string, unknown>;
      expect(body).toHaveProperty("output_config");
      expect(body).not.toHaveProperty("temperature");
      return crearRespuestaMock(200, {
        stop_reason: "end_turn",
        usage: { input_tokens: 310, output_tokens: 120 },
        content: [
          {
            type: "text",
            text: JSON.stringify({
              comercio: "Panadería Ejemplo",
              rfc: "XAXX010101000",
              fecha: "2026-04-10",
              folio: "T-55",
              subtotal: 100,
              impuestos: 16,
              total: 116,
              moneda: "MXN",
              forma_pago: "Efectivo",
              conceptos: [
                { descripcion: "Bolillo", cantidad: 4, importe: 40 },
                { descripcion: "Café", cantidad: 2, importe: 76 },
              ],
            }),
          },
        ],
      });
    });

    const resultado = await extraerDocumento({
      claveApi: "sk-ant-test",
      documento: DOC_IMAGEN,
      campos: CAMPOS_RECIBO,
      plantilla: "recibo",
      modelo: "claude-haiku-5-5",
      fetchImpl: fetchMock as unknown as FuncionFetch,
    });

    expect(resultado.modo).toBe("json");
    expect(resultado.conceptos).toHaveLength(2);
    expect(resultado.resumenAritmetico.coincide).toBe(true);
    expect(resultado.campos.every((c) => c.citas.length === 0)).toBe(true);
    expect(resultado.advertenciasGlobales).toEqual([]);
  });
});
