// Insignias, puntos y premios de un curso. Todo se calcula con código a partir de lo que ya pasó en
// la plataforma (entregas, calificaciones publicadas, asistencia, autoestudio, asesorías, Pascal y
// días activos); el profesor solo otorga a mano las insignias "manuales" y los ajustes de puntos.
// Idea (inspirada en guías de gamificación): los PUNTOS miden el esfuerzo de cada día y se gastan en
// premios; las INSIGNIAS reconocen logros con niveles (bronce, plata, oro, diamante) y no se gastan.
import { calificacion, calificacionCalculada, escalaDe } from "./estadisticas";
import { esPlataforma } from "./plataforma";
import type {
  Actividad,
  BaseDeDatos,
  CanjePremio,
  DisparadorInsignia,
  Entrega,
  EventoPuntos,
  InsigniaCurso,
  LogrosCurso,
  NivelInsignia,
  PremioCurso,
  TipoPremio,
} from "./tipos";

// ---------- Catálogos fijos ----------

export const NOMBRES_NIVEL = ["Bronce", "Plata", "Oro", "Diamante"] as const;
export const MAX_NIVELES = 4;

/** Colores de las medallas: degradado de arriba abajo y anillo. */
export const COLORES_INSIGNIA: Record<string, { de: string; a: string; anillo: string; nombre: string }> = {
  rojo: { de: "#fb7185", a: "#e11d48", anillo: "#9f1239", nombre: "Rojo" },
  naranja: { de: "#fdba74", a: "#ea580c", anillo: "#9a3412", nombre: "Naranja" },
  ambar: { de: "#fcd34d", a: "#d97706", anillo: "#92400e", nombre: "Ámbar" },
  verde: { de: "#86efac", a: "#16a34a", anillo: "#166534", nombre: "Verde" },
  turquesa: { de: "#5eead4", a: "#0d9488", anillo: "#115e59", nombre: "Turquesa" },
  azul: { de: "#7dd3fc", a: "#2563eb", anillo: "#1e3a8a", nombre: "Azul" },
  indigo: { de: "#a5b4fc", a: "#4f46e5", anillo: "#312e81", nombre: "Índigo" },
  morado: { de: "#d8b4fe", a: "#9333ea", anillo: "#581c87", nombre: "Morado" },
  rosa: { de: "#f9a8d4", a: "#db2777", anillo: "#831843", nombre: "Rosa" },
  dorado: { de: "#fde68a", a: "#ca8a04", anillo: "#713f12", nombre: "Dorado" },
};

/** Color del metal de cada nivel (estrellas bajo la medalla). */
export const COLOR_NIVEL = ["#c2783f", "#94a3b8", "#eab308", "#38bdf8"] as const;

export const DISPARADORES: Record<DisparadorInsignia, { nombre: string; unidad: string; ayuda: string }> = {
  entregas: { nombre: "Actividades entregadas", unidad: "entregas", ayuda: "Cada actividad del profesor que el alumno entrega." },
  puntuales: { nombre: "Entregas a tiempo", unidad: "a tiempo", ayuda: "Entregas antes del cierre (o el día de la actividad si no tiene cierre)." },
  anticipadas: { nombre: "Entregas anticipadas", unidad: "anticipadas", ayuda: "Entregas al menos 24 h antes del cierre." },
  excelentes: { nombre: "Calificaciones altas", unidad: "altas", ayuda: "Actividades con calificación publicada igual o mayor al umbral." },
  perfectas: { nombre: "Calificaciones perfectas", unidad: "perfectas", ayuda: "Actividades con 100 % publicado." },
  mejora: { nombre: "Mejora en reintento", unidad: "mejoras", ayuda: "Actividades donde el último intento superó al primero." },
  asistencias: { nombre: "Asistencias", unidad: "asistencias", ayuda: "Sesiones con asistencia o retardo en la lista." },
  racha_asistencia: { nombre: "Racha de asistencia", unidad: "seguidas", ayuda: "Sesiones seguidas con asistencia puntual (sin retardo ni falta)." },
  autoestudio: { nombre: "Autoestudio terminado", unidad: "terminadas", ayuda: "Actividades de Mis actividades completadas." },
  pascal: { nombre: "Preguntas a Pascal", unidad: "preguntas", ayuda: "Preguntas hechas en el chat de Pascal del curso." },
  asesorias: { nombre: "Asesorías realizadas", unidad: "asesorías", ayuda: "Asesorías con el profesor marcadas como realizadas." },
  dias_activos: { nombre: "Días activos", unidad: "días", ayuda: "Días distintos en que el alumno abrió actividades del curso." },
  manual: { nombre: "La otorga el profesor", unidad: "veces", ayuda: "Solo cuenta cuando el profesor la otorga (p. ej. ayudar a un compañero)." },
};

