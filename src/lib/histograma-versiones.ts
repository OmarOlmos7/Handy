// Histograma de calificaciones de una actividad por versión (A, B, C…): eje x, la escala de
// calificaciones en tramos de una décima parte; eje y, cuántas veces se obtuvo una calificación en
// ese tramo, apilado por versión. Con "todos", cada intento cuenta en la versión que contestó; con
// "final", solo la calificación vigente de cada alumno (la del último intento).
import { calificacion, calificacionCalculada, calificada, escalaDe } from "./estadisticas";
import type { Actividad, Entrega } from "./tipos";
import { letrasVersiones } from "./versiones";

export type ModoHistograma = "final" | "todos";

export interface TramoHistograma {
  /** Límites del tramo en la escala de la actividad: desde ≤ cal < hasta (el último incluye el tope). */
  desde: number;
  hasta: number;
  /** Cuántos resultados de cada versión caen en el tramo. */
  porVersion: Record<string, number>;
  total: number;
}

export interface ResumenVersion {
  letra: string;
  resultados: number;
  /** Promedio en la escala de la actividad (0 si no hay resultados). */
  promedio: number;
}

export interface HistogramaVersiones {
  escala: 10 | 100;
  letras: string[];
  tramos: TramoHistograma[];
  resumen: ResumenVersion[];
  /** Frecuencia del tramo más alto (para el eje y). */
  maximo: number;
}

/** Calificaciones de la actividad con la versión en que se obtuvieron. */
export function resultadosPorVersion(actividad: Actividad, entregas: Entrega[], modo: ModoHistograma): { letra: string; cal: number }[] {
  const salida: { letra: string; cal: number }[] = [];
  for (const e of entregas) {
    if (e.actividadId !== actividad.id) continue;
    if (modo === "todos") {
      for (const ip of e.intentosPrevios ?? []) {
        if (!ip.resultados.length) continue;
        salida.push({ letra: ip.version ?? "A", cal: calificacionCalculada(actividad, { ...e, resultados: ip.resultados, calificacionManual: undefined }) });
      }
    }
    if (calificada(e)) salida.push({ letra: e.version ?? "A", cal: calificacion(actividad, e) });
  }
  return salida;
}

export function histogramaVersiones(actividad: Actividad, entregas: Entrega[], modo: ModoHistograma): HistogramaVersiones {
  const escala = escalaDe(actividad);
  const paso = escala / 10;
  const conocidas = letrasVersiones(actividad);
  const datos = resultadosPorVersion(actividad, entregas, modo);
  // Versiones de la actividad y, si hubiera, otras que llegaron en entregas viejas.
  const letras = [...conocidas, ...[...new Set(datos.map((d) => d.letra))].filter((l) => !conocidas.includes(l)).sort()];
  const tramos: TramoHistograma[] = Array.from({ length: 10 }, (_, i) => ({
    desde: i * paso,
    hasta: (i + 1) * paso,
    porVersion: Object.fromEntries(letras.map((l) => [l, 0])),
    total: 0,
  }));
  for (const d of datos) {
    const i = Math.max(0, Math.min(9, Math.floor(d.cal / paso + 1e-9)));
    tramos[i].porVersion[d.letra] += 1;
    tramos[i].total += 1;
  }
  const resumen = letras.map((letra) => {
    const cals = datos.filter((d) => d.letra === letra).map((d) => d.cal);
    const promedio = cals.length ? cals.reduce((s, c) => s + c, 0) / cals.length : 0;
    return { letra, resultados: cals.length, promedio: escala === 100 ? Math.round(promedio) : Math.round(promedio * 10) / 10 };
  });
  return { escala, letras, tramos, resumen, maximo: Math.max(0, ...tramos.map((t) => t.total)) };
}
