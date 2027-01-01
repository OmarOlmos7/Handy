// Selección adaptativa del modelo que evalúa una actividad. Funciones puras (sin "server-only")
// para poder probarlas; evaluacion.ts las usa al evaluar cada entrega.
//
// Cómo funciona (pedido de Omar, 2026-12-20):
// 1. Muestra: hasta el 10% de las entregas (al azar cuando llegan juntas; si llegan una a una, las
//    primeras). Cada entrega de la muestra se evalúa con los tres modelos (Haiku, Sonnet y Opus),
//    así se comparan sobre la misma hoja. Al alumno le queda la evaluación de Opus (la referencia)
//    y al profesor solo se le cobra esa; las otras dos son el costo de la calibración.
// 2. Análisis: para Haiku y Sonnet se mide qué tan cerca quedan de Opus (diferencia en la
//    calificación sobre 100, coincidencia por reactivo y si leyeron la hoja).
// 3. Decisión: el modelo más barato que cumple los umbrales evalúa el resto (90% o más).
// 4. Vigilancia: si el modelo elegido duda (muchas respuestas con confianza baja o no lee nada),
//    esa entrega sube al siguiente modelo; si pasa seguido, el resto de la actividad sube también.
// 5. Memoria por tipo de actividad: cada profesor guarda el modelo elegido por tipo (manuscrita o
//    plataforma; respuestas cortas, desarrollos o abierta). Si las dos últimas actividades del mismo
//    tipo eligieron el mismo modelo, la siguiente solo verifica con una entrega.
import type { Actividad, ConfiguracionProfesor, MotorIA, PrecisionIA, Reactivo, ResultadoReactivo } from "./tipos";

/** Proporción máxima de entregas que van a la muestra. */
export const PROPORCION_MUESTRA = 0.1;
/** Tope de entregas en la muestra (cada una se evalúa tres veces). */
export const MAXIMO_MUESTRA = 5;
/** Umbrales para aceptar un modelo más barato frente a la referencia (Opus). */
export const UMBRALES = {
  /** Diferencia promedio máxima en la calificación (sobre 100). */
  diferenciaPromedio: 5,
  /** Diferencia máxima en una sola entrega (sobre 100). */
  diferenciaMaxima: 10,
  /** Proporción mínima de reactivos con puntos parecidos (±10% del valor del reactivo). */
  coincidencia: 0.85,
};
/** Con esta proporción de respuestas con confianza baja, la entrega sube al siguiente modelo. */
export const PROPORCION_DUDOSA = 1 / 3;
/** Subidas a partir de las cuales el resto de la actividad se evalúa con el siguiente modelo. */
export const SUBIDAS_PARA_CAMBIAR = 2;
/** Entregas que se guardan por tipo en la memoria del profesor. */
const HISTORIAL_MAXIMO = 5;

/** Tipo de actividad para la memoria del profesor: formato y clase de reactivos que van a la IA. */
export type ClaseEvaluacion = "corta" | "desarrollo" | "abierta";

/** Candidatos de cada uso, del más barato al más caro; el último es la referencia. */
export const CANDIDATOS: Record<"manuscrita" | "plataforma", PrecisionIA[]> = {
  // Leer letra a mano pide más a Haiku: esfuerzo alto (el predeterminado de Configuración).
  manuscrita: [
    { motor: "rapido", esfuerzo: "alto" },
    { motor: "medio", esfuerzo: "bajo" },
    { motor: "preciso", esfuerzo: "bajo" },
  ],
  plataforma: [
    { motor: "rapido", esfuerzo: "bajo" },
    { motor: "medio", esfuerzo: "bajo" },
    { motor: "preciso", esfuerzo: "bajo" },
  ],
};

/** Lo que se guarda de la evaluación de un modelo sobre una entrega de la muestra. */
export interface LecturaModelo {
  /** Puntos por reactivo (número → puntos). */
  puntos: Record<number, number>;
  /** Respuestas que la IA dio con confianza baja. */
  bajas: number;
  /** true si no devolvió nada útil (falló o no leyó la hoja). */
  fallo?: boolean;
}

