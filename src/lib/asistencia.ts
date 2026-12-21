// Asistencia del curso: horario de clase, sesiones que salen de él entre las fechas del curso, la
// lista de cada sesión (asistencia, falta o retardo) y los resúmenes por alumno. Todo lo cuenta el
// código; no usa nada del servidor para poder probarlo.
import { diaSemana, fechaValida, lunesDe, sumarDias } from "./asesorias";
import type { ClaseHorario, EstadoAsistencia, Grupo, MarcaAsistencia, RegistroAsistencia } from "./tipos";

export const ESTADOS_ASISTENCIA: EstadoAsistencia[] = ["asistencia", "retardo", "falta"];
/** Días de la semana del horario: 1 = lunes … 7 = domingo. */
export const DIAS_SEMANA = [1, 2, 3, 4, 5, 6, 7] as const;
export const MAX_CLASES = 14;
/** Sin fechas del curso, la lista muestra estas semanas antes y después de hoy. */
const SEMANAS_ANTES = 8;
const SEMANAS_DESPUES = 2;

export class ErrorAsistencia extends Error {
  constructor(public clave: "horario" | "sesion" | "marcas" | "noEncontrado") {
    super(clave);
  }
}

// ---------- Horario ----------

const aMinutos = (v: unknown): number | undefined => {
  if (typeof v === "number" && Number.isInteger(v)) return v;
  if (typeof v === "string") {
    const m = /^(\d{1,2}):(\d{2})$/.exec(v.trim());
    if (m && Number(m[1]) < 24 && Number(m[2]) < 60) return Number(m[1]) * 60 + Number(m[2]);
  }
  return undefined;
};

/**
 * Revisa el horario que manda el formulario: cada clase con día (1 a 7) y horas de inicio y fin
 * ("8:00" o minutos), fin después del inicio y sin clases encimadas el mismo día. Lo ordena.
 */
export function leerHorario(entrada: unknown): ClaseHorario[] {
  if (!Array.isArray(entrada) || entrada.length > MAX_CLASES) throw new ErrorAsistencia("horario");
  const clases = entrada.map((c) => {
    const x = (c ?? {}) as Record<string, unknown>;
    const dia = Number(x.dia);
    const inicio = aMinutos(x.inicio);
    const fin = aMinutos(x.fin);
    if (!Number.isInteger(dia) || dia < 1 || dia > 7 || inicio === undefined || fin === undefined) throw new ErrorAsistencia("horario");
    if (inicio < 0 || fin > 24 * 60 || fin <= inicio) throw new ErrorAsistencia("horario");
    return { dia, inicio, fin };
  });
  clases.sort((a, b) => a.dia - b.dia || a.inicio - b.inicio);
  for (let i = 1; i < clases.length; i++) {
    if (clases[i].dia === clases[i - 1].dia && clases[i].inicio < clases[i - 1].fin) throw new ErrorAsistencia("horario");
  }
  return clases;
}

/** 1 (cada semana) o 2 (cada dos semanas). */
export function leerFrecuencia(v: unknown): 1 | 2 {
  return Number(v) === 2 ? 2 : 1;
}

/** "8:00", "13:30" (formato de 24 horas, como en la agenda). */
export function horaTexto(minutos: number): string {
  return `${Math.floor(minutos / 60)}:${String(minutos % 60).padStart(2, "0")}`;
}

/** "08:00" para los campos de hora del formulario. */
export function horaCampo(minutos: number): string {
  return `${String(Math.floor(minutos / 60)).padStart(2, "0")}:${String(minutos % 60).padStart(2, "0")}`;
}

/** Minutos de clase a la semana (en promedio, si es cada dos semanas). */
export function minutosPorSemana(horario: ClaseHorario[] | undefined, cadaSemanas: number = 1): number {
  return (horario ?? []).reduce((s, c) => s + c.fin - c.inicio, 0) / (cadaSemanas === 2 ? 2 : 1);
}

// ---------- Sesiones ----------

export interface SesionClase {
  /** "AAAA-MM-DD-HHMM", se usa en la dirección de la página de la sesión. */
  id: string;
  fecha: string;
  inicio: number;
  fin: number;
  /** Asueto oficial de esa fecha (la sesión se muestra, pero no se espera lista). */
  asueto?: string;
}

