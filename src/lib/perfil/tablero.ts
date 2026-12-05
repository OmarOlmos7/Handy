// Reporte en tablero (etapa 3 del perfil CREAR): perfil del alumno en el curso, evolución,
// fortalezas y áreas a desarrollar, horario de trabajo, avance por unidad y resumen del grupo.
// Todo lo calcula este código con los intentos registrados; la IA solo redacta la ruta de mejora.
import type { Actividad, EtapaCrear, IntentoActividad, NivelConocimiento, ReflexionPerfil, ValoracionInicial } from "../tipos";
import { ETAPAS_CREAR, type NivelSolo } from "./crear";
import { UMBRAL_LOGRO, nivelAlcanzado } from "./etapas";
import { perfilEtapasCurso } from "./intentos";

/** Desde este logro, una etapa se considera fortaleza. */
export const UMBRAL_FORTALEZA = 85;

/** Franjas del día (hora del centro de México) para el horario de trabajo. */
export const FRANJAS = ["madrugada", "manana", "tarde", "noche"] as const;
export type Franja = (typeof FRANJAS)[number];
export const franjaDe = (hora: number): Franja => (hora < 6 ? "madrugada" : hora < 12 ? "manana" : hora < 18 ? "tarde" : "noche");

/** Logro que el alumno esperaba de sí mismo según su autodiagnóstico, para compararlo con el real. */
export const ESPERADO_AUTODIAGNOSTICO: Record<NivelConocimiento, number> = { avanzado: 90, bueno: 75, basico: 60, apoyo: 40, sin_idea: 20 };

export interface EtapaValor {
  etapa: EtapaCrear;
  logro: number;
}

/** Fortalezas (≥ 85 %, de mayor a menor) y áreas a desarrollar (< 70 %, de menor a mayor). */
export function fortalezasYAreas(porEtapa: Partial<Record<EtapaCrear, number>>): { fortalezas: EtapaValor[]; areas: EtapaValor[] } {
  const lista = ETAPAS_CREAR.filter((e) => porEtapa[e] !== undefined).map((e) => ({ etapa: e, logro: porEtapa[e]! }));
  return {
    fortalezas: lista.filter((x) => x.logro >= UMBRAL_FORTALEZA).sort((a, b) => b.logro - a.logro),
    areas: lista.filter((x) => x.logro < UMBRAL_LOGRO).sort((a, b) => a.logro - b.logro),
  };
}

export interface PuntoEvolucion {
  fecha: string;
  calificacion: number;
  origen: IntentoActividad["origen"];
  actividadId: string;
  numero: number;
  /** Nivel SOLO del intento. */
  nivel: string;
}

/** Todos los intentos del alumno en el curso, en orden de fecha. */
export function evolucion(intentos: IntentoActividad[]): PuntoEvolucion[] {
  return [...intentos]
    .sort((a, b) => a.fecha.localeCompare(b.fecha))
    .map((x) => ({ fecha: x.fecha, calificacion: x.calificacion, origen: x.origen, actividadId: x.actividadId, numero: x.numero, nivel: x.nivel }));
}

/**
 * Horario de trabajo: intentos por día de la semana (0 domingo) y franja del día. `masFrecuente` es
 * la celda con más intentos (o undefined sin datos).
 */
export function horarioTrabajo(intentos: Pick<IntentoActividad, "dia" | "hora">[]): { celdas: number[][]; maximo: number; masFrecuente?: { dia: number; franja: Franja } } {
  const celdas = Array.from({ length: 7 }, () => FRANJAS.map(() => 0));
  for (const x of intentos) if (x.dia >= 0 && x.dia < 7) celdas[x.dia][FRANJAS.indexOf(franjaDe(x.hora))]++;
  let maximo = 0;
  let masFrecuente: { dia: number; franja: Franja } | undefined;
  celdas.forEach((fila, d) =>
    fila.forEach((n, f) => {
      if (n > maximo) {
        maximo = n;
        masFrecuente = { dia: d, franja: FRANJAS[f] };
      }
    }),
  );
  return { celdas, maximo, masFrecuente };
}