export interface EntregaMuestra {
  matricula: string;
  fecha: string;
  /** Valor de cada reactivo evaluado por la IA (número → puntos posibles). */
  maximos: Record<number, number>;
  lecturas: Partial<Record<MotorIA, LecturaModelo>>;
}

/** Resultado del análisis de un modelo frente a la referencia. */
export interface AnalisisModelo {
  motor: MotorIA;
  entregas: number;
  /** Diferencia promedio y máxima en la calificación (sobre 100). */
  diferenciaPromedio: number;
  diferenciaMaxima: number;
  /** Proporción de reactivos con puntos parecidos a la referencia (0 a 1). */
  coincidencia: number;
  fallos: number;
  cumple: boolean;
}

/** Selección adaptativa de una actividad (se guarda en `Actividad.seleccionModelo`). */
export interface SeleccionModelo {
  uso: "manuscrita" | "plataforma";
  clase: ClaseEvaluacion;
  /** Entregas que forman la muestra. */
  tamano: number;
  /** true si es una verificación corta por la memoria del profesor. */
  verificacion?: boolean;
  /** Tamaño de la muestra normal (si la verificación no confirma, se completa hasta este). */
  tamanoNormal?: number;
  muestra: EntregaMuestra[];
  analisis?: AnalisisModelo[];
  /** Modelo elegido para el resto de las entregas. */
  elegido?: PrecisionIA;
  decididoEn?: string;
  /** Entregas evaluadas con el elegido y cuántas subieron al siguiente modelo. */
  evaluadas?: number;
  subidas?: number;
  /** Si el elegido cambió por subidas repetidas, desde cuál. */
  cambioDesde?: PrecisionIA;
}

/** Modelo elegido por tipo en actividades anteriores del profesor. */
export type HistorialModelos = Partial<Record<string, { motor: MotorIA; fecha: string }[]>>;

/** true si la selección adaptativa está encendida (lo está mientras el profesor no la apague). */
export function adaptativoActivo(c: ConfiguracionProfesor | undefined): boolean {
  return c?.evaluacionAdaptativa !== false;
}

/** Entregas de la muestra: hasta el 10% del grupo, al menos una y no más de cinco. */
export function tamanoMuestra(alumnos: number, verificacion = false): number {
  if (verificacion) return 1;
  return Math.max(1, Math.min(MAXIMO_MUESTRA, Math.floor(alumnos * PROPORCION_MUESTRA)));
}

const DESARROLLO: Reactivo["tipo"][] = ["desarrollo", "abierto", "carga_archivo"];

/** Clase de la actividad según lo que evalúa la IA. */
export function claseEvaluacion(act: Pick<Actividad, "reactivos" | "sinSolucion">): ClaseEvaluacion {
  const sinSolucion = act.sinSolucion || act.reactivos.some((r) => !r.respuesta?.trim());
  if (sinSolucion) return "abierta";
  return act.reactivos.some((r) => DESARROLLO.includes(r.tipo)) ? "desarrollo" : "corta";
}

export function claveHistorial(uso: string, clase: ClaseEvaluacion): string {
  return `${uso}:${clase}`;
}

/**
 * Candidatos de una actividad. Sin solución base Haiku no tiene con qué comparar, así que la
 * comparación es solo entre Sonnet y Opus.
 */
export function candidatosDe(uso: "manuscrita" | "plataforma", clase: ClaseEvaluacion): PrecisionIA[] {
  const todos = CANDIDATOS[uso];
  return clase === "abierta" ? todos.filter((p) => p.motor !== "rapido") : todos;
}

/** La referencia contra la que se comparan los demás: el último candidato (Opus). */
export function referenciaDe(candidatos: PrecisionIA[]): PrecisionIA {
  return candidatos[candidatos.length - 1];
}

/**
 * Selección nueva para una actividad: con muestra normal o, si las dos últimas actividades del
 * mismo tipo eligieron el mismo modelo, una verificación de una sola entrega.
 */
