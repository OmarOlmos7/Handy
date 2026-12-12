// Ubicación de las etiquetas de retroalimentación (1.1, 1.2…) sobre la foto de la hoja del alumno:
// a la derecha de la expresión que señalan, con su subrayado si es un error, y con colores
// distintos cuando hay más de un error en el mismo renglón.

/** Separación entre el final de la expresión y la etiqueta (unos tres espacios de escritura). */
export const SEPARACION_ETIQUETA = 0.015;
/** Dos marcas están en el mismo renglón si sus alturas difieren menos que esto. */
export const TOLERANCIA_RENGLON = 0.018;

export interface MarcaRenglon {
  clave: string;
  pagina: number;
  y: number;
  x: number;
}

/**
 * Índice de color de cada marca: 0 si es la única de su renglón; si comparte renglón con otras,
 * 0, 1, 2… de izquierda a derecha. Los renglones se arman en cadena (cada marca se compara con
 * la anterior del grupo) y por página.
 */
export function coloresPorRenglon(marcas: MarcaRenglon[], tolerancia = TOLERANCIA_RENGLON): Map<string, number> {
  const orden = marcas.slice().sort((a, b) => a.pagina - b.pagina || a.y - b.y || a.x - b.x);
  const grupos: MarcaRenglon[][] = [];
  for (const m of orden) {
    const g = grupos[grupos.length - 1];
    const ultima = g?.[g.length - 1];
    if (g && ultima && ultima.pagina === m.pagina && m.y - ultima.y < tolerancia) g.push(m);
    else grupos.push([m]);
  }
  const color = new Map<string, number>();
  for (const g of grupos) g.slice().sort((a, b) => a.x - b.x).forEach((m, i) => color.set(m.clave, g.length > 1 ? i : 0));
  return color;
}

/** Posición horizontal (0 a 1) de la etiqueta: a la derecha del final de la expresión, sin salirse. */
export function xEtiqueta(finExpresion: number, maximo = 0.96): number {
  return Math.min(maximo, Math.max(0, finExpresion + SEPARACION_ETIQUETA));
}
