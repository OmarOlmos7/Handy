// Actividades en equipo (modalidad "Equipo" del alta): un integrante entrega por todos y escribe
// las matrículas o correos de sus compañeros. La entrega del que envía es la "principal"; cada
// compañero recibe una copia (con `equipoDe`) que se mantiene igual a la principal: la misma
// calificación, los mismos comentarios y el mismo estado. Solo la principal se evalúa (una sola
// vez, con un solo cobro de créditos).
import type { Actividad, Alumno, BaseDeDatos, CuentaAlumno, Entrega, Grupo } from "./tipos";

/** Compañeros que se pueden anotar en una entrega en equipo (sin contar al que entrega). */
export const MAX_INTEGRANTES = 9;

export function esEnEquipo(actividad: Pick<Actividad, "enEquipo"> | undefined): boolean {
  return Boolean(actividad?.enEquipo);
}

const matriculaNormal = (m: string) => m.replace(/\s+/g, "").toUpperCase();
const correoNormal = (c: string) => c.trim().toLowerCase();

/** Separa lo que escribió el alumno (comas, punto y coma, espacios o renglones) sin repetidos. */
export function leerIntegrantes(v: unknown): string[] {
  if (typeof v !== "string") return [];
  const vistos = new Set<string>();
  const lista: string[] = [];
  for (const crudo of v.split(/[\s,;]+/)) {
    const x = crudo.trim();
    if (!x) continue;
    const clave = x.includes("@") ? correoNormal(x) : matriculaNormal(x);
    if (vistos.has(clave)) continue;
    vistos.add(clave);
    lista.push(x.includes("@") ? correoNormal(x) : matriculaNormal(x));
  }
  return lista;
}

export type IntegrantesResueltos =
  | { ok: true; alumnos: Alumno[]; nuevos: Alumno[] }
  | { ok: false; error: "maximo" | "desconocidos" | "yaEntregaron" | "tuMismo"; lista: string[] };

/**
 * Busca a los compañeros en la lista del curso por matrícula o correo; si no están, en las cuentas
 * de alumno (entonces se agregan al curso, igual que al entregar por primera vez). No se aceptan
 * compañeros que ya entregaron por su cuenta o en otro equipo.
 */
export function resolverIntegrantes(
  db: Pick<BaseDeDatos, "entregas"> & { cuentasAlumno?: CuentaAlumno[] },
  grupo: Pick<Grupo, "alumnos">,
  actividadId: string,
  autor: string,
  escritos: string[],
): IntegrantesResueltos {
  if (escritos.length > MAX_INTEGRANTES) return { ok: false, error: "maximo", lista: [] };
  const alumnos: Alumno[] = [];
  const nuevos: Alumno[] = [];
  const desconocidos: string[] = [];
  for (const x of escritos) {
    const porCorreo = x.includes("@");
    const enCurso = grupo.alumnos.find((a) => (porCorreo ? a.correo && correoNormal(a.correo) === x : matriculaNormal(a.matricula) === x));
    if (enCurso) {
      alumnos.push(enCurso);
      continue;
    }
    const cuenta = (db.cuentasAlumno ?? []).find((c) => (porCorreo ? correoNormal(c.correo) === x : matriculaNormal(c.matricula) === x));
    // Una cuenta cuya matrícula ya ocupa otro alumno del curso no se agrega.
    if (cuenta && !grupo.alumnos.some((a) => matriculaNormal(a.matricula) === matriculaNormal(cuenta.matricula))) {
      const nuevo = { matricula: cuenta.matricula, nombre: cuenta.nombre, correo: cuenta.correo };
      alumnos.push(nuevo);
      nuevos.push(nuevo);
      continue;
    }
    desconocidos.push(x);
  }
  if (desconocidos.length) return { ok: false, error: "desconocidos", lista: desconocidos };
  const unicos = alumnos.filter((a, i) => alumnos.findIndex((b) => b.matricula === a.matricula) === i);
  if (unicos.some((a) => a.matricula === autor)) return { ok: false, error: "tuMismo", lista: [] };
  // Ya entregaron por su cuenta o en el equipo de otro (las copias del propio equipo sí se pueden reemplazar).
  const ocupados = unicos.filter((a) => {
    const e = db.entregas.find((x) => x.actividadId === actividadId && x.matricula === a.matricula);
    return e && e.estado !== "sin_entregar" && e.equipoDe !== autor;
  });
  if (ocupados.length) return { ok: false, error: "yaEntregaron", lista: ocupados.map((a) => a.nombre || a.matricula) };
  return { ok: true, alumnos: unicos, nuevos: nuevos.filter((a) => unicos.includes(a)) };
}