export function nuevaSeleccion(
  act: Pick<Actividad, "formato" | "reactivos" | "sinSolucion">,
  alumnos: number,
  historial: HistorialModelos | undefined,
): SeleccionModelo {
  const uso = act.formato === "plataforma" ? "plataforma" : "manuscrita";
  const clase = claseEvaluacion(act);
  const previas = historial?.[claveHistorial(uso, clase)] ?? [];
  const verificacion = previas.length >= 2 && previas[0].motor === previas[1].motor;
  const normal = tamanoMuestra(alumnos);
  return verificacion
    ? { uso, clase, tamano: 1, verificacion: true, tamanoNormal: Math.max(2, normal), muestra: [] }
    : { uso, clase, tamano: normal, muestra: [] };
}

/** Lo que se guarda de los resultados de un modelo. */
export function lecturaDe(resultados: Pick<ResultadoReactivo, "numero" | "puntosObtenidos" | "confianza" | "respuestaLeida">[] | undefined): LecturaModelo {
  if (!resultados) return { puntos: {}, bajas: 0, fallo: true };
  const puntos: Record<number, number> = {};
  for (const r of resultados) puntos[r.numero] = r.puntosObtenidos;
  const vacia = resultados.length === 0 || resultados.every((r) => !r.respuestaLeida?.trim() && !(r.puntosObtenidos > 0));
  return { puntos, bajas: resultados.filter((r) => r.confianza === "baja").length, ...(vacia ? { fallo: true } : {}) };
}

function calificacion(puntos: Record<number, number>, maximos: Record<number, number>): number {
  const total = Object.values(maximos).reduce((s, x) => s + x, 0);
  if (total <= 0) return 0;
  const logrado = Object.keys(maximos).reduce((s, n) => s + Math.min(maximos[Number(n)], Math.max(0, puntos[Number(n)] ?? 0)), 0);
  return (logrado / total) * 100;
}

/** Compara un modelo con la referencia en las entregas de la muestra. */
export function analizarModelo(motor: MotorIA, referencia: MotorIA, muestra: EntregaMuestra[]): AnalisisModelo {
  let fallos = 0;
  const diferencias: number[] = [];
  let reactivos = 0;
  let parecidos = 0;
  for (const m of muestra) {
    const ref = m.lecturas[referencia];
    const cand = m.lecturas[motor];
    if (!ref || ref.fallo) continue;
    if (!cand || cand.fallo) {
      fallos++;
      continue;
    }
    diferencias.push(Math.abs(calificacion(cand.puntos, m.maximos) - calificacion(ref.puntos, m.maximos)));
    for (const [n, max] of Object.entries(m.maximos)) {
      reactivos++;
      const tolerancia = Math.max(0.5, max * 0.1);
      if (Math.abs((cand.puntos[Number(n)] ?? 0) - (ref.puntos[Number(n)] ?? 0)) <= tolerancia) parecidos++;
    }
  }
  const redondear = (x: number) => Math.round(x * 10) / 10;
  const diferenciaPromedio = diferencias.length ? redondear(diferencias.reduce((s, x) => s + x, 0) / diferencias.length) : 0;
  const diferenciaMaxima = diferencias.length ? redondear(Math.max(...diferencias)) : 0;
  const coincidencia = reactivos ? Math.round((parecidos / reactivos) * 100) / 100 : 0;
  const cumple =
    motor === referencia ||
    (fallos === 0 &&
      diferencias.length > 0 &&
      diferenciaPromedio <= UMBRALES.diferenciaPromedio &&
      diferenciaMaxima <= UMBRALES.diferenciaMaxima &&
      coincidencia >= UMBRALES.coincidencia);
  return { motor, entregas: diferencias.length + fallos, diferenciaPromedio, diferenciaMaxima, coincidencia, fallos, cumple };
}

/** Analiza la muestra y elige el modelo más barato que cumple; si ninguno, la referencia. */
export function decidir(candidatos: PrecisionIA[], muestra: EntregaMuestra[]): { analisis: AnalisisModelo[]; elegido: PrecisionIA } {
  const ref = referenciaDe(candidatos).motor;
  const analisis = candidatos.map((p) => analizarModelo(p.motor, ref, muestra));
  const elegido = candidatos.find((p, i) => analisis[i].cumple) ?? referenciaDe(candidatos);
  return { analisis, elegido };
}