/**
 * Barras apiladas del horario: por día (0 domingo), el total de intentos y el porcentaje de ellos en
 * cada franja del día. Los porcentajes de un día suman 100 (resto mayor); un día sin intentos, ceros.
 */
export function barrasHorario(celdas: number[][]): { total: number; porcentajes: number[] }[] {
  return celdas.map((fila) => {
    const total = fila.reduce((a, b) => a + b, 0);
    if (!total) return { total, porcentajes: fila.map(() => 0) };
    const exactos = fila.map((n) => (n * 100) / total);
    const porcentajes = exactos.map(Math.floor);
    let falta = 100 - porcentajes.reduce((a, b) => a + b, 0);
    const orden = exactos.map((x, i) => [x - Math.floor(x), i] as const).sort((a, b) => b[0] - a[0]);
    for (const [, i] of orden) {
      if (falta <= 0) break;
      porcentajes[i]++;
      falta--;
    }
    return { total, porcentajes };
  });
}

/** Último intento de cada actividad. */
function ultimos(intentos: IntentoActividad[]): IntentoActividad[] {
  const m = new Map<string, IntentoActividad>();
  for (const x of intentos) {
    const u = m.get(x.actividadId);
    if (!u || x.numero > u.numero) m.set(x.actividadId, x);
  }
  return [...m.values()];
}

const promedio = (xs: number[]) => (xs.length ? Math.round(xs.reduce((s, x) => s + x, 0) / xs.length) : null);

function promedioEtapas(lista: Pick<IntentoActividad, "porEtapa">[]): Partial<Record<EtapaCrear, number>> {
  const out: Partial<Record<EtapaCrear, number>> = {};
  for (const e of ETAPAS_CREAR) {
    const v = promedio(lista.map((x) => x.porEtapa[e]).filter((v): v is number => v !== undefined));
    if (v !== null) out[e] = v;
  }
  return out;
}

export interface UnidadTablero {
  unidad: string;
  /** Promedio (sobre 100) del último intento de cada actividad de la unidad. */
  calificacion: number | null;
  porEtapa: Partial<Record<EtapaCrear, number>>;
  actividades: number;
  /** Lo que el alumno dijo de sí mismo en su autodiagnóstico, si lo hizo. */
  autodiagnostico?: NivelConocimiento;
}

/** Avance por unidad del temario: actividades de cada unidad (por su temario) y su logro. */
export function porUnidad(
  intentos: IntentoActividad[],
  actividades: Pick<Actividad, "id" | "temario">[],
  unidades: string[],
  valoracion?: Pick<ValoracionInicial, "niveles">,
): UnidadTablero[] {
  const unidadDe = new Map(actividades.map((a) => [a.id, a.temario?.unidad]));
  const finales = ultimos(intentos);
  return unidades.map((unidad) => {
    const suyos = finales.filter((x) => unidadDe.get(x.actividadId) === unidad);
    return {
      unidad,
      calificacion: promedio(suyos.map((x) => x.calificacion)),
      porEtapa: promedioEtapas(suyos),
      actividades: suyos.length,
      ...(valoracion?.niveles[unidad] ? { autodiagnostico: valoracion.niveles[unidad] } : {}),
    };
  });
}

export interface ReporteAlumno {
  porEtapa: Partial<Record<EtapaCrear, number>>;
  nivel: NivelSolo;
  fortalezas: EtapaValor[];
  areas: EtapaValor[];
  evolucion: PuntoEvolucion[];
  horario: ReturnType<typeof horarioTrabajo>;
  /** Promedio (sobre 100) del último intento de cada actividad. */
  calificacion: number | null;
  actividades: number;
  intentos: number;
  casos: number;
  segundos: number;
  /** Diferencia entre el primer intento y el último de las actividades con más de uno (puntos). */
  mejoraCasos: number | null;
  /** Frecuencia y constancia del trabajo. */
  frecuencia: FrecuenciaTrabajo;
  /** Intentos por rango de calificación (ver RANGOS_CALIFICACION). */
  histograma: number[];
}

