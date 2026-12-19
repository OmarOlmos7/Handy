// Cuentas de profesor y separación de datos por profesor. Funciones puras (sin
// cookies ni disco) para poder probarlas; la sesión vive en sesion.ts.
import { corregirPuntosCriterios } from "./elementos";
import { corregirPuntosPalabras, quitarClaveRepetida } from "./calificar";
import crypto from "node:crypto";
import { sumarCreditos } from "./configuracion";
import type { Alumno, BaseDeDatos, CuentaAlumno, Grupo } from "./tipos";

const LARGO_HASH = 64;

export function hashContrasena(contrasena: string): string {
  const sal = crypto.randomBytes(16);
  const hash = crypto.scryptSync(contrasena, sal, LARGO_HASH);
  return `${sal.toString("hex")}:${hash.toString("hex")}`;
}

export function verificarContrasena(contrasena: string, guardada: string): boolean {
  const [salHex, hashHex] = guardada.split(":");
  if (!salHex || !hashHex) return false;
  const esperado = Buffer.from(hashHex, "hex");
  const calculado = crypto.scryptSync(contrasena, Buffer.from(salHex, "hex"), esperado.length);
  return crypto.timingSafeEqual(esperado, calculado);
}

export function nuevoToken(): string {
  return crypto.randomBytes(32).toString("base64url");
}

export function hashToken(token: string): string {
  return crypto.createHash("sha256").update(token).digest("hex");
}

export function normalizarCorreo(correo: string): string {
  return correo.trim().toLowerCase();
}

/** Matrícula sin espacios y en mayúsculas, para que "a0231 " y "A0231" sean la misma. */
export function normalizarMatricula(matricula: string): string {
  return matricula.replace(/\s+/g, "").toUpperCase();
}

/** Sin 0/O ni 1/I para que se pueda dictar y copiar sin confusiones. */
const ALFABETO = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";

/** ID de curso legible, único en la base: 3 letras de la materia + 4 caracteres. */
export function nuevoCodigoCurso(materia: string, existentes: Iterable<string>): string {
  const usados = new Set(existentes);
  const prefijo =
    materia
      .normalize("NFD")
      .replace(/[^A-Za-z]/g, "")
      .toUpperCase()
      .slice(0, 3)
      .padEnd(3, "X");
  for (;;) {
    const bytes = crypto.randomBytes(4);
    const sufijo = Array.from(bytes, (b) => ALFABETO[b % ALFABETO.length]).join("");
    const codigo = `${prefijo}-${sufijo}`;
    if (!usados.has(codigo)) return codigo;
  }
}

export function normalizarCodigoCurso(codigo: string): string {
  const limpio = codigo.replace(/[^A-Za-z0-9]/g, "").toUpperCase();
  return limpio.length > 3 ? `${limpio.slice(0, 3)}-${limpio.slice(3)}` : limpio;
}

export function grupoPorCodigo(db: BaseDeDatos, codigo: string): Grupo | undefined {
  const buscado = normalizarCodigoCurso(codigo);
  return db.grupos.find((g) => g.codigo === buscado);
}

/** Copia de la base con solo lo que pertenece a un profesor. */
export function datosDeProfesor(db: BaseDeDatos, profesorId: string): BaseDeDatos {
  const grupos = db.grupos.filter((g) => g.profesorId === profesorId);
  const idsGrupos = new Set(grupos.map((g) => g.id));
  const actividades = db.actividades.filter((a) => idsGrupos.has(a.grupoId));
  const idsActividades = new Set(actividades.map((a) => a.id));
  const idsProyectos = new Set((db.proyectos ?? []).filter((p) => idsGrupos.has(p.grupoId)).map((p) => p.id));
  return {
    version: db.version,
    profesores: [],
    cuentasAlumno: [],
    sesiones: [],
    grupos,
    actividades,
    entregas: db.entregas.filter((e) => idsActividades.has(e.actividadId)),
    movimientos: db.movimientos.filter((m) => m.profesorId === profesorId),
    asignaturas: (db.asignaturas ?? []).filter((a) => a.profesorId === profesorId),
    tiempos: (db.tiempos ?? []).filter((x) => idsActividades.has(x.actividadId)),
    accesos: (db.accesos ?? []).filter((x) => idsGrupos.has(x.grupoId)),
    autoactividades: (db.autoactividades ?? []).filter((a) => idsGrupos.has(a.grupoId)),
    valoraciones: (db.valoraciones ?? []).filter((v) => idsGrupos.has(v.grupoId)),
    licencias: (db.licencias ?? []).filter((l) => idsGrupos.has(l.grupoId)),
    proyectos: (db.proyectos ?? []).filter((p) => idsGrupos.has(p.grupoId)),
    evaluacionesProyecto: (db.evaluacionesProyecto ?? []).filter((e) => idsProyectos.has(e.proyectoId)),
    entregasProyecto: (db.entregasProyecto ?? []).filter((e) => idsProyectos.has(e.proyectoId)),
    avisos: (db.avisos ?? []).filter((a) => idsGrupos.has(a.grupoId)),
    agendas: (db.agendas ?? []).filter((a) => a.profesorId === profesorId),
    asesorias: (db.asesorias ?? []).filter((a) => a.profesorId === profesorId),
    eventosCalendario: (db.eventosCalendario ?? []).filter((e) => (e.creador.tipo === "profesor" && e.creador.id === profesorId) || e.invitados.some((i) => i.tipo === "profesor" && i.id === profesorId)),
    modelosCrear: (db.modelosCrear ?? []).filter((m) => idsGrupos.has(m.grupoId)),
    plantillasCrear: (db.plantillasCrear ?? []).filter((p) => p.profesorId === profesorId),
    planeaciones: (db.planeaciones ?? []).filter((p) => p.profesorId === profesorId),
    asistencias: (db.asistencias ?? []).filter((a) => idsGrupos.has(a.grupoId)),
    consultasPascal: (db.consultasPascal ?? []).filter((c) => idsGrupos.has(c.grupoId)),
    logros: (db.logros ?? []).filter((l) => idsGrupos.has(l.grupoId)),
  };
}

