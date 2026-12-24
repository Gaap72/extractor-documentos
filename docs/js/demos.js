// SPDX-FileCopyrightText: 2026 Genaro Aurelio Antonio Pacheco (Gaap72)
// SPDX-License-Identifier: MIT
// https://github.com/Gaap72/extractor-documentos · gaap72-fp-c2be3ec6cb
import { CAMPOS_FACTURA, CAMPOS_RECIBO } from "./plantillas.js";
import { validarExtraccion } from "./validacion.js";
const RESULTADO_CAFETERIA = validarExtraccion({
    modo: "json",
    plantilla: "recibo",
    modelo: "claude-haiku-5-5",
    nombreArchivo: "ticket-cafeteria-ejemplo.jpg",
    esDemo: true,
    definiciones: CAMPOS_RECIBO,
    valoresCrudos: {
        comercio: { valor: "Cafetería Ejemplo" },
        rfc: { valor: "XAXX010101000" },
        fecha: { valor: "18/03/2026" },
        folio: { valor: "TKT-004821" },
        subtotal: { valor: 185.34 },
        impuestos: { valor: 29.66 },
        total: { valor: 215.0 },
        moneda: { valor: "MXN" },
        forma_pago: { valor: "Tarjeta de débito" },
    },
    conceptos: [
        { descripcion: "Café americano grande", cantidad: 2, importe: 96.0 },
        { descripcion: "Pan dulce artesanal", cantidad: 2, importe: 64.0 },
        { descripcion: "Jugo de naranja natural", cantidad: 1, importe: 55.0 },
    ],
});
const RESULTADO_FACTURA_SAT = validarExtraccion({
    modo: "citas",
    plantilla: "factura",
    modelo: "claude-haiku-5-5",
    nombreArchivo: "factura-servicios-ejemplo.pdf",
    esDemo: true,
    definiciones: CAMPOS_FACTURA,
    valoresCrudos: {
        emisor: {
            valor: "ESCUELA KEMPER URGATE",
            citas: [
                {
                    tipo: "page_location",
                    textoCitado: "Emisor: ESCUELA KEMPER URGATE",
                    paginaInicio: 1,
                    paginaFinExclusiva: 2,
                },
            ],
        },
        rfc_emisor: {
            valor: "EKU9003173C9",
            citas: [
                {
                    tipo: "page_location",
                    textoCitado: "RFC Emisor: EKU9003173C9",
                    paginaInicio: 1,
                    paginaFinExclusiva: 2,
                },
            ],
        },
        receptor: {
            valor: "UNIVERSIDAD ROBOTICA ESPAÑOLA",
            citas: [
                {
                    tipo: "page_location",
                    textoCitado: "Receptor: UNIVERSIDAD ROBOTICA ESPAÑOLA",
                    paginaInicio: 1,
                    paginaFinExclusiva: 2,
                },
            ],
        },
        rfc_receptor: {
            valor: "URE180429TM6",
            citas: [
                {
                    tipo: "page_location",
                    textoCitado: "RFC Receptor: URE180429TM6",
                    paginaInicio: 1,
                    paginaFinExclusiva: 2,
                },
            ],
        },
        fecha: {
            valor: "02 de abril de 2026",
            citas: [
                {
                    tipo: "page_location",
                    textoCitado: "Fecha de emisión: 02 de abril de 2026",
                    paginaInicio: 1,
                    paginaFinExclusiva: 2,
                },
            ],
        },
        folio_uuid: {
            valor: "A1B2C3D4-E5F6-4789-A012-3456789ABCDE",
            citas: [
                {
                    tipo: "page_location",
                    textoCitado: "Folio Fiscal (UUID): A1B2C3D4-E5F6-4789-A012-3456789ABCDE",
                    paginaInicio: 1,
                    paginaFinExclusiva: 2,
                },
            ],
        },
        subtotal: {
            valor: "$12,500.00",
            citas: [
                {
                    tipo: "page_location",
                    textoCitado: "Subtotal: $12,500.00 MXN",
                    paginaInicio: 1,
                    paginaFinExclusiva: 2,
                },
            ],
        },
        iva: {
            valor: "$2,000.00",
            citas: [
                {
                    tipo: "page_location",
                    textoCitado: "IVA trasladado (16%): $2,000.00 MXN",
                    paginaInicio: 1,
                    paginaFinExclusiva: 2,
                },
            ],
        },
        retenciones: {
            valor: "$1,250.00",
            citas: [
                {
                    tipo: "page_location",
                    textoCitado: "Retenciones ISR (10%): $1,250.00 MXN",
                    paginaInicio: 1,
                    paginaFinExclusiva: 2,
                },
            ],
        },
        total: {
            valor: "$13,250.00",
            citas: [
                {
                    tipo: "page_location",
                    textoCitado: "Total a pagar: $13,250.00 MXN",
                    paginaInicio: 1,
                    paginaFinExclusiva: 2,
                },
            ],
        },
        moneda: {
            valor: "MXN",
            citas: [
                {
                    tipo: "page_location",
                    textoCitado: "Moneda: MXN (Peso mexicano)",
                    paginaInicio: 1,
                    paginaFinExclusiva: 2,
                },
            ],
        },
    },
});
const RESULTADO_CON_DESCUADRE = validarExtraccion({
    modo: "citas",
    plantilla: "factura",
    modelo: "claude-haiku-5-5",
    nombreArchivo: "estado-servicios-2paginas-ejemplo.pdf",
    esDemo: true,
    definiciones: CAMPOS_FACTURA,
    valoresCrudos: {
        emisor: {
            valor: "Servicios Ejemplo S.A. de C.V.",
            citas: [
                {
                    tipo: "page_location",
                    textoCitado: "SERVICIOS EJEMPLO S.A. DE C.V.",
                    paginaInicio: 1,
                    paginaFinExclusiva: 2,
                },
            ],
        },
        rfc_emisor: {
            valor: "EKU9003173C9",
            citas: [
                {
                    tipo: "page_location",
                    textoCitado: "RFC Emisor: EKU9003173C9",
                    paginaInicio: 1,
                    paginaFinExclusiva: 2,
                },
            ],
        },
        receptor: {
            valor: "Público en general",
            citas: [
                {
                    tipo: "page_location",
                    textoCitado: "Cliente: Público en general (XAXX010101000)",
                    paginaInicio: 1,
                    paginaFinExclusiva: 2,
                },
            ],
        },
        rfc_receptor: {
            valor: "XAXX010101000",
            citas: [
                {
                    tipo: "page_location",
                    textoCitado: "Cliente: Público en general (XAXX010101000)",
                    paginaInicio: 1,
                    paginaFinExclusiva: 2,
                },
            ],
        },
        fecha: {
            valor: "10/05/2026",
            citas: [
                {
                    tipo: "page_location",
                    textoCitado: "Fecha: 10/05/2026",
                    paginaInicio: 1,
                    paginaFinExclusiva: 2,
                },
            ],
        },
        folio_uuid: {
            valor: "FAC-2026-0194",
            // Sin cita a propósito para mostrar el estado "Sin cita"
            citas: [],
        },
        subtotal: {
            valor: "$4,000.00",
            citas: [
                {
                    tipo: "page_location",
                    textoCitado: "Subtotal acumulado: $4,000.00",
                    paginaInicio: 2,
                    paginaFinExclusiva: 3,
                },
            ],
        },
        iva: {
            valor: "$640.00",
            citas: [
                {
                    tipo: "page_location",
                    textoCitado: "IVA 16%: $640.00",
                    paginaInicio: 2,
                    paginaFinExclusiva: 3,
                },
            ],
        },
        retenciones: {
            valor: null,
            citas: [],
        },
        total: {
            // 4000 + 640 = 4640; reportado 4690 (+50 de descuadre)
            valor: "$4,690.00",
            citas: [
                {
                    tipo: "page_location",
                    textoCitado: "Total impreso: $4,690.00 MXN",
                    paginaInicio: 2,
                    paginaFinExclusiva: 3,
                },
            ],
        },
        moneda: {
            valor: "MXN",
            citas: [
                {
                    tipo: "page_location",
                    textoCitado: "Total impreso: $4,690.00 MXN",
                    paginaInicio: 2,
                    paginaFinExclusiva: 3,
                },
            ],
        },
    },
});
export const EJEMPLOS_DEMO = [
    {
        id: "factura-servicios",
        tituloEs: "Factura de servicios (PDF · Con citas)",
        tituloEn: "Service invoice (PDF · With citations)",
        descripcionEs: "Comprobante ficticio con RFC de prueba del SAT (EKU9003173C9), retenciones e importe cuadrado.",
        descripcionEn: "Fictional invoice using SAT test RFC (EKU9003173C9), withholdings, and matching arithmetic.",
        tipoDocumentoEs: "PDF · 1 página",
        tipoDocumentoEn: "PDF · 1 page",
        modo: "citas",
        plantilla: "factura",
        paginasHtml: [
            {
                titulo: "FACTURA DE SERVICIOS PROFESIONALES",
                subtitulo: "Documento ficticio de demostración (RFC de prueba SAT)",
                lineas: [
                    { etiqueta: "Emisor", valor: "ESCUELA KEMPER URGATE" },
                    { etiqueta: "RFC Emisor", valor: "EKU9003173C9" },
                    { etiqueta: "Receptor", valor: "UNIVERSIDAD ROBOTICA ESPAÑOLA" },
                    { etiqueta: "RFC Receptor", valor: "URE180429TM6" },
                    { etiqueta: "Fecha de emisión", valor: "02 de abril de 2026" },
                    {
                        etiqueta: "Folio Fiscal (UUID)",
                        valor: "A1B2C3D4-E5F6-4789-A012-3456789ABCDE",
                    },
                    { etiqueta: "Subtotal", valor: "$12,500.00 MXN" },
                    { etiqueta: "IVA trasladado (16%)", valor: "$2,000.00 MXN" },
                    { etiqueta: "Retenciones ISR (10%)", valor: "$1,250.00 MXN" },
                    { etiqueta: "Total a pagar", valor: "$13,250.00 MXN", destacada: true },
                    { etiqueta: "Moneda", valor: "MXN (Peso mexicano)" },
                ],
                pie: "Ejemplo ficticio para demostración — sin validez fiscal.",
            },
        ],
        resultado: RESULTADO_FACTURA_SAT,
    },
    {
        id: "ticket-cafeteria",
        tituloEs: "Ticket de cafetería (Imagen · JSON + conceptos)",
        tituloEn: "Coffee shop receipt (Image · JSON + line items)",
        descripcionEs: "Foto ficticia de ticket: modo JSON estructurado con lista de conceptos y aviso de que las imágenes no admiten citas.",
        descripcionEn: "Fictional receipt photo: structured JSON mode with line items and no-citations notice.",
        tipoDocumentoEs: "Imagen JPG",
        tipoDocumentoEn: "JPG Image",
        modo: "json",
        plantilla: "recibo",
        paginasHtml: [
            {
                titulo: "CAFETERÍA EJEMPLO",
                subtitulo: "RFC: XAXX010101000 · Ticket #TKT-004821",
                lineas: [
                    { etiqueta: "Fecha", valor: "18/03/2026 09:14" },
                    { etiqueta: "Forma de pago", valor: "Tarjeta de débito" },
                ],
                conceptos: [
                    { descripcion: "Café americano grande", cantidad: "2", importe: "$96.00" },
                    { descripcion: "Pan dulce artesanal", cantidad: "2", importe: "$64.00" },
                    { descripcion: "Jugo de naranja natural", cantidad: "1", importe: "$55.00" },
                ],
                pie: "Subtotal: $185.34 · IVA: $29.66 · Total: $215.00 MXN",
            },
        ],
        resultado: RESULTADO_CAFETERIA,
    },
    {
        id: "recibo-validacion",
        tituloEs: "Comprobante multipágina con alertas (PDF · 2 págs.)",
        tituloEn: "Multi-page document with alerts (PDF · 2 pages)",
        descripcionEs: "Muestra citas en página 1 y página 2, un campo sin cita y la alerta automática cuando el total no cuadra.",
        descripcionEn: "Shows page 1 & page 2 citations, an uncited field, and the automatic total-mismatch warning.",
        tipoDocumentoEs: "PDF · 2 páginas",
        tipoDocumentoEn: "PDF · 2 pages",
        modo: "citas",
        plantilla: "factura",
        paginasHtml: [
            {
                titulo: "SERVICIOS EJEMPLO S.A. DE C.V.",
                subtitulo: "Página 1 de 2 · Datos generales",
                lineas: [
                    { etiqueta: "RFC Emisor", valor: "EKU9003173C9" },
                    { etiqueta: "Cliente", valor: "Público en general (XAXX010101000)" },
                    { etiqueta: "Fecha", valor: "10/05/2026" },
                    { etiqueta: "Folio interno", valor: "FAC-2026-0194" },
                ],
            },
            {
                titulo: "RESUMEN DE IMPORTES",
                subtitulo: "Página 2 de 2 · Totales con descuadre deliberado",
                lineas: [
                    { etiqueta: "Subtotal acumulado", valor: "$4,000.00" },
                    { etiqueta: "IVA 16%", valor: "$640.00" },
                    {
                        etiqueta: "Total impreso",
                        valor: "$4,690.00 MXN",
                        destacada: true,
                    },
                ],
                pie: "Nota de demo: 4,000 + 640 = 4,640 (el total impreso difiere por $50 para mostrar la validación).",
            },
        ],
        resultado: RESULTADO_CON_DESCUADRE,
    },
];
