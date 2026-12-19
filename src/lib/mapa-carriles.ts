// Mapa del curso en carriles (pedido de Omar, 2026-12-15, inspirado en un diagrama de flujo de
// ramas): cada unidad es un carril horizontal, de arriba abajo, con su nombre a la izquierda; arriba,
// la línea de tiempo del curso, y cada tema colocado en la fecha que le toca. Los temas de una unidad
// se unen con flechas en su carril y el último de una unidad con el primero de la siguiente, así que
// la secuencia forma una escalera de arriba-izquierda a abajo-derecha. Los temas afines se unen por
// arriba y a la derecha de la escalera (suben, avanzan y bajan al otro tema), así no cruzan las
// flechas de la secuencia. Todo se calcula por código.
import { calendarioPlaneacion } from "./planeacion";
import { claveTema, relacionesDeUnidades, temaDe, unidadDe, type Punto } from "./mapa-temario";
import type { Asignatura, Grupo, Planeacion, RelacionTemario } from "./tipos";

/** Fechas del curso y fecha de inicio (AAAA-MM-DD) de cada tema, por unidad. */
export interface FechasTemas {
  inicio: string;
  fin: string;
  hoy: string;
  temas: (string | undefined)[][];
}

/**
 * Fecha de cada tema según la línea de tiempo del curso: las unidades en partes iguales del
 * periodo, los temas en partes iguales de su unidad y, si hay planeación, las fechas que movió el
 * profesor. undefined si el curso no tiene fechas.
 */
export function fechasDeTemas(
  unidades: Pick<Asignatura, "unidades">["unidades"],
  inicio: string | undefined,
  fin: string | undefined,
  hoy: string,
  fechasPlan: (Record<string, string> | undefined)[] = [],
): FechasTemas | undefined {
  if (!inicio || !fin) return undefined;
  const cal = calendarioPlaneacion(unidades, inicio, fin, fechasPlan);
  if (!cal.some((c) => c.unidad)) return undefined;
  return { inicio, fin, hoy, temas: cal.map((c, i) => unidades[i].temas.map((_, j) => c.temas[j]?.desde)) };
}

export interface CarrilUnidad {
  unidad: number;
  nombre: string;
  clave: string;
  y: number;
}

export interface Conector {
  a: string;
  b: string;
  puntos: Punto[];
  motivo?: string;
}

export interface MarcaEje {
  x: number;
  /** Primer día del mes (AAAA-MM-DD). */
  fecha: string;
}

export interface AcomodoCarriles {
  ancho: number;
  alto: number;
  /** Borde izquierdo de las etiquetas de las unidades y su ancho. */
  etiqueta: { x: number; ancho: number };
  /** Donde empiezan los temas (a la derecha de las etiquetas). */
  x0: number;
  /** Separación mínima entre temas: con menos de 80 solo cabe el número del tema bajo el nodo. */
  paso: number;
  /** Número de cada tema ("2.3"), por clave. */
  numeros: Record<string, string>;
  /** Altura de la línea de tiempo (null si el curso no tiene fechas). */
  eje: { y: number; marcas: MarcaEje[]; hoy?: number; desde: number; hasta: number } | null;
  carriles: CarrilUnidad[];
  /** Posición de cada tema (los subtemas se dibujan en su tema). */
  posiciones: Record<string, Punto>;
  /** Flechas de la secuencia: dentro del carril y de una unidad a la siguiente. */
  secuencia: Conector[];
  /** Temas afines (de la misma o de otra unidad), en ángulo recto por arriba de la escalera. */
  afines: Conector[];
  /** Unidades relacionadas por completo: arcos a la izquierda de las etiquetas. */
  completas: (Conector & { ua: number; ub: number })[];
}

const DIA = 86_400_000;
const aDia = (f: string | undefined) => {
  const t = f && /^\d{4}-\d{2}-\d{2}$/.test(f) ? Date.parse(`${f}T00:00:00Z`) : NaN;
  return Number.isFinite(t) ? Math.round(t / DIA) : null;
};
const aFecha = (d: number) => new Date(d * DIA).toISOString().slice(0, 10);

export const CARRIL = 104;
/** Separación mínima entre dos temas seguidos: la más chica (solo el número) y la más grande. */
export const PASO_MIN = 44;
export const PASO_MAX = 112;
/** Ancho al que se procura que quepa todo el mapa (como el contenido de la página). */
export const ANCHO_OBJETIVO = 1400;
const ETIQUETA = 190;

