// SPDX-FileCopyrightText: 2026 Genaro Aurelio Antonio Pacheco (Gaap72)
// SPDX-License-Identifier: MIT
// https://github.com/Gaap72/extractor-documentos · gaap72-fp-c2be3ec6cb

import {
  TOLERANCIA_IMPORTE,
  type AdvertenciaCampo,
  type CampoExtraido,
  type CitaPagina,
  type CodigoAdvertenciaGlobal,
  type ConceptoExtraido,
  type DefinicionCampo,
  type EstadoValidacion,
  type ModeloId,
  type ModoExtraccion,
  type ResultadoExtraccion,
  type ResumenAritmetico,
  type TipoPlantilla,
} from "./tipos.js";

const MESES_TEXTO: Readonly<Record<string, number>> = {
  // Español
  ene: 1,
  enero: 1,
  feb: 2,
  febrero: 2,
  mar: 3,
  marzo: 3,
  abr: 4,
  abril: 4,
  may: 5,
  mayo: 5,
  jun: 6,
  junio: 6,
  jul: 7,
  julio: 7,
  ago: 8,
  agosto: 8,
  sep: 9,
  sept: 9,
  septiembre: 9,
  setiembre: 9,
  oct: 10,
  octubre: 10,
  nov: 11,
  noviembre: 11,
  dic: 12,
  diciembre: 12,
  // Inglés
  jan: 1,
  january: 1,
  february: 2,
  march: 3,
  apr: 4,
  april: 4,
  june: 6,
  july: 7,
  aug: 8,
  august: 8,
  september: 9,
  october: 10,
  november: 11,
  dec: 12,
  december: 12,
};

function esBisiesto(anio: number): boolean {
  return (anio % 4 === 0 && anio % 100 !== 0) || anio % 400 === 0;
}

function diasEnMes(anio: number, mes: number): number {
  const tabla = [0, 31, esBisiesto(anio) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  return tabla[mes] ?? 0;
}

function construirFechaIso(anio: number, mes: number, dia: number): string | null {
  if (anio < 1900 || anio > 2199) {
    return null;
  }
  if (mes < 1 || mes > 12) {
    return null;
  }
  if (dia < 1 || dia > diasEnMes(anio, mes)) {
    return null;
  }
  const a = String(anio).padStart(4, "0");
  const m = String(mes).padStart(2, "0");
  const d = String(dia).padStart(2, "0");
  return `${a}-${m}-${d}`;
}

/**
 * Convierte textos de importes monetarios a número (MXN/USD/EUR, comas, símbolos).
 */
export function normalizarImporte(
  valor: string | number | null | undefined
): number | null {
  if (valor === null || valor === undefined) {
    return null;
  }
  if (typeof valor === "number") {
    return Number.isFinite(valor) ? valor : null;
  }

  let texto = valor.trim();
  if (!texto) {
    return null;
  }

  let negativo = false;
  if (texto.startsWith("(") && texto.endsWith(")")) {
    negativo = true;
    texto = texto.slice(1, -1).trim();
  }

  // Quita códigos de moneda y símbolos comunes (incluyendo M.N. / M.N / MN)
  texto = texto
    .replace(/(?<![a-z])(MXN|USD|EUR|CAD|GBP|M\.?\s*N\.?|PESOS)(?![a-z])/gi, "")
    .replace(/[$€£¥]/g, "")
    .replace(/\s+/g, "");

  if (texto.startsWith("-")) {
    negativo = !negativo;
    texto = texto.slice(1);
  } else if (texto.startsWith("+")) {
    texto = texto.slice(1);
  }

  if (!/^[\d.,]+$/.test(texto) || !/\d/.test(texto)) {
    return null;
  }

  const tieneComa = texto.includes(",");
  const tienePunto = texto.includes(".");

  let normalizado = texto;

  if (tieneComa && tienePunto) {
    const ultimaComa = texto.lastIndexOf(",");
    const ultimoPunto = texto.lastIndexOf(".");
    if (ultimaComa > ultimoPunto) {
      // Formato europeo: 1.234,56
      if (texto.indexOf(",") !== ultimaComa) {
        return null;
      }
      normalizado = texto.replace(/\./g, "").replace(",", ".");
    } else {
      // Formato US/MX: 1,234.56
      if (texto.indexOf(".") !== ultimoPunto) {
        return null;
      }
      normalizado = texto.replace(/,/g, "");
    }
  } else if (tieneComa) {
    const partes = texto.split(",");
    if (partes.length === 2 && (partes[1]?.length ?? 0) <= 2) {
      // Decimal con coma: 123,45
      normalizado = `${partes[0]}.${partes[1]}`;
    } else if (
      partes.slice(1).every((parte) => parte.length === 3) &&
      (partes[0]?.length ?? 0) >= 1 &&
      (partes[0]?.length ?? 0) <= 3
    ) {
      // Separador de miles: 1,234 o 1,234,567
      normalizado = partes.join("");
    } else {
      return null;
    }
  } else if (tienePunto) {
    const partes = texto.split(".");
    if (partes.length > 2) {
      // Múltiples puntos solo válidos si son miles (1.234.567)
      if (
        partes.slice(1).every((parte) => parte.length === 3) &&
        (partes[0]?.length ?? 0) >= 1 &&
        (partes[0]?.length ?? 0) <= 3
      ) {
        normalizado = partes.join("");
      } else {
        return null;
      }
    }
  }

  const numero = Number(normalizado);
  if (!Number.isFinite(numero)) {
    return null;
  }
  return negativo ? -numero : numero;
}

/**
 * Convierte fechas en formatos comunes (ISO, DD/MM/AAAA, texto en ES/EN) a AAAA-MM-DD.
 */
export function normalizarFecha(
  valor: string | null | undefined
): string | null {
  if (!valor) {
    return null;
  }
  const texto = valor.trim();
  if (!texto) {
    return null;
  }

  // ISO: 2026-03-15 o 2026-03-15T14:30:00Z o 2026/03/15
  const matchIso = /^(\d{4})[-/](\d{1,2})[-/](\d{1,2})(?:[T\s].*)?$/.exec(texto);
  if (matchIso) {
    return construirFechaIso(
      Number(matchIso[1]),
      Number(matchIso[2]),
      Number(matchIso[3])
    );
  }

  // DD/MM/AAAA, DD-MM-AAAA, DD.MM.AAAA (con hora opcional)
  const matchDmy = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})(?:\s.*)?$/.exec(texto);
  if (matchDmy) {
    return construirFechaIso(
      Number(matchDmy[3]),
      Number(matchDmy[2]),
      Number(matchDmy[1])
    );
  }

  // Español / internacional: "15 de marzo de 2026", "15/mar/2026", "15 Mar 2026"
  const sinAcentos = texto
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();

  const matchDiaMesAnio =
    /^(\d{1,2})(?:\s+de\s+|\s+|[/.-])([a-z]+)(?:\s+del?\s+|\s+|[/.-])(\d{4})(?:\s.*)?$/.exec(
      sinAcentos
    );
  if (matchDiaMesAnio) {
    const mes = MESES_TEXTO[matchDiaMesAnio[2] ?? ""];
    if (mes) {
      return construirFechaIso(
        Number(matchDiaMesAnio[3]),
        mes,
        Number(matchDiaMesAnio[1])
      );
    }
  }

  // Inglés: "March 15, 2026" o "Mar 15 2026"
  const matchMesDiaAnio =
    /^([a-z]+)\s+(\d{1,2}),?\s+(\d{4})(?:\s.*)?$/.exec(sinAcentos);
  if (matchMesDiaAnio) {
    const mes = MESES_TEXTO[matchMesDiaAnio[1] ?? ""];
    if (mes) {
      return construirFechaIso(
        Number(matchMesDiaAnio[3]),
        mes,
        Number(matchMesDiaAnio[2])
      );
    }
  }

  return null;
}

