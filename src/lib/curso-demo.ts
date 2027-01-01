// "Curso Demo 01": curso de demostración con todos los elementos de la plataforma para que un
// profesor nuevo los vea con datos (asignatura y temario, actividades de cada formato y tipo ya
// evaluadas, proyecto por etapas con equipos y planner, avisos, asesorías, asistencia, insignias,
// calendario y analíticas). Los alumnos son ficticios y no tienen correo: no sale ningún correo
// ni se gasta ningún crédito. Las fechas se calculan desde el día en que se crea el curso.
import crypto from "node:crypto";
import { entregasSimuladas, aleatorio, reactivosCinematica, reactivosVectores, PASOS_ESTANDAR } from "./datos-ejemplo";
import { nuevoCodigoCurso } from "./cuentas";
import { calificarSinIA } from "./plataforma";
import { logrosRecomendados } from "./logros";
import type {
  AccesoActividad,
  Actividad,
  Alumno,
  Asesoria,
  Asignatura,
  Aviso,
  BaseDeDatos,
  BloqueAgenda,
  EntregaProyecto,
  Entrega,
  EvaluacionProyecto,
  EventoCalendario,
  Grupo,
  Proyecto,
  Reactivo,
  RegistroAsistencia,
  RespuestaPlataforma,
  ResultadoReactivo,
  TareaPlanner,
  TiempoActividad,
} from "./tipos";

/** Nombre del curso de demostración (así lo pidió Omar). */
export const NOMBRE_CURSO_DEMO = "Curso Demo 01";

/** Alumnos ficticios del curso de demostración (sin correo: nunca reciben avisos por correo). */
const NOMBRES_DEMO = [
  "Ana Demo López",
  "Bruno Demo García",
  "Carla Demo Martínez",
  "Daniel Demo Hernández",
  "Elena Demo Sánchez",
  "Fernando Demo Ramírez",
  "Gabriela Demo Torres",
  "Hugo Demo Flores",
  "Isabel Demo Rivera",
  "Jorge Demo Morales",
];

export const ALUMNOS_DEMO: Alumno[] = NOMBRES_DEMO.map((nombre, i) => ({
  matricula: `DEMO${String(i + 1).padStart(2, "0")}`,
  nombre,
  correo: "",
}));

/** true si el curso es el de demostración. */
export function esCursoDemo(g: Pick<Grupo, "demo">): boolean {
  return Boolean(g.demo);
}

/** El Curso Demo 01 del profesor, si ya lo tiene. */
export function cursoDemoDe(db: Pick<BaseDeDatos, "grupos">, profesorId: string): Grupo | undefined {
  return db.grupos.find((g) => g.profesorId === profesorId && g.demo);
}

/** Fecha AAAA-MM-DD a `dias` del día base (negativo = antes). */
function dia(base: Date, dias: number): string {
  return new Date(base.getTime() + dias * 86_400_000).toISOString().slice(0, 10);
}

/** Fecha y hora ISO a `dias` del día base, a las `hora` (hora del centro de México, UTC-6). */
function momento(base: Date, dias: number, hora = 9, minutos = 0): string {
  const d = new Date(`${dia(base, dias)}T00:00:00.000Z`);
  return new Date(d.getTime() + ((hora + 6) * 60 + minutos) * 60_000).toISOString();
}

// ---------- Asignatura (temario) ----------

const UNIDADES_DEMO = [
  {
    nombre: "Unidad 1. Magnitudes y vectores",
    temas: [
      { nombre: "Magnitudes físicas", subtemas: ["Sistema Internacional de unidades", "Conversión de unidades"] },
      { nombre: "Vectores", subtemas: ["Magnitudes escalares y vectoriales", "Suma de vectores"] },
    ],
  },
  {
    nombre: "Unidad 2. Cinemática",
    temas: [
      { nombre: "MRU", subtemas: ["Velocidad", "Gráficas de posición"] },
      { nombre: "MRUA", subtemas: ["Aceleración", "Caída libre"] },
    ],
  },
  {
    nombre: "Unidad 3. Dinámica",
    temas: [
      { nombre: "Leyes de Newton", subtemas: ["Primera ley", "Segunda ley", "Tercera ley"] },
      { nombre: "Fuerzas", subtemas: ["Fricción", "Diagramas de cuerpo libre"] },
    ],
  },
];

// ---------- Reactivos de las actividades ----------

const reactivosDiagnostico: Reactivo[] = [
  {
    numero: 1,
    tipo: "opcion_multiple",
    enunciado: "¿Cuál es la unidad de la fuerza en el Sistema Internacional?",
    respuesta: "b) Newton",
    opciones: ["a) Joule", "b) Newton", "c) Watt", "d) Pascal"],
    puntos: 2,
    tema: "Sistema Internacional de unidades",
    habilidad: "Comprensión de conceptos",
    pagina: 1,
  },
  {
    numero: 2,
    tipo: "verdadero_falso",
    enunciado: "La masa es una magnitud vectorial.",
    respuesta: "F",
    puntos: 2,
    tema: "Magnitudes escalares y vectoriales",
    habilidad: "Comprensión de conceptos",
    pagina: 1,
  },
  {
    numero: 3,
    tipo: "numerica",
    enunciado: "Convierte 72 km/h a m/s (solo el número).",
    respuesta: "20",
    tolerancia: 0.1,
    puntos: 3,
    tema: "Conversión de unidades",
    habilidad: "Uso de fórmulas",
    pagina: 1,
  },
  {
    numero: 4,
    tipo: "si_no",
    enunciado: "¿La velocidad tiene magnitud y dirección?",
    respuesta: "Sí",
    puntos: 1,
    tema: "Magnitudes escalares y vectoriales",
    habilidad: "Comprensión de conceptos",
    pagina: 1,
  },
  {
    numero: 5,
    tipo: "seleccion_multiple",
    enunciado: "Selecciona todas las magnitudes vectoriales.",
    respuesta: "a, c",
    opciones: ["a) Desplazamiento", "b) Temperatura", "c) Aceleración", "d) Tiempo"],
    puntos: 2,
    tema: "Vectores",
    habilidad: "Comprensión de conceptos",
    pagina: 1,
  },
];

