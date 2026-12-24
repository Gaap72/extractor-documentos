// SPDX-FileCopyrightText: 2026 Genaro Aurelio Antonio Pacheco (Gaap72)
// SPDX-License-Identifier: MIT
// https://github.com/Gaap72/extractor-documentos · gaap72-fp-c2be3ec6cb

import { describe, expect, it } from "vitest";
import {
  construirEsquemaJson,
  parsearRespuestaEstructurada,
} from "../src/estructurado.js";
import {
  CAMPOS_FACTURA,
  CAMPOS_RECIBO,
  parsearCamposPersonalizados,
} from "../src/plantillas.js";
import type { RespuestaApiAnthropic } from "../src/tipos.js";

function validarReglasAnthropicRecursivo(nodo: unknown, ruta = "$"): void {
  if (!nodo || typeof nodo !== "object") {
    return;
  }
  const obj = nodo as Record<string, unknown>;

  // Prohibidos por el subconjunto de JSON Schema de Anthropic
  expect(obj, `${ruta} no debe usar oneOf`).not.toHaveProperty("oneOf");
  expect(obj, `${ruta} no debe usar minimum`).not.toHaveProperty("minimum");
  expect(obj, `${ruta} no debe usar maximum`).not.toHaveProperty("maximum");

  if (obj.type === "object") {
    expect(
      obj.additionalProperties,
      `${ruta} debe tener additionalProperties: false`
    ).toBe(false);

    const props = (obj.properties ?? {}) as Record<string, unknown>;
    const req = (obj.required ?? []) as string[];
    const clavesProps = Object.keys(props).sort();
    expect([...req].sort(), `${ruta} debe listar todas sus propiedades en required`).toEqual(
      clavesProps
    );

    for (const [clave, valor] of Object.entries(props)) {
      validarReglasAnthropicRecursivo(valor, `${ruta}.properties.${clave}`);
    }
  }

  if (obj.type === "array" && obj.items) {
    validarReglasAnthropicRecursivo(obj.items, `${ruta}.items`);
  }

  if (Array.isArray(obj.anyOf)) {
    obj.anyOf.forEach((rama, idx) =>
      validarReglasAnthropicRecursivo(rama, `${ruta}.anyOf[${idx}]`)
    );
  }
}

describe("esquema JSON estructurado para Anthropic", () => {
  it("cumple todas las reglas en recibo con conceptos", () => {
    const esquema = construirEsquemaJson(CAMPOS_RECIBO, true);
    validarReglasAnthropicRecursivo(esquema);
    expect(esquema.required).toContain("conceptos");
    expect(esquema.properties).toHaveProperty("conceptos");
  });

  it("cumple todas las reglas en factura con conceptos", () => {
    const esquema = construirEsquemaJson(CAMPOS_FACTURA, true);
    validarReglasAnthropicRecursivo(esquema);
    expect(esquema.required).toContain("conceptos");
    expect(esquema.required).toContain("rfc_emisor");
  });

  it("cumple todas las reglas en plantilla personalizada sin conceptos", () => {
    const campos = parsearCamposPersonalizados("proveedor, fecha, total");
    const esquema = construirEsquemaJson(campos, false);
    validarReglasAnthropicRecursivo(esquema);
    expect(esquema.required).not.toContain("conceptos");
    expect(esquema.required).toEqual(["proveedor", "fecha", "total"]);
  });
  it("usa descripciones en inglés cuando se solicita el esquema en idioma en", () => {
    const esquemaEn = construirEsquemaJson(CAMPOS_RECIBO, true, "en");
    validarReglasAnthropicRecursivo(esquemaEn);
    const propComercio = esquemaEn.properties.comercio as { description?: string };
    const propConceptos = esquemaEn.properties.conceptos as { description?: string };
    expect(propComercio.description).toBe("Merchant or business name");
    expect(propConceptos.description).toContain("line items");
  });
});

describe("parseo de respuestas JSON estructuradas", () => {
  it("parsea campos y conceptos cuando stop_reason es end_turn", () => {
    const respuesta: RespuestaApiAnthropic = {
      stop_reason: "end_turn",
      content: [
        {
          type: "text",
          text: JSON.stringify({
            comercio: "Cafetería Ejemplo",
            rfc: null,
            fecha: "2026-03-20",
            folio: "0019",
            subtotal: 100,
            impuestos: 16,
            total: 116,
            moneda: "MXN",
            forma_pago: "Efectivo",
            conceptos: [
              { descripcion: "Café", cantidad: 2, importe: 80 },
              { descripcion: "Pan", cantidad: 1, importe: 36 },
            ],
          }),
        },
      ],
    };

    const resultado = parsearRespuestaEstructurada(respuesta, CAMPOS_RECIBO, true);
    expect(resultado.valores.comercio).toBe("Cafetería Ejemplo");
    expect(resultado.valores.rfc).toBeNull();
    expect(resultado.valores.total).toBe(116);
    expect(resultado.conceptos).toHaveLength(2);
    expect(resultado.conceptos[0]).toEqual({
      descripcion: "Café",
      cantidad: 2,
      importe: 80,
    });
  });

  it("no parsea el JSON si stop_reason es max_tokens o refusal", () => {
    const truncada: RespuestaApiAnthropic = {
      stop_reason: "max_tokens",
      content: [{ type: "text", text: '{"comercio": "Ok"}' }],
    };
    expect(() =>
      parsearRespuestaEstructurada(truncada, CAMPOS_RECIBO, false)
    ).toThrowError(expect.objectContaining({ codigo: "limite_tokens" }));

    const rechazada: RespuestaApiAnthropic = {
      stop_reason: "refusal",
      content: [{ type: "text", text: '{"comercio": "Ok"}' }],
    };
    expect(() =>
      parsearRespuestaEstructurada(rechazada, CAMPOS_RECIBO, false)
    ).toThrowError(expect.objectContaining({ codigo: "rechazo_modelo" }));

    const inesperada: RespuestaApiAnthropic = {
      stop_reason: "tool_use",
      content: [{ type: "text", text: '{"comercio": "Ok"}' }],
    };
    expect(() =>
      parsearRespuestaEstructurada(inesperada, CAMPOS_RECIBO, false)
    ).toThrowError(
      expect.objectContaining({ codigo: "stop_inesperado", detalle: "tool_use" })
    );
  });

  it("lanza json_invalido si el contenido no es un objeto JSON válido", () => {
    const malformada: RespuestaApiAnthropic = {
      stop_reason: "end_turn",
      content: [{ type: "text", text: "no es json" }],
    };
    expect(() =>
      parsearRespuestaEstructurada(malformada, CAMPOS_RECIBO, false)
    ).toThrowError(expect.objectContaining({ codigo: "json_invalido" }));
  });
});
