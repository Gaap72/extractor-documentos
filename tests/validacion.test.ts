// SPDX-FileCopyrightText: 2026 Genaro Aurelio Antonio Pacheco (Gaap72)
// SPDX-License-Identifier: MIT
// https://github.com/Gaap72/extractor-documentos · gaap72-fp-c2be3ec6cb

import { describe, expect, it } from "vitest";
import { CAMPOS_FACTURA } from "../src/plantillas.js";
import {
  esRfcValido,
  normalizarFecha,
  normalizarImporte,
  validarExtraccion,
} from "../src/validacion.js";

describe("normalización de importes, fechas y RFC", () => {
  it("normaliza distintos formatos monetarios a número", () => {
    expect(normalizarImporte("$1,234.50 MXN")).toBe(1234.5);
    expect(normalizarImporte("$1,250.00 M.N.")).toBe(1250);
    expect(normalizarImporte("$1,250.00 M.N")).toBe(1250);
    expect(normalizarImporte("$1,250.00 MN")).toBe(1250);
    expect(normalizarImporte("500.00 PESOS")).toBe(500);
    expect(normalizarImporte("1.234,56 EUR")).toBe(1234.56);
    expect(normalizarImporte("123,45")).toBe(123.45);
    expect(normalizarImporte("USD 89.90")).toBe(89.9);
    expect(normalizarImporte("(250.00)")).toBe(-250);
    expect(normalizarImporte(0)).toBe(0);
    expect(normalizarImporte("no-numero")).toBeNull();
    expect(normalizarImporte(null)).toBeNull();
  });

  it("normaliza fechas comunes a formato ISO AAAA-MM-DD", () => {
    expect(normalizarFecha("2026-03-15")).toBe("2026-03-15");
    expect(normalizarFecha("2026-03-15T14:22:00-06:00")).toBe("2026-03-15");
    expect(normalizarFecha("18/03/2026")).toBe("2026-03-18");
    expect(normalizarFecha("02 de abril de 2026")).toBe("2026-04-02");
    expect(normalizarFecha("March 9, 2026")).toBe("2026-03-09");
    expect(normalizarFecha("29/02/2024")).toBe("2024-02-29");
    // Fechas imposibles
    expect(normalizarFecha("30/02/2026")).toBeNull();
    expect(normalizarFecha("sin fecha")).toBeNull();
  });

  it("valida formato de RFC mexicano (persona moral, física y genéricos SAT)", () => {
    expect(esRfcValido("EKU9003173C9")).toBe(true);
    expect(esRfcValido("URE180429TM6")).toBe(true);
    expect(esRfcValido("XAXX010101000")).toBe(true);
    expect(esRfcValido("XEXX-010101-000")).toBe(true);
    expect(esRfcValido("ABC123")).toBe(false);
    expect(esRfcValido("EKU9013453C9")).toBe(false); // mes 13 / día 45
  });
});

describe("validación integral y cuadre aritmético", () => {
  it("acepta una diferencia dentro de la tolerancia de 0.01", () => {
    const res = validarExtraccion({
      modo: "json",
      plantilla: "factura",
      modelo: "claude-haiku-5-5",
      nombreArchivo: "ok.png",
      esDemo: false,
      definiciones: CAMPOS_FACTURA,
      valoresCrudos: {
        emisor: { valor: "Proveedor Demo" },
        rfc_emisor: { valor: "EKU9003173C9" },
        receptor: { valor: "Cliente Demo" },
        rfc_receptor: { valor: "XAXX010101000" },
        fecha: { valor: "15/03/2026" },
        folio_uuid: { valor: "F-100" },
        subtotal: { valor: "100.00" },
        iva: { valor: "16.00" },
        retenciones: { valor: "10.00" },
        total: { valor: "106.01" }, // diferencia exacta 0.01
        moneda: { valor: "MXN" },
      },
    });

    expect(res.resumenAritmetico.aplicable).toBe(true);
    expect(res.resumenAritmetico.coincide).toBe(true);
    expect(res.advertenciasGlobales).not.toContain("descuadre_total");
  });

  it("marca descuadre_total si subtotal + iva - retenciones difiere más de 0.01", () => {
    const res = validarExtraccion({
      modo: "json",
      plantilla: "factura",
      modelo: "claude-haiku-5-5",
      nombreArchivo: "descuadre.png",
      esDemo: false,
      definiciones: CAMPOS_FACTURA,
      valoresCrudos: {
        rfc_emisor: { valor: "INVALIDO" },
        subtotal: { valor: 1000 },
        iva: { valor: 160 },
        retenciones: { valor: 100 },
        total: { valor: 1080 }, // esperado 1060, dif 20
      },
    });

    expect(res.resumenAritmetico.coincide).toBe(false);
    expect(res.resumenAritmetico.totalEsperado).toBe(1060);
    expect(res.resumenAritmetico.diferencia).toBe(20);
    expect(res.advertenciasGlobales).toContain("descuadre_total");

    const campoTotal = res.campos.find((c) => c.clave === "total");
    expect(campoTotal?.estado).toBe("advertencia");
    expect(campoTotal?.advertencias.map((a) => a.codigo)).toContain(
      "descuadre_total"
    );

    const campoRfc = res.campos.find((c) => c.clave === "rfc_emisor");
    expect(campoRfc?.advertencias.map((a) => a.codigo)).toContain("rfc_invalido");
  });

  it("detecta PDF escaneado sin citas y campos sin cita", () => {
    const resSinCitas = validarExtraccion({
      modo: "citas",
      plantilla: "factura",
      modelo: "claude-haiku-5-5",
      nombreArchivo: "escaneado.pdf",
      esDemo: false,
      definiciones: CAMPOS_FACTURA.slice(0, 2),
      valoresCrudos: {
        emisor: { valor: "Empresa A", citas: [] },
        rfc_emisor: { valor: "EKU9003173C9", citas: [] },
      },
    });

    expect(resSinCitas.advertenciasGlobales).toContain("pdf_sin_citas");
    expect(resSinCitas.campos[0]?.estado).toBe("sin_cita");
  });
});
