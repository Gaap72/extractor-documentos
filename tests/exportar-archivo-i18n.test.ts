// SPDX-FileCopyrightText: 2026 Genaro Aurelio Antonio Pacheco (Gaap72)
// SPDX-License-Identifier: MIT
// https://github.com/Gaap72/extractor-documentos · gaap72-fp-c2be3ec6cb

import { describe, expect, it } from "vitest";
import {
  bytesABase64,
  validarArchivoBasico,
  validarDimensionesImagen,
} from "../src/archivo.js";
import { EJEMPLOS_DEMO } from "../src/demos.js";
import {
  escaparCeldaCsv,
  exportarCsv,
  exportarJson,
  protegerFormulaCsv,
} from "../src/exportar.js";
import { obtenerDiccionario, traducirError } from "../src/i18n.js";
import {
  ErrorExtractor,
  MAX_BYTES_IMAGEN,
  MAX_BYTES_PDF,
  MAX_PX_IMAGEN,
  type CodigoError,
} from "../src/tipos.js";

describe("validación de archivos y conversión base64", () => {
  it("detecta el modo automático correcto para PDF e imágenes", () => {
    expect(
      validarArchivoBasico({
        name: "doc.pdf",
        type: "application/pdf",
        size: 500,
      })
    ).toEqual({ tipoMime: "application/pdf", modo: "citas" });

    expect(
      validarArchivoBasico({
        name: "foto.webp",
        type: "",
        size: 500,
      })
    ).toEqual({ tipoMime: "image/webp", modo: "json" });
  });

  it("rechaza tipos no admitidos, archivos demasiado grandes y dimensiones > 8000 px", () => {
    expect(() =>
      validarArchivoBasico({
        name: "archivo.docx",
        type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        size: 100,
      })
    ).toThrowError(expect.objectContaining({ codigo: "tipo_no_admitido" }));

    expect(() =>
      validarArchivoBasico({
        name: "grande.jpg",
        type: "image/jpeg",
        size: MAX_BYTES_IMAGEN + 1,
      })
    ).toThrowError(
      expect.objectContaining({
        codigo: "archivo_demasiado_grande",
        limiteTexto: "10 MB",
      })
    );

    expect(() =>
      validarArchivoBasico({
        name: "enorme.pdf",
        type: "application/pdf",
        size: MAX_BYTES_PDF + 1,
      })
    ).toThrowError(
      expect.objectContaining({
        codigo: "archivo_demasiado_grande",
        limiteTexto: "23 MB",
      })
    );

    expect(() => validarDimensionesImagen(MAX_PX_IMAGEN + 1, 1000)).toThrowError(
      expect.objectContaining({ codigo: "imagen_dimensiones_excedidas" })
    );
  });

  it("codifica bytes a base64 correctamente", () => {
    const bytes = new TextEncoder().encode("Hola extractor");
    expect(bytesABase64(bytes)).toBe("SG9sYSBleHRyYWN0b3I=");
  });
});

describe("exportación CSV con protección contra inyección de fórmulas y JSON", () => {
  it("antepone apóstrofo a textos que empiezan por =, +, -, @", () => {
    expect(protegerFormulaCsv("=SUM(A1:A10)")).toBe("'=SUM(A1:A10)");
    expect(protegerFormulaCsv("+cmd|' /C calc'!A0")).toBe("'+cmd|' /C calc'!A0");
    expect(protegerFormulaCsv("-2+3")).toBe("'-2+3");
    expect(protegerFormulaCsv("@SUM(1,2)")).toBe("'@SUM(1,2)");
    expect(protegerFormulaCsv("Texto normal")).toBe("Texto normal");
  });

  it("escapa comas, comillas dobles y saltos de línea según RFC 4180", () => {
    expect(escaparCeldaCsv('Comercio "A", S.A.')).toBe('"Comercio ""A"", S.A."');
    expect(escaparCeldaCsv("Línea 1\nLínea 2")).toBe('"Línea 1\nLínea 2"');
    expect(escaparCeldaCsv("=1+1,2")).toBe("\"'=1+1,2\"");
  });

  it("exporta CSV y JSON válidos incluyendo conceptos y protegiendo fórmulas", () => {
    const demoTicket = EJEMPLOS_DEMO.find((d) => d.id === "ticket-cafeteria");
    expect(demoTicket).toBeDefined();
    if (!demoTicket) {
      return;
    }

    const csv = exportarCsv(demoTicket.resultado, "es");
    expect(csv).toContain("campo,valor_normalizado,valor_original,estado,paginas,cita");
    expect(csv).toContain("Cafetería Ejemplo");
    expect(csv).toContain("concepto_descripcion,cantidad,importe");
    expect(csv).toContain("Café americano grande");

    const json = JSON.parse(exportarJson(demoTicket.resultado)) as {
      es_demo: boolean;
      conceptos: unknown[];
    };
    expect(json.es_demo).toBe(true);
    expect(json.conceptos).toHaveLength(3);
  });

  it("protege fórmulas maliciosas al exportar un resultado completo a CSV", () => {
    const demoBase = EJEMPLOS_DEMO[0];
    expect(demoBase).toBeDefined();
    if (!demoBase) {
      return;
    }
    const resultadoConFormulas = {
      ...demoBase.resultado,
      campos: [
        {
          ...demoBase.resultado.campos[0]!,
          valorNormalizado: "=HYPERLINK(\"http://malicioso\")",
          valorOriginal: "@cmd",
        },
      ],
    };
    const csv = exportarCsv(resultadoConFormulas, "es");
    expect(csv).toContain("\"'=HYPERLINK(\"\"http://malicioso\"\")\"");
    expect(csv).toContain("'@cmd");
  });
});

