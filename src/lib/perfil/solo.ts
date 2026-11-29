// Caracterización con la taxonomía SOLO (perfil CREAR): de cada actividad, unidad, del curso y de
// cada estudiante, para el grupo y para el alumno. Todo lo calcula el código con los intentos
// registrados; el nivel de un conjunto se obtiene del logro promedio por etapa (nivelAlcanzado).
import type { Actividad, EtapaCrear, IntentoActividad } from "../tipos";
import { ETAPAS_CREAR, type NivelSolo, SOLO_DE_ETAPA } from "./crear";
import { criteriosDelReactivo } from "../elementos";
import { etapaDeCriterio, etapaDePaso, etapaDeReactivo, nivelAlcanzado } from "./etapas";

/** Niveles SOLO de menor a mayor complejidad. */
export const NIVELES_SOLO: readonly NivelSolo[] = [
  "preestructural",
  "uniestructural",
  "multiestructural_basico",
  "multiestructural_avanzado",
  "relacional_basico",
  "relacional_avanzado",
  "relacional_consolidado",
  "abstracto_extendido",
];

export const esNivelSolo = (v: unknown): v is NivelSolo => typeof v === "string" && (NIVELES_SOLO as readonly string[]).includes(v);
/** Posición del nivel (0 preestructural … 7 abstracto extendido); -1 si no es un nivel. */
export const indiceSolo = (n: string) => (NIVELES_SOLO as readonly string[]).indexOf(n);

/** Gran familia SOLO de cada nivel (las cinco de Biggs y Collis). */
export type FamiliaSolo = "preestructural" | "uniestructural" | "multiestructural" | "relacional" | "abstracto";
export const familiaSolo = (n: NivelSolo): FamiliaSolo =>
  n.startsWith("multi") ? "multiestructural" : n.startsWith("relacional") ? "relacional" : n.startsWith("abstracto") ? "abstracto" : (n as FamiliaSolo);

/** Cuántos hay en cada nivel. */
export function distribucion(niveles: NivelSolo[]): Record<NivelSolo, number> {
  const d = Object.fromEntries(NIVELES_SOLO.map((n) => [n, 0])) as Record<NivelSolo, number>;
  for (const n of niveles) if (esNivelSolo(n)) d[n]++;
  return d;
}

/** Nivel mediano (el que caracteriza al conjunto); undefined sin datos. Con número par, el menor de los dos centrales. */
export function nivelMediano(niveles: NivelSolo[]): NivelSolo | undefined {
  const xs = niveles.filter(esNivelSolo).map(indiceSolo).sort((a, b) => a - b);
  if (!xs.length) return undefined;
  return NIVELES_SOLO[xs[Math.floor((xs.length - 1) / 2)]];
}

/** Etapas CREAR que evidencia la actividad (reactivos, pasos y criterios). */
export function etapasDeActividad(a: Pick<Actividad, "reactivos" | "criterios">): EtapaCrear[] {
  const set = new Set<EtapaCrear>();
  for (const r of a.reactivos) {
    if (!(r.puntos > 0)) continue;
    const propia = etapaDeReactivo(r);
    set.add(propia);
    for (const p of r.pasos ?? []) set.add(etapaDePaso(p, propia));
    for (const { criterio } of criteriosDelReactivo(a, r.numero)) set.add(etapaDeCriterio(criterio, propia));
  }
  return ETAPAS_CREAR.filter((e) => set.has(e));
}

/** Nivel SOLO más alto que la actividad permite demostrar: el de su etapa más avanzada. */
export function nivelQueExige(a: Pick<Actividad, "reactivos" | "criterios">): NivelSolo | undefined {
  const etapas = etapasDeActividad(a);
  return etapas.length ? SOLO_DE_ETAPA[etapas[etapas.length - 1]] : undefined;
}

/** Último intento de cada actividad y alumno. */
export function ultimosIntentos(intentos: IntentoActividad[]): IntentoActividad[] {
  const m = new Map<string, IntentoActividad>();
  for (const x of intentos) {
    const k = `${x.alumnoId}|${x.actividadId}`;
    const u = m.get(k);
    if (!u || x.numero > u.numero) m.set(k, x);
  }
  return [...m.values()];
}

