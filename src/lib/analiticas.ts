// Analíticas de aprendizaje de un curso. Todos los números los calcula este código;
// la IA no participa. Para comparar actividades con escalas distintas, todo se
// expresa en puntaje sobre 100. Un trabajo no entregado cuenta como 0.
import { conPuntaje } from "./modalidad";
import { calificada, escalaDe, puntosObtenidos, puntosTotales } from "./estadisticas";
import { RANGOS_PREDETERMINADOS, contarNiveles, type NivelReporte } from "./configuracion";
import type { Actividad, Alumno, Entrega, Grupo, RangosCalificacion } from "./tipos";
import { formato } from "./i18n/idiomas";
import profesorEs from "./i18n/diccionarios/profesor/es";

/** Textos de motivos y hallazgos; en español si no se indica otro idioma. */
export type TextosCalculo = typeof profesorEs.calculo;

/** Calificación mínima aprobatoria sobre 100 (6 sobre 10). */
export const APROBATORIA = 60;
/** Caída (en puntos sobre 100) de la última actividad contra el promedio previo que se marca como descenso. */
export const CAIDA_ALERTA = 15;

export interface EstadisticasActividad {
  id: string;
  titulo: string;
  etiqueta?: string;
  fecha: string;
  alumnos: number;
  entregadas: number;
  noEntregadas: number;
  /** Entregadas que aún no se evalúan (no cuentan en los números). */
  pendientes: number;
  /** Promedio sobre 100 con los no entregados en 0. */
  promedio: number;
  /** Promedio solo de quienes entregaron. */
  promedioEntregadas: number;
  mediana: number;
  desviacion: number;
  minima: number;
  maxima: number;
  /** Porcentaje de alumnos con calificación aprobatoria. */
  aprobacion: number;
  /** Porcentaje de alumnos que entregaron. */
  tasaEntrega: number;
}

export interface PuntajeAlumno {
  actividadId: string;
  puntaje: number;
  entregada: boolean;
}

export interface ResumenAlumno {
  alumno: Alumno;
  promedio: number;
  noEntregadas: number;
  /** Última actividad menos el promedio de las anteriores; null con menos de dos actividades. */
  tendencia: number | null;
  puntajes: PuntajeAlumno[];
  /** Por qué requiere atención (vacío si no la requiere). */
  motivos: string[];
}

/** Métricas de un tipo de actividad, todas sobre 100, para el radar por tipo. */
export interface PerfilTipo {
  mediana: number;
  /** Porcentaje de calificaciones aprobatorias. */
  aprobacion: number;
  /** Porcentaje de trabajos entregados. */
  tasaEntrega: number;
  /** Promedio solo de lo entregado. */
  promedioEntregadas: number;
}

export interface PromedioCategoria {
  nombre: string;
  promedio: number;
  /** Actividades que entran en el promedio. */
  cantidad: number;
}

export interface Analiticas {
  general: {
    promedio: number;
    promedioEntregadas: number;
    mediana: number;
    desviacion: number;
    aprobacion: number;
    tasaEntrega: number;
    noEntregadas: number;
    /** Trabajos entregados y calificados (para el pastel de entregas). */
    entregadas: number;
    alumnos: number;
    /** Alumnos con promedio aprobatorio y reprobatorio. */
    aprobados: number;
    reprobados: number;
  };
  actividades: EstadisticasActividad[];
  sinResultados: { id: string; titulo: string }[];
  porTipo: (PromedioCategoria & PerfilTipo)[];
  alumnos: ResumenAlumno[];
  mejores: ResumenAlumno[];
  atencion: ResumenAlumno[];
  distribucion: { rango: string; cantidad: number }[];
  temasDebiles: { nombre: string; acierto: number }[];
  /** Todos los temas, de mayor a menor acierto. */
  temas: { nombre: string; acierto: number }[];
  /** Alumnos por nivel de desempeño según su promedio (alto ≥ 85, medio ≥ 70, bajo < 70). */
  /** Alumnos por nivel de desempeño según los rangos del profesor. */
  niveles: Record<NivelReporte, number>;
  rangos: RangosCalificacion;
  hallazgos: string[];
}