export const EVENTOS_PUNTOS: Record<EventoPuntos, { nombre: string; ayuda: string }> = {
  entrega: { nombre: "Entregar una actividad", ayuda: "Cada actividad del profesor entregada." },
  puntual: { nombre: "Entregar a tiempo", ayuda: "Además, si llegó antes del cierre." },
  anticipada: { nombre: "Entregar con 24 h de anticipación", ayuda: "Además, si llegó un día antes del cierre." },
  excelente: { nombre: "Calificación alta (≥ 90 %)", ayuda: "Cada calificación publicada de 90 % o más." },
  asistencia: { nombre: "Asistir a clase", ayuda: "Cada sesión con asistencia o retardo." },
  autoestudio: { nombre: "Terminar autoestudio", ayuda: "Cada actividad de Mis actividades completada." },
  asesoria: { nombre: "Asesoría realizada", ayuda: "Cada asesoría con el profesor." },
};

export const TIPOS_PREMIO: Record<TipoPremio, { nombre: string; ayuda: string }> = {
  intento_extra: { nombre: "Intento extra", ayuda: "Al entregarlo, la app suma un intento a la actividad en plataforma que eligió el alumno." },
  puntos_extra: { nombre: "Puntos extra", ayuda: "El profesor ajusta la calificación en el cuaderno." },
  ayudar: { nombre: "Ayudar a un compañero", ayuda: "El alumno será tutor; el profesor puede otorgarle después «Buen compañero»." },
  prorroga: { nombre: "Prórroga", ayuda: "Más tiempo para entregar una actividad." },
  comodin: { nombre: "Comodín", ayuda: "Por ejemplo, no contar la calificación más baja de tareas." },
  elegir: { nombre: "Elegir", ayuda: "El alumno elige algo de la clase (tema, equipo, música…)." },
  reconocimiento: { nombre: "Reconocimiento", ayuda: "Reconocimiento público en clase." },
  otro: { nombre: "Otro", ayuda: "Premio libre del profesor." },
};

/** Rangos del alumno por puntos ganados (temática de Pascal, el golden retriever). */
export const RANGOS = [
  { desde: 0, nombre: "Cachorro curioso", icono: "huella" },
  { desde: 100, nombre: "Olfateador", icono: "nariz" },
  { desde: 250, nombre: "Rastreador veloz", icono: "rayo" },
  { desde: 500, nombre: "Sabueso sabio", icono: "foco" },
  { desde: 900, nombre: "Guardián dorado", icono: "escudo" },
  { desde: 1400, nombre: "Leyenda de la manada", icono: "corona" },
] as const;

export const ICONOS_INSIGNIA = [
  "huella", "hueso", "cohete", "reloj", "sol", "estrella", "diana", "fenix", "presente", "llama",
  "libro", "pascal", "brujula", "calendario", "manos", "chispa", "corona", "corazon", "rayo", "escudo",
  "trofeo", "montana", "foco", "nariz", "medalla",
] as const;

export const ICONOS_PREMIO = [
  "boleto", "mas", "manos", "reloj_mas", "comodin", "musica", "brujula", "megafono", "hueso", "trofeo", "estrella", "corona",
] as const;

// ---------- Matriz recomendada ----------

const niv = (...pares: [number, number][]): NivelInsignia[] => pares.map(([meta, puntos]) => ({ meta, puntos }));

