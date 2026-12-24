// SPDX-FileCopyrightText: 2026 Genaro Aurelio Antonio Pacheco (Gaap72)
// SPDX-License-Identifier: MIT
// https://github.com/Gaap72/extractor-documentos · gaap72-fp-c2be3ec6cb

import { describe, expect, it } from "vitest";
import {
  construirPromptCitas,
  formatearRangoPaginas,
  parsearLineasConCitas,
  parsearRespuestaCitas,
} from "../src/citas.js";
import { CAMPOS_FACTURA } from "../src/plantillas.js";
import type { BloqueTextoApi, RespuestaApiAnthropic } from "../src/tipos.js";

describe("parser de modo citas (una línea por campo)", () => {
  it("genera el prompt de extracción con una línea por campo", () => {
    const prompt = construirPromptCitas(CAMPOS_FACTURA.slice(0, 3));
    expect(prompt).toContain("emisor, rfc_emisor, receptor");
    expect(prompt).toContain("campo: valor");
  });

  it("asigna citas repartidas en varios bloques a la misma línea y descarta líneas sin dos puntos", () => {
    const bloques: BloqueTextoApi[] = [
      {
        type: "text",
        text: "Resumen del documento\nemisor: ",
      },
      {
        type: "text",
        text: "ESCUELA KEMPER",
        citations: [
          {
            type: "page_location",
            cited_text: "ESCUELA KEMPER",
            start_page_number: 1,
            end_page_number: 2,
          },
        ],
      },
      {
        type: "text",
        text: " URGATE\n",
        citations: [
          {
            type: "page_location",
            cited_text: "URGATE",
            start_page_number: 1,
            end_page_number: 2,
          },
        ],
      },
      {
        type: "text",
        text: "Línea decorativa sin separador\nfecha: 2026-03-15 14:35:00\n",
        citations: [
          {
            type: "page_location",
            cited_text: "Fecha: 2026-03-15 14:35:00",
            start_page_number: 1,
            end_page_number: 2,
          },
        ],
      },
      {
        type: "text",
        text: "total: $1,250.00",
      },
    ];

    const lineas = parsearLineasConCitas(bloques);
    expect(lineas).toHaveLength(3);

    // La línea 'emisor' cruza 3 bloques y combina ambas citas
    expect(lineas[0]?.claveOriginal).toBe("emisor");
    expect(lineas[0]?.valorOriginal).toBe("ESCUELA KEMPER URGATE");
    expect(lineas[0]?.citas).toHaveLength(2);

    // Parte solo en el primer ':' preservando la hora 14:35:00
    expect(lineas[1]?.claveOriginal).toBe("fecha");
    expect(lineas[1]?.valorOriginal).toBe("2026-03-15 14:35:00");
    expect(lineas[1]?.citas).toHaveLength(1);

    // Línea sin cita devuelve arreglo vacío
    expect(lineas[2]?.claveOriginal).toBe("total");
    expect(lineas[2]?.valorOriginal).toBe("$1,250.00");
    expect(lineas[2]?.citas).toEqual([]);
  });

  it("detecta campos faltantes, valores vacíos y campos sin cita en la respuesta completa", () => {
    const respuesta: RespuestaApiAnthropic = {
      stop_reason: "end_turn",
      content: [
        {
          type: "text",
          text: [
            "emisor: Servicios Ejemplo S.A.",
            "rfc_emisor: EKU9003173C9",
            "retenciones: ",
            "moneda: N/A",
          ].join("\n"),
          citations: [
            {
              type: "page_location",
              cited_text: "Servicios Ejemplo S.A. EKU9003173C9",
              start_page_number: 1,
              end_page_number: 2,
            },
          ],
        },
        {
          type: "text",
          text: "\ntotal: 500.00",
        },
      ],
    };

    const mapa = parsearRespuestaCitas(respuesta, CAMPOS_FACTURA);
    expect(mapa.get("emisor")?.valorOriginal).toBe("Servicios Ejemplo S.A.");
    expect(mapa.get("emisor")?.citas).toHaveLength(1);

    // retenciones y moneda vacíos/N/A → null
    expect(mapa.get("retenciones")?.valorOriginal).toBeNull();
    expect(mapa.get("moneda")?.valorOriginal).toBeNull();

    // total presente pero sin cita
    expect(mapa.get("total")?.valorOriginal).toBe("500.00");
    expect(mapa.get("total")?.citas).toHaveLength(0);

    // campo omitido por el modelo sigue presente con null
    expect(mapa.get("folio_uuid")?.valorOriginal).toBeNull();
  });

  it("formatea páginas correctamente considerando end_page_number exclusivo", () => {
    expect(
      formatearRangoPaginas(
        {
          tipo: "page_location",
          textoCitado: "abc",
          paginaInicio: 1,
          paginaFinExclusiva: 2,
        },
        "es"
      )
    ).toBe("pág. 1");

    expect(
      formatearRangoPaginas(
        {
          tipo: "page_location",
          textoCitado: "abc",
          paginaInicio: 2,
          paginaFinExclusiva: 4,
        },
        "es"
      )
    ).toBe("págs. 2–3");

    expect(
      formatearRangoPaginas(
        {
          tipo: "page_location",
          textoCitado: "abc",
          paginaInicio: 1,
          paginaFinExclusiva: 3,
        },
        "en"
      )
    ).toBe("pp. 1–2");
  });
});