/** Reporte del alumno en el curso con sus intentos (ya filtrados por alumno y curso). */
export function reporteAlumno(intentos: IntentoActividad[], alumnoId: string, grupoId: string): ReporteAlumno {
  const propios = intentos.filter((x) => x.alumnoId === alumnoId && x.grupoId === grupoId);
  const { porEtapa, actividades } = perfilEtapasCurso(propios, alumnoId, grupoId);
  const finales = ultimos(propios);
  const mejoras: number[] = [];
  for (const u of finales) {
    const primero = propios.find((x) => x.actividadId === u.actividadId && x.numero === 1);
    if (primero && u.numero > 1) mejoras.push(u.calificacion - primero.calificacion);
  }
  return {
    porEtapa,
    nivel: nivelAlcanzado(porEtapa),
    ...fortalezasYAreas(porEtapa),
    evolucion: evolucion(propios),
    horario: horarioTrabajo(propios),
    calificacion: promedio(finales.map((x) => x.calificacion)),
    actividades,
    intentos: propios.length,
    casos: propios.filter((x) => x.origen === "caso").length,
    segundos: propios.reduce((s, x) => s + (x.segundos ?? 0), 0),
    mejoraCasos: promedio(mejoras),
    frecuencia: frecuenciaTrabajo(propios),
    histograma: histogramaCalificaciones(propios),
  };
}

export interface ReporteGrupo {
  alumnos: number;
  /** Promedio de las calificaciones de los alumnos. */
  calificacion: number | null;
  porEtapa: Partial<Record<EtapaCrear, number>>;
  /** Cuántos alumnos hay en cada nivel SOLO. */
  niveles: Partial<Record<NivelSolo, number>>;
  /** Alumnos con cada etapa como área a desarrollar. */
  areas: Partial<Record<EtapaCrear, number>>;
  horario: ReturnType<typeof horarioTrabajo>;
}

/** Resumen del grupo con los alumnos que dieron su consentimiento. */
export function reporteGrupo(intentos: IntentoActividad[], alumnoIds: string[], grupoId: string): ReporteGrupo {
  const reportes = alumnoIds.map((id) => reporteAlumno(intentos, id, grupoId)).filter((r) => r.intentos > 0);
  const niveles: Partial<Record<NivelSolo, number>> = {};
  const areas: Partial<Record<EtapaCrear, number>> = {};
  for (const r of reportes) {
    niveles[r.nivel] = (niveles[r.nivel] ?? 0) + 1;
    for (const a of r.areas) areas[a.etapa] = (areas[a.etapa] ?? 0) + 1;
  }
  const delGrupo = intentos.filter((x) => x.grupoId === grupoId && alumnoIds.includes(x.alumnoId));
  return { alumnos: reportes.length, calificacion: promedio(reportes.flatMap((r) => (r.calificacion === null ? [] : [r.calificacion]))), porEtapa: promedioEtapas(reportes), niveles, areas, horario: horarioTrabajo(delGrupo) };
}

/** Seguimiento por etapa del grupo: logro promedio (0-100) y actividades evaluadas con esa etapa. */
export interface EtapaGrupo {
  etapa: EtapaCrear;
  /** Promedio de los alumnos (cada uno con el último intento de cada actividad); null sin datos. */
  logro: number | null;
  /** Actividades distintas evaluadas que evidencian la etapa. */
  actividades: number;
  /** Alumnos con datos en la etapa. */
  alumnos: number;
}