export function idSesion(fecha: string, inicio: number): string {
  return `${fecha}-${String(Math.floor(inicio / 60)).padStart(2, "0")}${String(inicio % 60).padStart(2, "0")}`;
}

/** Fecha e inicio de un id de sesión, o undefined si no es válido. */
export function leerIdSesion(id: string): { fecha: string; inicio: number } | undefined {
  const m = /^(\d{4}-\d{2}-\d{2})-(\d{2})(\d{2})$/.exec(id);
  if (!m || !fechaValida(m[1])) return undefined;
  const h = Number(m[2]);
  const min = Number(m[3]);
  if (h > 23 || min > 59) return undefined;
  return { fecha: m[1], inicio: h * 60 + min };
}

/** Fechas que abarca la lista: las del curso o, sin ellas, unas semanas alrededor de hoy. */
export function periodoAsistencia(grupo: Pick<Grupo, "inicio" | "fin">, hoy: string): { desde: string; hasta: string } {
  const desde = grupo.inicio ?? lunesDe(sumarDias(hoy, -7 * SEMANAS_ANTES));
  const hasta = grupo.fin ?? sumarDias(hoy, 7 * SEMANAS_DESPUES);
  return { desde, hasta: hasta < desde ? desde : hasta };
}

/**
 * Sesiones del curso: cada clase del horario en cada semana del periodo (cada dos semanas si así
 * se configuró, contando desde la semana en que empieza el curso). Se agregan las sesiones que ya
 * tienen lista aunque el horario haya cambiado después, para no perderlas.
 */
export function sesionesDelCurso(
  grupo: Pick<Grupo, "id" | "inicio" | "fin" | "horario" | "cadaSemanas">,
  hoy: string,
  registros: RegistroAsistencia[] = [],
  asuetoDe: (fecha: string) => string | undefined = () => undefined,
): SesionClase[] {
  const { desde, hasta } = periodoAsistencia(grupo, hoy);
  const horario = grupo.horario ?? [];
  const cada = grupo.cadaSemanas === 2 ? 2 : 1;
  const sesiones = new Map<string, SesionClase>();
  if (horario.length) {
    const primerLunes = lunesDe(desde) > desde ? sumarDias(lunesDe(desde), -7) : lunesDe(desde);
    for (let lunes = primerLunes, semana = 0; lunes <= hasta; lunes = sumarDias(lunes, 7), semana++) {
      if (semana % cada) continue;
      for (const c of horario) {
        const fecha = sumarDias(lunes, c.dia - 1);
        if (fecha < desde || fecha > hasta) continue;
        const id = idSesion(fecha, c.inicio);
        const asueto = asuetoDe(fecha);
        sesiones.set(id, { id, fecha, inicio: c.inicio, fin: c.fin, ...(asueto ? { asueto } : {}) });
      }
    }
  }
  for (const r of registros) {
    if (r.grupoId !== grupo.id) continue;
    const id = idSesion(r.fecha, r.inicio);
    const ya = sesiones.get(id);
    sesiones.set(id, ya ? { ...ya, fin: r.fin } : { id, fecha: r.fecha, inicio: r.inicio, fin: r.fin });
  }
  return [...sesiones.values()].sort((a, b) => a.fecha.localeCompare(b.fecha) || a.inicio - b.inicio);
}

/** La sesión del día (la que está en curso, si no la próxima, si no la última del día). */
export function sesionDeHoy(sesiones: SesionClase[], hoy: string, minutos: number): SesionClase | undefined {
  const deHoy = sesiones.filter((s) => s.fecha === hoy && !s.asueto);
  return deHoy.find((s) => minutos >= s.inicio && minutos < s.fin) ?? deHoy.find((s) => s.inicio > minutos) ?? deHoy.at(-1);
}

// ---------- Listas ----------

export function registroDe(registros: RegistroAsistencia[], grupoId: string, fecha: string, inicio: number): RegistroAsistencia | undefined {
  return registros.find((r) => r.grupoId === grupoId && r.fecha === fecha && r.inicio === inicio);
}

