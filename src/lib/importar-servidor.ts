// "Cargar reactivos a plataforma", en el servidor: guarda el examen original, lo convierte en
// páginas JPG para la IA (un PDF da una por página; un Word se convierte a PDF con LibreOffice y,
// si no se puede, va como texto), guarda los audios y recorta de las páginas las lecturas e
// imágenes que se conservan como recursos.
import "server-only";
import { execFile } from "node:child_process";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { promisify } from "node:util";
import sharp from "sharp";
import { guardarArchivo } from "./almacen";
import { claseDeArchivo, extensionParaGuardar } from "./contenido";
import { contenidoDeClase, esPdf } from "./firma-archivo";
import { ErrorPaginasPdf, MAX_PAGINAS_ENTREGA, normalizarFoto } from "./imagenes";
import { PDFDocument } from "pdf-lib";
import { MAX_PAGINAS_IMPORTAR, type CajaRecorte } from "./importar-reactivos";
import type { PaginaExamen } from "./ia-importar";
import { convertirAPdf } from "./office-pdf";
import { vistaComoTexto, vistaDeArchivo } from "./vista-archivo";

export class ErrorImportar extends Error {
  constructor(
    readonly clave: "tipo" | "invalido" | "paginas" | "vacio",
    readonly nombre = "",
  ) {
    super(clave);
  }
}

/** Lado mayor de las páginas de las que se recortan lecturas e imágenes (más nítidas que las de la IA). */
const LADO_RECORTE = 2600;

/**
 * Páginas de un PDF o una foto en alta resolución (para recortar). Un PDF se dibuja a 220 dpi con
 * pdftoppm (poppler-utils, en la imagen de Docker); una foto solo se endereza y se acota.
 */
async function paginasAltas(datos: Buffer): Promise<Buffer[]> {
  if (!esPdf(datos)) {
    return [await sharp(datos, { limitInputPixels: 80_000_000 }).rotate().resize({ width: LADO_RECORTE, height: LADO_RECORTE, fit: "inside", withoutEnlargement: true }).jpeg({ quality: 90 }).toBuffer()];
  }
  const total = (await PDFDocument.load(datos, { ignoreEncryption: true })).getPageCount();
  if (total > MAX_PAGINAS_ENTREGA) throw new ErrorPaginasPdf(total);
  const carpeta = await fs.mkdtemp(path.join(os.tmpdir(), "examen-pdf-"));
  try {
    const entrada = path.join(carpeta, "examen.pdf");
    await fs.writeFile(entrada, datos);
    await promisify(execFile)("pdftoppm", ["-r", "220", "-jpeg", "-jpegopt", "quality=90", entrada, path.join(carpeta, "p")], { timeout: 180_000 });
    const archivos = (await fs.readdir(carpeta)).filter((f) => /^p-\d+\.jpg$/.test(f)).sort((a, b) => Number(a.match(/\d+/)![0]) - Number(b.match(/\d+/)![0]));
    const salida: Buffer[] = [];
    for (const f of archivos) {
      salida.push(await sharp(await fs.readFile(path.join(carpeta, f))).resize({ width: LADO_RECORTE, height: LADO_RECORTE, fit: "inside", withoutEnlargement: true }).jpeg({ quality: 90 }).toBuffer());
    }
    if (!salida.length) throw new Error("No se pudo leer el PDF");
    return salida;
  } finally {
    await fs.rm(carpeta, { recursive: true, force: true });
  }
}

/** Clases que se aceptan como examen. */
const CLASES_EXAMEN = new Set(["pdf", "imagen", "word"]);

/**
 * Guarda los archivos del examen en actividades/<id>/examen y devuelve sus páginas para la IA
 * (JPG de 1568 px) y, en el mismo orden, en alta resolución para recortar.
 */
export async function paginasDelExamen(archivos: File[], carpeta: string): Promise<{ originales: string[]; paginas: PaginaExamen[]; jpgs: Buffer[] }> {
  const originales: string[] = [];
  const paginas: PaginaExamen[] = [];
  const jpgs: Buffer[] = [];
  for (const [i, f] of archivos.entries()) {
    const clase = claseDeArchivo(f.name, f.type);
    if (!clase || !CLASES_EXAMEN.has(clase)) throw new ErrorImportar("tipo", f.name);
    const datos: Buffer = Buffer.from(await f.arrayBuffer());
    if (!contenidoDeClase(datos, clase)) throw new ErrorImportar("invalido", f.name);
    originales.push(guardarArchivo(`${carpeta}/${i + 1}.${extensionParaGuardar(f.name, clase)}`, datos));
    let hojas: Buffer[] | undefined;
    try {
      if (clase === "word") {
        // Con su formato (imágenes incluidas) si LibreOffice está; si no, solo su texto.
        try {
          hojas = await paginasAltas(await convertirAPdf(datos, "word"));
        } catch {
          const vista = await vistaDeArchivo(datos, "word");
          if (!vista) throw new ErrorImportar("invalido", f.name);
          paginas.push({ texto: vistaComoTexto(vista, 60_000), nombre: f.name });
          continue;
        }
      } else {
        hojas = await paginasAltas(datos);
      }
    } catch (e) {
      if (e instanceof ErrorImportar) throw e;
      if (e instanceof RangeError) throw new ErrorImportar("paginas", f.name);
      throw new ErrorImportar("invalido", f.name);
    }
    for (const h of hojas) {
      if (jpgs.length >= MAX_PAGINAS_IMPORTAR) throw new ErrorImportar("paginas", f.name);
      jpgs.push(h);
      paginas.push({ base64: (await normalizarFoto(h)).toString("base64"), mediaType: "image/jpeg" });
    }
  }
  if (!paginas.length) throw new ErrorImportar("vacio");
  return { originales, paginas, jpgs };
}

/** Recorta una región (en fracciones) de una página JPG y la guarda; undefined si no se pudo. */
export async function guardarRecorte(jpgs: Buffer[], caja: CajaRecorte, ruta: string): Promise<string | undefined> {
  const pagina = jpgs[caja.pagina - 1];
  if (!pagina) return undefined;
  try {
    const m = await sharp(pagina).metadata();
    const ancho = m.width ?? 0;
    const alto = m.height ?? 0;
    if (!ancho || !alto) return undefined;
    const left = Math.max(0, Math.min(ancho - 1, Math.round(caja.x * ancho)));
    const top = Math.max(0, Math.min(alto - 1, Math.round(caja.y * alto)));
    const width = Math.max(1, Math.min(ancho - left, Math.round(caja.ancho * ancho)));
    const height = Math.max(1, Math.min(alto - top, Math.round(caja.alto * alto)));
    const recorte = await sharp(pagina).extract({ left, top, width, height }).jpeg({ quality: 90 }).toBuffer();
    return guardarArchivo(ruta, recorte);
  } catch (e) {
    console.error("No se pudo recortar la región del examen", e);
    return undefined;
  }
}