/** Barras del histograma "Seguimiento por etapa" sobre una escala de 100 %. */
export function seguimientoEtapasGrupo(intentos: IntentoActividad[], alumnoIds: string[], grupoId: string): EtapaGrupo[] {
  const ids = new Set(alumnoIds);
  const porAlumno = new Map<string, IntentoActividad[]>();
  for (const x of intentos) if (x.grupoId === grupoId && ids.has(x.alumnoId)) porAlumno.set(x.alumnoId, [...(porAlumno.get(x.alumnoId) ?? []), x]);
  const actividades = new Map<EtapaCrear, Set<string>>();
  const logros = new Map<EtapaCrear, number[]>();
  for (const lista of porAlumno.values()) {
    const finales = ultimos(lista);
    const propio = promedioEtapas(finales);
    for (const x of finales) for (const e of Object.keys(x.porEtapa) as EtapaCrear[]) (actividades.get(e) ?? actividades.set(e, new Set()).get(e)!).add(x.actividadId);
    for (const [e, v] of Object.entries(propio) as [EtapaCrear, number][]) logros.set(e, [...(logros.get(e) ?? []), v]);
  }
  return ETAPAS_CREAR.map((etapa) => ({
    etapa,
    logro: promedio(logros.get(etapa) ?? []),
    actividades: actividades.get(etapa)?.size ?? 0,
    alumnos: logros.get(etapa)?.length ?? 0,
  }));
}

/**
 * Horario del grupo para las barras apiladas: por día (0 domingo) y franja, el % del total de
 * intentos de la semana y su frecuencia. Los % de todas las celdas suman 100 (resto mayor).
 */
export function horarioPorcentual(celdas: number[][]): { total: number; dias: { porcentaje: number; franjas: { n: number; porcentaje: number }[] }[] } {
  const total = celdas.flat().reduce((a, b) => a + b, 0);
  if (!total) return { total, dias: celdas.map((fila) => ({ porcentaje: 0, franjas: fila.map((n) => ({ n, porcentaje: 0 })) })) };
  const exactos = celdas.flat().map((n) => (n * 100) / total);
  const enteros = exactos.map(Math.floor);
  let falta = 100 - enteros.reduce((a, b) => a + b, 0);
  for (const [, i] of exactos.map((x, i) => [x - Math.floor(x), i] as const).sort((a, b) => b[0] - a[0])) {
    if (falta <= 0) break;
    enteros[i]++;
    falta--;
  }
  const ancho = celdas[0]?.length ?? 0;
  const dias = celdas.map((fila, d) => {
    const franjas = fila.map((n, f) => ({ n, porcentaje: enteros[d * ancho + f] }));
    return { porcentaje: franjas.reduce((s, x) => s + x.porcentaje, 0), franjas };
  });
  return { total, dias };
}

// ---------- Reflexiones del profesor ----------

export const LARGO_REFLEXION = 3000;

/** Clave de una reflexión: "unidad:<nombre>" o "cierre". */
export const claveReflexion = (r: Pick<ReflexionPerfil, "alcance" | "unidad">) => (r.alcance === "cierre" ? "cierre" : `unidad:${r.unidad ?? ""}`);

/** Guarda (o borra, si queda vacía) la reflexión de una unidad o del cierre del curso. */
export function guardarReflexion(
  lista: ReflexionPerfil[] | undefined,
  datos: { grupoId: string; alcance: ReflexionPerfil["alcance"]; unidad?: string; texto: string },
  ahora: Date = new Date(),
): ReflexionPerfil[] {
  const texto = datos.texto.replace(/\r\n/g, "\n").trim().slice(0, LARGO_REFLEXION);
  const nueva: ReflexionPerfil = {
    grupoId: datos.grupoId,
    alcance: datos.alcance,
    ...(datos.alcance === "unidad" ? { unidad: (datos.unidad ?? "").slice(0, 200) } : {}),
    texto,
    actualizadoEn: ahora.toISOString(),
  };
  const resto = (lista ?? []).filter((r) => !(r.grupoId === datos.grupoId && claveReflexion(r) === claveReflexion(nueva)));
  return texto ? [...resto, nueva] : resto;
}

