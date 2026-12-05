// Eventos que profesores y alumnos dan de alta en su calendario, con invitados (alumnos y
// profesores). Aquí van las reglas: quién participa, qué ve cada quien, la validación de los datos
// y los avisos de invitación nueva en el ícono de Calendario.
import type { ItemHoy } from "./agenda-hoy";
import { diaSemana, fechaValida } from "./asesorias";
import type { Asesoria, EventoCalendario, Grupo, InvitadoEvento, ParticipanteEvento } from "./tipos";

export const TIPOS_EVENTO: EventoCalendario["tipo"][] = ["reunion", "clase", "proyecto", "evento", "otro"];
/** Horas que se pueden elegir: de 6:00 a 22:00, cada media hora. */
export const HORA_MIN = 6 * 60;
export const HORA_MAX = 22 * 60;
export const PASO_EVENTO = 30;
export const HORAS_EVENTO = Array.from({ length: (HORA_MAX - HORA_MIN) / PASO_EVENTO + 1 }, (_, i) => HORA_MIN + i * PASO_EVENTO);
export const LARGO_TITULO_EVENTO = 80;
export const LARGO_NOTA_EVENTO = 300;
export const LARGO_LUGAR_EVENTO = 80;
export const MAX_INVITADOS = 80;

/** Quién está viendo: un profesor, o un alumno con sus cursos (y su matrícula en cada uno). */
export type PersonaCalendario = { tipo: "profesor"; id: string } | { tipo: "alumno"; id: string; cursos: { grupoId: string; matricula: string }[] };

export type ClaveErrorEvento = "titulo" | "fecha" | "horas" | "finDeSemana" | "invitado" | "curso" | "noEncontrado" | "permiso" | "profesorNoEncontrado";

export class ErrorEvento extends Error {
  constructor(public clave: ClaveErrorEvento) {
    super(clave);
  }
}

/** Texto único de un participante (para comparar y para los formularios). */
export function claveParticipante(p: ParticipanteEvento): string {
  return p.tipo === "profesor" ? `profesor:${p.id}` : `alumno:${p.grupoId}:${p.matricula}`;
}

export function participanteDeClave(clave: string): ParticipanteEvento | undefined {
  const [tipo, a, b] = clave.split(":");
  if (tipo === "profesor" && a && b === undefined) return { tipo, id: a };
  if (tipo === "alumno" && a && b) return { tipo, grupoId: a, matricula: b };
  return undefined;
}

export function esCreador(e: Pick<EventoCalendario, "creador">, p: PersonaCalendario): boolean {
  return e.creador.tipo === p.tipo && e.creador.id === p.id;
}

/** La invitación de esa persona en el evento (un alumno puede estar invitado por cualquiera de sus cursos). */
export function invitacionDe(e: Pick<EventoCalendario, "invitados">, p: PersonaCalendario): InvitadoEvento | undefined {
  return e.invitados.find((i) =>
    p.tipo === "profesor" ? i.tipo === "profesor" && i.id === p.id : i.tipo === "alumno" && p.cursos.some((c) => c.grupoId === i.grupoId && c.matricula === i.matricula),
  );
}

/** true si el evento sale en el calendario de esa persona (lo creó, o la invitaron y no lo quitó). */
export function participa(e: EventoCalendario, p: PersonaCalendario): boolean {
  if (esCreador(e, p)) return true;
  const i = invitacionDe(e, p);
  return Boolean(i && !i.rechazado);
}

/** Eventos de un día en el calendario de esa persona; con `grupoId`, los de ese curso y los sin curso. */
export function eventosDelDia(lista: EventoCalendario[], p: PersonaCalendario, fecha: string, grupoId?: string): EventoCalendario[] {
  return lista
    .filter((e) => e.fecha === fecha && participa(e, p) && (!grupoId || !e.grupoId || e.grupoId === grupoId))
    .sort((a, b) => a.inicio - b.inicio || a.fin - b.fin);
}

/** Invitaciones (o cambios) que esa persona aún no ve, de hoy en adelante: el número del aviso. */
export function invitacionesNuevas(lista: EventoCalendario[], p: PersonaCalendario, hoy: string): number {
  return lista.filter((e) => {
    if (e.fecha < hoy || esCreador(e, p)) return false;
    const i = invitacionDe(e, p);
    return Boolean(i && !i.visto && !i.rechazado);
  }).length;
}

/** Asesorías que pidieron los alumnos y el profesor aún no ve en su calendario. */
export function asesoriasNuevas(asesorias: Pick<Asesoria, "profesorId" | "estado" | "fecha" | "vistaProfesor">[], profesorId: string, hoy: string): number {
  return asesorias.filter((a) => a.profesorId === profesorId && a.estado === "agendada" && a.vistaProfesor === false && a.fecha >= hoy).length;
}