/** Catálogo recomendado para un curso: el profesor puede editarlo, apagar insignias o crear las suyas. */
export function insigniasRecomendadas(): InsigniaCurso[] {
  const i = (id: string, nombre: string, lema: string, icono: string, color: string, disparador: DisparadorInsignia, niveles: NivelInsignia[], umbral?: number): InsigniaCurso => ({
    id,
    nombre,
    lema,
    icono,
    color,
    disparador,
    niveles,
    activa: true,
    ...(umbral ? { umbral } : {}),
  });
  return [
    i("primer-ladrido", "Primer ladrido", "¡Entregaste tu primera actividad! Pascal mueve la cola.", "huella", "ambar", "entregas", niv([1, 20])),
    i("cola-que-no-para", "Cola que no para", "Entregas y entregas: la constancia es tu superpoder.", "cohete", "naranja", "entregas", niv([5, 50], [10, 100], [20, 200])),
    i("reloj-suizo", "Reloj suizo", "Siempre a tiempo, ni un minuto tarde.", "reloj", "azul", "puntuales", niv([3, 30], [8, 80], [15, 150])),
    i("madrugador", "Madrugador", "Entregas con un día de ventaja. ¡Ni Pascal despierta tan temprano!", "sol", "dorado", "anticipadas", niv([2, 30], [5, 75], [10, 150])),
    i("olfato-de-10", "Olfato de 10", "Calificaciones de 90 % o más: hueles las respuestas correctas.", "estrella", "morado", "excelentes", niv([1, 40], [5, 120], [10, 250]), 90),
    i("hueso-de-oro", "Hueso de oro", "¡100 % perfecto! El premio más sabroso.", "hueso", "dorado", "perfectas", niv([1, 60], [3, 150], [6, 300])),
    i("ave-fenix", "Ave fénix", "Te equivocaste, volviste a intentarlo y mejoraste.", "fenix", "rojo", "mejora", niv([1, 40], [3, 90], [5, 150])),
    i("siempre-presente", "Siempre presente", "Llegas a clase: la mitad del aprendizaje es estar.", "presente", "verde", "asistencias", niv([10, 30], [25, 80], [40, 150])),
    i("racha-imparable", "Racha imparable", "Clases seguidas sin faltar ni llegar tarde.", "llama", "naranja", "racha_asistencia", niv([5, 40], [10, 100], [20, 200])),
    i("explorador-autodidacta", "Explorador autodidacta", "Estudias por tu cuenta en Mis actividades.", "brujula", "turquesa", "autoestudio", niv([1, 25], [5, 80], [12, 200])),
    i("amigo-de-pascal", "Amigo de Pascal", "Le preguntas a Pascal cuando tienes dudas.", "pascal", "ambar", "pascal", niv([3, 15], [10, 40], [25, 90])),
    i("buscador-de-consejo", "Buscador de consejo", "Pides asesoría: los sabios preguntan.", "foco", "indigo", "asesorias", niv([1, 30], [3, 80])),
    i("huellita-diaria", "Huellita diaria", "Días distintos estudiando en la plataforma.", "calendario", "azul", "dias_activos", niv([5, 25], [15, 75], [30, 150])),
    i("buen-companero", "Buen compañero", "Ayudaste a alguien de tu grupo a entender un tema.", "manos", "rosa", "manual", niv([1, 50], [3, 120], [5, 200])),
    i("chispa-creativa", "Chispa creativa", "Una idea original que sorprendió a la clase.", "chispa", "morado", "manual", niv([1, 50], [3, 120])),
    i("lider-de-manada", "Líder de manada", "Guiaste a tu equipo hacia la meta.", "corona", "rojo", "manual", niv([1, 50], [3, 120])),
    i("corazon-valiente", "Corazón valiente", "No te rendiste aunque el tema estaba difícil.", "corazon", "rosa", "manual", niv([1, 60], [2, 120])),
  ];
}

export function premiosRecomendados(): PremioCurso[] {
  const p = (id: string, nombre: string, descripcion: string, icono: string, tipo: TipoPremio, costo: number, maxPorAlumno?: number): PremioCurso => ({
    id,
    nombre,
    descripcion,
    icono,
    tipo,
    costo,
    activo: true,
    ...(maxPorAlumno ? { maxPorAlumno } : {}),
  });
  return [
    p("segunda-oportunidad", "Segunda oportunidad", "Un intento adicional en un quiz o examen en plataforma.", "boleto", "intento_extra", 250, 2),
    p("medio-punto", "Medio punto extra", "+0.5 en la actividad que elijas (o +5 sobre 100).", "mas", "puntos_extra", 300, 2),
    p("tutor-por-un-dia", "Tutor por un día", "Ayuda a un compañero en clase; si le va bien, ganas «Buen compañero».", "manos", "ayudar", 150),
    p("prorroga-24h", "Prórroga de 24 h", "Un día más para entregar una actividad.", "reloj_mas", "prorroga", 200, 1),
    p("comodin-tarea", "Comodín de tarea", "No cuenta tu calificación más baja de tareas.", "comodin", "comodin", 600, 1),
    p("dj-del-salon", "DJ del salón", "Eliges la música durante el trabajo en clase.", "musica", "elegir", 120),
    p("elige-el-tema", "Elige el tema", "Propones el tema o el ejemplo de la próxima práctica.", "brujula", "elegir", 180),
    p("grito-de-gloria", "Grito de gloria", "Pascal y el profesor te reconocen frente al grupo.", "megafono", "reconocimiento", 100),
  ];
}

