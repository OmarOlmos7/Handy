// Ilustraciones en SVG que genera la IA para la hoja impresa.

/** Acepta solo un SVG simple (sin scripts, enlaces, imágenes ni eventos). Se muestra como <img>. */
export function svgSeguro(svg: string): string | undefined {
  const t = svg.trim();
  if (!/^<svg[\s>]/i.test(t) || !/<\/svg>\s*$/i.test(t) || t.length > 20000) return undefined;
  if (/<(script|foreignObject|image|a|iframe|use|style)\b|\son\w+\s*=|javascript:|href\s*=|url\(/i.test(t)) return undefined;
  return t.includes("xmlns=") ? t : t.replace(/^<svg/i, '<svg xmlns="http://www.w3.org/2000/svg"');
}

/**
 * Regla de dibujo para la IA: las cotas de dimensiones llevan una pequeña línea inclinada
 * (marca a 45°) en el inicio y en el final, como en los planos, en lugar de flechas.
 */
export const REGLA_COTAS = `Cotas de dimensiones (distancias, longitudes, claros de vigas, alturas): dibuja la línea de cota con una pequeña línea inclinada a 45° de unos 6 px en el inicio y otra en el final (por ejemplo, para una cota horizontal de x1 a x2 a la altura y: <line x1="x1" y1="y" x2="x2" y2="y"/>, <line x1="x1-3" y1="y+3" x2="x1+3" y2="y-3"/> y <line x1="x2-3" y1="y+3" x2="x2+3" y2="y-3"/>), sin flechas, con líneas de referencia tenues hasta los puntos medidos y el valor con unidades centrado sobre la cota.`;
