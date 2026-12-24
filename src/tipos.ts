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

export type Idioma = "es" | "en";
export type ModeloId = "claude-haiku-5-5" | "claude-sonnet-5-6";
export type TipoPlantilla = "recibo" | "factura" | "personalizada";
export type ModoExtraccion = "citas" | "json";
export type TipoCampo = "texto" | "importe" | "fecha" | "rfc";

export type TipoMimeImagen =
  | "image/jpeg"
  | "image/png"
  | "image/gif"
  | "image/webp";

export type TipoMimeAdmitido = "application/pdf" | TipoMimeImagen;

export interface InfoModelo {
  readonly id: ModeloId;
  readonly nombre: string;
  readonly precioEntradaUsd: number;
  readonly precioSalidaUsd: number;
  readonly recomendado: boolean;
}

export const MODELO_POR_DEFECTO: ModeloId = "claude-haiku-5-5";

export const MODELOS_DISPONIBLES: readonly InfoModelo[] = [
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

export interface DefinicionCampo {
  readonly clave: string;
  readonly etiquetaEs: string;
  readonly etiquetaEn: string;
  readonly tipo: TipoCampo;
  readonly descripcionEs?: string;
  readonly descripcionEn?: string;
}

export interface DocumentoPreparado {
  readonly nombre: string;
  readonly tipoMime: TipoMimeAdmitido;
  readonly tamanoBytes: number;
  readonly base64: string;
  readonly modo: ModoExtraccion;
  readonly anchoPx?: number;
  readonly altoPx?: number;
}

export interface CitaPagina {
  readonly tipo: "page_location";
  readonly textoCitado: string;
  readonly paginaInicio: number;
  readonly paginaFinExclusiva: number;
}

export interface CitaApiCruda {
  readonly type: string;
  readonly cited_text?: string;
  readonly start_page_number?: number;
  readonly end_page_number?: number;
  readonly document_index?: number;
  readonly document_title?: string;
}

export interface BloqueTextoApi {
  readonly type: "text";
  readonly text: string;
  readonly citations?: readonly CitaApiCruda[];
}

export interface BloqueOtroApi {
  readonly type: string;
  readonly [clave: string]: unknown;
}

export interface RespuestaApiAnthropic {
  readonly id?: string;
  readonly type?: string;
  readonly role?: string;
  readonly model?: string;
  readonly content: readonly (BloqueTextoApi | BloqueOtroApi)[];
  readonly stop_reason: string | null;
  readonly usage?: {
    readonly input_tokens?: number;
    readonly output_tokens?: number;
  };
}

export type EstadoValidacion =
  | "valido"
  | "advertencia"
  | "sin_valor"
  | "sin_cita";

export type CodigoAdvertencia =
  | "sin_valor"
  | "sin_cita"
  | "rfc_invalido"
  | "fecha_no_reconocida"
  | "importe_invalido"
  | "descuadre_total";

export interface AdvertenciaCampo {
  readonly codigo: CodigoAdvertencia;
  readonly detalle?: string;
}

export interface CampoExtraido {
  readonly clave: string;
  readonly etiquetaEs: string;
  readonly etiquetaEn: string;
  readonly tipo: TipoCampo;
  readonly valorOriginal: string | null;
  readonly valorNormalizado: string | number | null;
  readonly citas: readonly CitaPagina[];
  readonly estado: EstadoValidacion;
  readonly advertencias: readonly AdvertenciaCampo[];
}

export interface ConceptoExtraido {
  readonly descripcion: string;
  readonly cantidad: number | null;
  readonly importe: number | null;
}

export interface ResumenAritmetico {
  readonly aplicable: boolean;
  readonly coincide: boolean;
  readonly subtotal: number | null;
  readonly impuestos: number | null;
  readonly retenciones: number | null;
  readonly totalEsperado: number | null;
  readonly totalReportado: number | null;
  readonly diferencia: number | null;
}

export type CodigoAdvertenciaGlobal =
  | "descuadre_total"
  | "pdf_sin_citas"
  | "campos_sin_cita";

export interface ResultadoExtraccion {
  readonly modo: ModoExtraccion;
  readonly plantilla: TipoPlantilla;
  readonly modelo: ModeloId;
  readonly nombreArchivo: string;
  readonly esDemo: boolean;
  readonly campos: readonly CampoExtraido[];
  readonly conceptos: readonly ConceptoExtraido[];
  readonly resumenAritmetico: ResumenAritmetico;
  readonly advertenciasGlobales: readonly CodigoAdvertenciaGlobal[];
  readonly usoTokens?: {
    readonly entrada: number;
    readonly salida: number;
  };
}

export type CodigoError =
  | "clave_invalida"
  | "limite_peticiones"
  | "peticion_demasiado_grande"
  | "error_servidor"
  | "solicitud_invalida"
  | "error_red"
  | "rechazo_modelo"
  | "limite_tokens"
  | "stop_inesperado"
  | "archivo_demasiado_grande"
  | "imagen_dimensiones_excedidas"
  | "tipo_no_admitido"
  | "json_invalido"
  | "campos_vacios"
  | "falta_clave"
  | "error_lectura_archivo";

export interface DetallesErrorExtractor {
  readonly estadoHttp?: number;
  readonly detalle?: string;
  readonly limiteTexto?: string;
}

export class ErrorExtractor extends Error {
  readonly codigo: CodigoError;
  readonly estadoHttp?: number;
  readonly detalle?: string;
  readonly limiteTexto?: string;

  constructor(codigo: CodigoError, detalles: DetallesErrorExtractor = {}) {
    super(detalles.detalle ?? codigo);
    this.name = "ErrorExtractor";
    this.codigo = codigo;
    this.estadoHttp = detalles.estadoHttp;
    this.detalle = detalles.detalle;
    this.limiteTexto = detalles.limiteTexto;
  }
}
