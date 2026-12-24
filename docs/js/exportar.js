// SPDX-FileCopyrightText: 2026 Genaro Aurelio Antonio Pacheco (Gaap72)
// SPDX-License-Identifier: MIT
// https://github.com/Gaap72/extractor-documentos · gaap72-fp-c2be3ec6cb
import { formatearRangoPaginas } from "./citas.js";
const PATRON_INYECCION_FORMULA = /^[=+\-@\t\r]/;
/**
 * Protección contra inyección de fórmulas en hojas de cálculo (Excel, Calc, Sheets):
 * antepone un apóstrofo (') a los textos que empiecen por =, +, -, @ (o tabulador/CR).
 */
export function protegerFormulaCsv(texto) {
    if (PATRON_INYECCION_FORMULA.test(texto)) {
        return `'${texto}`;
    }
    return texto;
}
export function escaparCeldaCsv(valor) {
    if (valor === null || valor === undefined) {
        return "";
    }
    const texto = typeof valor === "string" ? protegerFormulaCsv(valor) : String(valor);
    if (/[",\n\r]/.test(texto)) {
        return `"${texto.replace(/"/g, '""')}"`;
    }
    return texto;
}
export function exportarJson(resultado) {
    const salida = {
        archivo: resultado.nombreArchivo,
        modo: resultado.modo,
        plantilla: resultado.plantilla,
        modelo: resultado.modelo,
        es_demo: resultado.esDemo,
        resumen_aritmetico: resultado.resumenAritmetico,
        advertencias_globales: resultado.advertenciasGlobales,
        campos: resultado.campos.map((campo) => ({
            clave: campo.clave,
            valor_normalizado: campo.valorNormalizado,
            valor_original: campo.valorOriginal,
            estado: campo.estado,
            advertencias: campo.advertencias.map((a) => a.codigo),
            citas: campo.citas.map((c) => ({
                texto_citado: c.textoCitado,
                pagina_inicio: c.paginaInicio,
                pagina_fin_exclusiva: c.paginaFinExclusiva,
            })),
        })),
        ...(resultado.conceptos.length > 0
            ? { conceptos: resultado.conceptos }
            : {}),
    };
    return JSON.stringify(salida, null, 2);
}
export function exportarCsv(resultado, idioma = "es") {
    const encabezado = idioma === "en"
        ? ["field", "normalized_value", "original_value", "status", "pages", "citation"]
        : ["campo", "valor_normalizado", "valor_original", "estado", "paginas", "cita"];
    const filas = [encabezado.map(escaparCeldaCsv).join(",")];
    for (const campo of resultado.campos) {
        const etiqueta = idioma === "en" ? campo.etiquetaEn : campo.etiquetaEs;
        const paginas = campo.citas
            .map((c) => formatearRangoPaginas(c, idioma))
            .join("; ");
        const textoCita = campo.citas.map((c) => c.textoCitado).join(" | ");
        filas.push([
            escaparCeldaCsv(etiqueta),
            escaparCeldaCsv(campo.valorNormalizado),
            escaparCeldaCsv(campo.valorOriginal),
            escaparCeldaCsv(campo.estado),
            escaparCeldaCsv(paginas),
            escaparCeldaCsv(textoCita),
        ].join(","));
    }
    if (resultado.conceptos.length > 0) {
        filas.push("");
        const encabezadoConceptos = idioma === "en"
            ? ["item_description", "quantity", "amount"]
            : ["concepto_descripcion", "cantidad", "importe"];
        filas.push(encabezadoConceptos.map(escaparCeldaCsv).join(","));
        for (const concepto of resultado.conceptos) {
            filas.push([
                escaparCeldaCsv(concepto.descripcion),
                escaparCeldaCsv(concepto.cantidad),
                escaparCeldaCsv(concepto.importe),
            ].join(","));
        }
    }
    return filas.join("\r\n");
}
export function formatearTextoPortapapeles(resultado, idioma = "es") {
    const lineas = [];
    for (const campo of resultado.campos) {
        const etiqueta = idioma === "en" ? campo.etiquetaEn : campo.etiquetaEs;
        const valor = campo.valorNormalizado !== null
            ? String(campo.valorNormalizado)
            : idioma === "en"
                ? "(empty)"
                : "(sin dato)";
        const paginas = campo.citas.length > 0
            ? ` [${campo.citas.map((c) => formatearRangoPaginas(c, idioma)).join(", ")}]`
            : "";
        lineas.push(`${etiqueta}: ${valor}${paginas}`);
    }
    if (resultado.conceptos.length > 0) {
        lineas.push("");
        lineas.push(idioma === "en" ? "Line items:" : "Conceptos:");
        for (const c of resultado.conceptos) {
            const cant = c.cantidad !== null ? `${c.cantidad} × ` : "";
            const imp = c.importe !== null ? ` = ${c.importe.toFixed(2)}` : "";
            lineas.push(`- ${cant}${c.descripcion}${imp}`);
        }
    }
    return lineas.join("\n");
}
