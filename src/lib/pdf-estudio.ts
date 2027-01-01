// Página "4. Recomendaciones de estudio" del PDF con fórmulas en LaTeX de calidad tipográfica:
// se arma en HTML con KaTeX y la imprime Chromium (sin interfaz). Los enlaces quedan activos.
// Si el servidor no tiene Chromium, el PDF usa la versión en texto simple.
import "server-only";
import { execFile } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { promisify } from "node:util";
import katex from "katex";
import { opcionesKatex } from "./latex";
import { chromium, marcarFallaChromium } from "./chromium";
import { guardarArchivo, leerArchivo, rutaAbsoluta } from "./almacen";
import alumnoEs from "./i18n/diccionarios/alumno/es";
import { formato } from "./i18n/idiomas";
import { recursosParaTemas } from "./recursos";
import type { Actividad, Entrega } from "./tipos";
import { enlaceVideo } from "./videos";
import { respuestaMat } from "./notacion";

const ejecutar = promisify(execFile);

function carpetaKatex(): string | undefined {
  const r = path.join(/*turbopackIgnore: true*/ process.cwd(), "node_modules", "katex", "dist");
  return fs.existsSync(path.join(r, "katex.min.css")) ? r : undefined;
}

const escapar = (t: string) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** Texto con fórmulas $…$ y $$…$$ convertido a HTML con KaTeX. */
export function htmlConFormulas(texto: string): string {
  return texto
    .split(/(\$\$[^$]+\$\$|\$[^$\n]+\$)/g)
    .map((parte) => {
      const bloque = parte.startsWith("$$") && parte.endsWith("$$") && parte.length > 4;
      const linea = !bloque && parte.startsWith("$") && parte.endsWith("$") && parte.length > 2;
      if (bloque || linea) {
        const tex = bloque ? parte.slice(2, -2) : parte.slice(1, -1);
        return katex.renderToString(tex, opcionesKatex(bloque));
      }
      return escapar(parte).replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
    })
    .join("");
}

export function htmlEstudio(
  actividad: Pick<Actividad, "titulo" | "recursos">,
  entrega: Pick<Entrega, "estudio">,
  cssKatex: string,
  tx: typeof alumnoEs.pdf = alumnoEs.pdf,
): string {
  const e = entrega.estudio!;
  const { videos, lecturas } = recursosParaTemas(actividad, e.temas);
  const listaVideos = videos.length
    ? videos.map((v) => `<li><a href="${escapar(v.url)}">${escapar(v.titulo)}</a><span class="fuente"> · ${escapar(v.fuente)}</span></li>`)
    : e.videos.map((v) => `<li><a href="${escapar(enlaceVideo(v.busqueda))}">${escapar(v.titulo)}</a><span class="fuente"> · ${escapar(tx.busquedaYoutube)}</span></li>`);
  return `<!doctype html><html><head><meta charset="utf-8"><style>${cssKatex}
@page { size: letter; margin: 18mm 17mm; }
body { font-family: "Inter", "DejaVu Sans", "Helvetica", "WenQuanYi Micro Hei", "WenQuanYi Zen Hei", sans-serif; font-size: 10.5pt; color: #0f172a; line-height: 1.45; }
h1 { font-size: 15pt; margin: 0 0 4pt; }
h2 { font-size: 11.5pt; margin: 14pt 0 4pt; }
.gris { color: #64748b; font-size: 9.5pt; }
a { color: #1d4ed8; text-decoration: none; }
ul { margin: 4pt 0; padding-left: 16pt; } li { margin: 3pt 0; }
.fuente { color: #64748b; font-size: 9pt; }
.ej { border: 1px solid #e2e8f0; border-radius: 6pt; padding: 8pt 10pt; margin: 7pt 0; break-inside: avoid; }
.ej .tema { color: #64748b; font-size: 8.5pt; text-transform: uppercase; letter-spacing: .04em; }
.resp { color: #15803d; font-weight: 600; margin-top: 4pt; }
.katex { font-size: 1.08em; }
</style></head><body>
<h1>${escapar(tx.recomendaciones)}</h1>
<p class="gris">${escapar(actividad.titulo)}${e.temas.length ? ` · ${escapar(formato(tx.temasRepasar, { temas: e.temas.join(", ") }))}` : ""}</p>
<h2>${escapar(tx.videos)}</h2>
<ul>${listaVideos.join("")}</ul>
${lecturas.length ? `<h2>${escapar(tx.lecturas)}</h2><ul>${lecturas.map((l) => `<li><a href="${escapar(l.url)}">${escapar(l.titulo)}</a><span class="fuente"> · ${escapar(l.fuente)}</span></li>`).join("")}</ul>` : ""}
<h2>${escapar(tx.ejercicios)}</h2>
<p class="gris">${escapar(tx.ejerciciosAyuda)}</p>
${e.ejercicios
  .map(
    (x, i) =>
      `<div class="ej"><div class="tema">${escapar(formato(tx.ejercicio, { n: i + 1 }))} · ${htmlConFormulas(x.tema)}</div><div>${htmlConFormulas(x.enunciado)}</div><div class="resp">${escapar(tx.respuesta)} ${htmlConFormulas(respuestaMat(x.respuesta))}</div></div>`,
  )
  .join("")}
</body></html>`;
}