/**
 * Revisa las marcas que manda la lista: solo alumnos del curso, estados válidos y una marca por
 * alumno (la última manda). Los alumnos sin marca quedan sin marca.
 */
export function leerMarcas(grupo: Pick<Grupo, "alumnos">, entrada: unknown): MarcaAsistencia[] {
  if (!Array.isArray(entrada)) throw new ErrorAsistencia("marcas");
  const del = new Set(grupo.alumnos.map((a) => a.matricula));
  const marcas = new Map<string, EstadoAsistencia>();
  for (const x of entrada) {
    const m = (x ?? {}) as Record<string, unknown>;
    const matricula = typeof m.matricula === "string" ? m.matricula : "";
    const estado = m.estado as EstadoAsistencia;
    if (!del.has(matricula) || !ESTADOS_ASISTENCIA.includes(estado)) throw new ErrorAsistencia("marcas");
    marcas.set(matricula, estado);
  }
  return [...marcas].map(([matricula, estado]) => ({ matricula, estado }));
}

/** Pone el mismo estado a todos los alumnos (o solo a los que aún no tienen marca). */
export function marcarTodos(
  matriculas: string[],
  marcas: Record<string, EstadoAsistencia | undefined>,
  estado: EstadoAsistencia,
  soloSinMarca = false,
): Record<string, EstadoAsistencia | undefined> {
  const nuevas = { ...marcas };
  for (const m of matriculas) if (!soloSinMarca || !nuevas[m]) nuevas[m] = estado;
  return nuevas;
}

/** Siguiente marca al tocar una casilla de la tabla: sin marca → asistencia → retardo → falta → sin marca. */
export function siguienteMarca(actual: EstadoAsistencia | undefined): EstadoAsistencia | undefined {
  if (!actual) return "asistencia";
  const i = ESTADOS_ASISTENCIA.indexOf(actual);
  return ESTADOS_ASISTENCIA[i + 1];
}

/** Una sesión se puede marcar desde la tabla si ya llegó su día (hoy o antes) y no es asueto, o si ya tiene lista. */
export function sesionEditable(s: Pick<SesionClase, "fecha" | "asueto">, hoy: string, conLista: boolean): boolean {
  return conLista || (s.fecha <= hoy && !s.asueto);
}

/**
 * Pone, cambia o quita (estado undefined) la marca de un alumno en una lista. Las demás marcas no
 * se tocan. Devuelve una lista nueva.
 */
export function cambiarMarca(marcas: MarcaAsistencia[], matricula: string, estado: EstadoAsistencia | undefined): MarcaAsistencia[] {
  const sin = marcas.filter((m) => m.matricula !== matricula);
  return estado ? [...sin, { matricula, estado }] : sin;
}

export interface ConteoAsistencia {
  asistencia: number;
  retardo: number;
  falta: number;
  /** Alumnos del curso sin marca en esa lista. */
  sinMarca: number;
}

/** Cuántos asistieron, llegaron tarde o faltaron en una lista (solo alumnos que siguen en el curso). */
export function conteoLista(grupo: Pick<Grupo, "alumnos">, registro: Pick<RegistroAsistencia, "marcas"> | undefined): ConteoAsistencia {
  const c: ConteoAsistencia = { asistencia: 0, retardo: 0, falta: 0, sinMarca: 0 };
  const marcas = new Map((registro?.marcas ?? []).map((m) => [m.matricula, m.estado]));
  for (const a of grupo.alumnos) {
    const e = marcas.get(a.matricula);
    if (e) c[e]++;
    else c.sinMarca++;
  }
  return c;
}

export interface ResumenAlumnoAsistencia extends ConteoAsistencia {
  matricula: string;
  nombre: string;
  /** Sesiones con lista en que el alumno tiene marca. */
  sesiones: number;
  /** % de asistencia: (asistencias + retardos) / sesiones con marca. null sin sesiones. */
  porcentaje: number | null;
}

/** % de asistencia (los retardos cuentan como asistencia). */
export function porcentajeAsistencia(c: Pick<ConteoAsistencia, "asistencia" | "retardo" | "falta">): number | null {
  const total = c.asistencia + c.retardo + c.falta;
  return total ? Math.round(((c.asistencia + c.retardo) / total) * 1000) / 10 : null;
}