const reactivosNewton: Reactivo[] = [
  {
    numero: 1,
    tipo: "opcion_multiple",
    enunciado: "Si la fuerza neta sobre un cuerpo es cero, el cuerpo…",
    respuesta: "c) mantiene su velocidad constante",
    opciones: ["a) siempre está en reposo", "b) acelera", "c) mantiene su velocidad constante"],
    puntos: 2,
    tema: "Primera ley",
    habilidad: "Comprensión de conceptos",
    pagina: 1,
  },
  {
    numero: 2,
    tipo: "numerica",
    enunciado: "Una caja de 5 kg recibe una fuerza neta de 20 N. ¿Cuál es su aceleración en m/s²?",
    respuesta: "4",
    tolerancia: 0.05,
    puntos: 3,
    tema: "Segunda ley",
    habilidad: "Resolución de problemas",
    pagina: 1,
  },
  {
    numero: 3,
    tipo: "verdadero_falso",
    enunciado: "Las fuerzas de acción y reacción actúan sobre el mismo cuerpo.",
    respuesta: "F",
    puntos: 2,
    tema: "Tercera ley",
    habilidad: "Comprensión de conceptos",
    pagina: 1,
  },
  {
    numero: 4,
    tipo: "orden",
    enunciado: "Ordena los pasos para resolver un problema de dinámica.",
    respuesta: "b, a, c",
    opciones: ["a) Plantear ΣF = m·a", "b) Dibujar el diagrama de cuerpo libre", "c) Despejar y sustituir"],
    puntos: 3,
    tema: "Diagramas de cuerpo libre",
    habilidad: "Resolución de problemas",
    pagina: 1,
  },
];

const reactivosExamen: Reactivo[] = [
  {
    numero: 1,
    tipo: "opcion_multiple",
    enunciado: "En un MRU, la gráfica de posición contra tiempo es:",
    respuesta: "a) una recta inclinada",
    opciones: ["a) una recta inclinada", "b) una parábola", "c) una recta horizontal"],
    puntos: 2,
    tema: "Gráficas de posición",
    habilidad: "Interpretación de gráficas",
    pagina: 1,
  },
  {
    numero: 2,
    tipo: "desarrollo",
    enunciado: "Se deja caer una piedra desde 45 m. ¿Cuánto tarda en llegar al suelo? (g = 10 m/s²)",
    respuesta: "3 s",
    puntos: 4,
    tema: "Caída libre",
    habilidad: "Resolución de problemas",
    pagina: 1,
    pasos: PASOS_ESTANDAR,
    solucionPasos: ["h = 45 m,  g = 10 m/s²,  v₀ = 0", "h = ½·g·t²", "45 = ½(10)t²", "t² = 9", "t = 3 s"],
  },
  {
    numero: 3,
    tipo: "desarrollo",
    enunciado: "Un ciclista acelera de 2 m/s a 8 m/s en 3 s. Calcula su aceleración.",
    respuesta: "2 m/s²",
    puntos: 4,
    tema: "Aceleración",
    habilidad: "Resolución de problemas",
    pagina: 2,
    pasos: PASOS_ESTANDAR,
    solucionPasos: ["v₀ = 2 m/s,  v = 8 m/s,  t = 3 s", "a = (v − v₀) / t", "a = (8 − 2) / 3", "a = 6 / 3", "a = 2 m/s²"],
  },
];

const CRITERIOS_ENSAYO = [
  { nombre: "Ideas y ejemplos", porcentaje: 40, descripcion: "Relaciona al menos dos situaciones cotidianas con conceptos de física." },
  { nombre: "Uso del lenguaje científico", porcentaje: 30, descripcion: "Usa con precisión términos como velocidad, aceleración y fuerza." },
  { nombre: "Organización y ortografía", porcentaje: 30, descripcion: "Introducción, desarrollo y cierre; ortografía y puntuación correctas." },
];

// ---------- Respuestas simuladas en plataforma ----------

/** Respuesta de un alumno ficticio a un reactivo en plataforma: correcta con probabilidad `nivel`. */
function respuestaSimulada(r: Reactivo, nivel: number, azar: () => number): RespuestaPlataforma {
  const bien = azar() < nivel;
  switch (r.tipo) {
    case "opcion_multiple": {
      const correcta = r.respuesta.trim()[0];
      const otra = (r.opciones ?? []).map((o) => o.trim()[0]).find((l) => l !== correcta) ?? "a";
      return { numero: r.numero, seleccion: [bien ? correcta : otra] };
    }
    case "verdadero_falso":
      return { numero: r.numero, seleccion: [bien ? r.respuesta : r.respuesta === "V" ? "F" : "V"] };
    case "si_no":
      return { numero: r.numero, seleccion: [bien ? r.respuesta : r.respuesta === "Sí" ? "No" : "Sí"] };
    case "seleccion_multiple":
    case "orden": {
      const clave = r.respuesta.split(",").map((x) => x.trim());
      return { numero: r.numero, seleccion: bien ? clave : [...clave].reverse() };
    }
    case "numerica": {
      const n = Number(r.respuesta);
      return { numero: r.numero, texto: String(bien ? n : Math.round((n * 1.5 + 1) * 10) / 10) };
    }
    default:
      return { numero: r.numero, texto: "" };
  }
}