/** CSS de KaTeX con sus fuentes locales; undefined si no está instalado. */
function cssKatex(): { css: string } | undefined {
  const katexDir = carpetaKatex();
  if (!katexDir) return undefined;
  return { css: fs.readFileSync(path.join(katexDir, "katex.min.css"), "utf8").replace(/url\(fonts\//g, `url(file://${katexDir}/fonts/`) };
}

/**
 * Imprime un HTML a PDF con Chromium y lo guarda en `ruta` (caché). Antes borra en `carpeta` los
 * PDF anteriores que coincidan con `anteriores`. Devuelve undefined si no hay Chromium o falla.
 */
async function imprimirHtml(html: string, carpeta: string, ruta: string, anteriores: RegExp, etiqueta: string): Promise<Uint8Array | undefined> {
  try {
    return new Uint8Array(leerArchivo(ruta));
  } catch {
    // aún no existe: se imprime
  }
  const navegador = chromium();
  if (!navegador) return undefined;
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "pdf-katex-"));
  try {
    const archivoHtml = path.join(tmp, "pagina.html");
    const salida = path.join(tmp, "pagina.pdf");
    fs.writeFileSync(archivoHtml, html);
    await ejecutar(
      navegador,
      ["--headless", `--user-data-dir=${path.join(tmp, "perfil")}`, "--no-sandbox", "--disable-gpu", "--disable-dev-shm-usage", "--no-pdf-header-footer", "--allow-file-access-from-files", `--print-to-pdf=${salida}`, `file://${archivoHtml}`],
      { timeout: 20_000 },
    );
    const pdf = fs.readFileSync(salida);
    // Borra versiones anteriores de esta página y guarda la nueva.
    try {
      for (const f of fs.readdirSync(rutaAbsoluta(carpeta))) if (anteriores.test(f)) fs.rmSync(rutaAbsoluta(`${carpeta}/${f}`), { force: true });
    } catch {
      // la carpeta aún no existe
    }
    guardarArchivo(ruta, pdf);
    return new Uint8Array(pdf);
  } catch (e) {
    marcarFallaChromium();
    console.error(`No se pudo imprimir ${etiqueta} con Chromium`, e);
    return undefined;
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
}

const huellaDe = (x: unknown) => crypto.createHash("sha1").update(JSON.stringify(x)).digest("hex").slice(0, 12);
const matriculaSegura = (m: string) => !/[\\/]|^\.\.?$/.test(m);

/**
 * PDF de la página de recomendaciones, guardado junto a la entrega para no volver a imprimirlo.
 * Devuelve undefined si no hay Chromium o falla la impresión.
 */
export async function pdfEstudio(actividad: Actividad, entrega: Entrega, tx: typeof alumnoEs.pdf = alumnoEs.pdf): Promise<Uint8Array | undefined> {
  if (!entrega.estudio) return undefined;
  const katexCss = cssKatex();
  if (!katexCss || !chromium() || !matriculaSegura(entrega.matricula)) return undefined;
  const { videos, lecturas } = recursosParaTemas(actividad, entrega.estudio.temas);
  const huella = huellaDe([entrega.estudio, videos, lecturas, actividad.titulo, tx]);
  const carpeta = `actividades/${actividad.id}/entregas/${entrega.matricula}`;
  return imprimirHtml(htmlEstudio(actividad, entrega, katexCss.css, tx), carpeta, `${carpeta}/estudio-${huella}.pdf`, /^estudio-.*\.pdf$/, "la página de recomendaciones");
}

/** Estilos comunes de las páginas del PDF de retroalimentación impresas con KaTeX. */
const ESTILO_PAGINA = `@page { size: letter; margin: 18mm 17mm; }
body { font-family: "Inter", "DejaVu Sans", "Helvetica", "WenQuanYi Micro Hei", "WenQuanYi Zen Hei", sans-serif; font-size: 10.5pt; color: #0f172a; line-height: 1.45; }
h1 { font-size: 15pt; margin: 0 0 8pt; }
h2 { font-size: 10.5pt; margin: 12pt 0 3pt; color: #64748b; }
.gris { color: #64748b; font-size: 9.5pt; }
.verde { color: #15803d; } .rojo { color: #dc2626; }
ul { margin: 4pt 0; padding-left: 16pt; } li { margin: 3pt 0; }
ol { margin: 3pt 0; padding-left: 18pt; } ol li { margin: 2pt 0; }
.katex { font-size: 1.08em; }
.katex-display { margin: 4pt 0; }`;

/**
 * Página "3. Resumen de tu desempeño": aspectos positivos y de mejora y la tabla de puntos y
 * comentarios por reactivo, con las fórmulas en KaTeX.
 */
export function htmlResumen(
  actividad: Pick<Actividad, "reactivos">,
  entrega: Pick<Entrega, "positivos" | "mejoras" | "resultados">,
  puntaje: boolean,
  cssKatex: string,
  tx: typeof alumnoEs.pdf = alumnoEs.pdf,
): string {
  const lista = (xs: string[]) => `<ul>${xs.map((x) => `<li>${htmlConFormulas(x)}</li>`).join("")}</ul>`;
  const filas = actividad.reactivos
    .map((r) => {
      const res = entrega.resultados.find((x) => x.numero === r.numero);
      if (!res) return "";
      const bien = res.puntosObtenidos >= r.puntos;
      return `<tr><td>${r.numero}</td><td>${htmlConFormulas(r.tema)}</td><td>${htmlConFormulas(res.comentario)}</td><td class="pts ${bien ? "verde" : "rojo"}">${
        puntaje ? `${res.puntosObtenidos}/${r.puntos}` : bien ? "OK" : "X"
      }</td></tr>`;
    })
    .join("");
  return `<!doctype html><html><head><meta charset="utf-8"><style>${cssKatex}
${ESTILO_PAGINA}
table { width: 100%; border-collapse: collapse; margin-top: 10pt; font-size: 9.5pt; }
th { text-align: left; color: #64748b; font-weight: 700; padding: 3pt 4pt; border-bottom: 1px solid #e2e8f0; }
td { vertical-align: top; padding: 4pt; border-bottom: 1px solid #f1f5f9; }
tr { break-inside: avoid; }
td.pts { font-weight: 700; white-space: nowrap; text-align: right; }
</style></head><body>
<h1>${escapar(tx.retroRubrica)}</h1>
<h2 class="verde">${escapar(tx.positivos)}</h2>${lista(entrega.positivos)}
<h2 class="rojo">${escapar(tx.mejoras)}</h2>${lista(entrega.mejoras)}
<table><thead><tr><th>${escapar(tx.reactivo)}</th><th>${escapar(tx.tema)}</th><th>${escapar(tx.comentario)}</th><th style="text-align:right">${puntaje ? escapar(tx.puntos) : ""}</th></tr></thead><tbody>${filas}</tbody></table>
</body></html>`;
}

/** Página "5. Solución": enunciado, procedimiento y respuesta de cada reactivo, con KaTeX. */
export function htmlSolucion(actividad: Pick<Actividad, "reactivos">, cssKatex: string, tx: typeof alumnoEs.pdf = alumnoEs.pdf): string {
  const reactivos = actividad.reactivos
    .map(
      (r) => `<section class="reactivo">
<h2>${escapar(`${tx.reactivo} ${r.numero}`)}${r.tema ? ` · ${htmlConFormulas(r.tema)}` : ""}</h2>
${r.enunciado ? `<div class="enunciado">${htmlConFormulas(r.enunciado).replace(/\n/g, "<br>")}</div>` : ""}
${r.solucionPasos?.length ? `<p class="etiqueta">${escapar(tx.procedimiento)}</p><ol>${r.solucionPasos.map((p) => `<li>${htmlConFormulas(p)}</li>`).join("")}</ol>` : ""}
${r.respuesta.trim() ? `<p class="resp">${escapar(tx.respuesta)} ${htmlConFormulas(respuestaMat(r.respuesta))}</p>` : ""}
</section>`,
    )
    .join("");
  return `<!doctype html><html><head><meta charset="utf-8"><style>${cssKatex}
${ESTILO_PAGINA}
.reactivo { margin-bottom: 12pt; }
.reactivo h2 { margin-top: 0; }
.etiqueta { color: #64748b; font-weight: 700; font-size: 9.5pt; margin: 6pt 0 2pt 8pt; }
ol { margin-left: 8pt; font-size: 10pt; }
.resp { color: #15803d; font-weight: 700; margin: 6pt 0 0 8pt; }
</style></head><body>
<h1>${escapar(tx.solucion)}</h1>
${reactivos}
</body></html>`;
}

/** PDF de la página de resumen con KaTeX (guardado junto a la entrega); undefined sin Chromium. */
export async function pdfResumen(actividad: Actividad, entrega: Entrega, puntaje: boolean, tx: typeof alumnoEs.pdf = alumnoEs.pdf): Promise<Uint8Array | undefined> {
  const katexCss = cssKatex();
  if (!katexCss || !chromium() || !matriculaSegura(entrega.matricula)) return undefined;
  const huella = huellaDe([entrega.positivos, entrega.mejoras, entrega.resultados.map((r) => [r.numero, r.puntosObtenidos, r.comentario]), actividad.reactivos.map((r) => [r.numero, r.tema, r.puntos]), puntaje, tx]);
  const carpeta = `actividades/${actividad.id}/entregas/${entrega.matricula}`;
  return imprimirHtml(htmlResumen(actividad, entrega, puntaje, katexCss.css, tx), carpeta, `${carpeta}/resumen-${huella}.pdf`, /^resumen-.*\.pdf$/, "el resumen de desempeño");
}

/** PDF de la solución con KaTeX (uno por actividad y versión, compartido por los alumnos); undefined sin Chromium. */
export async function pdfSolucion(actividad: Actividad, version: string | undefined, tx: typeof alumnoEs.pdf = alumnoEs.pdf): Promise<Uint8Array | undefined> {
  const katexCss = cssKatex();
  if (!katexCss || !chromium()) return undefined;
  const huella = huellaDe([actividad.reactivos.map((r) => [r.numero, r.tema, r.enunciado, r.solucionPasos, r.respuesta]), tx]);
  const carpeta = `actividades/${actividad.id}/solucion-pdf`;
  const v = /^[A-Z]$/.test(version ?? "") ? version : "A";
  return imprimirHtml(htmlSolucion(actividad, katexCss.css, tx), carpeta, `${carpeta}/${v}-${huella}.pdf`, new RegExp(`^${v}-.*\\.pdf$`), "la solución");
}