/** Reflexiones del curso por clave. */
export function reflexionesDelCurso(lista: ReflexionPerfil[] | undefined, grupoId: string): Map<string, ReflexionPerfil> {
  return new Map((lista ?? []).filter((r) => r.grupoId === grupoId).map((r) => [claveReflexion(r), r]));
}

// ---------- Datos para la ruta de mejora (IA) ----------

/**
 * Lo único que viaja a la IA para redactar la ruta de mejora: números por etapa, nivel, horario y
 * el modelo CREAR del curso. Nunca el nombre, la matrícula ni el correo del alumno.
 */
export function datosRutaMejora(r: ReporteAlumno, materia: string, modelo: { etapas: Record<EtapaCrear, { evidencias: string; procesos: string }> }, stroop?: { efectoInicio?: number | null; efectoFin?: number | null }) {
  return {
    materia,
    logroPorEtapa: r.porEtapa,
    nivelSolo: r.nivel,
    fortalezas: r.fortalezas.map((x) => x.etapa),
    areasADesarrollar: r.areas.map((x) => x.etapa),
    calificacionPromedio: r.calificacion,
    actividades: r.actividades,
    intentos: r.intentos,
    casosEquivalentes: r.casos,
    mejoraConCasos: r.mejoraCasos,
    horarioMasFrecuente: r.horario.masFrecuente ?? null,
    ...(stroop ? { efectoStroopMs: stroop } : {}),
    modeloDelCurso: Object.fromEntries(ETAPAS_CREAR.map((e) => [e, { procesos: modelo.etapas[e].procesos, evidencias: modelo.etapas[e].evidencias }])),
  };
}

// ---------- Recomendaciones y unidades del grupo ----------

/**
 * Etapas sobre las que recomendar: las áreas a desarrollar (hasta 3); si no hay, las que aún no son
 * fortaleza, de menor a mayor logro (hasta 2). Sin etapas con datos, ninguna.
 */
export function etapasARecomendar(r: Pick<ReporteAlumno, "porEtapa" | "areas">): EtapaCrear[] {
  if (r.areas.length) return r.areas.slice(0, 3).map((x) => x.etapa);
  return ETAPAS_CREAR.filter((e) => r.porEtapa[e] !== undefined && r.porEtapa[e]! < UMBRAL_FORTALEZA)
    .sort((a, b) => r.porEtapa[a]! - r.porEtapa[b]!)
    .slice(0, 2);
}

/** Comparación del autodiagnóstico con el logro real de la unidad (± 10 puntos cuenta como igual). */
export function comparaAutodiagnostico(u: Pick<UnidadTablero, "autodiagnostico" | "calificacion">): "arriba" | "abajo" | "igual" | null {
  if (!u.autodiagnostico || u.calificacion === null) return null;
  const d = u.calificacion - ESPERADO_AUTODIAGNOSTICO[u.autodiagnostico];
  return d > 10 ? "arriba" : d < -10 ? "abajo" : "igual";
}

/** Avance del grupo por unidad: promedio de los alumnos (cada uno con el último intento de cada actividad). */
export function porUnidadGrupo(
  intentos: IntentoActividad[],
  alumnoIds: string[],
  grupoId: string,
  actividades: Pick<Actividad, "id" | "temario">[],
  unidades: string[],
): { unidad: string; calificacion: number | null; porEtapa: Partial<Record<EtapaCrear, number>>; alumnos: number }[] {
  const porAlumno = alumnoIds.map((id) => porUnidad(intentos.filter((x) => x.alumnoId === id && x.grupoId === grupoId), actividades, unidades));
  return unidades.map((unidad, i) => {
    const filas = porAlumno.map((p) => p[i]).filter((u) => u.calificacion !== null);
    const porEtapa: Partial<Record<EtapaCrear, number>> = {};
    for (const e of ETAPAS_CREAR) {
      const v = promedio(filas.map((u) => u.porEtapa[e]).filter((v): v is number => v !== undefined));
      if (v !== null) porEtapa[e] = v;
    }
    return { unidad, calificacion: promedio(filas.map((u) => u.calificacion!)), porEtapa, alumnos: filas.length };
  });
}

