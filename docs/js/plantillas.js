// SPDX-FileCopyrightText: 2026 Genaro Aurelio Antonio Pacheco (Gaap72)
// SPDX-License-Identifier: MIT
// https://github.com/Gaap72/extractor-documentos · gaap72-fp-c2be3ec6cb
export const CAMPOS_RECIBO = [
    {
        clave: "comercio",
        etiquetaEs: "Comercio",
        etiquetaEn: "Merchant",
        tipo: "texto",
        descripcionEs: "Nombre o razón social del establecimiento",
        descripcionEn: "Merchant or business name",
    },
    {
        clave: "rfc",
        etiquetaEs: "RFC",
        etiquetaEn: "Tax ID (RFC)",
        tipo: "rfc",
        descripcionEs: "RFC del comercio si aparece en el comprobante",
        descripcionEn: "Merchant tax ID (RFC) if present on the receipt",
    },
    {
        clave: "fecha",
        etiquetaEs: "Fecha",
        etiquetaEn: "Date",
        tipo: "fecha",
        descripcionEs: "Fecha de emisión en formato AAAA-MM-DD si es posible",
        descripcionEn: "Issue date in YYYY-MM-DD format if possible",
    },
    {
        clave: "folio",
        etiquetaEs: "Folio",
        etiquetaEn: "Receipt number",
        tipo: "texto",
        descripcionEs: "Número de ticket, recibo o folio",
        descripcionEn: "Receipt, ticket, or reference number",
    },
    {
        clave: "subtotal",
        etiquetaEs: "Subtotal",
        etiquetaEn: "Subtotal",
        tipo: "importe",
        descripcionEs: "Importe antes de impuestos",
        descripcionEn: "Amount before taxes",
    },
    {
        clave: "impuestos",
        etiquetaEs: "Impuestos",
        etiquetaEn: "Taxes",
        tipo: "importe",
        descripcionEs: "Total de impuestos (IVA u otros)",
        descripcionEn: "Total tax amount (VAT or other taxes)",
    },
    {
        clave: "total",
        etiquetaEs: "Total",
        etiquetaEn: "Total",
        tipo: "importe",
        descripcionEs: "Importe total pagado",
        descripcionEn: "Total amount paid",
    },
    {
        clave: "moneda",
        etiquetaEs: "Moneda",
        etiquetaEn: "Currency",
        tipo: "texto",
        descripcionEs: "Código o nombre de la moneda (por ejemplo MXN, USD)",
        descripcionEn: "Currency code or name (e.g. MXN, USD)",
    },
    {
        clave: "forma_pago",
        etiquetaEs: "Forma de pago",
        etiquetaEn: "Payment method",
        tipo: "texto",
        descripcionEs: "Efectivo, tarjeta de crédito/débito, transferencia, etc.",
        descripcionEn: "Cash, credit/debit card, bank transfer, etc.",
    },
];
export const CAMPOS_FACTURA = [
    {
        clave: "emisor",
        etiquetaEs: "Emisor",
        etiquetaEn: "Issuer",
        tipo: "texto",
        descripcionEs: "Nombre o razón social de quien emite la factura",
        descripcionEn: "Name or legal entity issuing the invoice",
    },
    {
        clave: "rfc_emisor",
        etiquetaEs: "RFC emisor",
        etiquetaEn: "Issuer RFC",
        tipo: "rfc",
        descripcionEs: "RFC del emisor de la factura",
        descripcionEn: "Issuer tax ID (RFC)",
    },
    {
        clave: "receptor",
        etiquetaEs: "Receptor",
        etiquetaEn: "Recipient",
        tipo: "texto",
        descripcionEs: "Nombre o razón social del cliente o receptor",
        descripcionEn: "Client or recipient name",
    },
    {
        clave: "rfc_receptor",
        etiquetaEs: "RFC receptor",
        etiquetaEn: "Recipient RFC",
        tipo: "rfc",
        descripcionEs: "RFC del receptor de la factura",
        descripcionEn: "Recipient tax ID (RFC)",
    },
    {
        clave: "fecha",
        etiquetaEs: "Fecha",
        etiquetaEn: "Date",
        tipo: "fecha",
        descripcionEs: "Fecha de emisión en formato AAAA-MM-DD si es posible",
        descripcionEn: "Issue date in YYYY-MM-DD format if possible",
    },
    {
        clave: "folio_uuid",
        etiquetaEs: "Folio o UUID",
        etiquetaEn: "Folio or UUID",
        tipo: "texto",
        descripcionEs: "Folio fiscal (UUID) o número de factura",
        descripcionEn: "Fiscal UUID or invoice number",
    },
    {
        clave: "subtotal",
        etiquetaEs: "Subtotal",
        etiquetaEn: "Subtotal",
        tipo: "importe",
        descripcionEs: "Importe antes de impuestos y retenciones",
        descripcionEn: "Amount before taxes and withholdings",
    },
    {
        clave: "iva",
        etiquetaEs: "IVA",
        etiquetaEn: "VAT (IVA)",
        tipo: "importe",
        descripcionEs: "Impuesto al valor agregado trasladado",
        descripcionEn: "Value-added tax (IVA)",
    },
    {
        clave: "retenciones",
        etiquetaEs: "Retenciones",
        etiquetaEn: "Withholdings",
        tipo: "importe",
        descripcionEs: "Total de impuestos retenidos (ISR/IVA) si aplica",
        descripcionEn: "Total tax withholdings if applicable",
    },
    {
        clave: "total",
        etiquetaEs: "Total",
        etiquetaEn: "Total",
        tipo: "importe",
        descripcionEs: "Importe total de la factura",
        descripcionEn: "Total invoice amount",
    },
    {
        clave: "moneda",
        etiquetaEs: "Moneda",
        etiquetaEn: "Currency",
        tipo: "texto",
        descripcionEs: "Código de moneda (MXN, USD, EUR, etc.)",
        descripcionEn: "Currency code (MXN, USD, EUR, etc.)",
    },
];
export function obtenerCamposPlantilla(plantilla, textoPersonalizado = "") {
    if (plantilla === "recibo") {
        return [...CAMPOS_RECIBO];
    }
    if (plantilla === "factura") {
        return [...CAMPOS_FACTURA];
    }
    return parsearCamposPersonalizados(textoPersonalizado);
}
export function incluyeConceptos(plantilla, modo) {
    return modo === "json" && (plantilla === "recibo" || plantilla === "factura");
}
function normalizarClaveCampo(etiqueta) {
    const sinAcentos = etiqueta
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "");
    const limpia = sinAcentos
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "_")
        .replace(/^_+|_+$/g, "");
    return limpia || "campo";
}
function inferirTipoCampo(clave) {
    if (clave === "rfc" || clave.startsWith("rfc_") || clave.endsWith("_rfc")) {
        return "rfc";
    }
    if (clave === "fecha" ||
        clave.startsWith("fecha_") ||
        clave === "date" ||
        clave.endsWith("_date")) {
        return "fecha";
    }
    if (clave === "subtotal" ||
        clave === "total" ||
        clave === "iva" ||
        clave === "impuestos" ||
        clave === "impuesto" ||
        clave === "retenciones" ||
        clave === "retencion" ||
        clave === "importe" ||
        clave === "monto" ||
        clave === "tax" ||
        clave === "taxes" ||
        clave === "amount") {
        return "importe";
    }
    return "texto";
}
export function parsearCamposPersonalizados(texto) {
    const partes = texto
        .split(/[\r\n,;]+/)
        .map((parte) => parte.trim())
        .filter((parte) => parte.length > 0);
    const vistas = new Set();
    const campos = [];
    for (const etiqueta of partes) {
        const claveBase = normalizarClaveCampo(etiqueta);
        if (vistas.has(claveBase)) {
            continue;
        }
        vistas.add(claveBase);
        campos.push({
            clave: claveBase,
            etiquetaEs: etiqueta,
            etiquetaEn: etiqueta,
            tipo: inferirTipoCampo(claveBase),
        });
    }
    return campos;
}
