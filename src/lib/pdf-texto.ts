// Texto por página de un PDF (con pdf.js, en el servidor y sin IA) y recortes de páginas (pdf-lib).
import "server-only";
import { PDFDocument } from "pdf-lib";
import { cajasRecorte, type PaginaPosicionada } from "./planeacion";

type PdfJs = typeof import("pdfjs-dist/legacy/build/pdf.mjs");
let cargado: Promise<PdfJs> | undefined;

async function pdfjs(): Promise<PdfJs> {
  cargado ??= (async () => {
    // El "worker" se carga aquí mismo: en Node pdf.js lo busca en globalThis.pdfjsWorker y así el
    // archivo queda incluido en la carpeta autocontenida de Docker.
    // @ts-expect-error: el worker no trae tipos; solo se guarda la referencia.
    const worker: unknown = await import("pdfjs-dist/legacy/build/pdf.worker.mjs");
    (globalThis as { pdfjsWorker?: unknown }).pdfjsWorker = worker;
    return import("pdfjs-dist/legacy/build/pdf.mjs");
  })();
  return cargado;
}

/** Texto de cada página del PDF (índice 0 = página 1). Si no se puede leer, lanza error. */
export async function textosDePdf(datos: Uint8Array, maxPaginas = 1500): Promise<string[]> {
  const { getDocument } = await pdfjs();
  const tarea = getDocument({ data: new Uint8Array(datos), disableFontFace: true, useSystemFonts: false, verbosity: 0 });
  const doc = await tarea.promise;
  try {
    const textos: string[] = [];
    const n = Math.min(doc.numPages, maxPaginas);
    for (let i = 1; i <= n; i++) {
      const pagina = await doc.getPage(i);
      const contenido = await pagina.getTextContent();
      let texto = "";
      for (const item of contenido.items) {
        if (!("str" in item)) continue;
        texto += item.str + (item.hasEOL ? "\n" : " ");
      }
      textos.push(texto.replace(/[ \t]+/g, " ").replace(/\n{3,}/g, "\n\n").trim());
      pagina.cleanup();
    }
    return textos;
  } finally {
    await tarea.destroy();
  }
}

/** Número de páginas del PDF. */
export async function paginasDePdf(datos: Uint8Array): Promise<number> {
  return (await PDFDocument.load(datos, { ignoreEncryption: true })).getPageCount();
}

/** PDF nuevo solo con las páginas desde…hasta (desde 1, ambas incluidas). */
export async function recortarPdf(datos: Uint8Array, desde: number, hasta: number): Promise<Uint8Array> {
  const origen = await PDFDocument.load(datos, { ignoreEncryption: true });
  const total = origen.getPageCount();
  const a = Math.max(1, Math.min(total, desde));
  const b = Math.max(a, Math.min(total, hasta));
  const nuevo = await PDFDocument.create();
  const paginas = await nuevo.copyPages(
    origen,
    Array.from({ length: b - a + 1 }, (_, i) => a - 1 + i),
  );
  for (const p of paginas) nuevo.addPage(p);
  return nuevo.save();
}

/** Fragmentos de texto con su posición en las páginas desde…hasta (desde 1). */
export async function posicionesDePdf(datos: Uint8Array, desde: number, hasta: number): Promise<PaginaPosicionada[]> {
  const { getDocument } = await pdfjs();
  const tarea = getDocument({ data: new Uint8Array(datos), disableFontFace: true, useSystemFonts: false, verbosity: 0 });
  const doc = await tarea.promise;
  try {
    const salida: PaginaPosicionada[] = [];
    for (let i = Math.max(1, desde); i <= Math.min(doc.numPages, hasta); i++) {
      const pagina = await doc.getPage(i);
      const [x0, y0, x1, y1] = pagina.view;
      const contenido = await pagina.getTextContent();
      const textos: PaginaPosicionada["textos"] = [];
      for (const item of contenido.items) {
        if (!("str" in item) || !item.str.trim()) continue;
        const [, , , d, e, f] = item.transform as number[];
        textos.push({ texto: item.str, x: e, y: f, ancho: item.width, alto: item.height || Math.abs(d) });
      }
      salida.push({ caja: { x0, y0, x1, y1 }, textos });
      pagina.cleanup();
    }
    return salida;
  } finally {
    await tarea.destroy();
  }
}

/**
 * Recorte de una lectura del libro: las páginas desde…hasta, pero cada una cortada al rectángulo
 * donde está el texto de la lectura (de `inicio` a `fin`). Las páginas sin texto (escaneadas) van
 * completas. Si no se pudo leer el texto, devuelve el recorte por páginas.
 */
export async function recortarContenido(datos: Uint8Array, desde: number, hasta: number, inicio = "", fin = ""): Promise<{ pdf: Uint8Array; recortado: boolean }> {
  let cajas: ReturnType<typeof cajasRecorte> = [];
  try {
    cajas = cajasRecorte(await posicionesDePdf(datos, desde, hasta), inicio, fin);
  } catch (e) {
    console.error("No se pudo ubicar el texto de la lectura", e);
  }
  const doc = await PDFDocument.load(await recortarPdf(datos, desde, hasta), { ignoreEncryption: true });
  let recortado = false;
  doc.getPages().forEach((p, i) => {
    const c = cajas[i];
    if (!c) return;
    // Ambas cajas: algunos visores solo respetan la de medios.
    p.setMediaBox(c.x, c.y, c.ancho, c.alto);
    p.setCropBox(c.x, c.y, c.ancho, c.alto);
    recortado = true;
  });
  return { pdf: await doc.save(), recortado };
}