/** Nivel de un conjunto de intentos de un alumno: el del logro promedio por etapa. */
export function nivelDeIntentos(lista: Pick<IntentoActividad, "porEtapa">[]): NivelSolo | undefined {
  if (!lista.length) return undefined;
  const porEtapa: Partial<Record<EtapaCrear, number>> = {};
  for (const e of ETAPAS_CREAR) {
    const vs = lista.map((x) => x.porEtapa[e]).filter((v): v is number => v !== undefined);
    if (vs.length) porEtapa[e] = Math.round(vs.reduce((s, v) => s + v, 0) / vs.length);
  }
  return nivelAlcanzado(porEtapa);
}

export interface CaracterizacionSolo {
  /** Nivel que caracteriza al conjunto (mediano). */
  nivel?: NivelSolo;
  distribucion: Record<NivelSolo, number>;
  /** Alumnos con dato. */
  n: number;
}

const caracterizar = (niveles: (NivelSolo | undefined)[]): CaracterizacionSolo => {
  const xs = niveles.filter((n): n is NivelSolo => !!n);
  return { nivel: nivelMediano(xs), distribucion: distribucion(xs), n: xs.length };
};

export interface FilaEstudianteSolo {
  alumnoId: string;
  curso?: NivelSolo;
  /** Nivel por unidad (en el orden de `unidades`). */
  unidades: (NivelSolo | undefined)[];
  /** Nivel en el último intento de cada actividad, por id. */
  actividades: Record<string, NivelSolo>;
}

export interface TableroSolo {
  curso: CaracterizacionSolo;
  unidades: ({ unidad: string } & CaracterizacionSolo)[];
  actividades: ({ actividadId: string; exige?: NivelSolo; unidad?: string } & CaracterizacionSolo)[];
  estudiantes: FilaEstudianteSolo[];
}

/**
 * Tablero SOLO del grupo (o de un solo alumno, con un solo id): caracteriza la actividad, la unidad,
 * el curso y a cada estudiante. Cada estudiante cuenta con el último intento de cada actividad.
 */
export function tableroSolo(
  intentos: IntentoActividad[],
  alumnoIds: string[],
  grupoId: string,
  actividades: Pick<Actividad, "id" | "temario" | "reactivos" | "criterios">[],
  unidades: string[],
): TableroSolo {
  const ids = new Set(alumnoIds);
  const finales = ultimosIntentos(intentos.filter((x) => x.grupoId === grupoId && ids.has(x.alumnoId)));
  const unidadDe = new Map(actividades.map((a) => [a.id, a.temario?.unidad]));
  const estudiantes: FilaEstudianteSolo[] = alumnoIds
    .map((alumnoId) => {
      const suyos = finales.filter((x) => x.alumnoId === alumnoId);
      return {
        alumnoId,
        curso: nivelDeIntentos(suyos),
        unidades: unidades.map((u) => nivelDeIntentos(suyos.filter((x) => unidadDe.get(x.actividadId) === u))),
        actividades: Object.fromEntries(suyos.filter((x) => esNivelSolo(x.nivel)).map((x) => [x.actividadId, x.nivel as NivelSolo])),
      };
    })
    .filter((f) => f.curso);
  const conIntentos = actividades.filter((a) => finales.some((x) => x.actividadId === a.id));
  return {
    curso: caracterizar(estudiantes.map((f) => f.curso)),
    unidades: unidades.map((unidad, i) => ({ unidad, ...caracterizar(estudiantes.map((f) => f.unidades[i])) })),
    actividades: conIntentos.map((a) => ({
      actividadId: a.id,
      exige: nivelQueExige(a),
      unidad: a.temario?.unidad,
      ...caracterizar(estudiantes.map((f) => f.actividades[a.id])),
    })),
    estudiantes,
  };
}

/** Nivel SOLO de cada intento del alumno en orden de fecha, para ver su progresión. */
export function progresionSolo(intentos: IntentoActividad[]): { fecha: string; actividadId: string; numero: number; nivel: NivelSolo }[] {
  return [...intentos]
    .filter((x) => esNivelSolo(x.nivel))
    .sort((a, b) => a.fecha.localeCompare(b.fecha))
    .map((x) => ({ fecha: x.fecha, actividadId: x.actividadId, numero: x.numero, nivel: x.nivel as NivelSolo }));
}
