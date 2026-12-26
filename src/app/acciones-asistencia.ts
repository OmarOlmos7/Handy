"use server";

import { revalidatePath } from "next/cache";
import { modificar } from "@/lib/almacen";
import { ahoraEnMexico } from "@/lib/asesorias";
import {
  ESTADOS_ASISTENCIA,
  ErrorAsistencia,
  cambiarMarca,
  conservarMarcasQr,
  leerIdSesion,
  leerMarcas,
  leerTolerancia,
  registrarPorQr,
  registroDe,
} from "@/lib/asistencia";
import { leerQrAsistencia, ligaQrAsistencia } from "@/lib/firma-asistencia";
import { textos } from "@/lib/i18n/servidor";
import { qrDataUrl, urlBase } from "@/lib/qr";
import { alumnoActual, datosProfesor, matriculaEnCurso, requerirProfesor } from "@/lib/sesion";
import type { BaseDeDatos, EstadoAsistencia, Grupo, MetodoAsistencia, RegistroAsistencia } from "@/lib/tipos";

type Resultado = { ok: true } | { error: string };

async function errorDe(e: unknown): Promise<{ error: string }> {
  const { t } = await textos();
  if (e instanceof ErrorAsistencia) return { error: t.asistencia.errores[e.clave] };
  console.error("Asistencia", e);
  return { error: t.asistencia.errores.noSeGuardo };
}

function revalidar(grupoId: string) {
  revalidatePath(`/profesor/grupos/${grupoId}`, "layout");
}

/** Corre el cambio sobre un curso del profesor con sesión. */
async function enCurso<T>(grupoId: string, cambio: (db: BaseDeDatos, grupo: Grupo) => T): Promise<T> {
  const profesor = await requerirProfesor();
  return modificar((db) => {
    const g = db.grupos.find((x) => x.id === grupoId && x.profesorId === profesor.id);
    if (!g) throw new ErrorAsistencia("noEncontrado");
    return cambio(db, g);
  });
}

// "foto" solo existe en listas viejas: el reconocimiento facial se eliminó.
const METODOS: MetodoAsistencia[] = ["manual", "qr"];

/**
 * Guarda la lista de una sesión (a mano o tras revisar lo que registraron los alumnos con el QR). `conocidosQr`: alumnos del QR que ya veía la pantalla del
 * profesor; los que escanearon después y aún no le aparecían se conservan.
 */
export async function guardarAsistencia(
  grupoId: string,
  sesion: string,
  datos: { marcas: unknown; fin: unknown; metodo: unknown; conocidosQr?: unknown },
): Promise<Resultado> {
  try {
    const s = leerIdSesion(sesion);
    const fin = Number(datos.fin);
    if (!s || !Number.isInteger(fin) || fin <= s.inicio || fin > 24 * 60) throw new ErrorAsistencia("sesion");
    await enCurso(grupoId, (db, g) => {
      const lista = (db.asistencias ??= []);
      const ya = registroDe(lista, g.id, s.fecha, s.inicio);
      const conocidos = Array.isArray(datos.conocidosQr) ? datos.conocidosQr.filter((x): x is string => typeof x === "string") : [];
      const marcas = conservarMarcasQr(leerMarcas(g, datos.marcas), ya, conocidos);
      const registro = {
        grupoId: g.id,
        fecha: s.fecha,
        inicio: s.inicio,
        fin,
        marcas,
        metodo: METODOS.includes(datos.metodo as MetodoAsistencia) ? (datos.metodo as MetodoAsistencia) : ("manual" as const),
        actualizadoEn: new Date().toISOString(),
      };
      if (ya) Object.assign(ya, registro);
      else lista.push(registro);
    });
    revalidar(grupoId);
    return { ok: true };
  } catch (e) {
    return errorDe(e);
  }
}

/**
 * Lista de la sesión para cambiarla desde la tabla del curso: la que ya existe o una nueva (a mano).
 * Solo sesiones de hoy o anteriores: las futuras quedan vacías.
 */
function listaParaTabla(db: BaseDeDatos, g: Grupo, sesion: string, finPedido: unknown): RegistroAsistencia {
  const s = leerIdSesion(sesion);
  if (!s || s.fecha > ahoraEnMexico().fecha) throw new ErrorAsistencia("sesion");
  const lista = (db.asistencias ??= []);
  const ya = registroDe(lista, g.id, s.fecha, s.inicio);
  if (ya) return ya;
  const fin = Number(finPedido);
  if (!Number.isInteger(fin) || fin <= s.inicio || fin > 24 * 60) throw new ErrorAsistencia("sesion");
  const nuevo: RegistroAsistencia = { grupoId: g.id, fecha: s.fecha, inicio: s.inicio, fin, marcas: [], metodo: "manual", actualizadoEn: new Date().toISOString() };
  lista.push(nuevo);
  return nuevo;
}

/**
 * Marca (o quita la marca de) un alumno en una sesión desde la tabla del curso, sin abrir la lista.
 * Si la lista se queda sin marcas ni registros del QR, se borra y la sesión vuelve a quedar pendiente.
 */
