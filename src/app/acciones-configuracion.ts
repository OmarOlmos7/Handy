"use server";

import { colorDe } from "@/lib/colores";
import { CLASES_TIPO, COLOR_TIPO_PREDETERMINADO, type ClaseTipo } from "@/lib/iconos-tipo";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { modificar } from "@/lib/almacen";
import { USOS_MODELO, precisionDeClave, validarRangos } from "@/lib/configuracion";
import { hashContrasena, verificarContrasena } from "@/lib/cuentas";
import { requerirProfesor } from "@/lib/sesion";
import type { PrecisionIA, UsoModelo } from "@/lib/tipos";

const RUTA = "/profesor/configuracion";

/** Vuelve a la sección con el aviso; el texto es una clave de configuracion.avisos del diccionario. */
function volver(seccion: string, clave: "ok" | "error", texto: string): never {
  redirect(`${RUTA}?${clave}=${encodeURIComponent(texto)}&s=${seccion}#${seccion}`);
}

/** Cambia el nombre y, si se escribió, la contraseña (pide la actual). */
export async function guardarCuenta(form: FormData) {
  const yo = await requerirProfesor();
  const nombre = String(form.get("nombre") ?? "").trim().slice(0, 80);
  const actual = String(form.get("actual") ?? "");
  const nueva = String(form.get("nueva") ?? "");
  const confirmar = String(form.get("confirmar") ?? "");
  if (!nombre) volver("cuenta", "error", "escribeNombre");
  if (nueva || confirmar) {
    if (nueva.length < 8) volver("cuenta", "error", "contrasenaCorta");
    if (nueva !== confirmar) volver("cuenta", "error", "noCoinciden");
  }
  const hashNueva = nueva ? hashContrasena(nueva) : undefined;
  const resultado = modificar((db) => {
    const p = db.profesores.find((x) => x.id === yo.id);
    if (!p) return "cuentaNoExiste";
    if (hashNueva) {
      if (!verificarContrasena(actual, p.contrasena)) return "actualIncorrecta";
      p.contrasena = hashNueva;
    }
    p.nombre = nombre;
    return undefined;
  });
  if (resultado) volver("cuenta", "error", resultado);
  revalidatePath("/profesor", "layout");
  volver("cuenta", "ok", hashNueva ? "nombreYContrasena" : "nombreGuardado");
}

/** Límites de los niveles Bajo, Medio, Alto y Superior para los reportes. */
export async function guardarRangos(form: FormData) {
  const yo = await requerirProfesor();
  const rangos = validarRangos({
    medio: Number(form.get("medio")),
    alto: Number(form.get("alto")),
    superior: Number(form.get("superior")),
  });
  if (typeof rangos === "string") volver("rangos", "error", rangos);
  modificar((db) => {
    const p = db.profesores.find((x) => x.id === yo.id);
    if (p) p.config = { ...p.config, rangos };
  });
  revalidatePath("/profesor", "layout");
  volver("rangos", "ok", "rangosGuardados");
}

/**
 * Modelo y esfuerzo de la IA para cada uso: diseño de actividades, evaluación manuscrita y
 * evaluación en plataforma. Se aplican a todas las actividades que no tengan un nivel propio.
 */
export async function guardarPrecision(form: FormData) {
  const yo = await requerirProfesor();
  const modelos: Partial<Record<UsoModelo, PrecisionIA>> = {};
  for (const uso of USOS_MODELO) {
    const p = precisionDeClave(form.get(`${uso}_punto`));
    if (!p) volver("precision", "error", "eligePrecision");
    modelos[uso] = p;
  }
  modificar((db) => {
    const p = db.profesores.find((x) => x.id === yo.id);
    // Selección adaptativa del modelo de evaluación: encendida salvo que se apague aquí.
    if (p) p.config = { ...p.config, modelos, evaluacionAdaptativa: form.get("adaptativo") === "0" ? false : undefined };
  });
  revalidatePath("/profesor", "layout");
  volver("precision", "ok", "modelosGuardados");
}

/** Color de una clase de tipo de actividad (Configuración → Colores por tipo). Sin color = el predeterminado. */
export async function guardarColorTipo(clase: string, color: string | null): Promise<boolean> {
  const yo = await requerirProfesor();
  if (!(CLASES_TIPO as string[]).includes(clase)) return false;
  if (color && !colorDe(color)) return false;
  modificar((db) => {
    const p = db.profesores.find((x) => x.id === yo.id);
    if (!p) return;
    const coloresTipo = { ...(p.config?.coloresTipo ?? {}) };
    if (color && color !== COLOR_TIPO_PREDETERMINADO[clase as ClaseTipo]) coloresTipo[clase] = color;
    else delete coloresTipo[clase];
    p.config = { ...p.config, coloresTipo };
  });
  revalidatePath("/profesor", "layout");
  return true;
}

/** Regresa los colores por tipo a los predeterminados. */
export async function restablecerColoresTipo(): Promise<void> {
  const yo = await requerirProfesor();
  modificar((db) => {
    const p = db.profesores.find((x) => x.id === yo.id);
    if (p?.config) delete p.config.coloresTipo;
  });
  revalidatePath("/profesor", "layout");
}