export function normalizarRfc(valor: string): string {
  return valor.trim().toUpperCase().replace(/[\s-]+/g, "");
}

/**
 * Valida formato de RFC mexicano (SAT):
 * - 12 caracteres persona moral: 3 letras (&/Ñ incluidas) + AAMMDD + 3 homoclave
 * - 13 caracteres persona física: 4 letras (&/Ñ incluidas) + AAMMDD + 3 homoclave
 */
export function esRfcValido(valor: string): boolean {
  const limpio = normalizarRfc(valor);
  const match = /^[A-ZÑ&]{3,4}(\d{2})(\d{2})(\d{2})[A-Z0-9]{3}$/.exec(limpio);
  if (!match) {
    return false;
  }
  const anioDosDigitos = Number(match[1]);
  const mes = Number(match[2]);
  const dia = Number(match[3]);
  // Usa siglo 2000 para validar bisiestos (00, 04, ..., 96 cumplen mod 4 === 0)
  const anioRef = 2000 + anioDosDigitos;
  return mes >= 1 && mes <= 12 && dia >= 1 && dia <= diasEnMes(anioRef, mes);
}

function obtenerNumeroCampo(
  campos: readonly CampoExtraido[],
  claves: readonly string[]
): number | null {
  for (const clave of claves) {
    const encontrado = campos.find((c) => c.clave === clave);
    if (encontrado && typeof encontrado.valorNormalizado === "number") {
      return encontrado.valorNormalizado;
    }
  }
  return null;
}

export function verificarConsistenciaAritmetica(
  campos: readonly CampoExtraido[]
): ResumenAritmetico {
  const subtotal = obtenerNumeroCampo(campos, ["subtotal"]);
  const impuestos = obtenerNumeroCampo(campos, ["iva", "impuestos", "impuesto"]);
  const retenciones = obtenerNumeroCampo(campos, ["retenciones", "retencion"]);
  const totalReportado = obtenerNumeroCampo(campos, ["total"]);

  if (subtotal === null || totalReportado === null) {
    return {
      aplicable: false,
      coincide: true,
      subtotal,
      impuestos,
      retenciones,
      totalEsperado: null,
      totalReportado,
      diferencia: null,
    };
  }

  const totalEsperado = Number(
    (subtotal + (impuestos ?? 0) - (retenciones ?? 0)).toFixed(6)
  );
  const diferencia = Number(Math.abs(totalEsperado - totalReportado).toFixed(6));
  const coincide = diferencia <= TOLERANCIA_IMPORTE;

  return {
    aplicable: true,
    coincide,
    subtotal,
    impuestos,
    retenciones,
    totalEsperado,
    totalReportado,
    diferencia,
  };
}