export const PUNTOS_RECOMENDADOS: Record<EventoPuntos, number> = {
  entrega: 5,
  puntual: 5,
  anticipada: 5,
  excelente: 10,
  asistencia: 2,
  autoestudio: 5,
  asesoria: 5,
};

/** Configuración nueva de un curso con la matriz recomendada (apagada hasta que el profesor la active). */
export function logrosRecomendados(grupoId: string): LogrosCurso {
  return {
    grupoId,
    activo: false,
    insignias: insigniasRecomendadas(),
    premios: premiosRecomendados(),
    puntos: { ...PUNTOS_RECOMENDADOS },
    otorgadas: [],
    ajustes: [],
    canjes: [],
    vistas: {},
  };
}

/** Configuración guardada del curso, o la recomendada si aún no tiene. */
export function logrosDe(db: Pick<BaseDeDatos, "logros">, grupoId: string): LogrosCurso {
  return db.logros?.find((l) => l.grupoId === grupoId) ?? logrosRecomendados(grupoId);
}

/** La configuración del curso dentro de la base (la crea con la matriz recomendada si falta). */
export function logrosParaModificar(db: BaseDeDatos, grupoId: string): LogrosCurso {
  db.logros ??= [];
  let l = db.logros.find((x) => x.grupoId === grupoId);
  if (!l) {
    l = logrosRecomendados(grupoId);
    db.logros.push(l);
  }
  return l;
}

// ---------- Contadores del alumno ----------

export type DatosLogros = Pick<BaseDeDatos, "actividades" | "entregas" | "asistencias" | "autoactividades" | "consultasPascal" | "asesorias" | "accesos">;

/** Fechas (ISO) de cada vez que ocurrió algo; su número es el avance. */
export type Contadores = Record<DisparadorInsignia, string[]> & { racha: { maxima: number; actual: number; alcanzada: string[] } };

const DIA_MS = 86_400_000;

function fechaEntrega(e: Entrega): string | undefined {
  return e.primeraEntregaEn ?? e.entregadaEn;
}

/** true si la entrega llegó antes del cierre (o el día de la actividad si no tiene cierre). */
export function esPuntual(act: Pick<Actividad, "envioHasta" | "fechaAplicacion">, fecha: string): boolean {
  if (act.envioHasta) return fecha <= act.envioHasta;
  return fecha.slice(0, 10) <= act.fechaAplicacion;
}

/** true si llegó al menos 24 h antes del cierre (solo actividades con cierre). */
export function esAnticipada(act: Pick<Actividad, "envioHasta">, fecha: string): boolean {
  if (!act.envioHasta) return false;
  return Date.parse(act.envioHasta) - Date.parse(fecha) >= DIA_MS;
}

/** Calificación publicada al alumno en %, o null si aún no la ve. */
export function porcentajePublicado(act: Actividad, e: Entrega, ahora: Date): number | null {
  if (e.estado !== "aprobada") return null;
  if (act.resultadosDesde && Date.parse(act.resultadosDesde) > ahora.getTime()) return null;
  return (calificacion(act, e) / escalaDe(act)) * 100;
}

/** true si el último intento de una actividad en plataforma superó al primero. */
export function mejoroEnReintento(act: Actividad, e: Entrega): boolean {
  const primero = e.intentosPrevios?.[0];
  if (!primero) return false;
  const inicial = calificacionCalculada(act, { ...e, resultados: primero.resultados });
  return calificacion(act, e) > inicial;
}

/**
 * Todo lo que cuenta para las insignias de un alumno en un curso. Solo usa sus propios datos
 * (matrícula en el curso y su cuenta para Pascal), nunca los de sus compañeros.
 */
