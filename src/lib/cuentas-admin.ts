// Apartado "Cuentas" del administrador: cuentas nuevas, créditos de prueba, alta y baja de usuarios.
// Funciones puras sobre la base para poder probarlas; las acciones del servidor solo las llaman.
import { quitarCursoDemo } from "./curso-demo";
import type { BaseDeDatos } from "./tipos";

/** Tope de créditos que el administrador puede fijar o dar de una vez. */
export const MAX_CREDITOS = 100_000;

/** Créditos de prueba por omisión: variable CREDITOS_INICIALES del servidor, o 50. */
export function creditosPruebaOmision(valor = process.env.CREDITOS_INICIALES): number {
  const n = Math.trunc(Number(valor ?? 50));
  return Number.isFinite(n) && n >= 0 ? Math.min(n, MAX_CREDITOS) : 50;
}

/** Créditos de prueba que recibe un profesor nuevo: los que fijó el administrador o los de omisión. */
export function creditosPrueba(db: BaseDeDatos, omision = creditosPruebaOmision()): number {
  const fijados = db.plataforma?.creditosPrueba;
  return typeof fijados === "number" && fijados >= 0 ? fijados : omision;
}

/** Lee un número entero de créditos (0 a MAX_CREDITOS); undefined si no es válido. */
export function leerCreditos(valor: unknown): number | undefined {
  const texto = String(valor ?? "").trim();
  if (!/^\d+$/.test(texto)) return undefined;
  const n = Number(texto);
  return n <= MAX_CREDITOS ? n : undefined;
}

/** Movimiento de bienvenida con los créditos de prueba (nada si son 0). */
export function movimientoPrueba(profesorId: string, cantidad: number, fecha = new Date()) {
  return cantidad > 0
    ? { profesorId, fecha: fecha.toISOString().slice(0, 10), concepto: "Créditos de bienvenida", cantidad: Math.trunc(cantidad) }
    : undefined;
}

export type Periodo = "7" | "30" | "90" | "todas";
export const PERIODOS: { valor: Periodo; texto: string }[] = [
  { valor: "7", texto: "Últimos 7 días" },
  { valor: "30", texto: "Últimos 30 días" },
  { valor: "90", texto: "Últimos 90 días" },
  { valor: "todas", texto: "Todas" },
];

export function leerPeriodo(valor: unknown): Periodo {
  return PERIODOS.some((p) => p.valor === valor) ? (valor as Periodo) : "30";
}

/** Cuentas dadas de alta dentro del periodo, de la más reciente a la más vieja. */
export function cuentasDelPeriodo<T extends { creadoEn: string }>(lista: T[], periodo: Periodo, ahora = new Date()): T[] {
  const desde = periodo === "todas" ? "" : new Date(ahora.getTime() - Number(periodo) * 86_400_000).toISOString();
  return lista.filter((c) => c.creadoEn >= desde).sort((a, b) => b.creadoEn.localeCompare(a.creadoEn));
}

/**
 * Quita un curso de la base con sus actividades, entregas, proyectos, avisos, asesorías y listas
 * de asistencia. Devuelve las carpetas de archivos que hay que borrar del disco.
 */
export function quitarGrupo(db: BaseDeDatos, grupoId: string): string[] {
  // El Curso Demo 01 se quita con todo lo de ejemplo (calendario, agenda, insignias, analíticas).
  const demo = db.grupos.find((g) => g.id === grupoId && g.demo && g.profesorId);
  if (demo) return quitarCursoDemo(db, demo.profesorId!);
  const acts = new Set(db.actividades.filter((a) => a.grupoId === grupoId).map((a) => a.id));
  db.actividades = db.actividades.filter((a) => a.grupoId !== grupoId);
  db.entregas = db.entregas.filter((e) => !acts.has(e.actividadId));
  db.grupos = db.grupos.filter((g) => g.id !== grupoId);
  const proyectos = new Set((db.proyectos ?? []).filter((p) => p.grupoId === grupoId).map((p) => p.id));
  db.proyectos = (db.proyectos ?? []).filter((p) => p.grupoId !== grupoId);
  db.entregasProyecto = (db.entregasProyecto ?? []).filter((e) => !proyectos.has(e.proyectoId));
  db.evaluacionesProyecto = (db.evaluacionesProyecto ?? []).filter((e) => !proyectos.has(e.proyectoId));
  const avisos = (db.avisos ?? []).filter((a) => a.grupoId === grupoId).map((a) => a.id);
  db.avisos = (db.avisos ?? []).filter((a) => a.grupoId !== grupoId);
  db.asesorias = (db.asesorias ?? []).filter((a) => a.grupoId !== grupoId);
  db.asistencias = (db.asistencias ?? []).filter((a) => a.grupoId !== grupoId);
  return [
    ...[...acts].map((id) => `actividades/${id}`),
    ...[...proyectos].map((id) => `proyectos/${id}`),
    ...avisos.map((id) => `avisos/${id}`),
    // Carpeta del curso (imagen de la tarjeta), igual que carpetaCurso() de lib/imagen-curso.
    `grupos/${grupoId}`,
  ];
}

