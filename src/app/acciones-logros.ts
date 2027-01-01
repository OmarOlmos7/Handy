"use server";

// Insignias, puntos y premios del curso: el profesor edita el catálogo, otorga insignias manuales,
// ajusta puntos y entrega premios; el alumno canjea premios y celebra sus insignias con Pascal.
import { revalidatePath } from "next/cache";
import { leer, modificar } from "@/lib/almacen";
import {
  actividadesParaIntento,
  clavesAlcanzadas,
  idNuevo,
  limpiarInsignia,
  limpiarPremio,
  limpiarPuntos,
  logrosDe,
  logrosParaModificar,
  logrosRecomendados,
  marcadorAlumno,
  motivoNoCanje,
} from "@/lib/logros";
import { alumnoActual, matriculaEnCurso, requerirProfesor } from "@/lib/sesion";
import type { BaseDeDatos, EventoPuntos, Grupo, InsigniaCurso, LogrosCurso, PremioCurso } from "@/lib/tipos";

type Resultado = { ok: true } | { error: string };

class ErrorLogros extends Error {}

function revalidar(grupoId: string) {
  revalidatePath(`/profesor/grupos/${grupoId}`, "layout");
  revalidatePath(`/alumno/cursos/${grupoId}`, "layout");
  revalidatePath("/profesor");
}

function error(e: unknown): { error: string } {
  if (e instanceof ErrorLogros) return { error: e.message };
  console.error("Insignias", e);
  return { error: "No se pudo guardar. Intenta de nuevo." };
}

/** Corre el cambio sobre la configuración de insignias de un curso del profesor con sesión. */
async function enCurso<T>(grupoId: string, cambio: (l: LogrosCurso, grupo: Grupo, db: BaseDeDatos) => T): Promise<T> {
  const profesor = await requerirProfesor();
  return modificar((db) => {
    const g = db.grupos.find((x) => x.id === grupoId && x.profesorId === profesor.id);
    if (!g) throw new ErrorLogros("No encontramos el curso.");
    return cambio(logrosParaModificar(db, grupoId), g, db);
  });
}

const id = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

/** Prende o apaga insignias y puntos en el curso (lo que ya se ganó se conserva). */
export async function activarLogros(grupoId: string, activo: boolean): Promise<Resultado> {
  try {
    await enCurso(grupoId, (l) => {
      l.activo = !!activo;
    });
    revalidar(grupoId);
    return { ok: true };
  } catch (e) {
    return error(e);
  }
}

/** Guarda el catálogo completo (insignias, premios y puntos por acción) que editó el profesor. */
export async function guardarCatalogo(
  grupoId: string,
  datos: { insignias: Partial<InsigniaCurso>[]; premios: Partial<PremioCurso>[]; puntos: Partial<Record<EventoPuntos, unknown>> },
): Promise<Resultado> {
  try {
    await enCurso(grupoId, (l) => {
      const usadosI: string[] = [];
      l.insignias = (datos.insignias ?? []).slice(0, 40).map((x) => {
        const clave = x.id && !usadosI.includes(x.id) ? x.id : idNuevo(String(x.nombre ?? "insignia"), usadosI);
        usadosI.push(clave);
        return limpiarInsignia(x, clave);
      });
      const usadosP: string[] = [];
      l.premios = (datos.premios ?? []).slice(0, 30).map((x) => {
        const clave = x.id && !usadosP.includes(x.id) ? x.id : idNuevo(String(x.nombre ?? "premio"), usadosP);
        usadosP.push(clave);
        return limpiarPremio(x, clave);
      });
      l.puntos = limpiarPuntos(datos.puntos ?? {});
    });
    revalidar(grupoId);
    return { ok: true };
  } catch (e) {
    return error(e);
  }
}