export async function marcarEnTabla(
  grupoId: string,
  sesion: string,
  datos: { matricula: unknown; estado: unknown; fin: unknown },
): Promise<Resultado> {
  try {
    const estado = datos.estado === null || datos.estado === undefined ? undefined : (datos.estado as EstadoAsistencia);
    if (estado && !ESTADOS_ASISTENCIA.includes(estado)) throw new ErrorAsistencia("marcas");
    await enCurso(grupoId, (db, g) => {
      const matricula = typeof datos.matricula === "string" ? datos.matricula : "";
      if (!g.alumnos.some((a) => a.matricula === matricula)) throw new ErrorAsistencia("marcas");
      const reg = listaParaTabla(db, g, sesion, datos.fin);
      reg.marcas = cambiarMarca(reg.marcas, matricula, estado);
      reg.actualizadoEn = new Date().toISOString();
      if (!reg.marcas.length && !reg.qr?.length) db.asistencias = (db.asistencias ?? []).filter((r) => r !== reg);
    });
    revalidar(grupoId);
    return { ok: true };
  } catch (e) {
    return errorDe(e);
  }
}

/** Pone asistencia a todos los alumnos que aún no tienen marca en la sesión (desde la tabla del curso). */
export async function asistenciaATodosEnTabla(grupoId: string, sesion: string, datos: { fin: unknown }): Promise<Resultado> {
  try {
    await enCurso(grupoId, (db, g) => {
      const reg = listaParaTabla(db, g, sesion, datos.fin);
      const con = new Set(reg.marcas.map((m) => m.matricula));
      reg.marcas = [...reg.marcas, ...g.alumnos.filter((a) => !con.has(a.matricula)).map((a) => ({ matricula: a.matricula, estado: "asistencia" as const }))];
      reg.actualizadoEn = new Date().toISOString();
    });
    revalidar(grupoId);
    return { ok: true };
  } catch (e) {
    return errorDe(e);
  }
}

/** Borra la lista de una sesión (vuelve a quedar pendiente). */
export async function borrarAsistencia(grupoId: string, sesion: string): Promise<Resultado> {
  try {
    const s = leerIdSesion(sesion);
    if (!s) throw new ErrorAsistencia("sesion");
    await enCurso(grupoId, (db, g) => {
      db.asistencias = (db.asistencias ?? []).filter((r) => !(r.grupoId === g.id && r.fecha === s.fecha && r.inicio === s.inicio));
    });
    revalidar(grupoId);
    return { ok: true };
  } catch (e) {
    return errorDe(e);
  }
}

// ---------- Asistencia con QR ----------

export interface AlumnoQr {
  matricula: string;
  estado: EstadoAsistencia;
  hora: string;
}

/**
 * QR que el profesor muestra en la pantalla para la sesión de hoy (cambia cada medio minuto) y los
 * alumnos que ya se registraron con él. Solo para la sesión del día.
 */
export async function qrAsistencia(
  grupoId: string,
  sesion: string,
  datos: { fin: unknown; tolerancia: unknown },
): Promise<{ ok: true; liga: string; imagen: string; registrados: AlumnoQr[] } | { error: string }> {
  try {
    const s = leerIdSesion(sesion);
    const fin = Number(datos.fin);
    if (!s || !Number.isInteger(fin) || fin <= s.inicio || fin > 24 * 60) throw new ErrorAsistencia("sesion");
    const { db } = await datosProfesor();
    const g = db.grupos.find((x) => x.id === grupoId);
    if (!g) throw new ErrorAsistencia("noEncontrado");
    const { t } = await textos();
    if (s.fecha !== ahoraEnMexico().fecha) return { error: t.asistencia.qr.soloHoy };
    const liga = `${await urlBase()}${ligaQrAsistencia({ grupoId: g.id, sesion, fin, tolerancia: leerTolerancia(datos.tolerancia) })}`;
    const registro = registroDe(db.asistencias ?? [], g.id, s.fecha, s.inicio);
    const del = new Set(g.alumnos.map((a) => a.matricula));
    const registrados = (registro?.qr ?? [])
      .filter((q) => del.has(q.matricula))
      .map((q) => ({ matricula: q.matricula, hora: q.hora, estado: registro!.marcas.find((m) => m.matricula === q.matricula)?.estado ?? ("asistencia" as const) }));
    return { ok: true, liga, imagen: await qrDataUrl(liga), registrados };
  } catch (e) {
    return errorDe(e);
  }
}

export type ResultadoQrAlumno =
  | { ok: true; estado: EstadoAsistencia; ya: boolean }
  | { error: "vencido" | "invalido" | "sesion" | "otroDia" | "noInscrito" | "noSeGuardo" };

/** El alumno con sesión registra su asistencia con el QR que escaneó en el salón. */
export async function registrarAsistenciaQr(grupoId: string, sesion: string, q: { f?: unknown; r?: unknown; e?: unknown; s?: unknown }): Promise<ResultadoQrAlumno> {
  const lectura = leerQrAsistencia(grupoId, sesion, q);
  if (!lectura.ok) return { error: lectura.motivo };
  const s = leerIdSesion(sesion);
  if (!s) return { error: "sesion" };
  const ahora = ahoraEnMexico();
  if (s.fecha !== ahora.fecha) return { error: "otroDia" };
  const alumno = await alumnoActual();
  const matricula = matriculaEnCurso(alumno, grupoId);
  if (!matricula) return { error: "noInscrito" };
  try {
    const r = await modificar((db) => {
      const g = db.grupos.find((x) => x.id === grupoId);
      if (!g) throw new ErrorAsistencia("noEncontrado");
      return registrarPorQr((db.asistencias ??= []), {
        grupo: g,
        fecha: s.fecha,
        inicio: s.inicio,
        fin: lectura.datos.fin,
        matricula,
        minutos: ahora.minutos,
        tolerancia: lectura.datos.tolerancia,
      });
    });
    revalidar(grupoId);
    return { ok: true, ...r };
  } catch (e) {
    if (e instanceof ErrorAsistencia) return { error: "noInscrito" };
    console.error("Asistencia QR", e);
    return { error: "noSeGuardo" };
  }
}