export function promedio(xs: number[]) {
  return xs.length ? xs.reduce((s, x) => s + x, 0) / xs.length : 0;
}

export function mediana(xs: number[]) {
  if (!xs.length) return 0;
  const o = [...xs].sort((a, b) => a - b);
  const m = Math.floor(o.length / 2);
  return o.length % 2 ? o[m] : (o[m - 1] + o[m]) / 2;
}

/** Desviación estándar poblacional (el grupo completo, no una muestra). */
export function desviacion(xs: number[]) {
  if (xs.length < 2) return 0;
  const p = promedio(xs);
  return Math.sqrt(promedio(xs.map((x) => (x - p) ** 2)));
}

export function r1(n: number) {
  return Math.round(n * 10) / 10;
}

function porcentaje(parte: number, total: number) {
  return total ? Math.round((parte / total) * 100) : 0;
}

/** Puntaje sobre 100 de una entrega evaluada; null si no se puede calcular aún. */
function puntajeDe(actividad: Actividad, entrega: Entrega | undefined): { puntaje: number; entregada: boolean } | null {
  if (entrega?.calificacionManual !== undefined) {
    return { puntaje: (entrega.calificacionManual / escalaDe(actividad)) * 100, entregada: true };
  }
  if (!entrega || entrega.estado === "sin_entregar") return { puntaje: 0, entregada: false };
  if (entrega.resultados.length === 0) return null; // entregada, por evaluar
  const total = puntosTotales(actividad);
  return { puntaje: total ? (puntosObtenidos(entrega) / total) * 100 : 0, entregada: true };
}