export function contadoresAlumno(
  datos: DatosLogros,
  grupoId: string,
  matricula: string,
  logros: Pick<LogrosCurso, "otorgadas" | "insignias">,
  alumnoId?: string,
  ahora: Date = new Date(),
  umbralExcelente = 90,
): Contadores & { porInsignia: Record<string, string[]> } {
  const c: Contadores = {
    entregas: [],
    puntuales: [],
    anticipadas: [],
    excelentes: [],
    perfectas: [],
    mejora: [],
    asistencias: [],
    racha_asistencia: [],
    autoestudio: [],
    pascal: [],
    asesorias: [],
    dias_activos: [],
    manual: [],
    racha: { maxima: 0, actual: 0, alcanzada: [] },
  };
  const actividades = new Map(datos.actividades.filter((a) => a.grupoId === grupoId).map((a) => [a.id, a]));
  // Porcentajes publicados por actividad (para insignias de "excelentes" con otro umbral).
  const publicados: { pct: number; fecha: string }[] = [];
  for (const e of datos.entregas) {
    if (e.matricula !== matricula || e.estado === "sin_entregar") continue;
    const act = actividades.get(e.actividadId);
    const fecha = act && fechaEntrega(e);
    if (!act || !fecha) continue;
    c.entregas.push(fecha);
    if (esPuntual(act, fecha)) c.puntuales.push(fecha);
    if (esAnticipada(act, fecha)) c.anticipadas.push(fecha);
    const pct = porcentajePublicado(act, e, ahora);
    if (pct !== null) {
      const cuando = e.evaluadaEn ?? fecha;
      publicados.push({ pct, fecha: cuando });
      if (pct >= umbralExcelente) c.excelentes.push(cuando);
      if (pct >= 100) c.perfectas.push(cuando);
      if (mejoroEnReintento(act, e)) c.mejora.push(cuando);
    }
  }
  // Asistencia en orden de sesiones: total y la racha más larga de asistencias puntuales.
  const listas = (datos.asistencias ?? []).filter((r) => r.grupoId === grupoId).sort((a, b) => (a.fecha === b.fecha ? a.inicio - b.inicio : a.fecha < b.fecha ? -1 : 1));
  for (const r of listas) {
    const marca = r.marcas.find((m) => m.matricula === matricula);
    if (!marca) continue;
    const fecha = `${r.fecha}T12:00:00.000Z`;
    if (marca.estado !== "falta") c.asistencias.push(fecha);
    if (marca.estado === "asistencia") {
      c.racha.actual += 1;
      if (c.racha.actual > c.racha.maxima) {
        c.racha.maxima = c.racha.actual;
        c.racha.alcanzada.push(fecha);
      }
    } else c.racha.actual = 0;
  }
  // La racha avanza con su máximo: la fecha de la n-ésima es cuándo alcanzó n seguidas.
  c.racha_asistencia = c.racha.alcanzada;
  for (const a of datos.autoactividades ?? []) {
    if (a.grupoId === grupoId && a.matricula === matricula && a.estado === "completada") c.autoestudio.push(a.completadaEn ?? a.creadaEn);
  }
  if (alumnoId) for (const q of datos.consultasPascal ?? []) if (q.grupoId === grupoId && q.alumnoId === alumnoId) c.pascal.push(q.fecha);
  for (const s of datos.asesorias ?? []) if (s.grupoId === grupoId && s.matricula === matricula && s.estado === "realizada") c.asesorias.push(s.cerradaEn ?? `${s.fecha}T12:00:00.000Z`);
  const dias = new Set<string>();
  for (const x of datos.accesos ?? []) if (x.grupoId === grupoId && x.matricula === matricula) dias.add(x.dia);
  c.dias_activos = [...dias].map((d) => `${d}T12:00:00.000Z`);
  for (const k of Object.keys(c) as (keyof Contadores)[]) if (Array.isArray(c[k])) (c[k] as string[]).sort();
  // Por insignia: las manuales cuentan sus otorgamientos; "excelentes" usa su propio umbral.
  const porInsignia: Record<string, string[]> = {};
  for (const ins of logros.insignias) {
    if (ins.disparador === "manual") porInsignia[ins.id] = logros.otorgadas.filter((o) => o.insigniaId === ins.id && o.matricula === matricula).map((o) => o.fecha).sort();
    else if (ins.disparador === "excelentes" && (ins.umbral ?? 90) !== umbralExcelente)
      porInsignia[ins.id] = publicados.filter((p) => p.pct >= (ins.umbral ?? 90)).map((p) => p.fecha).sort();
    else porInsignia[ins.id] = c[ins.disparador];
  }
  return { ...c, porInsignia };
}

// ---------- Marcador del alumno ----------

export interface AvanceInsignia {
  insignia: InsigniaCurso;
  /** Cuántas veces lleva. */
  avance: number;
  /** Niveles alcanzados (0 = ninguno). */
  nivel: number;
  /** Fecha en que alcanzó cada nivel. */
  fechas: string[];
  /** Meta del siguiente nivel (undefined si ya tiene todos). */
  siguiente?: number;
  /** Puntos que ya le dio. */
  puntos: number;
}