export interface EntradaValidacion {
  readonly modo: ModoExtraccion;
  readonly plantilla: TipoPlantilla;
  readonly modelo: ModeloId;
  readonly nombreArchivo: string;
  readonly esDemo: boolean;
  readonly definiciones: readonly DefinicionCampo[];
  readonly valoresCrudos: Readonly<
    Record<string, { valor: string | number | null; citas?: readonly CitaPagina[] }>
  >;
  readonly conceptos?: readonly ConceptoExtraido[];
  readonly usoTokens?: { readonly entrada: number; readonly salida: number };
}

export function validarExtraccion(
  entrada: EntradaValidacion
): ResultadoExtraccion {
  const camposMutables: CampoExtraido[] = [];

  for (const def of entrada.definiciones) {
    const dato = entrada.valoresCrudos[def.clave];
    const valorBruto = dato?.valor ?? null;
    const citas = dato?.citas ?? [];

    const valorOriginal =
      valorBruto === null || valorBruto === undefined
        ? null
        : String(valorBruto).trim() || null;

    const advertencias: AdvertenciaCampo[] = [];
    let valorNormalizado: string | number | null = null;
    let estado: EstadoValidacion = "valido";

    if (valorOriginal === null) {
      advertencias.push({ codigo: "sin_valor" });
      estado = "sin_valor";
    } else if (def.tipo === "importe") {
      const num = normalizarImporte(valorBruto);
      if (num === null) {
        valorNormalizado = valorOriginal;
        advertencias.push({ codigo: "importe_invalido" });
        estado = "advertencia";
      } else {
        valorNormalizado = num;
      }
    } else if (def.tipo === "fecha") {
      const iso = normalizarFecha(valorOriginal);
      if (iso === null) {
        valorNormalizado = valorOriginal;
        advertencias.push({ codigo: "fecha_no_reconocida" });
        estado = "advertencia";
      } else {
        valorNormalizado = iso;
      }
    } else if (def.tipo === "rfc") {
      const rfcLimpio = normalizarRfc(valorOriginal);
      valorNormalizado = rfcLimpio;
      if (!esRfcValido(rfcLimpio)) {
        advertencias.push({ codigo: "rfc_invalido" });
        estado = "advertencia";
      }
    } else {
      valorNormalizado = valorOriginal;
    }

    // En modo citas (PDF), advertimos si un campo con valor no tiene cita
    if (
      entrada.modo === "citas" &&
      valorOriginal !== null &&
      citas.length === 0
    ) {
      advertencias.push({ codigo: "sin_cita" });
      if (estado === "valido") {
        estado = "sin_cita";
      }
    }

    camposMutables.push({
      clave: def.clave,
      etiquetaEs: def.etiquetaEs,
      etiquetaEn: def.etiquetaEn,
      tipo: def.tipo,
      valorOriginal,
      valorNormalizado,
      citas,
      estado,
      advertencias,
    });
  }

  const resumenAritmetico = verificarConsistenciaAritmetica(camposMutables);
  const advertenciasGlobales: CodigoAdvertenciaGlobal[] = [];

  if (resumenAritmetico.aplicable && !resumenAritmetico.coincide) {
    advertenciasGlobales.push("descuadre_total");
    const indiceTotal = camposMutables.findIndex((c) => c.clave === "total");
    if (indiceTotal >= 0) {
      const campoTotal = camposMutables[indiceTotal];
      if (campoTotal) {
        camposMutables[indiceTotal] = {
          ...campoTotal,
          estado: "advertencia",
          advertencias: [
            ...campoTotal.advertencias,
            {
              codigo: "descuadre_total",
              detalle:
                resumenAritmetico.totalEsperado !== null
                  ? resumenAritmetico.totalEsperado.toFixed(2)
                  : undefined,
            },
          ],
        };
      }
    }
  }

  if (entrada.modo === "citas") {
    const camposConValor = camposMutables.filter((c) => c.valorOriginal !== null);
    const totalCitas = camposConValor.reduce(
      (acum, campo) => acum + campo.citas.length,
      0
    );
    const algunoSinCita = camposConValor.some((c) => c.citas.length === 0);

    if (camposConValor.length > 0 && totalCitas === 0) {
      advertenciasGlobales.push("pdf_sin_citas");
    } else if (algunoSinCita) {
      advertenciasGlobales.push("campos_sin_cita");
    }
  }

  return {
    modo: entrada.modo,
    plantilla: entrada.plantilla,
    modelo: entrada.modelo,
    nombreArchivo: entrada.nombreArchivo,
    esDemo: entrada.esDemo,
    campos: camposMutables,
    conceptos: entrada.conceptos ?? [],
    resumenAritmetico,
    advertenciasGlobales,
    usoTokens: entrada.usoTokens,
  };
}
