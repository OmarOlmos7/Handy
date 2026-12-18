// Comprobación de salud del servidor: la usan el HEALTHCHECK de Docker (reinicio automático),
// el despliegue (no se retira la versión anterior hasta que la nueva responde bien) y el
// monitoreo externo por HTTPS. No toca la IA ni datos de alumnos: solo revisa que el proceso
// responde, que la carpeta de datos se puede leer y escribir, que db.json se puede leer y que
// queda espacio en disco. La respuesta no trae nombres, rutas ni contenido de la base.
import fs from "node:fs";
import path from "node:path";

/** Por debajo de esto el disco se considera lleno: ya no se podrían guardar fotos ni calificaciones. */
export const ESPACIO_MINIMO_MB = 100;

export type Comprobacion = { nombre: "datos" | "base" | "disco"; ok: boolean; detalle: string };

export type Salud = {
  estado: "ok" | "falla";
  comprobaciones: Comprobacion[];
  /**
   * Cosas que hay que atender pero que no se arreglan reiniciando la app (por ejemplo, respaldos
   * atrasados). No cambian el estado ni el código HTTP; el monitoreo externo sí las reporta.
   */
  avisos: string[];
  /** Segundos desde que arrancó el proceso. */
  activo: number;
  milisegundos: number;
};

export function carpetaDatos() {
  return path.resolve(/*turbopackIgnore: true*/ process.env.DATA_DIR ?? path.join(/*turbopackIgnore: true*/ process.cwd(), "data"));
}

function revisarDatos(carpeta: string): Comprobacion {
  try {
    fs.mkdirSync(carpeta, { recursive: true });
    const prueba = path.join(carpeta, `.salud-${process.pid}.tmp`);
    fs.writeFileSync(prueba, "ok");
    fs.rmSync(prueba, { force: true });
    return { nombre: "datos", ok: true, detalle: "lectura y escritura" };
  } catch (e) {
    return { nombre: "datos", ok: false, detalle: `no se puede escribir (${codigo(e)})` };
  }
}

function revisarBase(carpeta: string): Comprobacion {
  const archivo = path.join(carpeta, "db.json");
  // Sin base todavía: la app la crea en la primera petición. No es una falla.
  if (!fs.existsSync(archivo)) return { nombre: "base", ok: true, detalle: "aún no existe" };
  try {
    const db = JSON.parse(fs.readFileSync(archivo, "utf8"));
    if (!db || typeof db !== "object" || Array.isArray(db)) return { nombre: "base", ok: false, detalle: "formato inesperado" };
    return { nombre: "base", ok: true, detalle: "se lee bien" };
  } catch (e) {
    return { nombre: "base", ok: false, detalle: e instanceof SyntaxError ? "JSON dañado" : `no se puede leer (${codigo(e)})` };
  }
}

function revisarDisco(carpeta: string, minimoMb: number): Comprobacion {
  try {
    const s = fs.statfsSync(carpeta);
    const libresMb = Math.floor((s.bavail * s.bsize) / (1024 * 1024));
    return { nombre: "disco", ok: libresMb >= minimoMb, detalle: `${libresMb} MB libres` };
  } catch (e) {
    return { nombre: "disco", ok: false, detalle: `no se pudo medir (${codigo(e)})` };
  }
}

/** Lo escriben despliegue/respaldo.sh y despliegue/probar-restauracion.sh desde el VPS. */
export const ARCHIVO_ESTADO_RESPALDOS = ".estado-respaldos.json";
const HORAS_MAX_SIN_RESPALDO = 36;
const DIAS_MAX_SIN_PRUEBA = 9;

type EstadoRespaldos = { ultimoRespaldo?: string; ultimaPrueba?: string; pruebaOk?: boolean };

/** Respaldos al día y última prueba de restauración correcta. Solo en producción. */
export function avisosRespaldos(carpeta: string, ahora = Date.now()): string[] {
  let estado: EstadoRespaldos;
  try {
    estado = JSON.parse(fs.readFileSync(path.join(carpeta, ARCHIVO_ESTADO_RESPALDOS), "utf8"));
  } catch {
    return ["No hay registro de respaldos automáticos (instala despliegue/vigilancia/instalar.sh)."];
  }
  const avisos: string[] = [];
  const horas = (fecha?: string) => (fecha && !Number.isNaN(Date.parse(fecha)) ? (ahora - Date.parse(fecha)) / 3_600_000 : Infinity);
  const hRespaldo = horas(estado.ultimoRespaldo);
  if (hRespaldo > HORAS_MAX_SIN_RESPALDO) {
    avisos.push(Number.isFinite(hRespaldo) ? `El último respaldo es de hace ${Math.floor(hRespaldo)} horas.` : "No se ha registrado ningún respaldo.");
  }
  if (estado.pruebaOk === false) avisos.push("La última prueba de restauración del respaldo falló.");
  else if (horas(estado.ultimaPrueba) > DIAS_MAX_SIN_PRUEBA * 24) avisos.push(`No se ha probado restaurar un respaldo en más de ${DIAS_MAX_SIN_PRUEBA} días.`);
  return avisos;
}

function codigo(e: unknown) {
  return (e as NodeJS.ErrnoException)?.code ?? "error";
}

export function comprobarSalud(carpeta = carpetaDatos(), minimoMb = ESPACIO_MINIMO_MB): Salud {
  const inicio = performance.now();
  const comprobaciones = [revisarDatos(carpeta), revisarBase(carpeta), revisarDisco(carpeta, minimoMb)];
  return {
    estado: comprobaciones.every((c) => c.ok) ? "ok" : "falla",
    comprobaciones,
    avisos: process.env.NODE_ENV === "production" ? avisosRespaldos(carpeta) : [],
    activo: Math.round(process.uptime()),
    milisegundos: Math.round(performance.now() - inicio),
  };
}