function resumen(act: Actividad, resultados: ResultadoReactivo[]) {
  const positivos: string[] = [];
  const mejoras: string[] = [];
  for (const r of act.reactivos) {
    const res = resultados.find((x) => x.numero === r.numero);
    if (!res) continue;
    if (res.puntosObtenidos >= r.puntos && positivos.length < 2) positivos.push(`Dominas el tema ${r.tema} (reactivo ${r.numero}).`);
    else if (res.puntosObtenidos < r.puntos && mejoras.length < 2) mejoras.push(`Repasa ${r.tema}: la respuesta correcta del reactivo ${r.numero} es ${r.respuesta}.`);
  }
  if (!positivos.length) positivos.push("Respondiste la actividad completa.");
  if (!mejoras.length) mejoras.push("¡Excelente! Sigue practicando para mantener tu nivel.");
  return { positivos, mejoras };
}

/** Entregas en plataforma de los alumnos ficticios (calificadas por código, sin IA). */
function entregasPlataforma(act: Actividad, alumnos: Alumno[], semilla: number, cuantos: number, fecha: string, estado: Entrega["estado"]): Entrega[] {
  const azar = aleatorio(semilla);
  return alumnos.slice(0, cuantos).map((al, i) => {
    const nivel = 0.45 + azar() * 0.55;
    const respuestas = act.reactivos.map((r) => respuestaSimulada(r, nivel, azar));
    const { resultados } = calificarSinIA(act, respuestas, {
      correcto: "Correcto.",
      correcta: "La respuesta correcta es {r}.",
      sinRespuesta: "Sin respuesta.",
    });
    const hora = `${fecha.slice(0, 10)}T${String(15 + (i % 8)).padStart(2, "0")}:${String((i * 7) % 60).padStart(2, "0")}:00.000Z`;
    return {
      actividadId: act.id,
      matricula: al.matricula,
      estado,
      paginasRecibidas: 0,
      respuestas,
      resultados,
      ...resumen(act, resultados),
      entregadaEn: hora,
      primeraEntregaEn: hora,
      evaluadaEn: hora,
    };
  });
}

/** Entregas del ensayo: criterios valorados y subrayados de ejemplo. */
function entregasEnsayo(act: Actividad, alumnos: Alumno[], semilla: number, fecha: string): Entrega[] {
  const azar = aleatorio(semilla);
  const r = act.reactivos[0];
  return alumnos.map((al, i) => {
    if (i >= alumnos.length - 2) {
      return { actividadId: act.id, matricula: al.matricula, estado: "sin_entregar", paginasRecibidas: 0, resultados: [], positivos: [], mejoras: [] };
    }
    const criterios = CRITERIOS_ENSAYO.map(() => [1, 0.75, 0.5][Math.floor(azar() * 3)]);
    const fraccion = CRITERIOS_ENSAYO.reduce((s, c, k) => s + (c.porcentaje / 100) * criterios[k], 0);
    const hora = `${fecha}T${String(16 + (i % 6)).padStart(2, "0")}:15:00.000Z`;
    return {
      actividadId: act.id,
      matricula: al.matricula,
      estado: "aprobada",
      paginasRecibidas: 1,
      resultados: [
        {
          numero: r.numero,
          puntosObtenidos: Math.round(fraccion * r.puntos * 4) / 4,
          respuestaLeida: "(texto manuscrito del alumno)",
          confianza: "media",
          comentario:
            criterios[1] < 1
              ? "Buenas ideas; usa con más precisión los términos «velocidad» y «aceleración»."
              : "Texto claro, con ejemplos cotidianos bien explicados.",
          criterios,
        },
      ],
      positivos: ["Relacionaste la física con situaciones de tu vida diaria."],
      mejoras: criterios[2] < 1 ? ["Cuida la ortografía y cierra con una conclusión propia."] : ["Agrega un ejemplo más con datos medibles."],
      entregadaEn: hora,
      primeraEntregaEn: hora,
      evaluadaEn: hora,
    };
  });
}

// ---------- Curso completo ----------

export interface CursoDemo {
  grupo: Grupo;
  asignatura: Asignatura;
  actividades: Actividad[];
  entregas: Entrega[];
  proyecto: Proyecto;
  entregasProyecto: EntregaProyecto[];
  evaluacionesProyecto: EvaluacionProyecto[];
  planner: TareaPlanner[];
  avisos: Aviso[];
  asesorias: Asesoria[];
  asistencias: RegistroAsistencia[];
  accesos: AccesoActividad[];
  tiempos: TiempoActividad[];
  eventos: EventoCalendario[];
  bloques: BloqueAgenda[];
  logros: NonNullable<BaseDeDatos["logros"]>[number];
}

/**
 * Arma el Curso Demo 01 de un profesor. `sufijo` hace únicos los ids; `codigos` son los códigos
 * de curso ya usados. Todo es determinista para un mismo día base y sufijo.
 */