describe("traducciones i18n y ejemplos de demostración", () => {
  it("traduce sin textos vacíos ni marcadores sin interpolar y conserva el código HTTP real", () => {
    for (const idioma of ["es", "en"] as const) {
      const dic = obtenerDiccionario(idioma);
      for (const valor of Object.values(dic)) {
        if (typeof valor === "string") {
          expect(valor.trim().length).toBeGreaterThan(0);
        } else {
          for (const subvalor of Object.values(valor as Record<string, string>)) {
            expect(subvalor.trim().length).toBeGreaterThan(0);
          }
        }
      }
    }

    const codigos: CodigoError[] = [
      "clave_invalida",
      "limite_peticiones",
      "peticion_demasiado_grande",
      "error_servidor",
      "solicitud_invalida",
      "error_red",
      "rechazo_modelo",
      "limite_tokens",
      "stop_inesperado",
      "archivo_demasiado_grande",
      "imagen_dimensiones_excedidas",
      "tipo_no_admitido",
      "json_invalido",
      "campos_vacios",
      "falta_clave",
      "error_lectura_archivo",
    ];
    for (const codigo of codigos) {
      const err = new ErrorExtractor(codigo, {
        estadoHttp: 403,
        detalle: "detalle-test",
        limiteTexto: "23 MB",
      });
      const textoEs = traducirError(err, "es");
      const textoEn = traducirError(err, "en");
      expect(textoEs).not.toMatch(/\{\w+\}/);
      expect(textoEn).not.toMatch(/\{\w+\}/);
    }

    const err403 = new ErrorExtractor("solicitud_invalida", {
      estadoHttp: 403,
      detalle: "forbidden",
    });
    expect(traducirError(err403, "es")).toContain("403");
    expect(traducirError(err403, "en")).toContain("403");

    const err413 = new ErrorExtractor("peticion_demasiado_grande", {
      estadoHttp: 413,
    });
    expect(traducirError(err413, "es")).toContain("413");
    expect(traducirError(err413, "en")).toContain("413");
  });

  it("todos los demos están marcados como esDemo, normalizan fechas crudas y sus citas existen en el documento", () => {
    expect(EJEMPLOS_DEMO).toHaveLength(3);
    for (const demo of EJEMPLOS_DEMO) {
      expect(demo.resultado.esDemo).toBe(true);
      const textoDocumento = demo.paginasHtml
        .map((p) =>
          [
            p.titulo,
            p.subtitulo,
            ...p.lineas.map((l) => `${l.etiqueta}: ${l.valor}`),
            p.pie ?? "",
          ].join("\n")
        )
        .join("\n");

      for (const campo of demo.resultado.campos) {
        for (const cita of campo.citas) {
          expect(textoDocumento).toContain(cita.textoCitado);
        }
      }
    }

    const factura = EJEMPLOS_DEMO.find((d) => d.id === "factura-servicios");
    expect(factura?.resultado.resumenAritmetico.coincide).toBe(true);
    const fechaFactura = factura?.resultado.campos.find((c) => c.clave === "fecha");
    expect(fechaFactura?.valorOriginal).toBe("02 de abril de 2026");
    expect(fechaFactura?.valorNormalizado).toBe("2026-04-02");

    const descuadre = EJEMPLOS_DEMO.find((d) => d.id === "recibo-validacion");
    expect(descuadre?.resultado.advertenciasGlobales).toContain("descuadre_total");
    expect(descuadre?.resultado.advertenciasGlobales).toContain("campos_sin_cita");
  });
});