/** true si la actividad pertenece a un curso del profesor. */
export function esDelProfesor(db: BaseDeDatos, actividadId: string, profesorId: string): boolean {
  const actividad = db.actividades.find((a) => a.id === actividadId);
  const grupo = actividad && db.grupos.find((g) => g.id === actividad.grupoId);
  return Boolean(grupo && grupo.profesorId === profesorId);
}

/**
 * Pone al día una base de la versión 1 (sin cuentas): agrega las listas nuevas
 * y un ID de curso a cada grupo. Los grupos sin dueño los adopta el primer
 * profesor que se registra (ver adoptarSinDueno).
 */
export function migrar(db: BaseDeDatos): BaseDeDatos {
  db.profesores ??= [];
  db.sesiones ??= [];
  db.cuentasAlumno ??= [];
  // Versión 3: el alumno entra con correo y clave; las sesiones viejas (ID de curso + matrícula) se cierran.
  if (db.version !== 3) db.sesiones = db.sesiones.filter((s) => !("alumno" in s));
  const codigos = db.grupos.map((g) => g.codigo).filter((c): c is string => Boolean(c));
  for (const g of db.grupos) {
    if (!g.codigo) {
      g.codigo = nuevoCodigoCurso(g.materia, codigos);
      codigos.push(g.codigo);
    }
  }
  // Las entregas ya evaluadas se liberan solas: las que esperaban aprobación quedan liberadas.
  for (const e of db.entregas ?? []) if (e.estado === "evaluada") e.estado = "aprobada";
  // Puntos de abiertos calificados con criterios de otros ejercicios: se recalculan con los suyos.
  const actividades = new Map((db.actividades ?? []).map((a) => [a.id, a]));
  for (const e of db.entregas ?? []) {
    const act = actividades.get(e.actividadId);
    if (act?.criterios?.length) for (const res of e.resultados ?? []) corregirPuntosCriterios(act, res);
    // Palabras elegidas calificadas antes solo por su inicial.
    for (const res of act ? (e.resultados ?? []) : []) {
      const r = act!.reactivos.find((x) => x.numero === res.numero);
      if (r) {
        corregirPuntosPalabras(r, res);
        quitarClaveRepetida(r, res);
      }
    }
  }
  // El reconocimiento facial de la asistencia se eliminó: no se conserva ninguna huella de rostro.
  delete (db as BaseDeDatos & { rostros?: unknown }).rostros;
  db.version = 3;
  return db;
}

/** El primer profesor registrado se queda con los cursos y créditos que no tienen dueño. */
export function adoptarSinDueno(db: BaseDeDatos, profesorId: string) {
  for (const g of db.grupos) g.profesorId ??= profesorId;
  for (const m of db.movimientos) m.profesorId ??= profesorId;
}

export function saldoDe(db: BaseDeDatos, profesorId: string): number {
  return sumarCreditos(...db.movimientos.filter((m) => m.profesorId === profesorId).map((m) => m.cantidad));
}


/** Correo con forma válida (algo@algo.algo). */
export function correoValido(correo: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo);
}

export function cuentaAlumnoPorCorreo(db: BaseDeDatos, correo: string): CuentaAlumno | undefined {
  const c = normalizarCorreo(correo);
  return db.cuentasAlumno.find((x) => x.correo === c);
}

/**
 * Lugar del alumno en un curso: primero por su correo; si el profesor lo dio de alta
 * sin correo, por su matrícula. undefined si aún no está en el curso.
 */
export function alumnoEnGrupo(grupo: Grupo, cuenta: Pick<CuentaAlumno, "correo" | "matricula">): Alumno | undefined {
  return (
    grupo.alumnos.find((a) => a.correo && normalizarCorreo(a.correo) === cuenta.correo) ??
    grupo.alumnos.find((a) => !a.correo && normalizarMatricula(a.matricula) === cuenta.matricula)
  );
}

/** Cursos donde está inscrito el alumno, con la matrícula con que aparece en cada uno. */
export function cursosDeAlumno(db: BaseDeDatos, cuenta: CuentaAlumno): { grupo: Grupo; alumno: Alumno }[] {
  return db.grupos.flatMap((grupo) => {
    const alumno = grupo.alumnos.find((a) => a.correo && normalizarCorreo(a.correo) === cuenta.correo);
    return alumno ? [{ grupo, alumno }] : [];
  });
}
