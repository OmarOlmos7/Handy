// Ejecuta la selección adaptativa del modelo de evaluación (ver modelo-adaptativo.ts) sobre una
// entrega: decide con qué modelo(s) se evalúa, guarda la muestra y el modelo elegido en la
// actividad y anota el resultado en la memoria del profesor.
import "server-only";
import { actividadDe, grupoDe, leerAhora, modificar } from "./almacen";
import { ErrorIA } from "./ia";
import {
  adaptativoActivo,
  anotarHistorial,
  esDudosa,
  lecturaDe,
  nuevaSeleccion,
  planDe,
  registrarMuestra,
  registrarUso,
  type EntregaMuestra,
  type LecturaModelo,
  type PlanEvaluacion,
} from "./modelo-adaptativo";
import { conRespaldo, reforzarSiDuda, sinRespuestaIA } from "./respaldo-ia";
import { modeloSuperior } from "./configuracion";
import type { MotorIA, PrecisionIA, ResultadoReactivo } from "./tipos";

export type Plan = { modo: "fija"; precision: PrecisionIA } | PlanEvaluacion;

export interface EvaluacionUsada<T> {
  resultado: T;
  precision: PrecisionIA;
  respaldo: boolean;
  adaptativo?: "muestra" | "subida";
  /** Se volvió a evaluar con el modelo superior porque algún reactivo salió con confianza baja. */
  reforzada?: boolean;
}

/**
 * Plan para evaluar una entrega. Con un modelo pedido a mano (re-evaluar con uno superior) o con la
 * selección adaptativa apagada, se usa un modelo fijo (`fija`, el de Configuración con su respaldo).
 */
export function planParaEntrega(actividadId: string, reevaluar: boolean, fija: PrecisionIA, explicita?: PrecisionIA): Plan {
  if (explicita) return { modo: "fija", precision: explicita };
  const db = leerAhora();
  const actividad = actividadDe(db, actividadId);
  const grupo = actividad && grupoDe(db, actividad.grupoId);
  const config = db.profesores.find((p) => p.id === grupo?.profesorId)?.config;
  if (!actividad || !grupo || !adaptativoActivo(config)) return { modo: "fija", precision: fija };
  let sel = actividad.seleccionModelo;
  if (!sel) {
    sel = nuevaSeleccion(actividad, Math.max(grupo.alumnos.length, 1), config?.historialModelos);
    const nueva = sel;
    modificar((d) => {
      const a = d.actividades.find((x) => x.id === actividadId);
      if (a && !a.seleccionModelo) a.seleccionModelo = nueva;
    });
  }
  return planDe(sel, reevaluar);
}

/** Modelo cuyo costo se revisa y se cobra antes de evaluar (en la muestra, el de referencia). */
export function precisionACobrar(plan: Plan): PrecisionIA {
  return plan.modo === "muestra" ? plan.referencia : plan.precision;
}

/** Baraja las entregas si la actividad aún arma su muestra: así la muestra sale al azar. */
export function ordenParaMuestra(actividadId: string, matriculas: string[]): string[] {
  const db = leerAhora();
  const actividad = actividadDe(db, actividadId);
  const grupo = actividad && grupoDe(db, actividad.grupoId);
  const config = db.profesores.find((p) => p.id === grupo?.profesorId)?.config;
  if (!actividad || !adaptativoActivo(config) || actividad.seleccionModelo?.elegido) return matriculas;
  const lista = [...matriculas];
  for (let i = lista.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [lista[i], lista[j]] = [lista[j], lista[i]];
  }
  return lista;
}

/**
 * Evalúa con el plan. `maximos` son los puntos posibles de cada reactivo que va a la IA (para
 * comparar los modelos). `puedePagar` revisa el saldo antes de subir a un modelo más caro.
 */
export async function evaluarConPlan<T extends { resultados: ResultadoReactivo[] }>(
  plan: Plan,
  contexto: { actividadId: string; matricula: string; reevaluar: boolean; maximos: Record<number, number> },
  llamar: (p: PrecisionIA) => Promise<T>,
  puedePagar: (p: PrecisionIA) => boolean,
): Promise<EvaluacionUsada<T>> {
  const usada =
    plan.modo === "fija"
      ? await conRespaldo(plan.precision, llamar, (r) => sinRespuestaIA(r.resultados), puedePagar)
      : plan.modo === "muestra"
        ? await evaluarMuestra(plan.candidatos, contexto, llamar)
        : await evaluarElegido(plan.precision, plan.siguiente, contexto, llamar, puedePagar);
  // Con algún reactivo en confianza baja, una pasada más con el modelo superior para tener certeza.
  const r = await reforzarSiDuda(usada, modeloSuperior(usada.precision)?.precision, llamar, puedePagar);
  return r.reforzada ? { ...usada, resultado: r.resultado, precision: r.precision, reforzada: true } : usada;
}