/** Campos propios de cada alumno que no se copian de la entrega principal. */
type Propios = "matricula" | "equipo" | "equipoDe";

/** Copia de la entrega principal para un compañero de equipo. */
export function copiaParaIntegrante(principal: Entrega, matricula: string): Entrega {
  const { matricula: _m, equipo: _e, equipoDe: _d, ...resto } = principal;
  void _m;
  void _e;
  void _d;
  return { ...(structuredClone(resto) as Omit<Entrega, Propios>), matricula, equipoDe: principal.matricula };
}

/**
 * Mantiene las copias de los equipos iguales a su entrega principal: crea o actualiza la de cada
 * compañero y borra las que ya no corresponden (la principal se borró o el equipo cambió). Se
 * llama cada vez que se guarda la base, así cualquier cambio del profesor o de la evaluación llega
 * a todo el equipo.
 */
export function sincronizarEquipos(db: Pick<BaseDeDatos, "entregas">): void {
  const principales = new Map<string, Entrega>();
  for (const e of db.entregas) if (e.equipo?.length && !e.equipoDe) principales.set(`${e.actividadId}\u0000${e.matricula}`, e);
  const huerfana = (e: Entrega) => {
    if (!e.equipoDe) return false;
    const p = principales.get(`${e.actividadId}\u0000${e.equipoDe}`);
    return !p || !p.equipo!.includes(e.matricula);
  };
  if (!principales.size) {
    if (db.entregas.some(huerfana)) db.entregas = db.entregas.filter((e) => !huerfana(e));
    return;
  }
  let entregas = db.entregas.filter((e) => !huerfana(e));
  for (const p of principales.values()) {
    for (const m of p.equipo!) {
      const i = entregas.findIndex((e) => e.actividadId === p.actividadId && e.matricula === m);
      // Si el compañero entregó por su cuenta (no es copia de este equipo), su entrega se respeta.
      if (i >= 0 && entregas[i].equipoDe !== p.matricula && entregas[i].estado !== "sin_entregar") continue;
      const copia = copiaParaIntegrante(p, m);
      if (i >= 0) entregas[i] = copia;
      else entregas = [...entregas, copia];
    }
  }
  db.entregas = entregas;
}

/** Entrega principal del equipo cuando la indicada es la copia de un compañero (si no, la misma). */
export function entregaPrincipal<T extends Pick<Entrega, "actividadId" | "matricula" | "equipoDe">>(entregas: T[], entrega: T | undefined): T | undefined {
  if (!entrega?.equipoDe) return entrega;
  return entregas.find((e) => e.actividadId === entrega.actividadId && e.matricula === entrega.equipoDe) ?? entrega;
}

/** Matrícula a la que hay que aplicar un cambio del profesor o una evaluación (la de la principal). */
export function matriculaPrincipal(entregas: Pick<Entrega, "actividadId" | "matricula" | "equipoDe">[], actividadId: string, matricula: string): string {
  const e = entregas.find((x) => x.actividadId === actividadId && x.matricula === matricula);
  return e?.equipoDe ?? matricula;
}

/** Integrantes del equipo de una entrega (la principal primero); vacío si es individual. */
export function integrantesDe(entregas: Pick<Entrega, "actividadId" | "matricula" | "equipo" | "equipoDe">[], entrega: Pick<Entrega, "actividadId" | "matricula" | "equipo" | "equipoDe">): string[] {
  const p = entrega.equipoDe ? entregas.find((e) => e.actividadId === entrega.actividadId && e.matricula === entrega.equipoDe) : entrega;
  if (!p?.equipo?.length) return [];
  return [p.matricula, ...p.equipo];
}