export function analiticasCurso(
  grupo: Grupo,
  actividades: Actividad[],
  entregas: Entrega[],
  rangos: RangosCalificacion = RANGOS_PREDETERMINADOS,
  tx: TextosCalculo = profesorEs.calculo,
): Analiticas {
  const alumnos = grupo.alumnos;
  // Las actividades sin puntaje no tienen calificación: no entran en las métricas.
  const ordenadas = actividades.filter(conPuntaje).sort((a, b) => a.fechaAplicacion.localeCompare(b.fechaAplicacion));
  // Solo cuentan las actividades que ya tienen al menos una entrega evaluada.
  const conResultados = ordenadas.filter((a) =>
    entregas.some((e) => e.actividadId === a.id && calificada(e)),
  );
  const sinResultados = ordenadas.filter((a) => !conResultados.includes(a)).map((a) => ({ id: a.id, titulo: a.titulo }));

  // Puntajes por alumno y actividad.
  const tabla = new Map<string, PuntajeAlumno[]>();
  const statsActividad: EstadisticasActividad[] = conResultados.map((a) => {
    const puntajes: number[] = [];
    const deEntregados: number[] = [];
    let pendientes = 0;
    for (const al of alumnos) {
      const e = entregas.find((x) => x.actividadId === a.id && x.matricula === al.matricula);
      const p = puntajeDe(a, e);
      if (!p) {
        pendientes++;
        continue;
      }
      puntajes.push(p.puntaje);
      if (p.entregada) deEntregados.push(p.puntaje);
      tabla.set(al.matricula, [...(tabla.get(al.matricula) ?? []), { actividadId: a.id, ...p }]);
    }
    const noEntregadas = puntajes.length - deEntregados.length;
    return {
      id: a.id,
      titulo: a.titulo,
      etiqueta: a.etiqueta?.trim() || undefined,
      fecha: a.fechaAplicacion,
      alumnos: alumnos.length,
      entregadas: deEntregados.length + pendientes,
      noEntregadas,
      pendientes,
      promedio: r1(promedio(puntajes)),
      promedioEntregadas: r1(promedio(deEntregados)),
      mediana: r1(mediana(puntajes)),
      desviacion: r1(desviacion(puntajes)),
      minima: puntajes.length ? r1(Math.min(...puntajes)) : 0,
      maxima: puntajes.length ? r1(Math.max(...puntajes)) : 0,
      aprobacion: porcentaje(puntajes.filter((x) => x >= APROBATORIA).length, puntajes.length),
      tasaEntrega: porcentaje(deEntregados.length + pendientes, alumnos.length),
    };
  });

  // Resumen por alumno.
  const resumenes: ResumenAlumno[] = alumnos
    .filter((al) => tabla.has(al.matricula))
    .map((al) => {
      const puntajes = tabla.get(al.matricula)!;
      const valores = puntajes.map((p) => p.puntaje);
      const prom = promedio(valores);
      const noEntregadas = puntajes.filter((p) => !p.entregada).length;
      const tendencia = valores.length >= 2 ? r1(valores[valores.length - 1] - promedio(valores.slice(0, -1))) : null;
      const motivos: string[] = [];
      if (prom < APROBATORIA) motivos.push(tx.reprobatorio);
      if (noEntregadas >= 2) motivos.push(formato(tx.sinEntregarN, { n: noEntregadas }));
      else if (noEntregadas === 1 && puntajes.length <= 2) motivos.push(tx.sinEntregar1);
      if (tendencia !== null && tendencia <= -CAIDA_ALERTA) motivos.push(formato(tx.bajo, { n: Math.abs(Math.round(tendencia)) }));
      return { alumno: al, promedio: r1(prom), noEntregadas, tendencia, puntajes, motivos };
    });

  const todos = [...tabla.values()].flat();
  const valoresTodos = todos.map((p) => p.puntaje);
  const entregadosTodos = todos.filter((p) => p.entregada).map((p) => p.puntaje);
  const promAlumnos = resumenes.map((r) => r.promedio);

  // Promedio por tipo de actividad (etiqueta): todos los puntajes de esas actividades.
  const tipos = new Map<string, { puntajes: PuntajeAlumno[]; actividades: number }>();
  for (const s of statsActividad) {
    const nombre = s.etiqueta ?? tx.sinEtiqueta;
    const t = tipos.get(nombre) ?? { puntajes: [], actividades: 0 };
    t.actividades++;
    t.puntajes.push(...todos.filter((p) => p.actividadId === s.id));
    tipos.set(nombre, t);
  }
  const porTipo = [...tipos.entries()]
    .map(([nombre, t]) => {
      const valores = t.puntajes.map((p) => p.puntaje);
      const entregados = t.puntajes.filter((p) => p.entregada).map((p) => p.puntaje);
      return {
        nombre,
        promedio: r1(promedio(valores)),
        cantidad: t.actividades,
        mediana: r1(mediana(valores)),
        aprobacion: porcentaje(valores.filter((x) => x >= APROBATORIA).length, valores.length),
        tasaEntrega: porcentaje(entregados.length, valores.length),
        promedioEntregadas: r1(promedio(entregados)),
      };
    })
    .sort((a, b) => b.promedio - a.promedio);

  // Temas con menor acierto, sumando los reactivos de todas las actividades evaluadas.
  const temas = new Map<string, number[]>();
  for (const a of conResultados) {
    const evaluadas = entregas.filter((e) => e.actividadId === a.id && e.resultados.length > 0);
    for (const r of a.reactivos) {
      if (!r.tema || r.puntos <= 0) continue;
      const fr = evaluadas.map((e) => (e.resultados.find((x) => x.numero === r.numero)?.puntosObtenidos ?? 0) / r.puntos);
      temas.set(r.tema, [...(temas.get(r.tema) ?? []), ...fr]);
    }
  }
  const todosTemas = [...temas.entries()]
    .map(([nombre, xs]) => ({ nombre, acierto: Math.round(promedio(xs) * 100) }))
    .sort((a, b) => a.acierto - b.acierto);
  const temasDebiles = todosTemas.slice(0, 5);

  const tramos = [
    { rango: formato(tx.rango, { a: 0, b: 59 }), min: 0, max: 60 },
    { rango: formato(tx.rango, { a: 60, b: 69 }), min: 60, max: 70 },
    { rango: formato(tx.rango, { a: 70, b: 79 }), min: 70, max: 80 },
    { rango: formato(tx.rango, { a: 80, b: 89 }), min: 80, max: 90 },
    { rango: formato(tx.rango, { a: 90, b: 100 }), min: 90, max: 101 },
  ];

  const general = {
    promedio: r1(promedio(valoresTodos)),
    promedioEntregadas: r1(promedio(entregadosTodos)),
    mediana: r1(mediana(promAlumnos)),
    desviacion: r1(desviacion(promAlumnos)),
    aprobacion: porcentaje(promAlumnos.filter((x) => x >= APROBATORIA).length, promAlumnos.length),
    tasaEntrega: porcentaje(entregadosTodos.length, valoresTodos.length),
    noEntregadas: valoresTodos.length - entregadosTodos.length,
    entregadas: entregadosTodos.length,
    alumnos: alumnos.length,
    aprobados: promAlumnos.filter((x) => x >= APROBATORIA).length,
    reprobados: promAlumnos.filter((x) => x < APROBATORIA).length,
  };

  const porPromedio = [...resumenes].sort((a, b) => b.promedio - a.promedio);
  const atencion = resumenes.filter((r) => r.motivos.length > 0).sort((a, b) => a.promedio - b.promedio);
  const mejores = porPromedio.filter((r) => r.motivos.length === 0).slice(0, 5);

  const analiticas: Analiticas = {
    general,
    actividades: statsActividad,
    sinResultados,
    porTipo,
    alumnos: porPromedio,
    mejores,
    atencion,
    distribucion: tramos.map(({ rango, min, max }) => ({
      rango,
      cantidad: promAlumnos.filter((x) => x >= min && x < max).length,
    })),
    temasDebiles,
    temas: [...todosTemas].reverse(),
    niveles: contarNiveles(promAlumnos, rangos),
    rangos,
    hallazgos: [],
  };
  analiticas.hallazgos = hallazgos(analiticas, tx);
  return analiticas;
}