/** Resumen de asistencia de cada alumno del curso, en orden alfabético. */
export function resumenPorAlumno(grupo: Pick<Grupo, "id" | "alumnos">, registros: RegistroAsistencia[], locale = "es"): ResumenAlumnoAsistencia[] {
  const del = registros.filter((r) => r.grupoId === grupo.id);
  return [...grupo.alumnos]
    .sort((a, b) => a.nombre.localeCompare(b.nombre, locale))
    .map((a) => {
      const c: ConteoAsistencia = { asistencia: 0, retardo: 0, falta: 0, sinMarca: 0 };
      for (const r of del) {
        const e = r.marcas.find((m) => m.matricula === a.matricula)?.estado;
        if (e) c[e]++;
        else c.sinMarca++;
      }
      const sesiones = c.asistencia + c.retardo + c.falta;
      return { matricula: a.matricula, nombre: a.nombre, ...c, sesiones, porcentaje: porcentajeAsistencia(c) };
    });
}

export interface ResumenCursoAsistencia {
  /** Sesiones del horario que ya pasaron (sin asuetos), incluida la de hoy si ya empezó. */
  pasadas: number;
  /** De esas, cuántas tienen lista. */
  tomadas: number;
  /** Sesiones pasadas sin lista. */
  pendientes: number;
  /** % de asistencia del grupo en todas las listas. */
  porcentaje: number | null;
  retardos: number;
  faltas: number;
}

/** Resumen del curso: listas tomadas y pendientes y la asistencia promedio del grupo. */
export function resumenCurso(
  grupo: Pick<Grupo, "id" | "alumnos">,
  sesiones: SesionClase[],
  registros: RegistroAsistencia[],
  hoy: string,
  minutos: number,
): ResumenCursoAsistencia {
  const pasadas = sesiones.filter((s) => !s.asueto && (s.fecha < hoy || (s.fecha === hoy && s.inicio <= minutos)));
  const tomadas = pasadas.filter((s) => registroDe(registros, grupo.id, s.fecha, s.inicio)).length;
  const total = { asistencia: 0, retardo: 0, falta: 0 };
  for (const r of registros.filter((x) => x.grupoId === grupo.id)) {
    const c = conteoLista(grupo, r);
    total.asistencia += c.asistencia;
    total.retardo += c.retardo;
    total.falta += c.falta;
  }
  return {
    pasadas: pasadas.length,
    tomadas,
    pendientes: pasadas.length - tomadas,
    porcentaje: porcentajeAsistencia(total),
    retardos: total.retardo,
    faltas: total.falta,
  };
}

/** Cambia la matrícula de un alumno en sus listas (cambio de datos en la lista de alumnos). */
export function renombrarMatriculaAsistencia(
  db: { asistencias?: RegistroAsistencia[] },
  grupoId: string,
  antes: string,
  despues: string,
) {
  for (const r of db.asistencias ?? []) if (r.grupoId === grupoId) for (const m of r.marcas) if (m.matricula === antes) m.matricula = despues;
}

/** Saca al alumno de las listas del curso (baja del alumno). */
export function quitarAlumnoDeAsistencia(
  db: { asistencias?: RegistroAsistencia[] },
  grupoId: string,
  matricula: string,
) {
  for (const r of db.asistencias ?? []) if (r.grupoId === grupoId) r.marcas = r.marcas.filter((m) => m.matricula !== matricula);
}

// ---------- Asistencia con QR ----------

/** Minutos después del inicio en que el QR todavía marca asistencia; después marca retardo. */
export const TOLERANCIA_QR = 10;
export const TOLERANCIAS_QR = [0, 5, 10, 15, 20, 30] as const;

/** Tolerancia válida que pide el profesor (o la de siempre). */
export function leerTolerancia(v: unknown): number {
  const n = Number(v);
  return (TOLERANCIAS_QR as readonly number[]).includes(n) ? n : TOLERANCIA_QR;
}

