// Timer de actividad e intentos de las actividades en plataforma. Cada intento nuevo trae la
// siguiente versión de la actividad (A, B, C… con valores diferentes) si la actividad tiene
// versiones; los reactivos de respuesta cerrada falso/verdadero y sí/no tienen un solo intento:
// en los intentos siguientes conservan la primera respuesta y su calificación.
import { esPlataforma } from "./plataforma";
import type { Actividad, Entrega, ResultadoReactivo, TipoReactivo } from "./tipos";
import { letrasVersiones } from "./versiones";

export const MAX_INTENTOS = 5;
/** Máximo del timer de actividad, en minutos (5 horas). */
export const MAX_MINUTOS = 300;

/** Tipos de reactivo que solo se responden una vez aunque la actividad tenga más intentos. */
export const TIPOS_UN_INTENTO: TipoReactivo[] = ["verdadero_falso", "si_no"];

export function unSoloIntento(tipo: TipoReactivo): boolean {
  return TIPOS_UN_INTENTO.includes(tipo);
}

/** Intentos pedidos en el formulario (1 a MAX_INTENTOS); sin valor válido, 1. */
export function leerIntentos(valor: unknown): number {
  const n = Math.round(Number(valor));
  return Number.isFinite(n) ? Math.max(1, Math.min(MAX_INTENTOS, n)) : 1;
}

/** Minutos del timer pedidos en el formulario (1 a MAX_MINUTOS); sin valor o 0, sin límite. */
export function leerMinutos(valor: unknown): number | undefined {
  const n = Math.round(Number(valor));
  return Number.isFinite(n) && n > 0 ? Math.min(MAX_MINUTOS, n) : undefined;
}

/** Intentos que tiene el alumno en la actividad (1 si no es de plataforma). */
export function intentosDe(act: Pick<Actividad, "formato" | "intentos" | "contenido" | "reactivos">): number {
  if (!esPlataforma(act) || act.contenido) return 1;
  // Si todos los reactivos son de un solo intento, no hay nada que volver a responder.
  if (act.reactivos.length && act.reactivos.every((r) => unSoloIntento(r.tipo))) return 1;
  return Math.max(1, Math.min(MAX_INTENTOS, Math.round(act.intentos ?? 1)));
}

/** Número del intento de la entrega (1 el primero). */
export function intentoDe(entrega: Pick<Entrega, "intentosPrevios"> | undefined): number {
  return (entrega?.intentosPrevios?.length ?? 0) + 1;
}

/**
 * Intentos del alumno en su entrega: los de la actividad más los que ganó con el premio "Segunda
 * oportunidad" (ver lib/logros). Solo actividades en plataforma con reactivos que admiten otro intento.
 */
export function intentosDeEntrega(act: Parameters<typeof intentosDe>[0], entrega: Pick<Entrega, "intentosExtra"> | undefined): number {
  const base = intentosDe(act);
  const extra = Math.max(0, Math.round(entrega?.intentosExtra ?? 0));
  if (!extra || !esPlataforma(act) || act.contenido) return base;
  if (act.reactivos.length && act.reactivos.every((r) => unSoloIntento(r.tipo))) return base;
  return base + extra;
}

/** true si el alumno ya calificado puede hacer otro intento. */
export function puedeOtroIntento(act: Parameters<typeof intentosDe>[0], entrega: Pick<Entrega, "estado" | "intentosPrevios" | "intentosExtra"> | undefined): boolean {
  if (!entrega || (entrega.estado !== "evaluada" && entrega.estado !== "aprobada")) return false;
  return intentoDe(entrega) < intentosDeEntrega(act, entrega);
}

/**
 * Versión que le toca al alumno en el intento `n` (1, 2, 3…): a partir de la suya, la siguiente en
 * orden (A → B → C → A…). Sin versiones, siempre la misma. undefined equivale a la A.
 */
export function versionDelIntento(act: Pick<Actividad, "versiones">, primera: string | undefined, n: number): string | undefined {
  const letras = letrasVersiones(act);
  if (letras.length <= 1) return primera;
  const inicio = Math.max(0, letras.indexOf(primera ?? "A"));
  const letra = letras[(inicio + Math.max(0, n - 1)) % letras.length];
  return letra === "A" ? undefined : letra;
}

/** Versión del primer intento de la entrega (la que se asignó al alumno). */
export function primeraVersion(entrega: Pick<Entrega, "version" | "intentosPrevios">): string | undefined {
  return entrega.intentosPrevios?.length ? entrega.intentosPrevios[0].version : entrega.version;
}

/** Números de los reactivos de un solo intento de la actividad. */
export function reactivosUnIntento(act: Pick<Actividad, "reactivos">): number[] {
  return act.reactivos.filter((r) => unSoloIntento(r.tipo)).map((r) => r.numero);
}

/**
 * Resultados de un intento nuevo: los reactivos de un solo intento conservan la calificación del
 * primer intento; los demás, la del intento nuevo.
 */
export function conResultadosFijos(act: Pick<Actividad, "reactivos">, nuevos: ResultadoReactivo[], entrega: Pick<Entrega, "intentosPrevios">): ResultadoReactivo[] {
  const primero = entrega.intentosPrevios?.[0];
  if (!primero) return nuevos;
  const fijos = new Set(reactivosUnIntento(act));
  const deAntes = primero.resultados.filter((r) => fijos.has(r.numero));
  return [...nuevos.filter((r) => !fijos.has(r.numero)), ...deAntes].sort((a, b) => a.numero - b.numero);
}
