// Línea de tiempo del curso: reparte las unidades del temario entre la fecha de inicio y la de
// término del curso, en tramos iguales, y dice cuáles ya debieron cubrirse según la fecha de hoy.

export type EstadoUnidadTiempo = "cubierta" | "en_curso" | "pendiente";

export interface UnidadEnTiempo {
  indice: number;
  nombre: string;
  /** Fechas AAAA-MM-DD (ambas incluidas). */
  desde: string;
  hasta: string;
  estado: EstadoUnidadTiempo;
}

const DIA_MS = 86_400_000;

function aDia(fecha: string): number | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(fecha);
  if (!m) return null;
  const t = Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  return Number.isNaN(t) ? null : Math.round(t / DIA_MS);
}

function aFecha(dia: number): string {
  return new Date(dia * DIA_MS).toISOString().slice(0, 10);
}

/**
 * Reparte las unidades en el periodo del curso. Devuelve null si faltan las fechas, si están al
 * revés o si no hay unidades. Si hay más unidades que días, varias comparten el mismo día.
 * `hoy` es la fecha AAAA-MM-DD del lugar del curso (centro de México por omisión).
 */
export function lineaTiempoCurso(unidades: string[], inicio: string | undefined, fin: string | undefined, hoy: string): UnidadEnTiempo[] | null {
  const a = inicio ? aDia(inicio) : null;
  const b = fin ? aDia(fin) : null;
  const h = aDia(hoy);
  if (a === null || b === null || h === null || b < a || unidades.length === 0) return null;
  const dias = b - a + 1;
  const n = unidades.length;
  return unidades.map((nombre, i) => {
    const desde = a + Math.floor((i * dias) / n);
    const hasta = Math.max(desde, a + Math.floor(((i + 1) * dias) / n) - 1);
    const estado: EstadoUnidadTiempo = h > hasta ? "cubierta" : h >= desde ? "en_curso" : "pendiente";
    return { indice: i, nombre, desde: aFecha(desde), hasta: aFecha(hasta), estado };
  });
}

/**
 * Unidad que toca estudiar hoy según el plan del curso (índice desde 0): la que está en curso; antes
 * del inicio, la primera; después del término, la última. undefined sin fechas o sin unidades.
 */
export function unidadDeHoy(unidades: string[], inicio: string | undefined, fin: string | undefined, hoy: string): number | undefined {
  const linea = lineaTiempoCurso(unidades, inicio, fin, hoy);
  if (!linea) return undefined;
  const enCurso = linea.find((u) => u.estado === "en_curso");
  if (enCurso) return enCurso.indice;
  return linea.every((u) => u.estado === "cubierta") ? linea.length - 1 : 0;
}

/** Porcentaje (0 a 100) del periodo del curso que ya transcurrió; null sin fechas válidas. */
export function avanceDelPeriodo(inicio: string | undefined, fin: string | undefined, hoy: string): number | null {
  const a = inicio ? aDia(inicio) : null;
  const b = fin ? aDia(fin) : null;
  const h = aDia(hoy);
  if (a === null || b === null || h === null || b < a) return null;
  if (h < a) return 0;
  if (h > b) return 100;
  return Math.round(((h - a + 1) / (b - a + 1)) * 100);
}

export type IconoUnidad =
  | "regla"
  | "movimiento"
  | "fuerza"
  | "energia"
  | "termometro"
  | "iman"
  | "onda"
  | "luz"
  | "atomo"
  | "funcion"
  | "grafica"
  | "triangulo"
  | "hoja"
  | "reloj"
  | "libro"
  | "globo"
  | "codigo"
  | "matraz";

// Palabras (sin acentos, en minúsculas) que deciden el ícono de una unidad, en orden de prioridad.
const REGLAS_ICONO: [RegExp, IconoUnidad][] = [
  [/medic|unidad(es)? de medida|magnitud|escala|vector/, "regla"],
  [/cinemat|movimiento|velocidad|aceleracion|caida libre|proyectil/, "movimiento"],
  [/termo|calor|temperatura|gases/, "termometro"],
  [/dinamica|fuerza|newton|equilibrio|estatica|momento|impulso|conservacion/, "fuerza"],
  [/energia|trabajo|potencia/, "energia"],
  [/electr|magnet|circuito|corriente/, "iman"],
  [/onda|sonido|oscila|vibra/, "onda"],
  [/optica|luz|refrac|reflex/, "luz"],
  [/quimic|atomo|molecul|materia|enlace|reaccion|nuclear|cuantic/, "atomo"],
  [/laboratorio|experiment|solucion(es)? quimic/, "matraz"],
  [/funcion|algebra|ecuacion|polinom|derivad|integral|calculo|limite|matriz/, "funcion"],
  [/estadist|probabil|datos|grafic|analisis/, "grafica"],
  [/geometr|trigonom|triangulo|angulo|area|volumen/, "triangulo"],
  [/biolog|celula|ecolog|organismo|genetic|vida|planta/, "hoja"],
  [/historia|epoca|siglo|revolucion|antigu/, "reloj"],
  [/geograf|mundo|planeta|tierra|ambiente/, "globo"],
  [/program|algoritm|computa|codigo|software|digital/, "codigo"],
  [/lectura|escritura|texto|lengua|literatura|redaccion|gramatica|comunicacion/, "libro"],
];

const RESPALDO: IconoUnidad[] = ["libro", "grafica", "funcion", "atomo", "regla", "globo", "energia", "hoja"];

/** Ícono para una unidad según palabras de su nombre; si no hay pista, uno distinto por número. */
export function iconoUnidad(nombre: string, indice: number): IconoUnidad {
  const limpio = nombre
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase();
  for (const [re, icono] of REGLAS_ICONO) if (re.test(limpio)) return icono;
  return RESPALDO[indice % RESPALDO.length];
}

/** Unidad del temario (índice) a la que está ligada una actividad, o null si no tiene. */
export function unidadDeActividad(
  asignatura: { id: string; unidades: { nombre: string }[] },
  actividad: { temario?: { asignaturaId: string; unidad: string } },
): number | null {
  const t = actividad.temario;
  if (!t || t.asignaturaId !== asignatura.id) return null;
  const i = asignatura.unidades.findIndex((u) => u.nombre === t.unidad);
  return i >= 0 ? i : null;
}

export interface GrupoUnidad<A> {
  /** Índice de la unidad; null para las actividades sin unidad del temario. */
  indice: number | null;
  items: A[];
}

/**
 * Actividades agrupadas por unidad, en el orden del temario (todas las unidades, aunque no tengan
 * actividades) y al final las que no están ligadas a ninguna unidad (solo si hay).
 */
export function agruparPorUnidad<A extends { temario?: { asignaturaId: string; unidad: string } }>(
  asignatura: { id: string; unidades: { nombre: string }[] },
  actividades: A[],
): GrupoUnidad<A>[] {
  const grupos: GrupoUnidad<A>[] = asignatura.unidades.map((_, indice) => ({ indice, items: [] }));
  const sinUnidad: A[] = [];
  for (const a of actividades) {
    const i = unidadDeActividad(asignatura, a);
    if (i === null) sinUnidad.push(a);
    else grupos[i].items.push(a);
  }
  if (sinUnidad.length) grupos.push({ indice: null, items: sinUnidad });
  return grupos;
}

/** Tarjetas por renglón con a lo más `max`, repartidas parejo: 7 con máximo 5 → 4 (4 + 3). */
export function columnasParejas(n: number, max: number): number {
  if (n <= 0) return 1;
  return Math.max(1, Math.min(n, Math.ceil(n / Math.ceil(n / max))));
}
