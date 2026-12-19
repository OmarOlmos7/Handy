// Curva suave entre puntos para las gráficas de líneas (SVG). Usa interpolación cúbica monótona
// (Fritsch-Carlson): pasa por cada punto, no hace "jorobas" entre ellos y nunca baja de 0 si los
// datos no bajan de 0, así que una semana sin visitas no aparece con valores negativos.

export interface Punto {
  x: number;
  y: number;
}

const r = (n: number) => Math.round(n * 100) / 100;

/** Pendientes en cada punto para que la curva sea monótona entre puntos consecutivos. */
function pendientes(p: Punto[]): number[] {
  const n = p.length;
  const d = Array.from({ length: n - 1 }, (_, i) => (p[i + 1].y - p[i].y) / (p[i + 1].x - p[i].x));
  const m = new Array<number>(n);
  m[0] = d[0];
  m[n - 1] = d[n - 2];
  for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : (d[i - 1] + d[i]) / 2;
  for (let i = 0; i < n - 1; i++) {
    if (d[i] === 0) {
      m[i] = 0;
      m[i + 1] = 0;
      continue;
    }
    const a = m[i] / d[i];
    const b = m[i + 1] / d[i];
    const s = a * a + b * b;
    if (s > 9) {
      const t = 3 / Math.sqrt(s);
      m[i] = t * a * d[i];
      m[i + 1] = t * b * d[i];
    }
  }
  return m;
}

/** Trazo SVG (atributo d) de la curva suave que pasa por los puntos, ordenados por x. */
export function trazoCurva(p: Punto[]): string {
  if (p.length === 0) return "";
  if (p.length === 1) return `M${r(p[0].x)},${r(p[0].y)}`;
  const m = pendientes(p);
  let d = `M${r(p[0].x)},${r(p[0].y)}`;
  for (let i = 0; i < p.length - 1; i++) {
    const h = (p[i + 1].x - p[i].x) / 3;
    d += ` C${r(p[i].x + h)},${r(p[i].y + h * m[i])} ${r(p[i + 1].x - h)},${r(p[i + 1].y - h * m[i + 1])} ${r(p[i + 1].x)},${r(p[i + 1].y)}`;
  }
  return d;
}

/** Tope "bonito" del eje vertical (1, 2, 5, 10, 20…) y sus marcas, para que la escala se lea fácil. */
export function escalaEje(maximo: number, marcas = 4): { tope: number; paso: number } {
  if (maximo <= 0) return { tope: marcas, paso: 1 };
  const bruto = maximo / marcas;
  const base = 10 ** Math.floor(Math.log10(bruto));
  const paso = [1, 2, 5, 10].map((k) => k * base).find((k) => k >= bruto)!;
  const pasoEntero = Math.max(1, Math.ceil(paso));
  return { tope: pasoEntero * Math.ceil(maximo / pasoEntero), paso: pasoEntero };
}
