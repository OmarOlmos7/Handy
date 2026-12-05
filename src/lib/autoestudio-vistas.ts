// Vistas de "Mis actividades autoasignadas" del alumno: el basculante las agrupa por tipo o por
// unidad del temario, o las filtra (pendientes) o las muestra todas juntas. Todo por código.
import { esDeLaUnidad } from "./ruta-aprendizaje";
import type { Asignatura, Autoactividad } from "./tipos";

export const VISTAS_AUTOESTUDIO = ["tipo", "unidad", "pendientes", "todas"] as const;
export type VistaAutoestudio = (typeof VISTAS_AUTOESTUDIO)[number];

/** Lee la vista pedida en la dirección (?ver=…); por omisión, por tipo. */
export function vistaAutoestudio(v: unknown): VistaAutoestudio {
  return VISTAS_AUTOESTUDIO.includes(v as VistaAutoestudio) ? (v as VistaAutoestudio) : "tipo";
}

const r1 = (n: number) => Math.round(n * 10) / 10;

/** Resumen de una sección: terminadas, por hacer y promedio de las calificadas (sobre 100). */
export function resumenSeccion(lista: Autoactividad[]) {
  const hechas = lista.filter((a) => a.estado === "completada" && a.calificacion !== undefined);
  return {
    terminadas: lista.filter((a) => a.estado === "completada").length,
    porHacer: lista.filter((a) => a.estado !== "completada").length,
    promedio: hechas.length ? r1(hechas.reduce((s, a) => s + a.calificacion!, 0) / hechas.length) : null,
  };
}

/** Una sección de la vista por unidad. `indice` es null para las que no caen en ninguna unidad. */
export interface GrupoAutoUnidad {
  indice: number | null;
  nombre: string | null;
  lista: Autoactividad[];
  terminadas: number;
  porHacer: number;
  promedio: number | null;
}

/**
 * Autoasignadas por unidad del temario: cada una va a la primera unidad cuyo tema o subtema
 * coincide con el suyo; las demás, a "Sin unidad" (al final). Las unidades vacías no salen.
 */
export function autoactividadesPorUnidad(lista: Autoactividad[], unidades: Pick<Asignatura["unidades"][number], "nombre" | "temas">[]): GrupoAutoUnidad[] {
  const cubos = unidades.map(() => [] as Autoactividad[]);
  const sinUnidad: Autoactividad[] = [];
  for (const a of lista) {
    const i = unidades.findIndex((u) => esDeLaUnidad(a.tema, u));
    if (i >= 0) cubos[i].push(a);
    else sinUnidad.push(a);
  }
  const grupos: GrupoAutoUnidad[] = cubos.map((l, i) => ({ indice: i, nombre: unidades[i].nombre, lista: l, ...resumenSeccion(l) }));
  grupos.push({ indice: null, nombre: null, lista: sinUnidad, ...resumenSeccion(sinUnidad) });
  return grupos.filter((g) => g.lista.length > 0);
}

/** Las que le faltan por terminar (por hacer o en revisión). */
export function autoactividadesPendientes(lista: Autoactividad[]): Autoactividad[] {
  return lista.filter((a) => a.estado !== "completada");
}