export function armarCursoDemo(profesorId: string, ahora: Date, sufijo: string, codigos: Iterable<string>): CursoDemo {
  const base = new Date(`${ahora.toISOString().slice(0, 10)}T12:00:00Z`);
  const id = (x: string) => `demo01-${sufijo}-${x}`;
  const grupoId = `demo01-${sufijo}`;
  const asignaturaId = id("fisica");
  const alumnos = ALUMNOS_DEMO.map((a) => ({ ...a }));
  const inicio = dia(base, -35);
  const fin = dia(base, 85);
  const creada = momento(base, -36, 8);

  const asignatura: Asignatura = {
    id: asignaturaId,
    profesorId,
    nombre: "Física I (Demo)",
    nivel: "Bachillerato",
    unidades: UNIDADES_DEMO.map((u) => ({ nombre: u.nombre, temas: u.temas.map((t) => ({ ...t, subtemas: [...t.subtemas] })) })),
    origen: "texto",
    creadaEn: creada,
    actualizadaEn: creada,
    relaciones: [
      { a: "Unidad 1. Magnitudes y vectores › Vectores › Suma de vectores", b: "Unidad 3. Dinámica › Fuerzas › Diagramas de cuerpo libre", motivo: "Las fuerzas se suman como vectores" },
      { a: "Unidad 2. Cinemática › MRUA › Aceleración", b: "Unidad 3. Dinámica › Leyes de Newton › Segunda ley", motivo: "F = m·a" },
    ],
  };

  const grupo: Grupo = {
    id: grupoId,
    profesorId,
    codigo: nuevoCodigoCurso("Demo", codigos),
    nombre: NOMBRE_CURSO_DEMO,
    materia: "Física",
    ciclo: `${base.getUTCFullYear()}`,
    color: "turquesa",
    alumnos,
    inicio,
    fin,
    asignaturaId,
    horario: [
      { dia: 1, inicio: 8 * 60, fin: 9 * 60 },
      { dia: 3, inicio: 8 * 60, fin: 9 * 60 },
      { dia: 5, inicio: 8 * 60, fin: 9 * 60 },
    ],
    planEvaluacion: {
      pesos: [
        { etiqueta: "Tarea", porcentaje: 20 },
        { etiqueta: "Quiz", porcentaje: 20 },
        { etiqueta: "Ensayo", porcentaje: 10 },
        { etiqueta: "Actividad", porcentaje: 15 },
        { etiqueta: "Examen", porcentaje: 35 },
      ],
      actualizadoEn: creada,
    },
    pesoAutoestudio: 0,
    periodos: [
      { inicio, fin: dia(base, 25), porcentaje: 50 },
      { inicio: dia(base, 26), fin, porcentaje: 50 },
    ],
    demo: true,
  };

  const temario = (u: number, temas: string[], certificacion?: number) => ({
    asignaturaId,
    unidad: UNIDADES_DEMO[u].nombre,
    temas,
    ...(certificacion ? { certificacion: { minimo: certificacion } } : {}),
  });
  const comunes = { grupoId, demo: true, idioma: "es", escala: 100 as const, rubricaConfirmada: true };
  // Ya salieron (o no aplican) los avisos automáticos: el detonador no manda nada por el demo.
  const sinAvisos = { avisosAuto: { publicacion: creada, recordatorio: creada } };

  const diagnostico: Actividad = {
    ...comunes,
    ...sinAvisos,
    id: id("diagnostico"),
    titulo: "Quiz diagnóstico: magnitudes y unidades",
    descripcion: "Quiz en plataforma con opción múltiple, verdadero/falso, numérica, sí/no y selección múltiple. Se califica solo, sin IA.",
    etiqueta: "Quiz",
    color: "azul",
    formato: "plataforma",
    origen: "ia",
    temario: temario(0, ["Sistema Internacional de unidades", "Conversión de unidades", "Vectores"]),
    instruccionesAlumno: ["Responde cada pregunta en la app.", "Tienes 15 minutos y dos intentos."],
    fechaAplicacion: dia(base, -28),
    creadaEn: momento(base, -30, 9),
    envioDesde: momento(base, -29, 7),
    envioHasta: momento(base, -28, 22),
    tiempoMinutos: 15,
    intentos: 2,
    paginas: 1,
    estado: "publicada",
    reactivos: reactivosDiagnostico,
  };

  const vectores: Actividad = {
    ...comunes,
    ...sinAvisos,
    id: id("vectores"),
    titulo: "Actividad: magnitudes y suma de vectores",
    descripcion: "Hoja impresa: el alumno la resuelve a mano, le toma foto y la IA la evalúa con la rúbrica.",
    etiqueta: "Actividad",
    color: "verde",
    formato: "manuscrita",
    origen: "ia",
    temario: temario(0, ["Magnitudes escalares y vectoriales", "Suma de vectores"]),
    instruccionesAlumno: ["Escribe tu procedimiento en el cuadro de cada problema.", "Encierra tu resultado con unidades."],
    fechaAplicacion: dia(base, -21),
    creadaEn: momento(base, -23, 10),
    envioHasta: momento(base, -20, 22),
    paginas: 2,
    estado: "publicada",
    reactivos: reactivosVectores,
  };

  const cinematica: Actividad = {
    ...comunes,
    ...sinAvisos,
    id: id("cinematica"),
    titulo: "Tarea 1: MRU y MRUA",
    descripcion: "Tarea impresa con reactivos cerrados, problemas de desarrollo por pasos y una pregunta abierta.",
    etiqueta: "Tarea",
    color: "amarillo",
    formato: "manuscrita",
    origen: "ia",
    temario: temario(1, ["MRU", "MRUA", "Velocidad", "Aceleración"]),
    instruccionesAlumno: ["Resuelve en la hoja impresa.", "Toma una foto por página y súbela con el QR."],
    criterios: [
      { nombre: "Procedimiento", porcentaje: 60, descripcion: "Datos, ecuación, sustitución y desarrollo ordenados." },
      { nombre: "Resultado con unidades", porcentaje: 40, descripcion: "Resultado correcto con unidades del SI." },
    ],
    fechaAplicacion: dia(base, -12),
    creadaEn: momento(base, -14, 9),
    envioHasta: momento(base, -10, 22),
    paginas: 3,
    estado: "publicada",
    reactivos: reactivosCinematica,
  };

  const ensayo: Actividad = {
    ...comunes,
    ...sinAvisos,
    id: id("ensayo"),
    titulo: "Ensayo: la física en mi vida diaria",
    descripcion: "Producción escrita sin solución: se valora con criterios y la corrección va subrayada.",
    etiqueta: "Ensayo",
    color: "morado",
    formato: "manuscrita",
    origen: "ia",
    sinSolucion: true,
    estiloCorreccion: "subrayado",
    criterios: CRITERIOS_ENSAYO,
    temario: temario(1, ["MRU", "MRUA"]),
    instruccionesAlumno: ["Escribe una cuartilla a mano.", "Incluye al menos dos ejemplos de tu vida diaria."],
    fechaAplicacion: dia(base, -6),
    creadaEn: momento(base, -9, 11),
    envioHasta: momento(base, -5, 22),
    paginas: 1,
    estado: "publicada",
    reactivos: [
      {
        numero: 1,
        tipo: "abierto",
        enunciado: "Describe dos situaciones de tu vida diaria donde observes movimiento rectilíneo y explica qué tipo de movimiento es cada una.",
        respuesta: "Respuesta libre: dos situaciones explicadas con MRU o MRUA y sus conceptos.",
        puntos: 10,
        tema: "MRU y MRUA",
        habilidad: "Comunicación escrita",
        pagina: 1,
        lineas: 20,
      },
    ],
  };

  const newton: Actividad = {
    ...comunes,
    id: id("newton"),
    titulo: "Quiz: Leyes de Newton",
    descripcion: "Quiz en plataforma abierto ahora: con timer, dos intentos y versiones. Algunos alumnos ya respondieron.",
    etiqueta: "Quiz",
    color: "naranja",
    formato: "plataforma",
    origen: "ia",
    temario: temario(2, ["Primera ley", "Segunda ley", "Tercera ley", "Diagramas de cuerpo libre"]),
    instruccionesAlumno: ["Responde en la app.", "Tienes 20 minutos por intento."],
    fechaAplicacion: dia(base, 2),
    creadaEn: momento(base, -2, 9),
    envioDesde: momento(base, -1, 7),
    envioHasta: momento(base, 2, 22),
    tiempoMinutos: 20,
    intentos: 2,
    paginas: 1,
    estado: "esperando_entregas",
    reactivos: reactivosNewton,
    avisosAuto: { publicacion: momento(base, -1, 7) },
  };

  const examen: Actividad = {
    ...comunes,
    id: id("examen"),
    titulo: "Examen de la Unidad 2: Cinemática",
    descripcion: "Examen impreso de certificación de la unidad (mínimo 70 %). Aún no se aplica.",
    etiqueta: "Examen",
    color: "rojo",
    formato: "manuscrita",
    origen: "ia",
    temario: temario(1, ["Gráficas de posición", "Caída libre", "Aceleración"], 70),
    instruccionesAlumno: ["Resuelve sin calculadora programable.", "Escribe el procedimiento completo."],
    fechaAplicacion: dia(base, 12),
    creadaEn: momento(base, -1, 18),
    envioDesde: momento(base, 12, 7),
    envioHasta: momento(base, 13, 22),
    paginas: 2,
    estado: "esperando_entregas",
    reactivos: reactivosExamen,
  };

  const actividades = [diagnostico, vectores, cinematica, ensayo, newton, examen];

  const conFechas = (es: Entrega[], dias: number) =>
    es.map((e, i) => {
      if (e.estado === "sin_entregar") return e;
      const hora = momento(base, dias, 17 + (i % 5), (i * 11) % 60);
      return { ...e, estado: "aprobada" as const, entregadaEn: hora, primeraEntregaEn: hora, evaluadaEn: hora };
    });
  const entregas: Entrega[] = [
    ...entregasPlataforma(diagnostico, alumnos, 101, alumnos.length, dia(base, -28), "aprobada"),
    ...conFechas(entregasSimuladas(vectores, alumnos, 202, 1), -21),
    ...conFechas(entregasSimuladas(cinematica, alumnos, 303, 2), -11),
    ...entregasEnsayo(ensayo, alumnos, 404, dia(base, -6)),
    ...entregasPlataforma(newton, alumnos, 505, 4, dia(base, 0), "aprobada"),
  ];

  // ---------- Proyecto por etapas con equipos ----------
  const proyectoId = id("proyecto");
  const equipos = [
    { id: id("eq1"), nombre: "Equipo Galileo", matriculas: alumnos.slice(0, 4).map((a) => a.matricula) },
    { id: id("eq2"), nombre: "Equipo Curie", matriculas: alumnos.slice(4, 7).map((a) => a.matricula) },
    { id: id("eq3"), nombre: "Equipo Newton", matriculas: alumnos.slice(7).map((a) => a.matricula) },
  ];
  const niveles = (alto: string, bueno: string, suficiente: string, bajo: string) => [alto, bueno, suficiente, bajo];
  const proyecto: Proyecto = {
    id: proyectoId,
    grupoId,
    profesorId,
    titulo: "Reto: carrito impulsado por un globo",
    descripcion: "La escuela organiza una carrera de carritos impulsados por aire. Cada equipo diseña, construye y prueba su carrito.",
    objetivo: "Aplicar la cinemática y las leyes de Newton para diseñar un carrito que recorra la mayor distancia.",
    competencias: ["Trabajo en equipo", "Pensamiento científico", "Comunicación oral y escrita"],
    idioma: "es",
    creadoEn: momento(base, -25, 10),
    evaluadores: [],
    equipos,
    etapas: [
      {
        id: id("et1"),
        nombre: "Etapa inicial: propuesta de diseño",
        tipo: "reporte",
        instrucciones: "Entreguen un reporte con el boceto del carrito, los materiales y la ley de Newton que explica su movimiento.",
        fechaInicio: dia(base, -25),
        fecha: dia(base, -12),
        entregables: [{ id: id("en1"), nombre: "Reporte de diseño", descripcion: "Boceto, materiales y explicación física (PDF o Word)." }],
        peso: 30,
        porEquipo: true,
        conEvidencia: true,
        criterios: [
          { id: id("c1"), nombre: "Fundamento físico", descripcion: "Explica el movimiento con la tercera ley de Newton.", porcentaje: 50, niveles: niveles("Explicación completa y correcta", "Explicación correcta con detalles faltantes", "Explicación parcial", "No explica el fundamento") },
          { id: id("c2"), nombre: "Diseño y materiales", descripcion: "Boceto claro con medidas y lista de materiales.", porcentaje: 30, niveles: niveles("Boceto detallado y con medidas", "Boceto claro sin medidas", "Boceto incompleto", "Sin boceto") },
          { id: id("c3"), nombre: "Presentación del reporte", descripcion: "Orden, redacción y ortografía.", porcentaje: 20, niveles: niveles("Impecable", "Pocos errores", "Varios errores", "Desordenado") },
        ],
        cerradaEn: momento(base, -9, 18),
      },
      {
        id: id("et2"),
        nombre: "Etapa 2: prueba y presentación",
        tipo: "oral_grupal",
        instrucciones: "Presenten en 5 minutos los resultados de tres pruebas de su carrito: distancia, tiempo y velocidad media.",
        fechaInicio: dia(base, -8),
        fecha: dia(base, 6),
        peso: 30,
        porEquipo: true,
        conEvidencia: true,
        criterios: [
          { id: id("c4"), nombre: "Datos y cálculos", descripcion: "Calcula la velocidad media con sus datos.", porcentaje: 50, niveles: niveles("Cálculos correctos con unidades", "Un error menor", "Varios errores", "Sin cálculos") },
          { id: id("c5"), nombre: "Exposición", descripcion: "Todos participan con claridad.", porcentaje: 50, niveles: niveles("Todos exponen con claridad", "Casi todos participan", "Participación desigual", "Un solo integrante") },
        ],
      },
      {
        id: id("et3"),
        nombre: "Entrega final: carrera y demostración",
        tipo: "demostracion",
        instrucciones: "Demuestren el carrito en la carrera y entreguen su reflexión final de mejoras.",
        fechaInicio: dia(base, 7),
        fecha: dia(base, 30),
        peso: 40,
        porEquipo: true,
        conEvidencia: true,
        criterios: [
          { id: id("c6"), nombre: "Funcionamiento", descripcion: "El carrito avanza en línea recta y recorre la distancia mínima.", porcentaje: 60, niveles: niveles("Supera la meta", "Llega a la meta", "Avanza sin llegar", "No avanza") },
          { id: id("c7"), nombre: "Reflexión de mejoras", descripcion: "Propone mejoras justificadas con física.", porcentaje: 40, niveles: niveles("Mejoras bien justificadas", "Mejoras con justificación parcial", "Mejoras sin justificar", "Sin reflexión") },
        ],
      },
    ],
  };

  const entregasProyecto: EntregaProyecto[] = equipos.map((eq, i) => ({
    proyectoId,
    etapaId: id("et1"),
    sujeto: `equipo:${eq.id}`,
    archivos: [],
    nombres: [],
    matricula: eq.matriculas[0],
    entregadaEn: momento(base, -13 + i, 19),
    comentario: "Adjuntamos la propuesta de diseño con el boceto y la lista de materiales.",
  }));
  const puntajes = [
    [95, 88, 90],
    [82, 75, 85],
    [70, 80, 72],
  ];
  const evaluacionesProyecto: EvaluacionProyecto[] = equipos.map((eq, i) => ({
    proyectoId,
    etapaId: id("et1"),
    sujeto: `equipo:${eq.id}`,
    evaluadorId: profesorId,
    criterios: [id("c1"), id("c2"), id("c3")].map((criterioId, k) => ({ criterioId, puntaje: puntajes[i][k], comentario: "" })),
    comentario: ["Excelente fundamento físico, muy buen boceto.", "Buen trabajo; agreguen medidas al boceto.", "Revisen la explicación de acción y reacción."][i],
    mejoras: [["Calculen la masa total del carrito."], ["Incluyan medidas en el boceto.", "Revisen la ortografía."], ["Expliquen la tercera ley con su diseño."]][i],
    terminada: true,
    actualizadaEn: momento(base, -10, 12),
  }));

  const tarea = (k: number, nombre: string, ini: number, fin: number, responsable: string, avance: number): TareaPlanner => ({
    id: id(`pl${k}`),
    proyectoId,
    equipoId: equipos[0].id,
    nombre,
    descripcion: "",
    inicio: dia(base, ini),
    fin: dia(base, fin),
    responsable,
    avance,
    anexos: [],
    ligas: [],
    comentarios:
      k === 2
        ? [{ id: id("plc1"), rol: "alumno", autor: equipos[0].matriculas[1], texto: "Ya tenemos las ruedas, falta el eje.", fecha: momento(base, -3, 18) }]
        : [],
    creadaPor: equipos[0].matriculas[0],
    creadaEn: momento(base, -8, 17),
    actualizadaEn: momento(base, -2, 17),
  });
  const planner: TareaPlanner[] = [
    tarea(1, "Comprar materiales", -8, -5, equipos[0].matriculas[0], 100),
    tarea(2, "Armar el chasís", -5, 1, equipos[0].matriculas[1], 60),
    tarea(3, "Pruebas de distancia", 1, 4, equipos[0].matriculas[2], 0),
    tarea(4, "Preparar la presentación", 3, 6, equipos[0].matriculas[3], 0),
  ];

  // ---------- Avisos, asesorías, asistencia, calendario ----------
  const todos = alumnos.map((a) => a.matricula);
  const leidosPor = (n: number, dias: number) => Object.fromEntries(todos.slice(0, n).map((m, i) => [m, momento(base, dias, 10 + (i % 8))]));
  const avisos: Aviso[] = [
    {
      id: id("av1"),
      grupoId,
      autor: { tipo: "profesor", profesorId },
      destino: { tipo: "grupo" },
      destinatarios: todos,
      asunto: "¡Bienvenidos al curso!",
      texto: "Hola a todos 👋 En este curso trabajaremos con actividades impresas que evalúa la IA y quizzes en la app. Revisen la línea de tiempo para ver las fechas de cada unidad.",
      anexos: [],
      enviadoEn: momento(base, -34, 8),
      leidos: { ...leidosPor(10, -34), profesor: momento(base, -34, 8) },
    },
    {
      id: id("av2"),
      grupoId,
      autor: { tipo: "profesor", profesorId },
      destino: { tipo: "grupo" },
      destinatarios: todos,
      asunto: "Quiz de Leyes de Newton abierto",
      texto: "Ya pueden responder el Quiz de Leyes de Newton en la app. Tienen dos intentos de 20 minutos. ¡Éxito!",
      anexos: [],
      enviadoEn: momento(base, -1, 8),
      leidos: { ...leidosPor(6, -1), profesor: momento(base, -1, 8) },
    },
    {
      id: id("av3"),
      grupoId,
      autor: { tipo: "alumno", matricula: todos[3] },
      destino: { tipo: "profesor" },
      destinatarios: [],
      asunto: "Duda sobre la tarea",
      texto: "Profe, en el problema 7 de la tarea, ¿la aceleración debe salir negativa?",
      anexos: [],
      enviadoEn: momento(base, -1, 19, 40),
      leidos: { [todos[3]]: momento(base, -1, 19, 40) },
    },
  ];

  const asesorias: Asesoria[] = [
    {
      id: id("as1"),
      grupoId,
      profesorId,
      matricula: todos[2],
      fecha: dia(base, -9),
      inicio: 16 * 60,
      duracion: 30,
      tema: "Suma de vectores",
      motivo: "Terminar un problema",
      comentarios: "No entiendo cómo sacar la resultante cuando los vectores no son perpendiculares.",
      estado: "realizada",
      creadaEn: momento(base, -11, 20),
      revisado: "Repasamos la ley de cosenos y el método por componentes.",
      acuerdos: "Resolver tres ejercicios de componentes y traerlos la próxima clase.",
      duracionReal: 35,
      cerradaEn: momento(base, -9, 10, 40),
      vistaProfesor: true,
    },
    {
      id: id("as2"),
      grupoId,
      profesorId,
      matricula: todos[5],
      fecha: dia(base, 3),
      inicio: 16 * 60 + 30,
      duracion: 30,
      tema: "Segunda ley de Newton",
      motivo: "Repasar antes del quiz",
      comentarios: "Quiero repasar problemas de fuerza neta con fricción.",
      estado: "agendada",
      creadaEn: momento(base, -1, 21),
      vistaProfesor: false,
    },
  ];

  const azar = aleatorio(707);
  const asistencias: RegistroAsistencia[] = [];
  for (let d = -35; d < 0 && asistencias.length < 15; d++) {
    const f = new Date(base.getTime() + d * 86_400_000);
    const dow = f.getUTCDay();
    if (![1, 3, 5].includes(dow)) continue;
    asistencias.push({
      grupoId,
      fecha: dia(base, d),
      inicio: 8 * 60,
      fin: 9 * 60,
      metodo: asistencias.length % 3 === 0 ? "qr" : "manual",
      marcas: alumnos.map((a) => {
        const x = azar();
        return { matricula: a.matricula, estado: x < 0.82 ? "asistencia" : x < 0.92 ? "retardo" : "falta" };
      }),
      actualizadoEn: `${dia(base, d)}T15:05:00.000Z`,
    });
  }

  // Frecuencia de acceso y tiempo en cada actividad (para las analíticas del curso).
  const accesos: AccesoActividad[] = [];
  const tiempos: TiempoActividad[] = [];
  for (const act of actividades.slice(0, 5)) {
    const desde = Math.round((new Date(`${act.fechaAplicacion}T12:00:00Z`).getTime() - base.getTime()) / 86_400_000);
    for (const al of alumnos) {
      const entrego = entregas.some((e) => e.actividadId === act.id && e.matricula === al.matricula && e.estado !== "sin_entregar");
      if (!entrego) continue;
      let total = 0;
      const porHora = Array.from({ length: 24 }, () => 0);
      const porDia = Array.from({ length: 7 }, () => 0);
      for (let k = 0; k < 3; k++) {
        const d = Math.min(desde - 2 + k, 0);
        const veces = 1 + Math.floor(azar() * 3);
        const segundos = 300 + Math.floor(azar() * 1500);
        const hora = [10, 17, 20][Math.floor(azar() * 3)];
        total += segundos;
        porHora[hora] += segundos;
        porDia[new Date(base.getTime() + d * 86_400_000).getUTCDay()] += segundos;
        const previo = accesos.find((x) => x.actividadId === act.id && x.matricula === al.matricula && x.dia === dia(base, d));
        if (previo) {
          previo.veces += veces;
          previo.segundos += segundos;
          continue;
        }
        accesos.push({
          grupoId,
          matricula: al.matricula,
          actividadId: act.id,
          dia: dia(base, d),
          veces,
          segundos,
          ultima: momento(base, d, hora),
          franjas: hora < 12 ? [veces, 0, 0, 0] : hora < 19 ? [0, veces, 0, 0] : [0, 0, veces, 0],
        });
      }
      tiempos.push({
        actividadId: act.id,
        matricula: al.matricula,
        segundos: total,
        porHora,
        porDia,
        primeraVez: momento(base, Math.min(desde - 2, 0), 10),
        ultimaVez: momento(base, Math.min(desde, 0), 20),
      });
    }
  }

  const eventos: EventoCalendario[] = [
    {
      id: id("ev1"),
      creador: { tipo: "profesor", id: profesorId },
      titulo: "Feria de ciencias: carrera de carritos",
      tipo: "evento",
      fecha: dia(base, 30),
      inicio: 10 * 60,
      fin: 12 * 60,
      grupoId,
      nota: "Traigan su carrito y su reflexión final.",
      lugar: "Patio central",
      invitados: alumnos.map((a, i) => ({ tipo: "alumno", grupoId, matricula: a.matricula, visto: i < 6 })),
      creadoEn: momento(base, -3, 12),
      actualizadoEn: momento(base, -3, 12),
    },
  ];

  const bloques: BloqueAgenda[] = [1, 3, 5].map((d) => ({ tipo: "clase", dia: d, inicio: 8 * 60, fin: 9 * 60, titulo: NOMBRE_CURSO_DEMO, desde: inicio, hasta: fin, grupoId }));

  // Insignias, puntos y premios encendidos con algunos ya otorgados.
  const logros = logrosRecomendados(grupoId);
  logros.activo = true;
  logros.otorgadas = [
    { id: id("ot1"), insigniaId: "buen-companero", matricula: todos[0], fecha: dia(base, -10), nota: "Ayudó a su equipo con los cálculos." },
    { id: id("ot2"), insigniaId: "chispa-creativa", matricula: todos[4], fecha: dia(base, -6), nota: "Diseño original del carrito." },
  ];
  logros.ajustes = [{ id: id("aj1"), matricula: todos[7], puntos: 20, motivo: "Participación destacada en clase", fecha: dia(base, -4) }];
  logros.canjes = [{ id: id("cj1"), premioId: "grito-de-gloria", matricula: todos[0], costo: 100, fecha: momento(base, -2, 12), estado: "solicitado" }];

  return {
    grupo,
    asignatura,
    actividades,
    entregas,
    proyecto,
    entregasProyecto,
    evaluacionesProyecto,
    planner,
    avisos,
    asesorias,
    asistencias,
    accesos,
    tiempos,
    eventos,
    bloques,
    logros,
  };
}

