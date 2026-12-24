// SPDX-FileCopyrightText: 2026 Genaro Aurelio Antonio Pacheco (Gaap72)
// SPDX-License-Identifier: MIT
// https://github.com/Gaap72/extractor-documentos · gaap72-fp-c2be3ec6cb

import {
  ErrorExtractor,
  MAX_BYTES_IMAGEN,
  MAX_BYTES_PDF,
  MAX_PX_IMAGEN,
  type DocumentoPreparado,
  type ModoExtraccion,
  type TipoMimeAdmitido,
  type TipoMimeImagen,
} from "./tipos.js";

const MIMES_IMAGEN: ReadonlySet<string> = new Set([
  "image/jpeg",
  "image/png",
  "image/gif",
  "image/webp",
]);

const EXTENSION_A_MIME: Readonly<Record<string, TipoMimeAdmitido>> = {
  ".pdf": "application/pdf",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".gif": "image/gif",
  ".webp": "image/webp",
};

export function esTipoImagen(mime: string): mime is TipoMimeImagen {
  return MIMES_IMAGEN.has(mime);
}

export function esTipoAdmitido(mime: string): mime is TipoMimeAdmitido {
  return mime === "application/pdf" || esTipoImagen(mime);
}

export function detectarModo(mime: TipoMimeAdmitido): ModoExtraccion {
  return mime === "application/pdf" ? "citas" : "json";
}

export function inferirTipoMime(
  nombreArchivo: string,
  tipoDeclarado: string
): TipoMimeAdmitido | null {
  const normalizado = tipoDeclarado.trim().toLowerCase();
  if (esTipoAdmitido(normalizado)) {
    return normalizado;
  }
  const punto = nombreArchivo.lastIndexOf(".");
  if (punto < 0) {
    return null;
  }
  const extension = nombreArchivo.slice(punto).toLowerCase();
  return EXTENSION_A_MIME[extension] ?? null;
}

export interface MetadatosArchivoBasico {
  readonly name: string;
  readonly type: string;
  readonly size: number;
}

export function validarArchivoBasico(archivo: MetadatosArchivoBasico): {
  tipoMime: TipoMimeAdmitido;
  modo: ModoExtraccion;
} {
  const tipoMime = inferirTipoMime(archivo.name, archivo.type);
  if (!tipoMime) {
    throw new ErrorExtractor("tipo_no_admitido", {
      detalle: archivo.type || archivo.name,
    });
  }

  const modo = detectarModo(tipoMime);

  if (esTipoImagen(tipoMime) && archivo.size > MAX_BYTES_IMAGEN) {
    throw new ErrorExtractor("archivo_demasiado_grande", {
      limiteTexto: "10 MB",
    });
  }

  if (tipoMime === "application/pdf" && archivo.size > MAX_BYTES_PDF) {
    throw new ErrorExtractor("archivo_demasiado_grande", {
      limiteTexto: "23 MB",
    });
  }

  return { tipoMime, modo };
}

export function validarDimensionesImagen(anchoPx: number, altoPx: number): void {
  if (anchoPx > MAX_PX_IMAGEN || altoPx > MAX_PX_IMAGEN) {
    throw new ErrorExtractor("imagen_dimensiones_excedidas", {
      detalle: `${anchoPx}x${altoPx}`,
      limiteTexto: `${MAX_PX_IMAGEN}x${MAX_PX_IMAGEN} px`,
    });
  }
}

export function bytesABase64(bytes: Uint8Array): string {
  // Procesamos en bloques para evitar límites de argumentos en String.fromCharCode
  const tamanoBloque = 0x8000;
  let binario = "";
  for (let i = 0; i < bytes.length; i += tamanoBloque) {
    const sub = bytes.subarray(i, Math.min(i + tamanoBloque, bytes.length));
    binario += String.fromCharCode(...sub);
  }
  return btoa(binario);
}

async function leerDimensionesImagenNavegador(
  archivo: Blob
): Promise<{ anchoPx: number; altoPx: number } | null> {
  if (typeof createImageBitmap === "function") {
    try {
      const bitmap = await createImageBitmap(archivo);
      const dimensiones = { anchoPx: bitmap.width, altoPx: bitmap.height };
      bitmap.close();
      return dimensiones;
    } catch {
      return null;
    }
  }
  return null;
}

export async function prepararArchivo(
  archivo: File
): Promise<DocumentoPreparado> {
  const { tipoMime, modo } = validarArchivoBasico(archivo);

  let anchoPx: number | undefined;
  let altoPx: number | undefined;

  if (esTipoImagen(tipoMime)) {
    const dimensiones = await leerDimensionesImagenNavegador(archivo);
    if (dimensiones) {
      validarDimensionesImagen(dimensiones.anchoPx, dimensiones.altoPx);
      anchoPx = dimensiones.anchoPx;
      altoPx = dimensiones.altoPx;
    }
  }

  let buffer: ArrayBuffer;
  try {
    buffer = await archivo.arrayBuffer();
  } catch {
    throw new ErrorExtractor("error_lectura_archivo");
  }

  const base64 = bytesABase64(new Uint8Array(buffer));

  return {
    nombre: archivo.name,
    tipoMime,
    tamanoBytes: archivo.size,
    base64,
    modo,
    anchoPx,
    altoPx,
  };
}

export function formatearTamanoBytes(bytes: number): string {
  if (bytes < 1024) {
    return `${bytes} B`;
  }
  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
