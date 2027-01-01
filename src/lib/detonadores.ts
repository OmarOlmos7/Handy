// Detonador de actividades (pedido de Omar, 2026-12-15): avisos automáticos en la herramienta de
// Avisos del curso. Al publicarse una actividad (su fecha de alta) sale un aviso a todo el grupo y un
// día antes de su fecha de entrega sale un recordatorio a quien aún no entrega. El profesor lo
// enciende o apaga por tipo de actividad en la personalización del curso. Este módulo no usa nada del
// servidor para poder probarlo; el envío está en detonadores-avisos.ts.
import { limpiarEtiqueta } from "./etiquetas";
import { actividadVisible, cierreEntrega } from "./periodo";
import type { Actividad, BaseDeDatos, DetonadoresCurso, Grupo, ReglaDetonador } from "./tipos";

const HORA = 3_600_000;
/** El recordatorio sale cuando falta un día (o menos) para el cierre de entregas. */
export const ANTICIPACION_MS = 24 * HORA;
/**
 * El aviso de publicación solo sale dentro de las 24 h siguientes a la fecha de alta: así, al
 * encender el detonador (o al actualizar el servidor) no llueven avisos de actividades viejas.
 */
export const VENTANA_PUBLICACION_MS = 24 * HORA;

export const REGLA_ENCENDIDA: ReglaDetonador = { publicacion: true, recordatorio: true };

/** Configuración del curso con sus valores por omisión (todo encendido). */
export function detonadoresDe(grupo: Pick<Grupo, "detonadores">): DetonadoresCurso {
  const d = grupo.detonadores;
  return {
    activo: d?.activo ?? true,
    general: { ...REGLA_ENCENDIDA, ...d?.general },
    porTipo: { ...d?.porTipo },
  };
}

/** Clave de un tipo de actividad en `porTipo` (la etiqueta en minúsculas; "" sin tipo). */
export function claveTipo(etiqueta?: string): string {
  return (limpiarEtiqueta(etiqueta) ?? "").toLowerCase();
}

/** Regla que aplica a una actividad de este tipo (sin regla propia, la general). */
export function reglaDe(config: DetonadoresCurso, etiqueta?: string): ReglaDetonador {
  if (!config.activo) return { publicacion: false, recordatorio: false };
  const clave = claveTipo(etiqueta);
  return (clave && config.porTipo?.[clave]) || config.general;
}

/** Revisa y limpia lo que manda el formulario. */
export function limpiarDetonadores(entrada: unknown): DetonadoresCurso {
  const e = (entrada ?? {}) as Partial<DetonadoresCurso>;
  const regla = (r: unknown): ReglaDetonador => {
    const x = (r ?? {}) as Partial<ReglaDetonador>;
    return { publicacion: x.publicacion === true, recordatorio: x.recordatorio === true };
  };
  const porTipo: Record<string, ReglaDetonador> = {};
  for (const [k, v] of Object.entries(e.porTipo ?? {}).slice(0, 60)) {
    const clave = claveTipo(k);
    if (clave) porTipo[clave] = regla(v);
  }
  return { activo: e.activo !== false, general: regla(e.general), porTipo };
}

/** Momento de publicación de la actividad: su fecha de alta para los alumnos o, si no hay, su creación. */
export function momentoPublicacion(a: Pick<Actividad, "visibleDesde" | "creadaEn">): string | undefined {
  return a.visibleDesde ?? a.creadaEn;
}

export type ClaseDetonador = "publicacion" | "recordatorio";

export interface Disparo {
  clase: ClaseDetonador;
  actividad: Actividad;
  grupo: Grupo;
  /** Matrículas a quienes va el aviso. */
  destinatarios: string[];
  /** Cierre de entregas (ISO), si la actividad lo tiene. */
  cierre?: string;
  /** true si el recordatorio se omite porque el aviso de publicación ya dice la fecha de entrega. */
  omitirRecordatorio?: boolean;
}

const ms = (iso?: string) => {
  const n = iso ? Date.parse(iso) : NaN;
  return Number.isFinite(n) ? n : undefined;
};

/**
 * Avisos que tocan ahora. Cada actividad manda a lo sumo un aviso de publicación y un recordatorio
 * (se marcan en `Actividad.avisosAuto`). No cuentan cursos archivados, sin alumnos, actividades de
 * ejemplo ni las que ya cerraron entregas.
 */
export function disparosPendientes(db: Pick<BaseDeDatos, "grupos" | "actividades" | "entregas">, ahora: Date = new Date()): Disparo[] {
  const t = ahora.getTime();
  const grupos = new Map(db.grupos.filter((g) => !g.archivado && g.alumnos.length > 0).map((g) => [g.id, g]));
  const entregaron = new Map<string, Set<string>>();
  for (const e of db.entregas) {
    if (!entregaron.has(e.actividadId)) entregaron.set(e.actividadId, new Set());
    entregaron.get(e.actividadId)!.add(e.matricula);
  }
  const disparos: Disparo[] = [];
  for (const a of db.actividades) {
    const grupo = grupos.get(a.grupoId);
    if (!grupo || a.demo) continue;
    const regla = reglaDe(detonadoresDe(grupo), a.etiqueta);
    if (!regla.publicacion && !regla.recordatorio) continue;
    const cierre = cierreEntrega(a);
    const fin = ms(cierre);
    if (fin !== undefined && t >= fin) continue;
    const todos = grupo.alumnos.map((x) => x.matricula);
    const faltaCierre = fin !== undefined && fin - t <= ANTICIPACION_MS;

    let publicada = false;
    const pub = ms(momentoPublicacion(a));
    if (regla.publicacion && !a.avisosAuto?.publicacion && pub !== undefined && t >= pub && t - pub < VENTANA_PUBLICACION_MS) {
      publicada = true;
      disparos.push({ clase: "publicacion", actividad: a, grupo, destinatarios: todos, cierre, omitirRecordatorio: faltaCierre });
    }
    if (!publicada && regla.recordatorio && !a.avisosAuto?.recordatorio && faltaCierre && actividadVisible(a, ahora)) {
      const ya = entregaron.get(a.id) ?? new Set<string>();
      const faltan = todos.filter((m) => !ya.has(m));
      if (faltan.length) disparos.push({ clase: "recordatorio", actividad: a, grupo, destinatarios: faltan, cierre });
    }
  }
  return disparos;
}

/** Tipos de actividad del curso para el menú: los sugeridos, los del plan de evaluación y los usados. */
export function tiposDelCurso(sugeridos: string[], grupo: Pick<Grupo, "planEvaluacion">, actividades: Pick<Actividad, "etiqueta">[]): string[] {
  const vistos = new Map<string, string>();
  const agregar = (e?: string) => {
    const l = limpiarEtiqueta(e);
    if (l && !vistos.has(l.toLowerCase())) vistos.set(l.toLowerCase(), l);
  };
  sugeridos.forEach(agregar);
  grupo.planEvaluacion?.pesos.forEach((p) => agregar(p.etiqueta));
  actividades.forEach((a) => agregar(a.etiqueta));
  return [...vistos.values()];
}