/**
 * Crea el Curso Demo 01 del profesor dentro de la base (si ya lo tiene, no hace nada) y devuelve el
 * id del curso. Los bloques de clase se agregan a su agenda (o se crea la agenda con ellos y una
 * franja de asesorías).
 */
export function agregarCursoDemo(db: BaseDeDatos, profesorId: string, ahora = new Date()): string {
  const ya = cursoDemoDe(db, profesorId);
  if (ya) return ya.id;
  const sufijo = crypto.randomBytes(3).toString("hex");
  const c = armarCursoDemo(profesorId, ahora, sufijo, db.grupos.map((g) => g.codigo ?? ""));
  db.grupos.push(c.grupo);
  (db.asignaturas ??= []).push(c.asignatura);
  db.actividades.push(...c.actividades);
  db.entregas.push(...c.entregas);
  (db.proyectos ??= []).push(c.proyecto);
  (db.entregasProyecto ??= []).push(...c.entregasProyecto);
  (db.evaluacionesProyecto ??= []).push(...c.evaluacionesProyecto);
  (db.planner ??= []).push(...c.planner);
  (db.avisos ??= []).push(...c.avisos);
  (db.asesorias ??= []).push(...c.asesorias);
  (db.asistencias ??= []).push(...c.asistencias);
  (db.accesos ??= []).push(...c.accesos);
  (db.tiempos ??= []).push(...c.tiempos);
  (db.eventosCalendario ??= []).push(...c.eventos);
  (db.logros ??= []).push(c.logros);
  db.agendas ??= [];
  const agenda = db.agendas.find((a) => a.profesorId === profesorId);
  if (agenda) agenda.bloques.push(...c.bloques);
  else
    db.agendas.push({
      profesorId,
      bloques: [...c.bloques, { tipo: "asesoria", dia: 2, inicio: 16 * 60, fin: 18 * 60, titulo: "Asesorías" }, { tipo: "asesoria", dia: 4, inicio: 16 * 60, fin: 18 * 60, titulo: "Asesorías" }],
      actualizadaEn: ahora.toISOString(),
    });
  return c.grupo.id;
}

