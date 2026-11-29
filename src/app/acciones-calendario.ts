"use server";

// Alta, cambio y baja de eventos del calendario (profesor y alumno) con invitados, y el "visto"
// que apaga el aviso del ícono de Calendario.
import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { modificar } from "@/lib/almacen";
import { ahoraEnMexico } from "@/lib/asesorias";
import {
  ErrorEvento,
  esCreador,
  invitacionDe,
  limpiarEvento,
  marcarInvitacionesVistas,
  participanteDeClave,
  revisarInvitados,
  unirInvitados,
  type PersonaCalendario,
} from "@/lib/eventos-calendario";
import { formato } from "@/lib/i18n/idiomas";
import { textos } from "@/lib/i18n/servidor";
import { alumnoActual, profesorActual } from "@/lib/sesion";
import type { EventoCalendario, ParticipanteEvento } from "@/lib/tipos";

export type ResultadoEvento = { ok: true; id?: string } | { error: string };
export type RolCalendario = "profesor" | "alumno";

async function persona(rol: RolCalendario): Promise<PersonaCalendario | undefined> {
  if (rol === "profesor") {
    const p = await profesorActual();
    return p ? { tipo: "profesor", id: p.id } : undefined;
  }
  const a = await alumnoActual();
  return a ? { tipo: "alumno", id: a.id, cursos: a.cursos.map((c) => ({ grupoId: c.grupo.id, matricula: c.alumno.matricula })) } : undefined;
}

async function errorDe(e: unknown, correo?: string): Promise<ResultadoEvento> {
  const { t } = await textos();
  const te = t.asesorias.calendario.eventos.errores;
  if (e instanceof ErrorEvento) return { error: formato(te[e.clave], { correo: correo ?? "" }) };
  console.error("Calendario", e);
  return { error: te.general };
}

function revalidar() {
  revalidatePath("/profesor", "layout");
  revalidatePath("/alumno", "layout");
}

export interface DatosFormEvento {
  id?: string;
  titulo: string;
  tipo: string;
  fecha: string;
  inicio: number;
  fin: number;
  lugar?: string;
  nota?: string;
  grupoId?: string;
  /** Claves de los invitados elegidos (alumno:grupo:matrícula o profesor:id). */
  invitados: string[];
  /** Profesor: invita a todo el grupo del curso. */
  todoElGrupo?: boolean;
  /** Profesor: otros profesores por su correo. */
  correosProfesores?: string;
}

/** Crea o cambia un evento. Solo quien lo creó puede cambiarlo. */
export async function guardarEvento(rol: RolCalendario, d: DatosFormEvento): Promise<ResultadoEvento> {
  const p = await persona(rol);
  let correoMalo: string | undefined;
  try {
    if (!p) throw new ErrorEvento("permiso");
    const hoy = ahoraEnMexico().fecha;
    const datos = limpiarEvento(d as unknown as Record<string, unknown>, hoy);
    let id = d.id;
    modificar((db) => {
      const grupoId = typeof d.grupoId === "string" && d.grupoId ? d.grupoId : undefined;
      const grupo = grupoId ? db.grupos.find((g) => g.id === grupoId) : undefined;
      if (grupoId) {
        const suyo = p.tipo === "profesor" ? grupo?.profesorId === p.id : p.cursos.some((c) => c.grupoId === grupoId);
        if (!grupo || !suyo) throw new ErrorEvento("curso");
      }
      let elegidos = (Array.isArray(d.invitados) ? d.invitados : []).map((c) => participanteDeClave(String(c))).filter((x): x is ParticipanteEvento => Boolean(x));
      if (p.tipo === "profesor" && d.todoElGrupo && grupo) elegidos = [...elegidos, ...grupo.alumnos.map((a) => ({ tipo: "alumno" as const, grupoId: grupo.id, matricula: a.matricula }))];
      if (p.tipo === "profesor") {
        for (const correo of String(d.correosProfesores ?? "").split(/[,;\s]+/).map((x) => x.trim().toLowerCase()).filter(Boolean).slice(0, 20)) {
          const prof = db.profesores.find((x) => x.correo.toLowerCase() === correo);
          if (!prof) {
            correoMalo = correo;
            throw new ErrorEvento("profesorNoEncontrado");
          }
          elegidos.push({ tipo: "profesor", id: prof.id });
        }
      }
      const invitados = revisarInvitados(p, grupo, elegidos);
      const lista = (db.eventosCalendario ??= []);
      const ahora = new Date().toISOString();
      if (id) {
        const e = lista.find((x) => x.id === id);
        if (!e) throw new ErrorEvento("noEncontrado");
        if (!esCreador(e, p)) throw new ErrorEvento("permiso");
        const cambio = e.fecha !== datos.fecha || e.inicio !== datos.inicio || e.fin !== datos.fin || e.titulo !== datos.titulo;
        const anteriores = e.invitados;
        delete e.nota;
        delete e.lugar;
        Object.assign(e, datos, { grupoId, invitados: unirInvitados(anteriores, invitados, cambio), actualizadoEn: ahora });
        if (!grupoId) delete e.grupoId;
      } else {
        id = randomUUID().replace(/-/g, "").slice(0, 16);
        const nuevo: EventoCalendario = {
          id,
          creador: { tipo: p.tipo, id: p.id },
          ...datos,
          ...(grupoId ? { grupoId } : {}),
          invitados: unirInvitados([], invitados, true),
          creadoEn: ahora,
          actualizadoEn: ahora,
        };
        lista.push(nuevo);
      }
    });
    revalidar();
    return { ok: true, id };
  } catch (e) {
    return errorDe(e, correoMalo);
  }
}

/** Borra un evento (solo quien lo creó); desaparece también del calendario de los invitados. */
export async function borrarEvento(rol: RolCalendario, id: string): Promise<ResultadoEvento> {
  const p = await persona(rol);
  try {
    modificar((db) => {
      const lista = db.eventosCalendario ?? [];
      const e = lista.find((x) => x.id === id);
      if (!e) throw new ErrorEvento("noEncontrado");
      if (!p || !esCreador(e, p)) throw new ErrorEvento("permiso");
      db.eventosCalendario = lista.filter((x) => x.id !== id);
    });
    revalidar();
    return { ok: true };
  } catch (e) {
    return errorDe(e);
  }
}

/** Un invitado quita el evento de su calendario (el creador lo ve como "no asistirá"). */
export async function quitarmeDeEvento(rol: RolCalendario, id: string): Promise<ResultadoEvento> {
  const p = await persona(rol);
  try {
    modificar((db) => {
      const e = (db.eventosCalendario ?? []).find((x) => x.id === id);
      const i = e && p ? invitacionDe(e, p) : undefined;
      if (!i) throw new ErrorEvento("noEncontrado");
      i.rechazado = true;
      i.visto = true;
    });
    revalidar();
    return { ok: true };
  } catch (e) {
    return errorDe(e);
  }
}

/** Al abrir el calendario: las invitaciones (y, al profesor, las asesorías nuevas) ya se vieron. */
export async function marcarCalendarioVisto(rol: RolCalendario): Promise<{ cambios: number }> {
  const p = await persona(rol);
  if (!p) return { cambios: 0 };
  let cambios = 0;
  modificar((db) => {
    cambios = marcarInvitacionesVistas(db.eventosCalendario ?? [], p);
    if (p.tipo === "profesor")
      for (const a of db.asesorias ?? [])
        if (a.profesorId === p.id && a.vistaProfesor === false) {
          a.vistaProfesor = true;
          cambios++;
        }
  });
  if (cambios) revalidar();
  return { cambios };
}