/** Rangos del histograma de calificaciones (límite inferior de cada barra): de 10 en 10, 0-9 … 90-100. */
export const RANGOS_CALIFICACION = [0, 10, 20, 30, 40, 50, 60, 70, 80, 90] as const;

/** Cuántos intentos caen en cada rango de calificación (de 10 en 10, el último 90-100). */
export function histogramaCalificaciones(intentos: Pick<IntentoActividad, "calificacion">[]): number[] {
  const conteo = RANGOS_CALIFICACION.map(() => 0);
  for (const x of intentos) {
    let i = RANGOS_CALIFICACION.length - 1;
    while (i > 0 && x.calificacion < RANGOS_CALIFICACION[i]) i--;
    conteo[i]++;
  }
  return conteo;
}

/** Fecha (AAAA-MM-DD) del centro de México (UTC−6) de un instante ISO. */
const fechaMexico = (iso: string) => new Date(Date.parse(iso) - 6 * 3_600_000).toISOString().slice(0, 10);

/** Lunes (AAAA-MM-DD) de la semana de una fecha AAAA-MM-DD. */
function lunesDe(fecha: string): string {
  const d = new Date(`${fecha}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
  return d.toISOString().slice(0, 10);
}

export interface FrecuenciaTrabajo {
  /** Intentos en cada hora del día (0-23, centro de México). */
  porHora: number[];
  /** Intentos por semana, de la primera a la última con trabajo (incluye las semanas en cero). */
  porSemana: { lunes: string; intentos: number }[];
  /** Días distintos en que hubo al menos un intento. */
  diasActivos: number;
  /** Semanas con al menos un intento. */
  semanasActivas: number;
  /** Intentos por semana (sobre las semanas del periodo), con un decimal. */
  promedioSemanal: number | null;
  /** Minutos promedio por intento con tiempo medido. */
  minutosPorIntento: number | null;
  /** % de actividades cuyo último intento llega a 70. */
  aprobadas: number | null;
}

/** Frecuencia y constancia del trabajo del alumno (sus intentos ya filtrados por alumno y curso). */
export function frecuenciaTrabajo(intentos: IntentoActividad[]): FrecuenciaTrabajo {
  const porHora = new Array(24).fill(0);
  for (const x of intentos) if (x.hora >= 0 && x.hora < 24) porHora[x.hora]++;
  const fechas = intentos.map((x) => fechaMexico(x.fecha)).sort();
  const semanas = new Map<string, number>();
  for (const f of fechas) semanas.set(lunesDe(f), (semanas.get(lunesDe(f)) ?? 0) + 1);
  const porSemana: FrecuenciaTrabajo["porSemana"] = [];
  if (fechas.length) {
    const fin = lunesDe(fechas[fechas.length - 1]);
    const d = new Date(`${lunesDe(fechas[0])}T00:00:00Z`);
    for (let lunes = d.toISOString().slice(0, 10); lunes <= fin; d.setUTCDate(d.getUTCDate() + 7), lunes = d.toISOString().slice(0, 10)) {
      porSemana.push({ lunes, intentos: semanas.get(lunes) ?? 0 });
    }
  }
  const medidos = intentos.filter((x) => (x.segundos ?? 0) > 0);
  const finales = ultimos(intentos);
  return {
    porHora,
    porSemana,
    diasActivos: new Set(fechas).size,
    semanasActivas: semanas.size,
    promedioSemanal: porSemana.length ? Math.round((intentos.length / porSemana.length) * 10) / 10 : null,
    minutosPorIntento: medidos.length ? Math.round(medidos.reduce((s, x) => s + (x.segundos ?? 0), 0) / medidos.length / 60) : null,
    aprobadas: finales.length ? Math.round((finales.filter((x) => x.calificacion >= 70).length / finales.length) * 100) : null,
  };
}
