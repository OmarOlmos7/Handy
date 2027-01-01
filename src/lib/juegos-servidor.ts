// Guardado de "Juega con Pascal". Cada juego vive en su carpeta (DATA_DIR/juegos/<código>/) con la
// definición, los jugadores y las respuestas, para que un salón entero contestando no reescriba la
// base principal a cada toque. Lecturas y escrituras síncronas: dos respuestas no se pisan.
import "server-only";
import fs from "node:fs";
import path from "node:path";
import { CARPETA_DATOS } from "./almacen";
import { archivosDeJuego, NOMBRE_ARCHIVO_JUEGO, nuevoCodigoJuego, type Juego, type Jugador, type PreguntaJuego, type RespuestaJuego } from "./juegos";

const CARPETA = path.join(CARPETA_DATOS, "juegos");
const CODIGO = /^\d{6}$/;

const carpetaDe = (id: string) => {
  if (!CODIGO.test(id)) throw new Error("Código de juego no válido");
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

export function leerJuego(id: string): Juego | undefined {
  if (!CODIGO.test(id)) return undefined;
  return leerJson<Juego | undefined>(path.join(carpetaDe(id), "juego.json"), undefined);
}

export function guardarJuego(j: Juego) {
  escribirJson(path.join(carpetaDe(j.id), "juego.json"), j);
}

export function juegoDelProfesor(id: string, profesorId: string): Juego | undefined {
  const j = leerJuego(id);
  return j && j.profesorId === profesorId ? j : undefined;
}

/** Lee, cambia y guarda el juego del profesor en un solo paso. */
export function modificarJuego<T>(id: string, profesorId: string, cambio: (j: Juego) => T): T | undefined {
  const j = juegoDelProfesor(id, profesorId);
  if (!j) return undefined;
  const r = cambio(j);
  guardarJuego(j);
  return r;
}

export function juegosDe(profesorId: string): Juego[] {
  if (!fs.existsSync(CARPETA)) return [];
  return fs
    .readdirSync(CARPETA)
    .filter((n) => CODIGO.test(n))
    .map((n) => leerJuego(n))
    .filter((j): j is Juego => Boolean(j && j.profesorId === profesorId))
    .sort((a, b) => b.actualizado.localeCompare(a.actualizado));
}

export function crearJuego(profesorId: string, titulo: string, preguntas: PreguntaJuego[], base?: Pick<Juego, "reparto" | "racha">): Juego {
  const enUso = new Set(fs.existsSync(CARPETA) ? fs.readdirSync(CARPETA) : []);
  const ahora = new Date().toISOString();
  const j: Juego = { id: nuevoCodigoJuego(enUso), profesorId, titulo, creado: ahora, actualizado: ahora, preguntas, reparto: base?.reparto ?? "campana", racha: base?.racha ?? true };
  guardarJuego(j);
  return j;
}

export function borrarJuego(id: string) {
  fs.rmSync(carpetaDe(id), { recursive: true, force: true });
}

const archivoJugadores = (id: string) => path.join(carpetaDe(id), "jugadores.json");
const archivoRespuestas = (id: string) => path.join(carpetaDe(id), "respuestas.json");

export const leerJugadores = (id: string) => leerJson<Jugador[]>(archivoJugadores(id), []);
export const leerRespuestasJuego = (id: string) => leerJson<RespuestaJuego[]>(archivoRespuestas(id), []);

export function modificarJugadores(id: string, cambio: (lista: Jugador[]) => Jugador[]) {
  escribirJson(archivoJugadores(id), cambio(leerJugadores(id)));
}

export function modificarRespuestasJuego(id: string, cambio: (lista: RespuestaJuego[]) => RespuestaJuego[]) {
  escribirJson(archivoRespuestas(id), cambio(leerRespuestasJuego(id)));
}

/** Nueva partida: borra jugadores y respuestas (las preguntas se quedan). */
export function reiniciarPartida(id: string) {
  fs.rmSync(archivoJugadores(id), { force: true });
  fs.rmSync(archivoRespuestas(id), { force: true });
}

/** Ruta de un archivo del juego (imagen o video; solo nombres que genera el servidor). */
export function rutaArchivoJuego(id: string, nombre: string): string | undefined {
  if (!NOMBRE_ARCHIVO_JUEGO.test(nombre)) return undefined;
  return path.join(carpetaDe(id), "archivos", nombre);
}

/**
 * Borra los archivos que ya no usa ninguna pregunta. Respeta los recién subidos (el editor los sube
 * antes de guardar la pregunta que los usa).
 */
export function limpiarArchivosJuego(j: Juego, ahora = Date.now()) {
  const carpeta = path.join(carpetaDe(j.id), "archivos");
  if (!fs.existsSync(carpeta)) return;
  const usados = new Set(archivosDeJuego(j.preguntas));
  for (const n of fs.readdirSync(carpeta)) {
    const archivo = path.join(carpeta, n);
    if (usados.has(n) || ahora - fs.statSync(archivo).mtimeMs < 60 * 60_000) continue;
    fs.rmSync(archivo, { force: true });
  }
}

/** Copia los archivos de un juego a otro (al duplicarlo). */
export function copiarArchivosJuego(de: string, a: string) {
  const origen = path.join(carpetaDe(de), "archivos");
  if (fs.existsSync(origen)) fs.cpSync(origen, path.join(carpetaDe(a), "archivos"), { recursive: true });
}
