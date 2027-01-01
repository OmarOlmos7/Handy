// Firma de las ligas a la página de impresión de una actividad (/imprimir/[id]). Las arma la ruta
// que descarga el PDF, después de revisar que quien la pide sea el alumno del curso o su profesor.
// La clave vive solo en la memoria del servidor y la firma dura unos minutos.
import crypto from "node:crypto";

const g = globalThis as { __claveImpresion?: Buffer };
const claveDelServidor = () => (g.__claveImpresion ??= crypto.randomBytes(32));

/** Minutos que vale una liga de impresión. */
export const MINUTOS_FIRMA = 15;

export interface DatosImpresion {
  id: string;
  /** Letra de la versión (B, C…); vacía para la A. */
  version?: string;
  /** URL pública de la app, para el QR de la hoja. */
  base: string;
}

const texto = (d: DatosImpresion, expira: number) => [d.id, d.version ?? "", d.base, expira].join("|");
const hmac = (s: string, clave: Buffer) => crypto.createHmac("sha256", clave).update(s).digest("base64url");

/** Parámetros firmados para la liga de impresión. */
export function firmarImpresion(d: DatosImpresion, ahora = Date.now(), clave = claveDelServidor()) {
  const e = ahora + MINUTOS_FIRMA * 60_000;
  return { v: d.version ?? "", b: d.base, e: String(e), f: hmac(texto(d, e), clave) };
}

/** true si la firma corresponde a esos datos y no ha vencido. */
export function firmaImpresionValida(d: DatosImpresion, e: unknown, f: unknown, ahora = Date.now(), clave = claveDelServidor()): boolean {
  if (typeof e !== "string" || typeof f !== "string" || !/^\d+$/.test(e)) return false;
  const expira = Number(e);
  if (expira < ahora) return false;
  const esperada = Buffer.from(hmac(texto(d, expira), clave));
  const recibida = Buffer.from(f);
  return esperada.length === recibida.length && crypto.timingSafeEqual(esperada, recibida);
}

/** Liga relativa a la página de impresión con su firma. */
export function ligaImpresion(d: DatosImpresion, extra: Record<string, string> = {}, ahora = Date.now()) {
  const q = new URLSearchParams({ ...firmarImpresion(d, ahora), ...extra });
  return `/imprimir/${encodeURIComponent(d.id)}?${q}`;
}
