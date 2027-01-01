// Periodos de evaluación del curso (1 a 4: parciales, bimestres, trimestres…). Cada actividad cuenta
// en el periodo de su fecha de entrega; cada periodo tiene su nota (con el plan de evaluación por
// tipo, si lo hay) y la nota final suma la de cada periodo por su porcentaje. Todo lo calcula este
// código, nunca la IA.
import { cuadernoCurso, type Cuaderno } from "./cuaderno";
import { notaFinal, TOLERANCIA_SUMA, type NotaFinal } from "./plan-evaluacion";
import type { Actividad, Entrega, Grupo, PeriodoEvaluacion, PlanEvaluacion } from "./tipos";

/** Máximo de periodos de evaluación por curso. */
export const MAX_PERIODOS = 4;

const r1 = (n: number) => Math.round(n * 10) / 10;
const esFecha = (s: unknown): s is string => typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(`${s}T12:00:00Z`));

export type ClaveErrorPeriodos = "numero" | "fechas" | "orden" | "suma";

export class ErrorPeriodos extends Error {
  constructor(public clave: ClaveErrorPeriodos) {
    super(clave);
    this.name = "ErrorPeriodos";
  }
}

/** Porcentajes iguales para n periodos que suman exactamente 100 (el redondeo va al último). */
export function repartoIgual(n: number): number[] {
  if (n <= 0) return [];
  const base = Math.floor(1000 / n) / 10;
  const lista = Array.from({ length: n }, () => base);
  lista[n - 1] = r1(100 - base * (n - 1));
  return lista;
}

/** true si el curso se califica por periodos (dos o más). */
export function conPeriodos(grupo: Pick<Grupo, "periodos">): boolean {
  return (grupo.periodos?.length ?? 0) >= 2;
}

/**
 * Lee los periodos que mandó el formulario: [{ inicio, fin, porcentaje? }]. Revisa que sean de 1 a 4,
 * con fechas válidas, cada uno después del anterior. Los porcentajes se conservan si vienen y suman
 * 100; si no, los anteriores (con el mismo número de periodos) o partes iguales.
 * Un solo periodo sin fechas = el curso no se divide (lista vacía).
 */
export function leerPeriodos(valor: unknown, anteriores: PeriodoEvaluacion[] = []): PeriodoEvaluacion[] {
  if (!Array.isArray(valor) || valor.length < 1 || valor.length > MAX_PERIODOS) throw new ErrorPeriodos("numero");
  const crudos = valor.map((v) => (v && typeof v === "object" ? (v as Record<string, unknown>) : {}));
  if (crudos.length === 1 && !crudos[0].inicio && !crudos[0].fin) return [];
  const periodos = crudos.map((v) => {
    if (!esFecha(v.inicio) || !esFecha(v.fin) || v.fin < v.inicio) throw new ErrorPeriodos("fechas");
    return { inicio: v.inicio, fin: v.fin, porcentaje: Number(v.porcentaje) };
  });
  for (let i = 1; i < periodos.length; i++) {
    if (periodos[i].inicio <= periodos[i - 1].fin) throw new ErrorPeriodos("orden");
  }
  const dados = periodos.map((p) => p.porcentaje);
  const validos = dados.every((x) => Number.isFinite(x) && x > 0) && Math.abs(dados.reduce((s, x) => s + x, 0) - 100) <= TOLERANCIA_SUMA;
  const porcentajes = validos
    ? ajustarA100(dados)
    : anteriores.length === periodos.length
      ? anteriores.map((p) => p.porcentaje)
      : repartoIgual(periodos.length);
  return periodos.map((p, i) => ({ ...p, porcentaje: porcentajes[i] }));
}

/** Redondea a décimas y deja la suma en 100 exacto (la diferencia va al mayor). */
function ajustarA100(xs: number[]): number[] {
  const salida = xs.map(r1);
  const dif = r1(100 - salida.reduce((s, x) => s + x, 0));
  if (dif !== 0 && salida.length) {
    const i = salida.indexOf(Math.max(...salida));
    salida[i] = r1(salida[i] + dif);
  }
  return salida;
}

/**
 * Porcentajes de los periodos escritos a mano en el plan de evaluación. Deben ser positivos y
 * sumar 100. Lanza ErrorPeriodos("suma") si no.
 */
