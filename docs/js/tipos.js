// SPDX-FileCopyrightText: 2026 Genaro Aurelio Antonio Pacheco (Gaap72)
// SPDX-License-Identifier: MIT
// https://github.com/Gaap72/extractor-documentos · gaap72-fp-c2be3ec6cb
export const URL_API_ANTHROPIC = "https://api.anthropic.com/v1/messages";
export const VERSION_API_ANTHROPIC = "2026-10-21";
export const MAX_BYTES_IMAGEN = 10 * 1024 * 1024; // 10 MB
export const MAX_PX_IMAGEN = 8000; // 8000 x 8000 px
export const MAX_BYTES_PDF = 23 * 1024 * 1024; // 23 MB (~30.7 MB en base64, bajo el límite de 32 MB por petición)
export const MAX_PAGINAS_PDF = 100;
export const TOLERANCIA_IMPORTE = 0.01;
export const MODELO_POR_DEFECTO = "claude-haiku-5-5";
export const MODELOS_DISPONIBLES = [
    {
        id: "claude-haiku-5-5",
        nombre: "Claude Haiku 5.5",
        precioEntradaUsd: 0.1,
        precioSalidaUsd: 0.5,
        recomendado: true,
    },
    {
        id: "claude-sonnet-5-6",
        nombre: "Claude Sonnet 5.6",
        precioEntradaUsd: 2.0,
        precioSalidaUsd: 10.0,
        recomendado: false,
    },
];
export class ErrorExtractor extends Error {
    codigo;
    estadoHttp;
    detalle;
    limiteTexto;
    constructor(codigo, detalles = {}) {
        super(detalles.detalle ?? codigo);
        this.name = "ErrorExtractor";
        this.codigo = codigo;
        this.estadoHttp = detalles.estadoHttp;
        this.detalle = detalles.detalle;
        this.limiteTexto = detalles.limiteTexto;
    }
}