export interface Marcador {
  insignias: AvanceInsignia[];
  puntos: { eventos: number; insignias: number; ajustes: number; ganados: number; gastados: number; disponibles: number };
  /** Puntos por cada acción (para el desglose). */
  porEvento: Record<EventoPuntos, { veces: number; puntos: number }>;
  rango: { indice: number; nombre: string; icono: string; desde: number; siguiente?: { nombre: string; desde: number } };
  /** Insignias con al menos un nivel. */
  ganadas: number;
  /** Niveles alcanzados en total (para el tablero del grupo). */
  niveles: number;
}

export function avanceInsignia(ins: InsigniaCurso, fechas: string[]): AvanceInsignia {
  const metas = ins.niveles;
  let nivel = 0;
  const alcanzadas: string[] = [];
  for (const n of metas) {
    if (fechas.length >= n.meta) {
      nivel += 1;
      alcanzadas.push(fechas[n.meta - 1]);
    } else break;
  }
  return {
    insignia: ins,
    avance: fechas.length,
    nivel,
    fechas: alcanzadas,
    siguiente: metas[nivel]?.meta,
    puntos: metas.slice(0, nivel).reduce((s, n) => s + n.puntos, 0),
  };
}

export function rangoDe(puntos: number): Marcador["rango"] {
  let i = 0;
  RANGOS.forEach((r, j) => {
    if (puntos >= r.desde) i = j;
  });
  const r = RANGOS[i];
  const s = RANGOS[i + 1];
  return { indice: i, nombre: r.nombre, icono: r.icono, desde: r.desde, ...(s ? { siguiente: { nombre: s.nombre, desde: s.desde } } : {}) };
}

/** Puntos de los canjes que siguen apartados (pedidos o entregados; los rechazados se devuelven). */
export function puntosGastados(canjes: CanjePremio[], matricula: string): number {
  return canjes.filter((c) => c.matricula === matricula && c.estado !== "rechazado").reduce((s, c) => s + c.costo, 0);
}

export function marcadorAlumno(
  datos: DatosLogros,
  logros: LogrosCurso,
  matricula: string,
  alumnoId?: string,
  ahora: Date = new Date(),
): Marcador {
  const c = contadoresAlumno(datos, logros.grupoId, matricula, logros, alumnoId, ahora);
  const insignias = logros.insignias.filter((i) => i.activa).map((i) => avanceInsignia(i, c.porInsignia[i.id] ?? []));
  const veces: Record<EventoPuntos, number> = {
    entrega: c.entregas.length,
    puntual: c.puntuales.length,
    anticipada: c.anticipadas.length,
    excelente: c.excelentes.length,
    asistencia: c.asistencias.length,
    autoestudio: c.autoestudio.length,
    asesoria: c.asesorias.length,
  };
  const porEvento = Object.fromEntries(
    (Object.keys(veces) as EventoPuntos[]).map((k) => [k, { veces: veces[k], puntos: veces[k] * Math.max(0, logros.puntos[k] ?? 0) }]),
  ) as Marcador["porEvento"];
  const eventos = Object.values(porEvento).reduce((s, x) => s + x.puntos, 0);
  const deInsignias = insignias.reduce((s, x) => s + x.puntos, 0);
  const ajustes = logros.ajustes.filter((a) => a.matricula === matricula).reduce((s, a) => s + a.puntos, 0);
  const ganados = Math.max(0, eventos + deInsignias + ajustes);
  const gastados = puntosGastados(logros.canjes, matricula);
  return {
    insignias,
    puntos: { eventos, insignias: deInsignias, ajustes, ganados, gastados, disponibles: Math.max(0, ganados - gastados) },
    porEvento,
    rango: rangoDe(ganados),
    ganadas: insignias.filter((i) => i.nivel > 0).length,
    niveles: insignias.reduce((s, i) => s + i.nivel, 0),
  };
}

/** Claves "id:nivel" de los niveles alcanzados que el alumno aún no celebra con Pascal. */
export function porCelebrar(m: Marcador, vistas: string[] | undefined): AvanceInsignia[] {
  const visto = new Set(vistas ?? []);
  return m.insignias.filter((i) => i.nivel > 0 && !visto.has(claveNivel(i.insignia.id, i.nivel)));
}

export function claveNivel(id: string, nivel: number) {
  return `${id}:${nivel}`;
}

/** Todas las claves alcanzadas (para marcarlas como vistas). */
export function clavesAlcanzadas(m: Marcador): string[] {
  return m.insignias.flatMap((i) => Array.from({ length: i.nivel }, (_, k) => claveNivel(i.insignia.id, k + 1)));
}