/** Vuelve a la matriz recomendada (conserva lo otorgado, los ajustes y los canjes). */
export async function restablecerCatalogo(grupoId: string): Promise<Resultado> {
  try {
    await enCurso(grupoId, (l) => {
      const r = logrosRecomendados(grupoId);
      l.insignias = r.insignias;
      l.premios = r.premios;
      l.puntos = r.puntos;
    });
    revalidar(grupoId);
    return { ok: true };
  } catch (e) {
    return error(e);
  }
}

/** Otorga una insignia manual a uno o varios alumnos del curso. */
export async function otorgarInsignia(grupoId: string, insigniaId: string, matriculas: string[], nota: string): Promise<Resultado> {
  try {
    await enCurso(grupoId, (l, g) => {
      const ins = l.insignias.find((i) => i.id === insigniaId && i.disparador === "manual");
      if (!ins) throw new ErrorLogros("Esa insignia no se otorga a mano.");
      const validas = [...new Set(matriculas)].filter((m) => g.alumnos.some((a) => a.matricula === m));
      if (!validas.length) throw new ErrorLogros("Elige al menos un alumno.");
      const fecha = new Date().toISOString();
      const texto = String(nota ?? "").trim().slice(0, 200);
      for (const matricula of validas) l.otorgadas.push({ id: id(), insigniaId, matricula, fecha, ...(texto ? { nota: texto } : {}) });
    });
    revalidar(grupoId);
    return { ok: true };
  } catch (e) {
    return error(e);
  }
}

/** Quita un otorgamiento manual (por si fue un error). */
export async function quitarOtorgamiento(grupoId: string, otorgamientoId: string): Promise<Resultado> {
  try {
    await enCurso(grupoId, (l) => {
      l.otorgadas = l.otorgadas.filter((o) => o.id !== otorgamientoId);
    });
    revalidar(grupoId);
    return { ok: true };
  } catch (e) {
    return error(e);
  }
}

/** Suma (o resta) puntos a mano a uno o varios alumnos, con su motivo. */
export async function ajustarPuntos(grupoId: string, matriculas: string[], puntos: number, motivo: string): Promise<Resultado> {
  try {
    const n = Math.round(Number(puntos));
    if (!Number.isFinite(n) || n === 0 || Math.abs(n) > 5000) throw new ErrorLogros("Escribe los puntos (entre -5000 y 5000, sin cero).");
    const porque = String(motivo ?? "").trim().slice(0, 140);
    if (!porque) throw new ErrorLogros("Escribe el motivo: el alumno lo verá en su marcador.");
    await enCurso(grupoId, (l, g) => {
      const validas = [...new Set(matriculas)].filter((m) => g.alumnos.some((a) => a.matricula === m));
      if (!validas.length) throw new ErrorLogros("Elige al menos un alumno.");
      const fecha = new Date().toISOString();
      for (const matricula of validas) l.ajustes.push({ id: id(), matricula, puntos: n, motivo: porque, fecha });
    });
    revalidar(grupoId);
    return { ok: true };
  } catch (e) {
    return error(e);
  }
}

/** El profesor entrega o rechaza un premio pedido. Rechazar devuelve los puntos al alumno. */
export async function resolverCanje(grupoId: string, canjeId: string, entregar: boolean): Promise<Resultado> {
  try {
    await enCurso(grupoId, (l, _g, db) => {
      const c = l.canjes.find((x) => x.id === canjeId);
      if (!c || c.estado !== "solicitado") throw new ErrorLogros("Ese premio ya se resolvió.");
      c.estado = entregar ? "entregado" : "rechazado";
      c.resueltoEn = new Date().toISOString();
      // "Segunda oportunidad": suma el intento en la entrega de la actividad que eligió el alumno.
      const premio = l.premios.find((p) => p.id === c.premioId);
      if (entregar && premio?.tipo === "intento_extra" && c.actividadId) {
        const e = db.entregas.find((x) => x.actividadId === c.actividadId && x.matricula === c.matricula);
        if (e) e.intentosExtra = (e.intentosExtra ?? 0) + 1;
      }
    });
    revalidar(grupoId);
    return { ok: true };
  } catch (e) {
    return error(e);
  }
}