/** Plan para evaluar la siguiente entrega de una actividad con selección adaptativa. */
export type PlanEvaluacion =
  | { modo: "muestra"; candidatos: PrecisionIA[]; referencia: PrecisionIA }
  | { modo: "elegido"; precision: PrecisionIA; siguiente?: PrecisionIA };

export function planDe(sel: SeleccionModelo, reevaluar = false): PlanEvaluacion {
  const candidatos = candidatosDe(sel.uso, sel.clase);
  if (!sel.elegido) {
    // Una re-evaluación no entra a la muestra: usa la referencia mientras no haya decisión.
    if (reevaluar) return { modo: "elegido", precision: referenciaDe(candidatos) };
    return { modo: "muestra", candidatos, referencia: referenciaDe(candidatos) };
  }
  const i = candidatos.findIndex((p) => p.motor === sel.elegido!.motor);
  return { modo: "elegido", precision: sel.elegido, siguiente: i >= 0 ? candidatos[i + 1] : undefined };
}

/** Agrega una entrega a la muestra y, si ya está completa, decide el modelo. */
export function registrarMuestra(sel: SeleccionModelo, entrada: EntregaMuestra, ahora = new Date().toISOString()): SeleccionModelo {
  const muestra = [...sel.muestra.filter((m) => m.matricula !== entrada.matricula), entrada];
  const siguiente: SeleccionModelo = { ...sel, muestra };
  const ref = referenciaDe(candidatosDe(sel.uso, sel.clase)).motor;
  const validas = muestra.filter((m) => m.lecturas[ref] && !m.lecturas[ref]!.fallo).length;
  if (validas < sel.tamano) return siguiente;
  const { analisis, elegido } = decidir(candidatosDe(sel.uso, sel.clase), muestra);
  // Verificación corta que no confirma: se vuelve a una muestra normal (se conserva lo medido).
  if (sel.verificacion && elegido.motor === ref && analisis.some((a) => a.motor !== ref)) {
    return { ...siguiente, verificacion: undefined, tamanoNormal: undefined, tamano: Math.max(sel.tamano + 1, sel.tamanoNormal ?? 2), analisis };
  }
  return { ...siguiente, analisis, elegido, decididoEn: ahora, evaluadas: 0, subidas: 0 };
}

/** true si la evaluación del modelo elegido es dudosa y conviene subir al siguiente modelo. */
export function esDudosa(lectura: LecturaModelo, reactivos: number): boolean {
  if (lectura.fallo) return true;
  return reactivos > 0 && lectura.bajas / reactivos >= PROPORCION_DUDOSA;
}

/**
 * Cuenta una entrega evaluada con el elegido. Si subió al siguiente modelo dos veces y en al menos
 * una de cada cuatro entregas, el resto de la actividad se evalúa con el siguiente modelo.
 */
export function registrarUso(sel: SeleccionModelo, subio: boolean, siguiente?: PrecisionIA): SeleccionModelo {
  const evaluadas = (sel.evaluadas ?? 0) + 1;
  const subidas = (sel.subidas ?? 0) + (subio ? 1 : 0);
  if (siguiente && subidas >= SUBIDAS_PARA_CAMBIAR && subidas / evaluadas >= 0.25) {
    return { ...sel, cambioDesde: sel.elegido, elegido: siguiente, evaluadas: 0, subidas: 0 };
  }
  return { ...sel, evaluadas, subidas };
}

/** Anota en la memoria del profesor el modelo elegido para un tipo de actividad (lo más reciente primero). */
export function anotarHistorial(h: HistorialModelos | undefined, sel: SeleccionModelo, fecha = new Date().toISOString()): HistorialModelos {
  if (!sel.elegido) return h ?? {};
  const clave = claveHistorial(sel.uso, sel.clase);
  const lista = [{ motor: sel.elegido.motor, fecha }, ...(h?.[clave] ?? [])].slice(0, HISTORIAL_MAXIMO);
  return { ...h, [clave]: lista };
}