/** Asistencia si escanea antes de que pase la tolerancia; retardo después. */
export function estadoPorQr(inicio: number, minutosAhora: number, tolerancia: number = TOLERANCIA_QR): EstadoAsistencia {
  return minutosAhora <= inicio + tolerancia ? "asistencia" : "retardo";
}

/**
 * El alumno escaneó el QR de la sesión: crea la lista si aún no existe y le pone asistencia (o
 * retardo, pasada la tolerancia). Si ya tenía marca se respeta, salvo una falta, que cambia porque
 * el alumno sí llegó. Devuelve la marca que queda y si ya se había registrado antes con el QR.
 */
export function registrarPorQr(
  lista: RegistroAsistencia[],
  d: { grupo: Pick<Grupo, "id" | "alumnos">; fecha: string; inicio: number; fin: number; matricula: string; minutos: number; tolerancia: number; ahora?: Date },
): { estado: EstadoAsistencia; ya: boolean } {
  if (!d.grupo.alumnos.some((a) => a.matricula === d.matricula)) throw new ErrorAsistencia("noEncontrado");
  const hora = (d.ahora ?? new Date()).toISOString();
  let registro = registroDe(lista, d.grupo.id, d.fecha, d.inicio);
  if (!registro) {
    registro = { grupoId: d.grupo.id, fecha: d.fecha, inicio: d.inicio, fin: d.fin, marcas: [], metodo: "qr", qr: [], actualizadoEn: hora };
    lista.push(registro);
  }
  const qr = (registro.qr ??= []);
  const marca = registro.marcas.find((m) => m.matricula === d.matricula);
  const ya = qr.some((x) => x.matricula === d.matricula);
  if (ya && marca) return { estado: marca.estado, ya: true };
  if (!ya) qr.push({ matricula: d.matricula, hora });
  const estado = estadoPorQr(d.inicio, d.minutos, d.tolerancia);
  if (!marca) registro.marcas.push({ matricula: d.matricula, estado });
  else if (marca.estado === "falta") marca.estado = estado;
  registro.actualizadoEn = hora;
  return { estado: marca?.estado ?? estado, ya };
}

/**
 * Al guardar la lista, conserva las marcas de los alumnos que escanearon el QR mientras el profesor
 * la tenía abierta y que su pantalla todavía no conocía (las que sí conocía las decide él).
 */
export function conservarMarcasQr(enviadas: MarcaAsistencia[], previo: RegistroAsistencia | undefined, conocidos: Iterable<string>): MarcaAsistencia[] {
  const vistos = new Set(conocidos);
  const ya = new Set(enviadas.map((m) => m.matricula));
  const extra = (previo?.marcas ?? []).filter((m) => !ya.has(m.matricula) && !vistos.has(m.matricula) && previo?.qr?.some((q) => q.matricula === m.matricula));
  return [...enviadas, ...extra];
}

// ---------- Tabla tradicional (alumnos × sesiones) ----------

export interface SemanaAsistencia {
  /** Número de semana del curso, desde 1 (la semana en que cae la primera sesión). */
  numero: number;
  /** Lunes de esa semana (AAAA-MM-DD). */
  lunes: string;
  sesiones: SesionClase[];
}

/**
 * Agrupa las sesiones (ya ordenadas o no) por semana de lunes a domingo, para los encabezados de la
 * tabla de asistencia. Las semanas sin sesiones (p. ej. cada dos semanas) no salen, pero cuentan
 * en la numeración.
 */
export function semanasDeSesiones(sesiones: SesionClase[]): SemanaAsistencia[] {
  const orden = [...sesiones].sort((a, b) => a.fecha.localeCompare(b.fecha) || a.inicio - b.inicio);
  if (!orden.length) return [];
  // Lunes de la misma semana (lunesDe manda el fin de semana al lunes siguiente).
  const lunesDeSemana = (f: string) => sumarDias(f, 1 - diaSemana(f));
  const primerLunes = lunesDeSemana(orden[0].fecha);
  const semanas = new Map<string, SemanaAsistencia>();
  for (const s of orden) {
    const lunes = lunesDeSemana(s.fecha);
    let semana = semanas.get(lunes);
    if (!semana) {
      const numero = Math.round((Date.parse(`${lunes}T00:00:00Z`) - Date.parse(`${primerLunes}T00:00:00Z`)) / (7 * 86_400_000)) + 1;
      semana = { numero, lunes, sesiones: [] };
      semanas.set(lunes, semana);
    }
    semana.sesiones.push(s);
  }
  return [...semanas.values()];
}