/** Marca como vistas las invitaciones de esa persona; devuelve cuántas cambió. */
export function marcarInvitacionesVistas(lista: EventoCalendario[], p: PersonaCalendario): number {
  let n = 0;
  for (const e of lista) {
    const i = invitacionDe(e, p);
    if (i && !i.visto) {
      i.visto = true;
      n++;
    }
  }
  return n;
}

export interface DatosEvento {
  titulo: string;
  tipo: EventoCalendario["tipo"];
  fecha: string;
  inicio: number;
  fin: number;
  nota?: string;
  lugar?: string;
}

const texto = (x: unknown, max: number) => (typeof x === "string" ? x.replace(/\s+/g, " ").trim().slice(0, max) : "");

/** Revisa lo que manda el formulario: título, tipo, fecha hábil de hoy en adelante y horas en orden. */
export function limpiarEvento(d: Record<string, unknown>, hoy: string): DatosEvento {
  const titulo = texto(d.titulo, LARGO_TITULO_EVENTO);
  if (!titulo) throw new ErrorEvento("titulo");
  const fecha = fechaValida(d.fecha);
  if (!fecha || fecha < hoy) throw new ErrorEvento("fecha");
  // El calendario es de lunes a viernes.
  if (diaSemana(fecha) > 5) throw new ErrorEvento("finDeSemana");
  const inicio = Number(d.inicio);
  const fin = Number(d.fin);
  if (!HORAS_EVENTO.includes(inicio) || !HORAS_EVENTO.includes(fin) || fin <= inicio) throw new ErrorEvento("horas");
  const tipo = TIPOS_EVENTO.includes(d.tipo as EventoCalendario["tipo"]) ? (d.tipo as EventoCalendario["tipo"]) : "evento";
  const nota = texto(d.nota, LARGO_NOTA_EVENTO);
  const lugar = texto(d.lugar, LARGO_LUGAR_EVENTO);
  return { titulo, tipo, fecha, inicio, fin, ...(nota ? { nota } : {}), ...(lugar ? { lugar } : {}) };
}

/**
 * Invitados que puede elegir esa persona en ese curso: el alumno, a su profesor y a sus compañeros
 * (no a sí mismo); el profesor, a los alumnos de sus cursos. Los profesores invitados por correo se
 * revisan aparte. Devuelve los válidos y lanza error si alguno no lo es.
 */
export function revisarInvitados(p: PersonaCalendario, grupo: Pick<Grupo, "id" | "profesorId" | "alumnos"> | undefined, invitados: ParticipanteEvento[]): ParticipanteEvento[] {
  const vistos = new Set<string>();
  const salida: ParticipanteEvento[] = [];
  for (const i of invitados) {
    const clave = claveParticipante(i);
    if (vistos.has(clave)) continue;
    vistos.add(clave);
    if (i.tipo === "alumno") {
      if (!grupo || i.grupoId !== grupo.id || !grupo.alumnos.some((a) => a.matricula === i.matricula)) throw new ErrorEvento("invitado");
      if (p.tipo === "alumno" && p.cursos.some((c) => c.grupoId === i.grupoId && c.matricula === i.matricula)) continue;
    } else if (p.tipo === "alumno") {
      // El alumno solo puede invitar al profesor del curso.
      if (!grupo || grupo.profesorId !== i.id) throw new ErrorEvento("invitado");
    } else if (i.id === p.id) continue;
    salida.push(i);
  }
  if (salida.length > MAX_INVITADOS) throw new ErrorEvento("invitado");
  return salida;
}

/**
 * Lista de invitados al guardar: los que siguen conservan si ya lo vieron o lo quitaron, salvo que
 * cambie la fecha, la hora o el título (entonces se les vuelve a avisar).
 */
export function unirInvitados(anteriores: InvitadoEvento[], nuevos: ParticipanteEvento[], cambio: boolean): InvitadoEvento[] {
  return nuevos.map((n) => {
    const antes = anteriores.find((a) => claveParticipante(a) === claveParticipante(n));
    if (!antes || cambio) return { ...n, visto: false, ...(antes?.rechazado && !cambio ? { rechazado: true } : {}) };
    return { ...n, ...(antes.visto ? { visto: true } : { visto: false }), ...(antes.rechazado ? { rechazado: true } : {}) };
  });
}