// ---------- Pascal ----------

export interface ConsejoPascal {
  pose: "alegre" | "senala" | "corre" | "idea" | "guino" | "saluda" | "dormido";
  mensaje: string;
  /** Insignia que sugiere perseguir. */
  insigniaId?: string;
}

/** Insignia automática más cercana a su siguiente nivel (la que menos le falta en proporción). */
export function siguienteMeta(m: Marcador): AvanceInsignia | undefined {
  return m.insignias
    .filter((i) => i.siguiente !== undefined && i.insignia.disparador !== "manual")
    .sort((a, b) => (a.siguiente! - a.avance) / a.siguiente! - (b.siguiente! - b.avance) / b.siguiente! || a.siguiente! - a.avance - (b.siguiente! - b.avance))[0];
}

/** Lo que dice Pascal en el marcador del alumno, según lo que acaba de pasar y lo que le falta. */
export function consejoPascal(m: Marcador, nuevas: number, premioAlcance?: PremioCurso): ConsejoPascal {
  if (nuevas > 0) return { pose: "alegre", mensaje: nuevas === 1 ? "¡Guau, guau! ¡Ganaste una insignia nueva! Mira tu vitrina." : `¡Guau! ¡${nuevas} insignias nuevas! Estoy moviendo la cola sin parar.` };
  if (premioAlcance) return { pose: "guino", mensaje: `Psst… ya te alcanzan los puntos para «${premioAlcance.nombre}». ¿Lo canjeamos?` };
  const s = siguienteMeta(m);
  if (s) {
    const falta = s.siguiente! - s.avance;
    const nivel = NOMBRES_NIVEL[s.nivel] ?? "";
    const unidad = DISPARADORES[s.insignia.disparador].unidad;
    return {
      pose: falta <= 1 ? "corre" : "senala",
      mensaje:
        falta <= 1
          ? `¡Estás a ${falta === 1 ? "1" : falta} de «${s.insignia.nombre}» ${nivel}! Yo te acompaño.`
          : `Te faltan ${falta} ${unidad} para «${s.insignia.nombre}» ${nivel}. ¡Vamos paso a paso!`,
      insigniaId: s.insignia.id,
    };
  }
  if (m.ganadas === 0) return { pose: "saluda", mensaje: "¡Hola! Cada entrega, clase y pregunta te da puntos. ¡Olfateemos tu primera insignia!" };
  return { pose: "idea", mensaje: "¡Tienes todas las insignias automáticas al máximo! Ahora sorprende a tu profe para ganar las especiales." };
}

// ---------- Premios ----------

export type MotivoNoCanje = "inactivo" | "puntos" | "limite" | "actividad";

/** Veces que el alumno ya pidió el premio (sin contar los rechazados). */
export function vecesCanjeado(canjes: CanjePremio[], premioId: string, matricula: string) {
  return canjes.filter((c) => c.premioId === premioId && c.matricula === matricula && c.estado !== "rechazado").length;
}

export function motivoNoCanje(premio: PremioCurso, m: Marcador, canjes: CanjePremio[], matricula: string): MotivoNoCanje | undefined {
  if (!premio.activo) return "inactivo";
  if (premio.maxPorAlumno && vecesCanjeado(canjes, premio.id, matricula) >= premio.maxPorAlumno) return "limite";
  if (m.puntos.disponibles < premio.costo) return "puntos";
  return undefined;
}

/** Actividades donde se puede usar un intento extra: en plataforma, ya calificadas y con reactivos que admiten otro intento. */
export function actividadesParaIntento(datos: Pick<BaseDeDatos, "actividades" | "entregas">, grupoId: string, matricula: string): Actividad[] {
  return datos.actividades.filter((a) => {
    if (a.grupoId !== grupoId || !admiteIntentos(a)) return false;
    const e = datos.entregas.find((x) => x.actividadId === a.id && x.matricula === matricula);
    return !!e && (e.estado === "evaluada" || e.estado === "aprobada");
  });
}

/** true si la actividad puede tener más de un intento (en plataforma, sin ser solo verdadero/falso o sí/no). */
export function admiteIntentos(a: Pick<Actividad, "formato" | "contenido" | "reactivos">): boolean {
  if (!esPlataforma(a) || a.contenido) return false;
  return a.reactivos.some((r) => r.tipo !== "verdadero_falso" && r.tipo !== "si_no");
}

