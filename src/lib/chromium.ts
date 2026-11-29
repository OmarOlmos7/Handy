// Chromium sin interfaz para imprimir páginas a PDF (recomendaciones con KaTeX, hojas de actividad).
// Si falla o se cuelga, no se vuelve a intentar en una hora y cada quien usa su alternativa.
import "server-only";
import fs from "node:fs";

// Primero la versión "headless shell" (más ligera y estable para imprimir), luego Chromium completo.
const RUTAS_CHROMIUM = () => [process.env.CHROMIUM_PATH, "/usr/bin/chromium-headless-shell", "/usr/bin/chromium", "/usr/bin/chromium-browser"];

let fallaChromium = 0;

/** Ruta del ejecutable de Chromium, o undefined si no hay o falló hace menos de una hora. */
export function chromium(): string | undefined {
  if (Date.now() - fallaChromium < 3_600_000) return undefined;
  return RUTAS_CHROMIUM().find((r): r is string => Boolean(r && fs.existsSync(r)));
}

/** Anota que Chromium falló: durante una hora no se usa. */
export function marcarFallaChromium() {
  fallaChromium = Date.now();
}