export function leerPorcentajesPeriodos(valores: unknown, n: number): number[] {
  if (!Array.isArray(valores) || valores.length !== n) throw new ErrorPeriodos("numero");
  const xs = valores.map((v) => Number(String(v).replace(",", ".")));
  if (!xs.every((x) => Number.isFinite(x) && x > 0)) throw new ErrorPeriodos("suma");
  if (Math.abs(xs.reduce((s, x) => s + x, 0) - 100) > TOLERANCIA_SUMA) throw new ErrorPeriodos("suma");
  return ajustarA100(xs);
}

/** Fecha (AAAA-MM-DD) con que una actividad se acomoda en un periodo: su entrega o, si no, su alta. */
function fechaDe(a: Pick<Actividad, "fechaAplicacion" | "visibleDesde" | "envioHasta">): string {
  return a.fechaAplicacion?.slice(0, 10) || a.envioHasta?.slice(0, 10) || a.visibleDesde?.slice(0, 10) || "";
}

/**
 * Índice del periodo de una fecha: el primero que termina en esa fecha o después (si cae entre dos
 * periodos va al siguiente); después del último, el último. Sin fecha, el primero.
 */
export function periodoDeFecha(periodos: Pick<PeriodoEvaluacion, "fin">[], fecha: string): number {
  if (!periodos.length) return -1;
  if (!fecha) return 0;
  const i = periodos.findIndex((p) => fecha <= p.fin);
  return i === -1 ? periodos.length - 1 : i;
}

/** Índice del periodo de una actividad según su fecha de entrega. */
export function periodoDeActividad(periodos: Pick<PeriodoEvaluacion, "fin">[], a: Pick<Actividad, "fechaAplicacion" | "visibleDesde" | "envioHasta">): number {
  return periodoDeFecha(periodos, fechaDe(a));
}

/** Periodo en curso en la fecha dada (AAAA-MM-DD), o -1 si la fecha cae fuera de todos. */
export function periodoActual(periodos: Pick<PeriodoEvaluacion, "inicio" | "fin">[], hoy: string): number {
  return periodos.findIndex((p) => p.inicio <= hoy && hoy <= p.fin);
}

/** Reparte las actividades en sus periodos (una lista por periodo, en orden). */
export function agruparPorPeriodo<T extends Pick<Actividad, "fechaAplicacion" | "visibleDesde" | "envioHasta">>(periodos: PeriodoEvaluacion[], actividades: T[]): T[][] {
  const listas: T[][] = periodos.map(() => []);
  for (const a of actividades) listas[periodoDeActividad(periodos, a)]?.push(a);
  return listas;
}

/**
 * Cuaderno de cada periodo, con la misma escala que el del curso completo para que las notas se
 * puedan sumar. Lista vacía si el curso no tiene dos o más periodos.
 */
export function cuadernosPorPeriodo(
  grupo: Grupo,
  actividades: Actividad[],
  entregas: Entrega[],
  general: Cuaderno,
  sinEtiqueta?: string,
): Cuaderno[] {
  if (!conPeriodos(grupo)) return [];
  return agruparPorPeriodo(grupo.periodos!, actividades).map((lista) => {
    const ids = new Set(lista.map((a) => a.id));
    return cuadernoCurso(
      grupo,
      lista,
      entregas.filter((e) => ids.has(e.actividadId)),
      sinEtiqueta,
      general.escala,
    );
  });
}

export interface NotaPeriodo {
  /** Nota del periodo por matrícula (escala del cuaderno); null si aún no tiene calificaciones. */
  porAlumno: Record<string, number | null>;
  promedioGrupo: number | null;
  /** Porcentaje del periodo ya calificado (con plan: la parte del plan con calificaciones). */
  ponderacionActual: number;
}

export interface NotaPorPeriodos {
  periodos: NotaPeriodo[];
  /** Nota final: Σ nota del periodo × % del periodo / 100. */
  final: NotaFinal;
}

const normal = (s: string) => s.trim().replace(/\s+/g, " ").toLocaleLowerCase("es");
const prom = (xs: number[]) => (xs.length ? xs.reduce((s, x) => s + x, 0) / xs.length : null);

/**
 * Nota de cada periodo y nota final. Cada periodo se califica como un curso: con plan de
 * evaluación, Σ promedio del tipo × % del tipo; sin plan, el promedio de sus actividades. La nota
 * final es acumulada: un periodo sin calificaciones aporta 0 hasta que las tenga.
 */