// ---------- Tablero del grupo ----------

export interface FilaTablero {
  matricula: string;
  nombre: string;
  marcador: Marcador;
  /** Posición por puntos ganados (empates comparten lugar). */
  lugar: number;
}

export function tableroGrupo(filas: { matricula: string; nombre: string; marcador: Marcador }[]): FilaTablero[] {
  const orden = [...filas].sort((a, b) => b.marcador.puntos.ganados - a.marcador.puntos.ganados || b.marcador.niveles - a.marcador.niveles || a.nombre.localeCompare(b.nombre, "es"));
  let lugar = 0;
  let anterior = -1;
  return orden.map((f, i) => {
    if (f.marcador.puntos.ganados !== anterior) {
      lugar = i + 1;
      anterior = f.marcador.puntos.ganados;
    }
    return { ...f, lugar };
  });
}

// ---------- Validación de lo que edita el profesor ----------

const entero = (v: unknown, min: number, max: number, defecto: number) => {
  const n = Math.round(Number(v));
  return Number.isFinite(n) ? Math.max(min, Math.min(max, n)) : defecto;
};
const texto = (v: unknown, max: number) => String(v ?? "").replace(/\s+/g, " ").trim().slice(0, max);

export function limpiarNiveles(niveles: unknown): NivelInsignia[] {
  const lista = Array.isArray(niveles) ? niveles : [];
  const limpios: NivelInsignia[] = [];
  for (const n of lista.slice(0, MAX_NIVELES)) {
    const meta = entero((n as NivelInsignia)?.meta, 1, 999, 1);
    const puntos = entero((n as NivelInsignia)?.puntos, 0, 5000, 0);
    // Las metas deben crecer: un nivel con meta igual o menor que el anterior se descarta.
    if (limpios.length && meta <= limpios.at(-1)!.meta) continue;
    limpios.push({ meta, puntos });
  }
  return limpios.length ? limpios : [{ meta: 1, puntos: 10 }];
}

export function limpiarInsignia(x: Partial<InsigniaCurso>, id: string): InsigniaCurso {
  const disparador = (x.disparador && x.disparador in DISPARADORES ? x.disparador : "manual") as DisparadorInsignia;
  return {
    id,
    nombre: texto(x.nombre, 40) || "Insignia nueva",
    lema: texto(x.lema, 140),
    icono: ICONOS_INSIGNIA.includes(x.icono as (typeof ICONOS_INSIGNIA)[number]) ? x.icono! : "medalla",
    color: x.color && x.color in COLORES_INSIGNIA ? x.color : "azul",
    disparador,
    niveles: limpiarNiveles(x.niveles),
    activa: x.activa !== false,
    ...(disparador === "excelentes" ? { umbral: entero(x.umbral, 50, 100, 90) } : {}),
  };
}

export function limpiarPremio(x: Partial<PremioCurso>, id: string): PremioCurso {
  const maximo = entero(x.maxPorAlumno, 0, 99, 0);
  return {
    id,
    nombre: texto(x.nombre, 40) || "Premio nuevo",
    descripcion: texto(x.descripcion, 160),
    icono: ICONOS_PREMIO.includes(x.icono as (typeof ICONOS_PREMIO)[number]) ? x.icono! : "estrella",
    tipo: (x.tipo && x.tipo in TIPOS_PREMIO ? x.tipo : "otro") as TipoPremio,
    costo: entero(x.costo, 1, 99_999, 100),
    activo: x.activo !== false,
    ...(maximo ? { maxPorAlumno: maximo } : {}),
  };
}

export function limpiarPuntos(x: Partial<Record<EventoPuntos, unknown>>): Record<EventoPuntos, number> {
  return Object.fromEntries((Object.keys(PUNTOS_RECOMENDADOS) as EventoPuntos[]).map((k) => [k, entero(x?.[k], 0, 1000, PUNTOS_RECOMENDADOS[k])])) as Record<EventoPuntos, number>;
}

/** Identificador para una insignia o premio nuevo, único en su lista. */
export function idNuevo(base: string, usados: string[]): string {
  const raiz =
    base
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 30) || "nuevo";
  let id = raiz;
  for (let i = 2; usados.includes(id); i++) id = `${raiz}-${i}`;
  return id;
}

/** Intentos extra que ganó el alumno en la entrega (premio "Segunda oportunidad"). */
export function intentosExtra(e: Pick<Entrega, "intentosExtra"> | undefined): number {
  return Math.max(0, Math.round(e?.intentosExtra ?? 0));
}