/** Entrega de la muestra: la evalúan los tres modelos a la vez; al alumno le queda la de la referencia. */
async function evaluarMuestra<T extends { resultados: ResultadoReactivo[] }>(
  candidatos: PrecisionIA[],
  contexto: { actividadId: string; matricula: string; reevaluar: boolean; maximos: Record<number, number> },
  llamar: (p: PrecisionIA) => Promise<T>,
): Promise<EvaluacionUsada<T>> {
  const respuestas = await Promise.allSettled(candidatos.map((p) => llamar(p)));
  const lecturas: Partial<Record<MotorIA, LecturaModelo>> = {};
  respuestas.forEach((r, i) => {
    lecturas[candidatos[i].motor] = lecturaDe(r.status === "fulfilled" ? r.value.resultados : undefined);
  });
  // Queda la del modelo más preciso que sí respondió (normalmente Opus, la referencia).
  let elegida = -1;
  for (let i = candidatos.length - 1; i >= 0; i--) {
    if (respuestas[i].status === "fulfilled" && !lecturas[candidatos[i].motor]!.fallo) {
      elegida = i;
      break;
    }
  }
  if (elegida < 0) {
    const fallo = respuestas.find((r) => r.status === "rejected") as PromiseRejectedResult | undefined;
    throw fallo?.reason instanceof Error ? fallo.reason : new ErrorIA("La IA no pudo leer la entrega.");
  }
  const entrada: EntregaMuestra = { matricula: contexto.matricula, fecha: new Date().toISOString(), maximos: contexto.maximos, lecturas };
  modificar((d) => {
    const a = d.actividades.find((x) => x.id === contexto.actividadId);
    if (!a?.seleccionModelo || a.seleccionModelo.elegido) return;
    const sel = registrarMuestra(a.seleccionModelo, entrada);
    a.seleccionModelo = sel;
    // Decidido: se anota en la memoria del profesor para las próximas actividades del mismo tipo.
    if (sel.elegido) {
      const grupo = d.grupos.find((g) => g.id === a.grupoId);
      const profesor = d.profesores.find((p) => p.id === grupo?.profesorId);
      if (profesor) profesor.config = { ...profesor.config, historialModelos: anotarHistorial(profesor.config?.historialModelos, sel) };
    }
  });
  const r = respuestas[elegida] as PromiseFulfilledResult<T>;
  return { resultado: r.value, precision: candidatos[elegida], respaldo: false, adaptativo: "muestra" };
}

/** Entrega fuera de la muestra: el modelo elegido; si duda, sube al siguiente. */
async function evaluarElegido<T extends { resultados: ResultadoReactivo[] }>(
  precision: PrecisionIA,
  siguiente: PrecisionIA | undefined,
  contexto: { actividadId: string; matricula: string; reevaluar: boolean; maximos: Record<number, number> },
  llamar: (p: PrecisionIA) => Promise<T>,
  puedePagar: (p: PrecisionIA) => boolean,
): Promise<EvaluacionUsada<T>> {
  let resultado: T | undefined;
  let fallo: unknown;
  try {
    resultado = await llamar(precision);
  } catch (e) {
    fallo = e;
  }
  const reactivos = Object.keys(contexto.maximos).length;
  let usada: EvaluacionUsada<T> | undefined = resultado ? { resultado, precision, respaldo: false } : undefined;
  let subio = false;
  if (siguiente && esDudosa(lecturaDe(resultado?.resultados), reactivos) && puedePagar(siguiente)) {
    try {
      const otra = await llamar(siguiente);
      if (!lecturaDe(otra.resultados).fallo || !usada) {
        usada = { resultado: otra, precision: siguiente, respaldo: false, adaptativo: "subida" };
        subio = true;
      }
    } catch (e) {
      fallo = fallo ?? e;
    }
  }
  if (!usada) throw fallo instanceof Error ? fallo : new ErrorIA("La IA no pudo leer la entrega.");
  if (!contexto.reevaluar) {
    modificar((d) => {
      const a = d.actividades.find((x) => x.id === contexto.actividadId);
      if (a?.seleccionModelo?.elegido) a.seleccionModelo = registrarUso(a.seleccionModelo, subio, siguiente);
    });
  }
  return usada;
}