/** Observaciones redactadas con plantillas a partir de los números ya calculados. */
export function hallazgos(a: Analiticas, tx: TextosCalculo = profesorEs.calculo): string[] {
  const h: string[] = [];
  const g = a.general;
  if (a.actividades.length === 0) return [tx.sinActividades];

  if (g.noEntregadas > 0) {
    h.push(
      formato(g.noEntregadas === 1 ? tx.noEntregados1 : tx.noEntregadosN, {
        n: g.noEntregadas,
        t: g.tasaEntrega,
        p: g.promedio,
        pe: g.promedioEntregadas,
      }),
    );
  } else {
    h.push(tx.todosEntregaron);
  }

  if (a.porTipo.length >= 2) {
    const mejor = a.porTipo[0];
    const peor = a.porTipo[a.porTipo.length - 1];
    if (mejor.promedio - peor.promedio >= 5) {
      h.push(formato(tx.mejorEn, { mejor: mejor.nombre, pm: mejor.promedio, peor: peor.nombre, pp: peor.promedio }));
    }
  }

  const tendencia = a.actividades.filter((s) => s.entregadas > 0);
  if (tendencia.length >= 2) {
    const primera = tendencia[0];
    const ultima = tendencia[tendencia.length - 1];
    const dif = r1(ultima.promedioEntregadas - primera.promedioEntregadas);
    if (Math.abs(dif) >= 5) {
      h.push(formato(dif > 0 ? tx.subio : tx.bajoEntre, { a: primera.titulo, b: ultima.titulo, n: Math.abs(dif) }));
    }
  }

  const dispersa = [...a.actividades].sort((x, y) => y.desviacion - x.desviacion)[0];
  if (dispersa && dispersa.desviacion >= 20) {
    h.push(formato(tx.dispersion, { titulo: dispersa.titulo, d: dispersa.desviacion }));
  }

  if (a.temasDebiles.length > 0 && a.temasDebiles[0].acierto < 70) {
    const t = a.temasDebiles[0];
    h.push(formato(tx.temaDebil, { tema: t.nombre, a: t.acierto }));
  }

  if (a.atencion.length > 0) {
    h.push(formato(a.atencion.length === 1 ? tx.atencion1 : tx.atencionN, { n: a.atencion.length }));
  }
  return h;
}

