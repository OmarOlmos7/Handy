// Guardado de las consultas en vivo. Cada consulta vive en su propia carpeta
// (DATA_DIR/consultas/<código>/) con la definición, las respuestas y las imágenes, para que las
// respuestas de todo un salón no reescriban la base principal a cada toque.
// Lecturas y escrituras son síncronas: dos respuestas al mismo tiempo no se pisan.
import "server-only";
import fs from "node:fs";
import path from "node:path";
import { CARPETA_DATOS } from "./almacen";
import { nuevoCodigo, type Consulta, type RespuestaConsulta } from "./consultas";

const CARPETA = path.join(CARPETA_DATOS, "consultas");
const CODIGO = /^\d{6}$/;

const carpetaDe = (id: string) => {
  if (!CODIGO.test(id)) throw new Error("Código de consulta no válido");
  return path.join(CARPETA, id);
};

function leerJson<T>(archivo: string, omision: T): T {
  try {
    return JSON.parse(fs.readFileSync(archivo, "utf8")) as T;
  } catch {
    return omision;
  }
}

function escribirJson(archivo: string, datos: unknown) {
  fs.mkdirSync(path.dirname(archivo), { recursive: true });
  const temporal = `${archivo}.${process.pid}.tmp`;
  fs.writeFileSync(temporal, JSON.stringify(datos));
  fs.renameSync(temporal, archivo);
}

export function leerConsulta(id: string): Consulta | undefined {
  if (!CODIGO.test(id)) return undefined;
  return leerJson<Consulta | undefined>(path.join(carpetaDe(id), "consulta.json"), undefined);
}

export function guardarConsulta(c: Consulta) {
  escribirJson(path.join(carpetaDe(c.id), "consulta.json"), c);
}

/** Consulta del profesor (o undefined si no existe o es de otro). */
export function consultaDelProfesor(id: string, profesorId: string): Consulta | undefined {
  const c = leerConsulta(id);
  return c && c.profesorId === profesorId ? c : undefined;
}

/** Lee, cambia y guarda la consulta del profesor en un solo paso. */
export function modificarConsulta<T>(id: string, profesorId: string, cambio: (c: Consulta) => T): T | undefined {
  const c = consultaDelProfesor(id, profesorId);
  if (!c) return undefined;
  const r = cambio(c);
  guardarConsulta(c);
  return r;
}

export function consultasDe(profesorId: string): Consulta[] {
  if (!fs.existsSync(CARPETA)) return [];
  return fs
    .readdirSync(CARPETA)
    .filter((n) => CODIGO.test(n))
    .map((n) => leerConsulta(n))
    .filter((c): c is Consulta => Boolean(c && c.profesorId === profesorId))
    .sort((a, b) => b.actualizada.localeCompare(a.actualizada));
}

export function crearConsulta(profesorId: string, titulo: string, primera: Consulta["diapositivas"]): Consulta {
  const enUso = new Set(fs.existsSync(CARPETA) ? fs.readdirSync(CARPETA) : []);
  const ahora = new Date().toISOString();
  const c: Consulta = { id: nuevoCodigo(enUso), profesorId, titulo, creada: ahora, actualizada: ahora, diapositivas: primera };
  guardarConsulta(c);
  return c;
}

export function borrarConsulta(id: string) {
  fs.rmSync(carpetaDe(id), { recursive: true, force: true });
}

const archivoRespuestas = (id: string) => path.join(carpetaDe(id), "respuestas.json");

export function leerRespuestas(id: string): RespuestaConsulta[] {
  return leerJson<RespuestaConsulta[]>(archivoRespuestas(id), []);
}

export function modificarRespuestas(id: string, cambio: (lista: RespuestaConsulta[]) => RespuestaConsulta[]) {
  escribirJson(archivoRespuestas(id), cambio(leerRespuestas(id)));
}

/** Ruta de una imagen de la consulta (solo nombres que genera el servidor). */
export function rutaImagen(id: string, nombre: string): string | undefined {
  if (!/^[a-z0-9-]+\.webp$/i.test(nombre)) return undefined;
  return path.join(carpetaDe(id), "imagenes", nombre);
}

/**
 * Borra las imágenes que ya no usa ninguna diapositiva. Respeta las recién subidas (el editor las
 * sube antes de guardar la pregunta que las usa).
 */
export function limpiarImagenes(c: Consulta, ahora = Date.now()) {
  const carpeta = path.join(carpetaDe(c.id), "imagenes");
  if (!fs.existsSync(carpeta)) return;
  const usadas = new Set(c.diapositivas.map((d) => d.imagen).filter(Boolean));
  for (const n of fs.readdirSync(carpeta)) {
    const archivo = path.join(carpeta, n);
    if (usadas.has(n) || ahora - fs.statSync(archivo).mtimeMs < 60 * 60_000) continue;
    fs.rmSync(archivo, { force: true });
  }
}

/** Copia las imágenes de una consulta a otra (al duplicarla). */
export function copiarImagenes(de: string, a: string) {
  const origen = path.join(carpetaDe(de), "imagenes");
  if (fs.existsSync(origen)) fs.cpSync(origen, path.join(carpetaDe(a), "imagenes"), { recursive: true });
}
