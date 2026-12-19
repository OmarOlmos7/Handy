"use client";

// Unidad elegida en la línea de tiempo de un curso del profesor. La vista del curso la publica aquí
// para que "Nueva actividad" (en la franja izquierda o en el botón del teléfono) llegue con esa
// unidad ya puesta en el selector de temario. Vive solo en memoria: al salir del curso se olvida.
import { useSyncExternalStore } from "react";

type Elegida = { curso: string; indice: number } | null;

let actual: Elegida = null;
const oyentes = new Set<() => void>();

export function publicarUnidadElegida(valor: Elegida) {
  if (actual?.curso === valor?.curso && actual?.indice === valor?.indice) return;
  actual = valor;
  oyentes.forEach((o) => o());
}

function suscribir(o: () => void) {
  oyentes.add(o);
  return () => oyentes.delete(o);
}

/** Índice de la unidad elegida en ese curso, si hay una. */
export function useUnidadElegida(curso: string | undefined): number | undefined {
  const v = useSyncExternalStore(suscribir, () => actual, () => null);
  return curso && v?.curso === curso ? v.indice : undefined;
}

/** Enlace al alta con el curso y, si hay, la unidad elegida. */
export function enlaceNuevaActividad(base: string, curso: string, unidad: number | undefined) {
  const q = new URLSearchParams({ grupo: curso });
  if (unidad !== undefined) q.set("unidad", String(unidad + 1));
  return `${base}?${q}`;
}
