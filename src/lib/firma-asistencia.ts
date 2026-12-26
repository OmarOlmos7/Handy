// Firma del QR de asistencia que el profesor muestra en la pantalla del salón. El QR cambia cada
// medio minuto y cada uno vale unos minutos: alcanza para escanearlo e iniciar sesión, pero una foto
// del QR que se manda por mensaje deja de servir pronto. La clave vive solo en la memoria del
// servidor (al reiniciarlo, la pantalla del profesor pide un QR nuevo sola).
import crypto from "node:crypto";

const g = globalThis as { __claveAsistencia?: Buffer };
const claveDelServidor = () => (g.__claveAsistencia ??= crypto.randomBytes(32));

/** Cada cuánto cambia el QR. */
export const CAMBIO_QR_MS = 30_000;
/** Cuánto vale un QR después de dejar de mostrarse. */
export const VALIDEZ_QR_MS = 3 * 60_000;

export interface DatosQrAsistencia {
  grupoId: string;
  /** Id de la sesión: AAAA-MM-DD-HHMM. */
  sesion: string;
  /** Minuto en que termina la sesión (para crear la lista si aún no existe). */
  fin: number;
  /** Minutos de tolerancia antes de marcar retardo. */
  tolerancia: number;
}

const texto = (d: DatosQrAsistencia, expira: number) => ["asistencia", d.grupoId, d.sesion, d.fin, d.tolerancia, expira].join("|");
const hmac = (s: string, clave: Buffer) => crypto.createHmac("sha256", clave).update(s).digest("base64url").slice(0, 22);

/** Vencimiento del QR que toca mostrar ahora (el mismo durante medio minuto). */
export function vencimientoQr(ahora = Date.now()): number {
  return Math.floor(ahora / CAMBIO_QR_MS) * CAMBIO_QR_MS + CAMBIO_QR_MS + VALIDEZ_QR_MS;
}

/** Liga relativa que lleva el QR: /asistencia/<curso>/<sesión>?f=&r=&e=&s= */
export function ligaQrAsistencia(d: DatosQrAsistencia, ahora = Date.now(), clave = claveDelServidor()): string {
  const e = vencimientoQr(ahora);
  const q = new URLSearchParams({ f: String(d.fin), r: String(d.tolerancia), e: String(e), s: hmac(texto(d, e), clave) });
  return `/asistencia/${encodeURIComponent(d.grupoId)}/${encodeURIComponent(d.sesion)}?${q}`;
}

export type LecturaQr = { ok: true; datos: DatosQrAsistencia } | { ok: false; motivo: "invalido" | "vencido" };

/** Revisa los parámetros del QR: firma correcta y sin vencer. */
export function leerQrAsistencia(
  grupoId: string,
  sesion: string,
  q: { f?: unknown; r?: unknown; e?: unknown; s?: unknown },
  ahora = Date.now(),
  clave = claveDelServidor(),
): LecturaQr {
  const num = (v: unknown) => (typeof v === "string" && /^\d{1,15}$/.test(v) ? Number(v) : undefined);
  const fin = num(q.f);
  const tolerancia = num(q.r);
  const expira = num(q.e);
  if (fin === undefined || tolerancia === undefined || expira === undefined || typeof q.s !== "string") return { ok: false, motivo: "invalido" };
  const datos = { grupoId, sesion, fin, tolerancia };
  const esperada = Buffer.from(hmac(texto(datos, expira), clave));
  const recibida = Buffer.from(q.s);
  if (esperada.length !== recibida.length || !crypto.timingSafeEqual(esperada, recibida)) return { ok: false, motivo: "invalido" };
  if (expira < ahora) return { ok: false, motivo: "vencido" };
  return { ok: true, datos };
}