export function notaPorPeriodos(cuadernos: Cuaderno[], periodos: PeriodoEvaluacion[], plan?: PlanEvaluacion): NotaPorPeriodos {
  const notas: NotaPeriodo[] = cuadernos.map((c) => {
    if (plan) {
      const nf = notaFinal(c, plan);
      return { porAlumno: Object.fromEntries(nf.porAlumno), promedioGrupo: nf.promedioGrupo, ponderacionActual: nf.ponderacionActual };
    }
    const cuenta = c.grupos.some((g) => g.columnas.some((col) => col.cuenta));
    return {
      porAlumno: Object.fromEntries(c.filas.map((f) => [f.matricula, f.promedio])),
      promedioGrupo: c.promedioGrupo,
      ponderacionActual: cuenta ? 100 : 0,
    };
  });
  const matriculas = new Set(cuadernos.flatMap((c) => c.filas.map((f) => f.matricula)));
  const porAlumno = new Map<string, number | null>();
  for (const m of matriculas) {
    const valores = notas.map((n) => n.porAlumno[m] ?? null);
    porAlumno.set(m, valores.some((v) => v !== null) ? r1(valores.reduce<number>((s, v, i) => s + (v ?? 0) * periodos[i].porcentaje, 0) / 100) : null);
  }
  const finales = [...porAlumno.values()].filter((v): v is number => v !== null);
  const pg = prom(finales);
  // Los tipos del plan que no tienen calificaciones en ningún periodo.
  const conCalif = new Set(cuadernos.flatMap((c) => c.grupos.filter((g) => g.columnas.some((col) => col.cuenta)).map((g) => normal(g.clave))));
  return {
    periodos: notas,
    final: {
      porAlumno,
      promedioGrupo: pg === null ? null : r1(pg),
      ponderacionActual: r1(notas.reduce((s, n, i) => s + (n.ponderacionActual * periodos[i].porcentaje) / 100, 0)),
      // Los tipos del plan que no tienen calificaciones en ningún periodo.
      sinCalificar: plan ? plan.pesos.filter((p) => !conCalif.has(normal(p.etiqueta))).map((p) => p.etiqueta) : [],
    },
  };
}

/**
 * Nota final del curso con lo que tenga: por periodos si son dos o más; si no, con el plan de
 * evaluación; sin ninguno de los dos, undefined (vale el promedio del cuaderno).
 */
export function notaFinalCurso(grupo: Grupo, general: Cuaderno, porPeriodo: Cuaderno[]): NotaFinal | undefined {
  if (conPeriodos(grupo) && porPeriodo.length === grupo.periodos!.length) return notaPorPeriodos(porPeriodo, grupo.periodos!, grupo.planEvaluacion).final;
  return grupo.planEvaluacion ? notaFinal(general, grupo.planEvaluacion) : undefined;
}

/**
 * Cuaderno para descargar con periodos: los tipos de cada periodo uno tras otro, con el nombre del
 * periodo al frente ("P1 · Tareas").
 */
export function cuadernoConPeriodos(general: Cuaderno, porPeriodo: Cuaderno[], nombre: (i: number) => string): Cuaderno {
  return {
    ...general,
    grupos: porPeriodo.flatMap((c, i) => c.grupos.map((g) => ({ ...g, etiqueta: `${nombre(i)} · ${g.etiqueta}` }))),
  };
}

const DIA = 24 * 60 * 60 * 1000;
const aDia = (s: string) => Math.floor(Date.parse(`${s}T00:00:00Z`) / DIA);
const deDia = (n: number) => new Date(n * DIA + 12 * 60 * 60 * 1000).toISOString().slice(0, 10);

/**
 * Propone las fechas de n periodos seguidos que cubren del inicio al fin del curso, en partes
 * casi iguales. Sin fechas del curso (o si no alcanzan los días), periodos sin fechas.
 */
export function dividirFechas(inicio: string | undefined, fin: string | undefined, n: number): { inicio: string; fin: string }[] {
  if (!esFecha(inicio) || !esFecha(fin) || fin < inicio) return Array.from({ length: n }, () => ({ inicio: "", fin: "" }));
  const a = aDia(inicio);
  const dias = aDia(fin) - a + 1;
  if (dias < n) return Array.from({ length: n }, () => ({ inicio: "", fin: "" }));
  return Array.from({ length: n }, (_, i) => ({
    inicio: deDia(a + Math.round((dias * i) / n)),
    fin: deDia(a + Math.round((dias * (i + 1)) / n) - 1),
  }));
}