/**
 * Quita todo lo del Curso Demo 01 del profesor (curso, asignatura, actividades, proyecto, avisos,
 * asesorías, asistencia, accesos, calendario, logros y bloques de agenda). Devuelve las carpetas a
 * borrar del disco, o [] si no lo tenía.
 */
export function quitarCursoDemo(db: BaseDeDatos, profesorId: string): string[] {
  const g = cursoDemoDe(db, profesorId);
  if (!g) return [];
  const acts = new Set(db.actividades.filter((a) => a.grupoId === g.id).map((a) => a.id));
  const proys = new Set((db.proyectos ?? []).filter((p) => p.grupoId === g.id).map((p) => p.id));
  const avisos = (db.avisos ?? []).filter((a) => a.grupoId === g.id).map((a) => a.id);
  db.grupos = db.grupos.filter((x) => x.id !== g.id);
  if (g.asignaturaId?.startsWith("demo01-") && !db.grupos.some((x) => x.asignaturaId === g.asignaturaId))
    db.asignaturas = (db.asignaturas ?? []).filter((a) => a.id !== g.asignaturaId);
  db.actividades = db.actividades.filter((a) => !acts.has(a.id));
  db.entregas = db.entregas.filter((e) => !acts.has(e.actividadId));
  db.proyectos = (db.proyectos ?? []).filter((p) => !proys.has(p.id));
  db.entregasProyecto = (db.entregasProyecto ?? []).filter((e) => !proys.has(e.proyectoId));
  db.evaluacionesProyecto = (db.evaluacionesProyecto ?? []).filter((e) => !proys.has(e.proyectoId));
  db.planner = (db.planner ?? []).filter((t) => !proys.has(t.proyectoId));
  db.avisos = (db.avisos ?? []).filter((a) => a.grupoId !== g.id);
  db.asesorias = (db.asesorias ?? []).filter((a) => a.grupoId !== g.id);
  db.asistencias = (db.asistencias ?? []).filter((a) => a.grupoId !== g.id);
  db.accesos = (db.accesos ?? []).filter((a) => a.grupoId !== g.id);
  db.tiempos = (db.tiempos ?? []).filter((t) => !acts.has(t.actividadId));
  db.eventosCalendario = (db.eventosCalendario ?? []).filter((e) => e.grupoId !== g.id);
  db.logros = (db.logros ?? []).filter((l) => l.grupoId !== g.id);
  for (const a of db.agendas ?? []) if (a.profesorId === profesorId) a.bloques = a.bloques.filter((b) => b.grupoId !== g.id);
  return [...[...acts].map((id) => `actividades/${id}`), ...[...proys].map((id) => `proyectos/${id}`), ...avisos.map((id) => `avisos/${id}`), `grupos/${g.id}`];
}