/** Colecciones que se conservan al borrar una cuenta: el consumo de la IA son solo cifras para costos. */
const CONSERVAR = new Set<string>(["consumoIA"]);

/** Quita de cada lista de la base los registros cuyo campo `campo` es `id`. */
function quitarPorCampo(db: BaseDeDatos, campo: "profesorId" | "alumnoId", id: string) {
  const registro = db as unknown as Record<string, unknown>;
  for (const [clave, valor] of Object.entries(registro)) {
    if (CONSERVAR.has(clave) || !Array.isArray(valor)) continue;
    registro[clave] = valor.filter((x) => !(x && typeof x === "object" && (x as Record<string, unknown>)[campo] === id));
  }
}

export type ResultadoBaja = { ok: true; nombre: string; carpetas: string[] } | { ok: false; error: string };

/**
 * Borra la cuenta de un profesor con todos sus cursos (y lo que cuelga de ellos), créditos,
 * asignaturas, agenda, planeaciones y sesiones. El consumo de la IA se queda como cifra.
 * No se borra una cuenta de administrador ni la propia.
 */
export function eliminarProfesor(db: BaseDeDatos, id: string, opciones: { yo: string; admins: Set<string> }): ResultadoBaja {
  const p = db.profesores.find((x) => x.id === id);
  if (!p) return { ok: false, error: "No se encontró la cuenta." };
  if (p.id === opciones.yo) return { ok: false, error: "No puedes borrar tu propia cuenta." };
  if (opciones.admins.has(p.correo.toLowerCase())) {
    return { ok: false, error: "Es una cuenta de administrador: primero quita su correo de ADMIN_CORREOS en el servidor." };
  }
  const carpetas = db.grupos.filter((g) => g.profesorId === id).flatMap((g) => quitarGrupo(db, g.id));
  quitarPorCampo(db, "profesorId", id);
  db.profesores = db.profesores.filter((x) => x.id !== id);
  db.recuperaciones = (db.recuperaciones ?? []).filter((r) => !(r.tipo === "profesor" && r.cuentaId === id));
  db.eventosCalendario = (db.eventosCalendario ?? []).filter((e) => !(e.creador.tipo === "profesor" && e.creador.id === id));
  carpetas.push(`profesores/${id}`);
  return { ok: true, nombre: p.nombre, carpetas };
}

/**
 * Borra la cuenta de acceso de un alumno con sus sesiones y lo que guardó con su cuenta
 * (autoestudio, perfil, bolsa de créditos…). Sigue en las listas de sus cursos: eso es del profesor.
 */
export function eliminarCuentaAlumno(db: BaseDeDatos, id: string): ResultadoBaja {
  const c = db.cuentasAlumno.find((x) => x.id === id);
  if (!c) return { ok: false, error: "No se encontró la cuenta." };
  quitarPorCampo(db, "alumnoId", id);
  db.cuentasAlumno = db.cuentasAlumno.filter((x) => x.id !== id);
  db.recuperaciones = (db.recuperaciones ?? []).filter((r) => !(r.tipo === "alumno" && r.cuentaId === id));
  db.eventosCalendario = (db.eventosCalendario ?? []).filter((e) => !(e.creador.tipo === "alumno" && e.creador.id === id));
  return { ok: true, nombre: c.nombre, carpetas: [] };
}

/** Ajuste necesario para que el saldo quede exactamente en `nuevo`. */
export function diferenciaSaldo(saldoActual: number, nuevo: number): number {
  return Math.round((nuevo - saldoActual) * 10) / 10;
}
