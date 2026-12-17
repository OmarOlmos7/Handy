// "Cargar reactivos a plataforma", en el servidor: guarda el examen original, lo convierte en
// páginas JPG para la IA (un PDF da una por página; un Word se convierte a PDF con LibreOffice y,
// si no se puede, va como texto), guarda los audios y recorta de las páginas las lecturas e
// imágenes que se conservan como recursos.
import "server-only";
import sharp from "sharp";
import { guardarArchivo } from "./almacen";
import { claseDeArchivo, extensionParaGuardar } from "./contenido";
import { contenidoDeClase } from "./firma-archivo";
import { fotosDeArchivo } from "./imagenes";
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

/** Clases que se aceptan como examen. */
const CLASES_EXAMEN = new Set(["pdf", "imagen", "word"]);

/**
 * Guarda los archivos del examen en actividades/<id>/examen y devuelve sus páginas para la IA
 * (JPG) y para recortar (las mismas JPG, en orden).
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
          hojas = await fotosDeArchivo(await convertirAPdf(datos, "word"));
        } catch {
          const vista = await vistaDeArchivo(datos, "word");
          if (!vista) throw new ErrorImportar("invalido", f.name);
          paginas.push({ texto: vistaComoTexto(vista, 60_000), nombre: f.name });
          continue;
        }
      } else {
        hojas = await fotosDeArchivo(datos);
      }
    } catch (e) {
      if (e instanceof ErrorImportar) throw e;
      if (e instanceof RangeError) throw new ErrorImportar("paginas", f.name);
      throw new ErrorImportar("invalido", f.name);
    }
    for (const h of hojas) {
      if (jpgs.length >= MAX_PAGINAS_IMPORTAR) throw new ErrorImportar("paginas", f.name);
      jpgs.push(h);
      paginas.push({ base64: h.toString("base64"), mediaType: "image/jpeg" });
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
    const recorte = await sharp(pagina).extract({ left, top, width, height }).jpeg({ quality: 88 }).toBuffer();
    return guardarArchivo(ruta, recorte);
  } catch (e) {
    console.error("No se pudo recortar la región del examen", e);
    return undefined;
  }
}