// ---------- Alumno ----------

async function alumnoDelCurso(grupoId: string) {
  const alumno = await alumnoActual();
  const matricula = matriculaEnCurso(alumno, grupoId);
  if (!alumno || !matricula) throw new ErrorLogros("Tu sesión terminó. Vuelve a entrar.");
  return { alumno, matricula };
}

/** El alumno canjea un premio con sus puntos: queda pedido hasta que el profesor lo entrega. */
export async function canjearPremio(grupoId: string, premioId: string, datos: { actividadId?: string; nota?: string }): Promise<Resultado> {
  try {
    const { alumno, matricula } = await alumnoDelCurso(grupoId);
    modificar((db) => {
      const l = logrosDe(db, grupoId);
      if (!l.activo) throw new ErrorLogros("Las insignias no están activas en este curso.");
      const premio = l.premios.find((p) => p.id === premioId);
      if (!premio) throw new ErrorLogros("Ese premio ya no existe.");
      const m = marcadorAlumno(db, l, matricula, alumno.id);
      const motivo = motivoNoCanje(premio, m, l.canjes, matricula);
      if (motivo === "puntos") throw new ErrorLogros("Aún no te alcanzan los puntos. ¡Sigue así!");
      if (motivo === "limite") throw new ErrorLogros("Ya usaste este premio las veces permitidas.");
      if (motivo) throw new ErrorLogros("Este premio no está disponible.");
      let actividadId: string | undefined;
      if (premio.tipo === "intento_extra") {
        actividadId = String(datos.actividadId ?? "");
        if (!actividadesParaIntento(db, grupoId, matricula).some((a) => a.id === actividadId)) throw new ErrorLogros("Elige la actividad donde quieres el intento extra.");
      }
      const nota = String(datos.nota ?? "").trim().slice(0, 200);
      const guardada = logrosParaModificar(db, grupoId);
      guardada.canjes.push({ id: id(), premioId, matricula, costo: premio.costo, fecha: new Date().toISOString(), estado: "solicitado", ...(actividadId ? { actividadId } : {}), ...(nota ? { nota } : {}) });
    });
    revalidar(grupoId);
    return { ok: true };
  } catch (e) {
    return error(e);
  }
}

/** El alumno cancela un premio que aún no entrega el profesor (recupera sus puntos). */
export async function cancelarCanje(grupoId: string, canjeId: string): Promise<Resultado> {
  try {
    const { matricula } = await alumnoDelCurso(grupoId);
    modificar((db) => {
      const l = logrosParaModificar(db, grupoId);
      const c = l.canjes.find((x) => x.id === canjeId && x.matricula === matricula);
      if (!c || c.estado !== "solicitado") throw new ErrorLogros("Ese premio ya se resolvió.");
      l.canjes = l.canjes.filter((x) => x !== c);
    });
    revalidar(grupoId);
    return { ok: true };
  } catch (e) {
    return error(e);
  }
}

/** Marca como celebradas (vistas con Pascal) todas las insignias que el alumno ya alcanzó. */
export async function celebrarInsignias(grupoId: string): Promise<Resultado> {
  try {
    const { alumno, matricula } = await alumnoDelCurso(grupoId);
    const db = await leer();
    const claves = clavesAlcanzadas(marcadorAlumno(db, logrosDe(db, grupoId), matricula, alumno.id));
    modificar((d) => {
      const l = logrosParaModificar(d, grupoId);
      l.vistas[matricula] = [...new Set([...(l.vistas[matricula] ?? []), ...claves])];
    });
    revalidatePath(`/alumno/cursos/${grupoId}`, "layout");
    return { ok: true };
  } catch (e) {
    return error(e);
  }
}