/** Marca de cada alumno en cada sesión: mapa id de sesión → (matrícula → estado). */
export function marcasPorSesion(
  grupo: Pick<Grupo, "id">,
  sesiones: SesionClase[],
  registros: RegistroAsistencia[],
): Map<string, Map<string, EstadoAsistencia>> {
  const r = new Map<string, Map<string, EstadoAsistencia>>();
  for (const s of sesiones) {
    const reg = registroDe(registros, grupo.id, s.fecha, s.inicio);
    if (reg) r.set(s.id, new Map(reg.marcas.map((m) => [m.matricula, m.estado])));
  }
  return r;
}

/** Estado de una sesión en la tabla: con lista, de hoy, pendiente (ya pasó y sin lista), próxima o asueto. */
export function estadoSesion(
  s: SesionClase,
  hoy: string,
  minutos: number,
  conLista: boolean,
): "lista" | "asueto" | "pendiente" | "proxima" {
  if (conLista) return "lista";
  if (s.asueto) return "asueto";
  const futura = s.fecha > hoy || (s.fecha === hoy && s.inicio > minutos + 30);
  return futura ? "proxima" : "pendiente";
}

// ---------- Asistencia del alumno (solo la suya) ----------

/** Cómo le fue al alumno en una sesión: su marca, o por qué no tiene (sin lista, próxima, asueto). */
export type EstadoSesionAlumno = EstadoAsistencia | "sinMarca" | "sinLista" | "proxima" | "asueto";

export interface SesionAlumno extends SesionClase {
  estado: EstadoSesionAlumno;
}

export interface AsistenciaAlumno {
  semanas: { numero: number; lunes: string; sesiones: SesionAlumno[] }[];
  asistencia: number;
  retardo: number;
  falta: number;
  /** Listas tomadas en que el alumno no tiene marca. */
  sinMarca: number;
  /** Sesiones con su marca (asistencias + retardos + faltas). */
  conMarca: number;
  /** Sesiones que ya pasaron sin lista del profesor. */
  sinLista: number;
  /** % de asistencia: (asistencias + retardos) / sesiones con marca, igual que en la tabla del profesor. */
  porcentaje: number | null;
}

/**
 * Asistencia de UN alumno en el curso: cada sesión con su propia marca y sus totales. Solo lee la
 * marca de esa matrícula; nunca devuelve las de los demás alumnos.
 */
export function asistenciaDeAlumno(
  grupo: Pick<Grupo, "id">,
  sesiones: SesionClase[],
  registros: RegistroAsistencia[],
  matricula: string,
  hoy: string,
  minutos: number,
): AsistenciaAlumno {
  const r: AsistenciaAlumno = { semanas: [], asistencia: 0, retardo: 0, falta: 0, sinMarca: 0, conMarca: 0, sinLista: 0, porcentaje: null };
  const propias = new Map<string, SesionAlumno>();
  for (const s of sesiones) {
    const reg = registroDe(registros, grupo.id, s.fecha, s.inicio);
    let estado: EstadoSesionAlumno;
    if (reg) {
      estado = reg.marcas.find((m) => m.matricula === matricula)?.estado ?? "sinMarca";
    } else {
      const e = estadoSesion(s, hoy, minutos, false);
      estado = e === "pendiente" ? "sinLista" : e === "asueto" ? "asueto" : "proxima";
    }
    if (estado === "asistencia" || estado === "retardo" || estado === "falta" || estado === "sinMarca" || estado === "sinLista") r[estado]++;
    propias.set(s.id, { ...s, estado });
  }
  r.conMarca = r.asistencia + r.retardo + r.falta;
  r.porcentaje = porcentajeAsistencia(r);
  r.semanas = semanasDeSesiones(sesiones).map((w) => ({ ...w, sesiones: w.sesiones.map((s) => propias.get(s.id)!) }));
  return r;
}
