import "server-only";
import { execFile } from "node:child_process";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { promisify } from "node:util";
import { PDFDocument } from "pdf-lib";
import sharp from "sharp";
import type { ImagenParaIA } from "./ia";
import type { Actividad } from "./tipos";
import { leerArchivo } from "./almacen";
import { esImagen, esPdf } from "./firma-archivo";

/** Tamaño máximo de una foto (las de celular pesan de 2 a 12 MB). */
export const MAX_BYTES_FOTO = 30 * 1024 * 1024;
/** Máximo de pixeles que se aceptan al leer una imagen (evita "bombas" que llenan la memoria). */
const MAX_PIXELES = 80_000_000;

/** El archivo no es lo que dice ser (por ejemplo, un programa o una página web llamada "foto.jpg"). */
export class ErrorArchivoNoValido extends TypeError {
  constructor() {
    super("El archivo no es una imagen o un PDF válido");
  }
}

/**
 * Normaliza una foto subida: revisa que de verdad sea una imagen (JPG, PNG, WebP o GIF, por su
 * contenido y no por su nombre), respeta la orientación del celular, la reduce a 1568 px por
 * lado (lo que la IA aprovecha) y la guarda como JPEG nuevo, sin los datos ocultos del original
 * (ubicación GPS, modelo del teléfono, etc.).
 */
export async function normalizarFoto(datos: Buffer): Promise<Buffer> {
  if (datos.length > MAX_BYTES_FOTO || !esImagen(datos)) throw new ErrorArchivoNoValido();
  return sharp(datos, { limitInputPixels: MAX_PIXELES })
    .rotate()
    .resize({ width: 1568, height: 1568, fit: "inside", withoutEnlargement: true })
    .jpeg({ quality: 85 })
    .toBuffer();
}

export function imagenesParaIA(rutas: string[]): ImagenParaIA[] {
  return rutas.map((r) => ({
    base64: leerArchivo(r).toString("base64"),
    mediaType: r.toLowerCase().endsWith(".pdf") ? "application/pdf" : "image/jpeg",
  }));
}

/**
 * Recortes originales de los reactivos cargados de un examen (lecturas, imágenes y figuras de cada
 * reactivo) para que la IA los vea al resolver, ya que no se transcriben. Máximo 20.
 */
export async function recortesParaIA(act: Pick<Actividad, "recursosReactivos" | "reactivos">): Promise<{ etiqueta: string; imagen: ImagenParaIA }[]> {
  const rutas: { etiqueta: string; ruta: string }[] = [];
  for (const r of act.recursosReactivos ?? []) {
    if (r.tipo !== "lectura" && r.tipo !== "imagen") continue;
    if (!act.reactivos.some((x) => x.recurso === r.id)) continue;
    const todas = [r.imagen, ...(r.imagenesExtra ?? [])].filter((x): x is string => Boolean(x));
    todas.forEach((ruta, i) => rutas.push({ etiqueta: `Recurso "${r.titulo}"${todas.length > 1 ? ` (${i + 1}/${todas.length})` : ""}`, ruta }));
  }
  for (const x of act.reactivos) {
    for (const f of x.figuras ?? []) rutas.push({ etiqueta: `Reactivo ${x.numero}, figura ${f.etiqueta ?? ""}`.trim(), ruta: f.archivo });
  }
  const salida: { etiqueta: string; imagen: ImagenParaIA }[] = [];
  for (const { etiqueta, ruta } of rutas.slice(0, 20)) {
    try {
      salida.push({ etiqueta, imagen: { base64: (await normalizarFoto(leerArchivo(ruta))).toString("base64"), mediaType: "image/jpeg" } });
    } catch (e) {
      console.error("No se pudo leer el recorte", ruta, e);
    }
  }
  return salida;
}

/** Guarda archivos subidos (fotos o PDF) en una carpeta y los devuelve listos para la IA. */
export async function guardarSubidos(
  archivos: File[],
  carpeta: string,
  guardar: (ruta: string, datos: Buffer) => string,
): Promise<{ rutas: string[]; paraIA: ImagenParaIA[] }> {
  const rutas: string[] = [];
  const paraIA: ImagenParaIA[] = [];
  for (const [i, f] of archivos.entries()) {
    const datos = Buffer.from(await f.arrayBuffer());
    // Se decide por el contenido, no por el nombre: un PDF llamado "foto.jpg" sigue siendo PDF.
    if (esPdf(datos)) {
      rutas.push(guardar(`${carpeta}/${i + 1}.pdf`, datos));
      paraIA.push({ base64: datos.toString("base64"), mediaType: "application/pdf" });
    } else {
      const jpg = await normalizarFoto(datos);
      rutas.push(guardar(`${carpeta}/${i + 1}.jpg`, jpg));
      paraIA.push({ base64: jpg.toString("base64"), mediaType: "image/jpeg" });
    }
  }
  return { rutas, paraIA };
}

export async function medidas(datos: Buffer) {
  const m = await sharp(datos).metadata();
  return { ancho: m.width ?? 1000, alto: m.height ?? 1300 };
}

/** Máximo de páginas que se aceptan en una entrega. */
export const MAX_PAGINAS_ENTREGA = 20;

/** El PDF trae más páginas de las permitidas (el mensaje se traduce al mostrarlo). */
export class ErrorPaginasPdf extends RangeError {
  constructor(readonly paginas: number) {
    super(`El PDF tiene ${paginas} páginas; el máximo es ${MAX_PAGINAS_ENTREGA}`);
  }
}

/**
 * Convierte un PDF (por ejemplo, la hoja escrita a mano en una tableta) en una imagen JPG
 * por página, igual que si el alumno hubiera tomado una foto de cada hoja. Usa pdftoppm
 * (poppler-utils, instalado en la imagen de Docker).
 */
export async function pdfAImagenes(datos: Buffer): Promise<Buffer[]> {
  if (!esPdf(datos)) throw new ErrorArchivoNoValido();
  const paginas = (await PDFDocument.load(datos, { ignoreEncryption: true })).getPageCount();
  if (paginas < 1) throw new Error("El PDF no tiene páginas");
  if (paginas > MAX_PAGINAS_ENTREGA) throw new ErrorPaginasPdf(paginas);
  const carpeta = await fs.mkdtemp(path.join(os.tmpdir(), "entrega-pdf-"));
  try {
    const entrada = path.join(carpeta, "hoja.pdf");
    await fs.writeFile(entrada, datos);
    // 150 dpi en carta da ~1650 px de alto: suficiente para leer la letra; luego se ajusta a 1568 px.
    await promisify(execFile)("pdftoppm", ["-r", "150", "-jpeg", "-jpegopt", "quality=90", entrada, path.join(carpeta, "p")], {
      timeout: 120_000,
    });
    const archivos = (await fs.readdir(carpeta))
      .filter((f) => /^p-\d+\.jpg$/.test(f))
      .sort((a, b) => Number(a.match(/\d+/)![0]) - Number(b.match(/\d+/)![0]));
    if (archivos.length === 0) throw new Error("No se pudo leer el PDF");
    const jpgs: Buffer[] = [];
    for (const f of archivos) jpgs.push(await normalizarFoto(await fs.readFile(path.join(carpeta, f))));
    return jpgs;
  } finally {
    await fs.rm(carpeta, { recursive: true, force: true });
  }
}

/** Fotos JPG de un archivo subido: un PDF da una por página; una imagen, una. Decide por el contenido. */
export async function fotosDeArchivo(datos: Buffer): Promise<Buffer[]> {
  return esPdf(datos) ? pdfAImagenes(datos) : [await normalizarFoto(datos)];
}
