// Eje horizontal de tiempo para las gráficas del perfil (pedido de Omar, 2026-12-04): va del inicio
// del curso a hoy, con cuatro marcas verticales de fecha repartidas a la misma distancia.

const DIA = 24 * 60 * 60 * 1000;

export interface EjeTiempo {
  /** Milisegundos (UTC) del extremo izquierdo y derecho del eje. */
  inicio: number;
  fin: number;
  /** Marcas verticales: momento y texto de la fecha. */
  marcas: { t: number; texto: string }[];
}

/**
 * Eje del inicio del curso (AAAA-MM-DD, si lo tiene) a hoy. Si algún intento cae fuera, el eje se
 * estira para incluirlo. `texto` da la fecha corta de cada marca.
 */
export function ejeTiempo(fechas: string[], texto: (t: number) => string, inicioCurso?: string, ahora = new Date(), marcas = 4): EjeTiempo | undefined {
  const tiempos = fechas.map((f) => Date.parse(f)).filter((t) => Number.isFinite(t));
  if (!tiempos.length) return undefined;
  const curso = inicioCurso ? Date.parse(`${inicioCurso}T00:00:00Z`) : NaN;
  const inicio = Math.min(...tiempos, Number.isFinite(curso) ? curso : Infinity);
  let fin = Math.max(...tiempos, ahora.getTime());
  if (fin - inicio < DIA) fin = inicio + DIA;
  const paso = (fin - inicio) / (marcas - 1);
  return { inicio, fin, marcas: Array.from({ length: marcas }, (_, k) => inicio + k * paso).map((t) => ({ t, texto: texto(t) })) };
}

/**
 * Posición x de cada punto sobre el eje (de `izq` a `izq + ancho`). Si dos intentos caen en el mismo
 * instante, separa el segundo un poco para que la curva siga hacia la derecha.
 */
export function posicionesEnEje(fechas: string[], eje: Pick<EjeTiempo, "inicio" | "fin">, izq: number, ancho: number, separacion = 0.5): number[] {
  const res: number[] = [];
  for (const f of fechas) {
    const t = Date.parse(f);
    let x = izq + ((Number.isFinite(t) ? t - eje.inicio : 0) / (eje.fin - eje.inicio)) * ancho;
    if (res.length && x <= res[res.length - 1]) x = res[res.length - 1] + separacion;
    res.push(x);
  }
  return res;
}

/** Semáforo de una métrica del perfil (pedido de Omar, 2026-12-04). */
export type ColorSemaforo = "rojo" | "amarillo" | "verde" | "azul";

/** Promedio: rojo abajo de 70, amarillo de 70 a 85, verde de 86 a 95 y azul arriba de 95. */
export function semaforoPromedio(v: number): ColorSemaforo {
  if (v < 70) return "rojo";
  if (v < 86) return "amarillo";
  if (v <= 95) return "verde";
  return "azul";
}

/** % de actividades aprobadas: rojo hasta 40, amarillo de 41 a 60, verde de 61 a 80 y azul arriba de 80. */
export function semaforoAprobadas(v: number): ColorSemaforo {
  if (v <= 40) return "rojo";
  if (v <= 60) return "amarillo";
  if (v <= 80) return "verde";
  return "azul";
}
