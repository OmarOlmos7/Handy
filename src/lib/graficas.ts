// Cálculo de las gráficas de la solución (diagramas de V(x), M(x) o cualquier función por tramos):
// se evalúan las expresiones que escribió la IA y se calculan escalas, marcas y valores rotulados.
import { compilarExpresion } from "./expresion";
import type { GraficaSolucion, PaginaSolucion } from "./tipos";

export interface SerieGrafica {
  /** Puntos [x, y] de cada tramo, en orden. */
  tramos: [number, number][][];
  xMin: number;
  xMax: number;
  yMin: number;
  yMax: number;
  marcasX: number[];
  marcasY: number[];
  /** Valores rotulados, ya evaluados por el código. */
  puntos: { x: number; y: number; etiqueta: string }[];
}

const MUESTRAS = 80;

/** Marcas "bonitas" (1, 2, 2.5, 5 × 10ⁿ) que cubren [a, b]. */
export function marcas(a: number, b: number, cuantas = 6): number[] {
  if (!(b > a)) return [a];
  const crudo = (b - a) / cuantas;
  const pot = Math.pow(10, Math.floor(Math.log10(crudo)));
  const paso = [1, 2, 2.5, 5, 10].map((m) => m * pot).find((p) => p >= crudo) ?? 10 * pot;
  const res: number[] = [];
  for (let v = Math.ceil(a / paso - 1e-9) * paso; v <= b + paso * 1e-9; v += paso) res.push(Number(v.toFixed(10)));
  return res;
}

/** Número corto para rótulos: hasta 3 decimales, sin ceros de más. */
export function numeroCorto(v: number): string {
  if (Math.abs(v) < 1e-9) return "0";
  const abs = Math.abs(v);
  const dec = abs >= 100 ? 1 : abs >= 1 ? 2 : 3;
  return String(Number(v.toFixed(dec)));
}

/** Evalúa una gráfica; null si ningún tramo se puede leer. */
export function calcularGrafica(g: GraficaSolucion): SerieGrafica | null {
  const funciones = g.tramos
    .map((t) => ({ desde: Math.min(t.desde, t.hasta), hasta: Math.max(t.desde, t.hasta), f: compilarExpresion(t.expresion) }))
    .filter((t): t is { desde: number; hasta: number; f: (x: number) => number } => !!t.f && Number.isFinite(t.desde) && Number.isFinite(t.hasta) && t.hasta > t.desde)
    .sort((a, b) => a.desde - b.desde);
  if (!funciones.length) return null;
  const tramos = funciones.map(({ desde, hasta, f }) => {
    const pts: [number, number][] = [];
    for (let i = 0; i <= MUESTRAS; i++) {
      const x = desde + ((hasta - desde) * i) / MUESTRAS;
      const y = f(x);
      if (Number.isFinite(y)) pts.push([x, y]);
    }
    return pts;
  });
  const todos = tramos.flat();
  if (!todos.length) return null;
  const xMin = funciones[0].desde;
  const xMax = Math.max(...funciones.map((t) => t.hasta));
  let yMin = Math.min(0, ...todos.map((p) => p[1]));
  let yMax = Math.max(0, ...todos.map((p) => p[1]));
  if (yMax - yMin < 1e-9) {
    yMax += 1;
    yMin -= 1;
  }
  // Margen para los rótulos.
  const holgura = (yMax - yMin) * 0.12;
  if (yMax > 0) yMax += holgura;
  if (yMin < 0) yMin -= holgura;
  const valor = (x: number) => {
    // En un cambio de tramo se toma el tramo que empieza ahí, o el último que lo contiene.
    const t = funciones.find((t) => x >= t.desde - 1e-9 && x < t.hasta - 1e-9) ?? [...funciones].reverse().find((t) => x >= t.desde - 1e-9 && x <= t.hasta + 1e-9);
    return t ? t.f(x) : NaN;
  };
  const puntos = g.puntos
    .filter((p) => Number.isFinite(p.x) && p.x >= xMin - 1e-9 && p.x <= xMax + 1e-9)
    .map((p) => ({ x: p.x, y: valor(p.x), etiqueta: p.etiqueta.trim() }))
    .filter((p) => Number.isFinite(p.y))
    .slice(0, 12);
  return { tramos, xMin, xMax, yMin, yMax, marcasX: marcas(xMin, xMax, 8), marcasY: marcas(yMin, yMax, 6), puntos };
}

/** Limpia las páginas extra que propuso la IA: sin páginas vacías ni gráficas ilegibles. */
export function normalizarPaginas(paginas: PaginaSolucion[]): PaginaSolucion[] | undefined {
  const res = paginas
    .slice(0, 4)
    .map((p) => ({
      titulo: p.titulo.trim().slice(0, 200),
      texto: p.texto.map((t) => t.trim()).filter(Boolean).slice(0, 30),
      graficas: p.graficas
        .slice(0, 4)
        .map((g) => ({
          titulo: g.titulo.trim().slice(0, 120),
          ejeX: g.ejeX.trim().slice(0, 40),
          ejeY: g.ejeY.trim().slice(0, 40),
          tramos: g.tramos.slice(0, 12).map((t) => ({ desde: t.desde, hasta: t.hasta, expresion: t.expresion.trim().slice(0, 300) })),
          puntos: g.puntos.slice(0, 12).map((p) => ({ x: p.x, etiqueta: p.etiqueta.trim().slice(0, 40) })),
        }))
        .filter((g) => calcularGrafica(g)),
    }))
    .filter((p) => p.texto.length || p.graficas.length);
  return res.length ? res : undefined;
}