/** Un tipo de actividad con sus calificaciones repartidas en los niveles de desempeño del profesor. */
export interface NivelesTipo {
  nombre: string;
  /** Calificaciones que entran (alumno × actividad; lo no entregado cuenta como 0). */
  total: number;
  /** Actividades del tipo. */
  actividades: number;
  conteo: Record<NivelReporte, number>;
  /** Porcentaje de cada nivel sobre el total del tipo (suma 100, redondeado). */
  porcentaje: Record<NivelReporte, number>;
  /** Porcentaje de calificaciones aprobatorias (≥ APROBATORIA). */
  aprobacion: number;
}

/** Reparte porcentajes enteros que suman 100 (método del mayor residuo). */
function porcentajesEnteros(conteo: Record<NivelReporte, number>, total: number): Record<NivelReporte, number> {
  const claves: NivelReporte[] = ["superior", "alto", "medio", "bajo"];
  const res: Record<NivelReporte, number> = { superior: 0, alto: 0, medio: 0, bajo: 0 };
  if (!total) return res;
  const exactos = claves.map((k) => ({ k, x: (conteo[k] / total) * 100 }));
  for (const e of exactos) res[e.k] = Math.floor(e.x);
  let falta = 100 - claves.reduce((s, k) => s + res[k], 0);
  for (const e of [...exactos].sort((a, b) => (b.x - Math.floor(b.x)) - (a.x - Math.floor(a.x)))) {
    if (falta <= 0) break;
    res[e.k]++;
    falta--;
  }
  return res;
}

/**
 * Histograma apilado: por tipo de actividad, qué porcentaje de las calificaciones cae en cada
 * nivel de desempeño (rangos de la configuración del profesor). Con `soloActividades`, solo
 * cuentan esas actividades (por ejemplo, las de una unidad). Tipos ordenados por nombre.
 */
export function nivelesPorTipo(
  a: Pick<Analiticas, "actividades" | "alumnos" | "rangos">,
  soloActividades?: Set<string>,
  sinEtiqueta: string = profesorEs.calculo.sinEtiqueta,
  locale = "es",
): NivelesTipo[] {
  const tipoDe = new Map<string, string>();
  const actividadesTipo = new Map<string, number>();
  for (const s of a.actividades) {
    if (soloActividades && !soloActividades.has(s.id)) continue;
    const nombre = s.etiqueta ?? sinEtiqueta;
    tipoDe.set(s.id, nombre);
    actividadesTipo.set(nombre, (actividadesTipo.get(nombre) ?? 0) + 1);
  }
  const valores = new Map<string, number[]>();
  for (const r of a.alumnos) {
    for (const p of r.puntajes) {
      const tipo = tipoDe.get(p.actividadId);
      if (tipo === undefined) continue;
      valores.set(tipo, [...(valores.get(tipo) ?? []), p.puntaje]);
    }
  }
  return [...valores.entries()]
    .map(([nombre, xs]) => {
      const conteo = contarNiveles(xs, a.rangos);
      return {
        nombre,
        total: xs.length,
        actividades: actividadesTipo.get(nombre) ?? 0,
        conteo,
        porcentaje: porcentajesEnteros(conteo, xs.length),
        aprobacion: porcentaje(xs.filter((x) => x >= APROBATORIA).length, xs.length),
      };
    })
    .sort((x, y) => x.nombre.localeCompare(y.nombre, locale));
}