/** Eventos de un día como elementos del calendario general (con su liga para abrirlos). */
export function itemsDeEventos(
  lista: EventoCalendario[],
  p: PersonaCalendario,
  fecha: string,
  datos: { grupoId?: string; href: (e: EventoCalendario) => string; curso: (grupoId: string) => string | undefined },
): ItemHoy[] {
  return eventosDelDia(lista, p, fecha, datos.grupoId).map((e) => {
    const i = esCreador(e, p) ? undefined : invitacionDe(e, p);
    return {
      inicio: e.inicio,
      fin: e.fin,
      tipo: e.tipo,
      texto: e.titulo,
      ...(e.grupoId && datos.curso(e.grupoId) ? { detalle: datos.curso(e.grupoId), grupoId: e.grupoId } : {}),
      href: datos.href(e),
      evento: e.id,
      ...(i && !i.visto ? { nuevo: true } : {}),
      ...(i ? { invitado: true } : {}),
    };
  });
}

/** Lo que muestra el panel de un evento: datos, quién lo creó y sus invitados con nombre. */
export interface VistaEvento {
  id: string;
  titulo: string;
  tipo: EventoCalendario["tipo"];
  fecha: string;
  inicio: number;
  fin: number;
  lugar?: string;
  nota?: string;
  grupoId?: string;
  curso?: string;
  esCreador: boolean;
  creador: string;
  /** Claves de los invitados (para el formulario de edición). */
  claves: string[];
  invitados: { clave: string; nombre: string; rechazado: boolean }[];
  /** Ya lo quitó de su calendario (si es invitado). */
  rechazado: boolean;
}

export function vistaEvento(
  e: EventoCalendario,
  p: PersonaCalendario,
  datos: { grupos: Pick<Grupo, "id" | "materia" | "nombre" | "alumnos">[]; profesores: { id: string; nombre: string }[]; alumnos: { id: string; nombre: string }[] },
): VistaEvento {
  const grupo = (id?: string) => (id ? datos.grupos.find((g) => g.id === id) : undefined);
  const nombre = (i: ParticipanteEvento) =>
    i.tipo === "profesor"
      ? (datos.profesores.find((x) => x.id === i.id)?.nombre ?? "—")
      : (grupo(i.grupoId)?.alumnos.find((a) => a.matricula === i.matricula)?.nombre ?? i.matricula);
  const g = grupo(e.grupoId);
  const creador =
    e.creador.tipo === "profesor" ? datos.profesores.find((x) => x.id === e.creador.id)?.nombre : datos.alumnos.find((x) => x.id === e.creador.id)?.nombre;
  return {
    id: e.id,
    titulo: e.titulo,
    tipo: e.tipo,
    fecha: e.fecha,
    inicio: e.inicio,
    fin: e.fin,
    ...(e.lugar ? { lugar: e.lugar } : {}),
    ...(e.nota ? { nota: e.nota } : {}),
    ...(e.grupoId ? { grupoId: e.grupoId } : {}),
    ...(g ? { curso: `${g.materia} · ${g.nombre}` } : {}),
    esCreador: esCreador(e, p),
    creador: creador ?? "—",
    claves: e.invitados.map(claveParticipante),
    invitados: e.invitados.map((i) => ({ clave: claveParticipante(i), nombre: nombre(i), rechazado: Boolean(i.rechazado) })),
    rechazado: Boolean(invitacionDe(e, p)?.rechazado),
  };
}

/** Cursos con las personas que se pueden invitar desde ellos (para el formulario). */
export interface CursoInvitable {
  id: string;
  nombre: string;
  /** Solo para el alumno: el profesor del curso. */
  profesor?: { clave: string; nombre: string };
  alumnos: { clave: string; nombre: string }[];
}

export function cursosInvitables(
  p: PersonaCalendario,
  grupos: Pick<Grupo, "id" | "materia" | "nombre" | "alumnos" | "profesorId">[],
  profesores: { id: string; nombre: string }[],
): CursoInvitable[] {
  return grupos.map((g) => {
    const propia = p.tipo === "alumno" ? p.cursos.find((c) => c.grupoId === g.id)?.matricula : undefined;
    const prof = p.tipo === "alumno" && g.profesorId ? profesores.find((x) => x.id === g.profesorId) : undefined;
    return {
      id: g.id,
      nombre: `${g.materia} · ${g.nombre}`,
      ...(prof ? { profesor: { clave: claveParticipante({ tipo: "profesor", id: prof.id }), nombre: prof.nombre } } : {}),
      alumnos: g.alumnos
        .filter((a) => a.matricula !== propia)
        .map((a) => ({ clave: claveParticipante({ tipo: "alumno", grupoId: g.id, matricula: a.matricula }), nombre: a.nombre }))
        .sort((a, b) => a.nombre.localeCompare(b.nombre)),
    };
  });
}