export function acomodoCarriles(a: Pick<Asignatura, "unidades">, relaciones: RelacionTemario[], fechas?: FechasTemas): AcomodoCarriles {
  const n = a.unidades.length;
  const completasU = relacionesDeUnidades(a, relaciones).filter((x) => x.completa);
  const tramoMax = completasU.reduce((m, x) => Math.max(m, x.b - x.a), 0);
  const margen = completasU.length ? 18 + 12 * Math.min(tramoMax, 6) : 8;
  const etiqueta = { x: margen, ancho: ETIQUETA };
  const x0 = margen + ETIQUETA + 50;
  const d0 = aDia(fechas?.inicio);
  const d1 = aDia(fechas?.fin);
  const conFechas = d0 !== null && d1 !== null && d1 > d0;
  const arriba = conFechas ? 70 : 26;
  const yDe = (i: number) => arriba + CARRIL / 2 + i * CARRIL;

  // Temas en el orden del temario, con su día (sin fechas: su número de orden).
  const temas: { clave: string; u: number; dia: number }[] = [];
  let previo = conFechas ? d0! : 0;
  a.unidades.forEach((u, iu) =>
    u.temas.forEach((t, it) => {
      const propio = conFechas ? (aDia(fechas!.temas[iu]?.[it]) ?? previo) : temas.length;
      previo = Math.max(previo, propio);
      temas.push({ clave: claveTema(u.nombre, t.nombre), u: iu, dia: previo });
    }),
  );

  // x proporcional a la fecha, con la separación mínima entre temas seguidos; se procura que todo
  // quepa en el ancho de la página (con muchos temas, solo el número del tema bajo el nodo).
  const disponible = ANCHO_OBJETIVO - x0 - 40;
  const PASO = Math.round(Math.min(PASO_MAX, Math.max(PASO_MIN, disponible / Math.max(1, temas.length + 0.5))));
  const largo = Math.max(disponible, temas.length * PASO);
  const xs: number[] = [];
  temas.forEach((t, k) => {
    const base = conFechas ? x0 + ((t.dia - d0!) / (d1! - d0!)) * largo : x0 + k * PASO;
    xs.push(k === 0 ? Math.max(x0, base) : Math.max(base, xs[k - 1] + PASO));
  });
  const xFin = Math.max(conFechas ? x0 + largo : 0, (xs[xs.length - 1] ?? x0) + 30);

  const numeros: Record<string, string> = {};
  a.unidades.forEach((u, iu) => u.temas.forEach((t, it) => (numeros[claveTema(u.nombre, t.nombre)] = /^\d+(\.\d+)+/.exec(t.nombre)?.[0] ?? `${iu + 1}.${it + 1}`)));
  const posiciones: Record<string, Punto> = {};
  temas.forEach((t, k) => (posiciones[t.clave] = { x: xs[k], y: yDe(t.u) }));
  const carriles: CarrilUnidad[] = a.unidades.map((u, i) => ({ unidad: i, nombre: u.nombre, clave: u.nombre, y: yDe(i) }));

  // Eje: x de cualquier día interpolando entre los temas (los temas se recorren por la separación mínima).
  let eje: AcomodoCarriles["eje"] = null;
  if (conFechas) {
    const anclas: [number, number][] = [[d0!, x0 - PASO / 3]];
    temas.forEach((t, k) => {
      if (t.dia > anclas[anclas.length - 1][0]) anclas.push([t.dia, xs[k]]);
    });
    if (d1! > anclas[anclas.length - 1][0]) anclas.push([d1!, Math.max(xFin, anclas[anclas.length - 1][1] + 20)]);
    const xDia = (d: number) => {
      if (d <= anclas[0][0]) return anclas[0][1];
      for (let k = 1; k < anclas.length; k++) {
        const [da, xa] = anclas[k - 1];
        const [db, xb] = anclas[k];
        if (d <= db) return xa + ((d - da) / (db - da)) * (xb - xa);
      }
      return anclas[anclas.length - 1][1];
    };
    const marcas: MarcaEje[] = [];
    const ini = new Date(d0! * DIA);
    let m = new Date(Date.UTC(ini.getUTCFullYear(), ini.getUTCMonth(), 1));
    if (Math.round(m.getTime() / DIA) < d0!) m = new Date(Date.UTC(m.getUTCFullYear(), m.getUTCMonth() + 1, 1));
    for (; Math.round(m.getTime() / DIA) <= d1!; m = new Date(Date.UTC(m.getUTCFullYear(), m.getUTCMonth() + 1, 1))) {
      const d = Math.round(m.getTime() / DIA);
      marcas.push({ x: xDia(d), fecha: aFecha(d) });
    }
    const h = aDia(fechas!.hoy);
    eje = { y: 30, marcas, hoy: h !== null && h >= d0! && h <= d1! ? xDia(h) : undefined, desde: anclas[0][1], hasta: anclas[anclas.length - 1][1] };
  }

  // Secuencia: dentro del carril y del último tema de una unidad al primero de la siguiente con temas.
  const secuencia: Conector[] = [];
  let ultimo: string | undefined;
  a.unidades.forEach((u) => {
    u.temas.forEach((t, j) => {
      const c = claveTema(u.nombre, t.nombre);
      const de = j > 0 ? claveTema(u.nombre, u.temas[j - 1].nombre) : ultimo;
      if (de) secuencia.push({ a: de, b: c, puntos: [posiciones[de], posiciones[c]] });
      ultimo = c;
    });
  });

  // Afines: del tema que va antes al que va después; sube sobre el primero, avanza y baja al segundo.
  const pares = new Set(completasU.flatMap((x) => [`${x.a}|${x.b}`, `${x.b}|${x.a}`]));
  const indice = new Map(a.unidades.map((u, i) => [u.nombre, i]));
  const vistos = new Set<string>();
  const crudos: { a: string; b: string; motivo?: string }[] = [];
  for (const r of relaciones) {
    if (!r.a.includes(" › ") || !r.b.includes(" › ")) continue;
    const ua = indice.get(unidadDe(r.a));
    const ub = indice.get(unidadDe(r.b));
    if (ua === undefined || ub === undefined || pares.has(`${ua}|${ub}`)) continue;
    let ta = temaDe(r.a);
    let tb = temaDe(r.b);
    if (ta === tb || !posiciones[ta] || !posiciones[tb]) continue;
    if (posiciones[tb].x < posiciones[ta].x) [ta, tb] = [tb, ta];
    const k = `${ta}|${tb}`;
    if (vistos.has(k)) continue;
    vistos.add(k);
    crudos.push({ a: ta, b: tb, motivo: r.motivo });
  }
  // Los tramos cortos van más cerca de su carril; los largos, más arriba (se anidan sin cruzarse).
  const nivel = new Map<string, number>();
  const afines: Conector[] = crudos
    .sort((x, y) => posiciones[x.b].x - posiciones[x.a].x - (posiciones[y.b].x - posiciones[y.a].x))
    .map((x) => {
      const pa = posiciones[x.a];
      const pb = posiciones[x.b];
      const carril = String(pa.y);
      const k = nivel.get(carril) ?? 0;
      nivel.set(carril, k + 1);
      // Hasta medio carril arriba del carril de salida (y nunca sobre el eje).
      const alto = Math.min(24 + (k % 8) * 7, CARRIL - 20);
      const y = Math.max(arriba - 8, pa.y - alto);
      return { a: x.a, b: x.b, motivo: x.motivo, puntos: [pa, { x: pa.x, y }, { x: pb.x, y }, pb] };
    });

  // Unidades relacionadas por completo: arcos a la izquierda, los de más tramo más afuera.
  const completas = completasU
    .sort((x, y) => x.b - x.a - (y.b - y.a))
    .map((x) => {
      const ya = yDe(x.a);
      const yb = yDe(x.b);
      const fuera = Math.max(4, etiqueta.x - 10 - 12 * Math.min(x.b - x.a - 1, 6));
      return { a: a.unidades[x.a].nombre, b: a.unidades[x.b].nombre, ua: x.a, ub: x.b, motivo: x.motivo, puntos: [{ x: etiqueta.x, y: ya }, { x: fuera, y: ya }, { x: fuera, y: yb }, { x: etiqueta.x, y: yb }] };
    });

  return {
    ancho: Math.ceil(Math.max(xFin + 40, x0 + 300)),
    alto: arriba + n * CARRIL + 12,
    etiqueta,
    x0,
    paso: PASO,
    numeros,
    eje,
    carriles,
    posiciones,
    secuencia,
    afines,
    completas,
  };
}

/** Fechas de los temas de un curso, con las que movió el profesor en su planeación (si la hay). */
export function fechasDelCurso(
  planeaciones: Pick<Planeacion, "grupoId" | "asignaturaId" | "unidades">[] | undefined,
  grupo: Pick<Grupo, "id" | "inicio" | "fin">,
  asignatura: Pick<Asignatura, "id" | "unidades">,
  hoy: string,
): FechasTemas | undefined {
  const plan = planeaciones?.find((p) => p.grupoId === grupo.id && p.asignaturaId === asignatura.id);
  return fechasDeTemas(asignatura.unidades, grupo.inicio, grupo.fin, hoy, plan?.unidades.map((u) => u.fechas) ?? []);
}
