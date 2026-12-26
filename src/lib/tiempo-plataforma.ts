// Tiempo de actividad del alumno: en la plataforma (desde que entra hasta que sale, en cualquier
// página) y en cada actividad del curso. La página manda un pulso cada 30 s con los segundos que la
// pestaña estuvo visible y en uso; aquí se suman por día. Solo se guardan conteos.
import { ahoraEnMexico, sumarDias } from "./asesorias";
import { lunesDeSemana } from "./accesos";
import type { AccesoActividad, BaseDeDatos, TiempoActividad } from "./tipos";

/** Máximo de segundos que cuenta un pulso (la página lo manda cada 30 s). */
export const MAX_PULSO_PLATAFORMA = 60;
/** Un pulso que llega antes de esto después del anterior no suma (otra pestaña abierta, duplicados). */
export const MIN_ENTRE_PULSOS_PLATAFORMA = 15;
/** Días de historial que se guardan (lo demás se borra al registrar). */
export const DIAS_HISTORIAL_PLATAFORMA = 400;
/** Actividades que se dibujan como columna propia; las demás se juntan en "Otras". */
export const MAX_BARRAS = 6;

/** Suma un pulso al tiempo del alumno en la plataforma. Devuelve los segundos que sí contaron. */
export function registrarPulsoPlataforma(db: Pick<BaseDeDatos, "tiempoPlataforma">, alumnoId: string, segundos: unknown, ahora = new Date()): number {
  const s = typeof segundos === "number" && Number.isFinite(segundos) ? Math.round(Math.min(MAX_PULSO_PLATAFORMA, Math.max(0, segundos))) : 0;
  if (!s) return 0;
  db.tiempoPlataforma ??= [];
  const propios = db.tiempoPlataforma.filter((x) => x.alumnoId === alumnoId);
  const ultima = Math.max(0, ...propios.map((x) => Date.parse(x.ultima) || 0));
  if (ahora.getTime() - ultima < MIN_ENTRE_PULSOS_PLATAFORMA * 1000) return 0;
  const dia = ahoraEnMexico(ahora).fecha;
  let r = propios.find((x) => x.dia === dia);
  if (!r) {
    r = { alumnoId, dia, segundos: 0, ultima: ahora.toISOString() };
    db.tiempoPlataforma.push(r);
  }
  r.segundos += s;
  r.ultima = ahora.toISOString();
  const limite = sumarDias(dia, -DIAS_HISTORIAL_PLATAFORMA);
  if (db.tiempoPlataforma.some((x) => x.dia < limite)) db.tiempoPlataforma = db.tiempoPlataforma.filter((x) => x.dia >= limite);
  return s;
}

export interface BarraTiempo {
  /** Id de la actividad, u "otras" para las que se juntan. */
  id: string;
  nombre: string;
  segundos: number;
  /** Actividad propia del alumno (autoestudio). */
  propia?: boolean;
  /** Cuántas actividades junta la columna "Otras". */
  juntas?: number;
}

export interface HistogramaTiempo {
  /** Columnas por actividad, de más a menos tiempo (con "Otras" al final si hace falta). */
  barras: BarraTiempo[];
  /** Suma del tiempo en las actividades del curso. */
  actividades: number;
  /** Tiempo total en la plataforma en el mismo periodo (todas las páginas y cursos). */
  plataforma: number;
  /** Periodo que cubre (AAAA-MM-DD). */
  desde: string;
  hasta: string;
}

export interface NombreActividad {
  id: string;
  nombre: string;
  propia?: boolean;
}

function armar(porActividad: Map<string, number>, nombres: NombreActividad[], plataforma: number, desde: string, hasta: string): HistogramaTiempo {
  const porId = new Map(nombres.map((n) => [n.id, n]));
  const todas = [...porActividad.entries()]
    .filter(([id, s]) => s > 0 && porId.has(id))
    .map(([id, segundos]) => ({ id, nombre: porId.get(id)!.nombre, segundos, ...(porId.get(id)!.propia ? { propia: true } : {}) }))
    .sort((a, b) => b.segundos - a.segundos || a.nombre.localeCompare(b.nombre));
  const barras: BarraTiempo[] = todas.length > MAX_BARRAS ? todas.slice(0, MAX_BARRAS - 1) : todas;
  if (todas.length > MAX_BARRAS) {
    const resto = todas.slice(MAX_BARRAS - 1);
    barras.push({ id: "otras", nombre: "", segundos: resto.reduce((s, x) => s + x.segundos, 0), juntas: resto.length });
  }
  return { barras, actividades: todas.reduce((s, x) => s + x.segundos, 0), plataforma, desde, hasta };
}

export interface DatosTiempoAlumno {
  grupoId: string;
  matricula: string;
  alumnoId: string;
  /** Actividades del curso (del profesor y propias) con su nombre. */
  nombres: NombreActividad[];
  accesos: AccesoActividad[];
  tiempos: TiempoActividad[];
  plataforma: BaseDeDatos["tiempoPlataforma"];
}

/** Tiempo de la semana de hoy (lunes a hoy) por actividad del curso y en la plataforma. */
export function tiempoSemana(d: DatosTiempoAlumno, hoy: string): HistogramaTiempo {
  const desde = lunesDeSemana(hoy);
  const porActividad = new Map<string, number>();
  for (const a of d.accesos) {
    if (a.grupoId !== d.grupoId || a.matricula !== d.matricula || a.dia < desde || a.dia > hoy) continue;
    porActividad.set(a.actividadId, (porActividad.get(a.actividadId) ?? 0) + a.segundos);
  }
  const plataforma = (d.plataforma ?? []).filter((x) => x.alumnoId === d.alumnoId && x.dia >= desde && x.dia <= hoy).reduce((s, x) => s + x.segundos, 0);
  return armar(porActividad, d.nombres, plataforma, desde, hoy);
}

/**
 * Tiempo acumulado en todo el curso (de su inicio a hoy). En las actividades del profesor vale el
 * cronómetro histórico (`tiempos`), que es anterior al registro por día; en las propias, la suma de
 * los días. La plataforma suma los días desde el inicio del curso.
 */
export function tiempoCurso(d: DatosTiempoAlumno, hoy: string, inicio?: string): HistogramaTiempo {
  const porActividad = new Map<string, number>();
  for (const a of d.accesos) {
    if (a.grupoId !== d.grupoId || a.matricula !== d.matricula) continue;
    porActividad.set(a.actividadId, (porActividad.get(a.actividadId) ?? 0) + a.segundos);
  }
  const delCurso = new Set(d.nombres.filter((n) => !n.propia).map((n) => n.id));
  for (const t of d.tiempos) {
    if (t.matricula !== d.matricula || !delCurso.has(t.actividadId)) continue;
    porActividad.set(t.actividadId, Math.max(porActividad.get(t.actividadId) ?? 0, t.segundos));
  }
  const propios = (d.plataforma ?? []).filter((x) => x.alumnoId === d.alumnoId && x.dia <= hoy);
  const desde = inicio && inicio <= hoy ? inicio : (propios.map((x) => x.dia).sort()[0] ?? hoy);
  const plataforma = propios.filter((x) => x.dia >= desde).reduce((s, x) => s + x.segundos, 0);
  return armar(porActividad, d.nombres, plataforma, desde, hoy);
}
