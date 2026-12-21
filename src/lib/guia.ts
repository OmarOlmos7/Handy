// Guía de primer ingreso (tutorial paso a paso) del profesor y del alumno (pedido de Omar, 2026-12-21).
// Cada paso es un cuadro de indicaciones; la pantalla queda bajo una cortina de humo y solo se ve
// el elemento que el paso señala (marcado en la página con `data-guia="<objetivo>"`).
// La guía se activa o se apaga en Configuración (engrane) y en el primer cuadro del tutorial.
// Textos solo en español, como el manual de ayuda; **negritas** con dobles asteriscos.

export type RolGuia = "profesor" | "alumno";

/** Panel inicial (lista de cursos) o dentro de un curso (sus herramientas en la franja izquierda). */
export type EtapaGuia = "panel" | "curso";

export interface PasoGuia {
  id: string;
  etapa: EtapaGuia;
  titulo: string;
  texto: string;
  /** Valor de `data-guia` del elemento que se resalta; sin él, el cuadro va al centro. */
  objetivo?: string;
  /** Letra o número del orden de trabajo que pidió Omar (p. ej. "2 a"). */
  orden?: string;
  /** Último paso del panel: lleva al primer curso para seguir con la etapa "curso". */
  irAlCurso?: boolean;
}

/**
 * Las cuentas creadas desde esta fecha ven la guía solas la primera vez. Las anteriores ya conocen
 * la plataforma: la pueden encender en Configuración.
 */
export const GUIA_DESDE = "2026-12-21";

/** Lo que se guarda en la cuenta: true/false si el usuario la encendió o la apagó; sin dato, depende de la fecha de alta. */
export function guiaActiva(cuenta: { guiaActiva?: boolean; creadoEn?: string }): boolean {
  if (typeof cuenta.guiaActiva === "boolean") return cuenta.guiaActiva;
  return (cuenta.creadoEn ?? "") >= GUIA_DESDE;
}

/** Página de inicio de cada rol (donde arranca la guía). */
export const INICIO_GUIA: Record<RolGuia, string> = { profesor: "/profesor", alumno: "/alumno" };

/** Portada del curso donde sigue la guía (etapa "curso"). */
export function rutaCursoGuia(rol: RolGuia, grupoId: string) {
  return rol === "profesor" ? `/profesor/grupos/${grupoId}` : `/alumno/cursos/${grupoId}`;
}

export const PASOS_PROFESOR: PasoGuia[] = [
  {
    id: "bienvenida",
    etapa: "panel",
    titulo: "¡Bienvenido a iEureka eskola!",
    texto:
      "Te mostramos en unos pasos cómo está organizada la pantalla y en qué **orden** conviene trabajar para activar tu primer curso. Puedes salir cuando quieras y volver a encender esta guía en **Configuración** (engrane de arriba a la derecha).",
  },
  {
    id: "franja",
    etapa: "panel",
    orden: "1",
    objetivo: "franja",
    titulo: "Distribución de la pantalla: lado izquierdo",
    texto:
      "En la franja izquierda están tus **Herramientas**, el grupo **Crear** y, cuando entras a un curso, su **Administración del curso**. Con el botón ☰ de arriba la pliegas o la despliegas.",
  },
  {
    id: "herramientas",
    etapa: "panel",
    orden: "1 a",
    objetivo: "herramientas",
    titulo: "Panel de herramientas",
    texto:
      "Calendario, Avisos, Asesorías, Temporizador, Consultas en vivo y Juega con Pascal. Pasa el cursor sobre cada ícono para ver su nombre.",
  },
  {
    id: "crear",
    etapa: "panel",
    orden: "1 b",
    objetivo: "crear",
    titulo: "Crear",
    texto:
      "Desde aquí das de alta todo: **Nueva actividad**, **Planeación**, **Nuevo curso**, **Nueva asignatura** y **Nuevo proyecto**. Enseguida te decimos en qué orden usarlos.",
  },
  {
    id: "fecha",
    etapa: "panel",
    orden: "1 c",
    objetivo: "fecha",
    titulo: "Parte superior: fecha, clima y hora",
    texto: "Arriba al centro siempre ves la fecha, la hora y el clima de tu ciudad (la eliges en Configuración).",
  },
  {
    id: "cuenta",
    etapa: "panel",
    orden: "1 d",
    objetivo: "cuenta",
    titulo: "Lado derecho: tu cuenta, configuración y ayuda",
    texto:
      "El **?** abre la ayuda y el manual de usuario; el **engrane** abre la Configuración (créditos, idioma, logo, esta guía…); a la derecha, el nombre de tu cuenta.",
  },
  {
    id: "cursos",
    etapa: "panel",
    orden: "1 e",
    objetivo: "cursos",
    titulo: "Al centro: tus cursos",
    texto:
      "Aquí aparece una **tarjeta por cada curso** que des de alta. Con un clic entras al curso; a la derecha ves las actividades de hoy y las próximas.",
  },
  {
    id: "asignatura",
    etapa: "panel",
    orden: "2 a",
    objetivo: "nueva-asignatura",
    titulo: "Paso 1: da de alta la asignatura",
    texto:
      "Para activar un curso empieza por la **asignatura**: nombre de la materia y **temario** del curso (unidades y temas). La IA puede leer el temario de un documento.",
  },
  {
    id: "curso",
    etapa: "panel",
    orden: "2 b",
    objetivo: "nuevo-curso",
    titulo: "Paso 2: agrega tus cursos (grupos)",
    texto:
      "Crea cada grupo y enlázalo a su asignatura. Agregar a los estudiantes es **opcional** (también entran con el código del curso). Al guardarlo verás su **tarjeta** en el centro.",
  },
  {
    id: "planeacion",
    etapa: "panel",
    orden: "2 c",
    objetivo: "planeacion",
    titulo: "Paso 3: crea la planeación académica",
    texto:
      "Sube tu material de apoyo (**syllabus, temario, libro de apoyo**, etc.) y la IA arma la planeación por unidad con fechas, que luego puedes editar.",
  },
  {
    id: "actividad",
    etapa: "panel",
    orden: "2 d",
    objetivo: "nueva-actividad",
    titulo: "Paso 4: crea actividades",
    texto:
      "Hojas impresas, actividades en plataforma, quizzes, tareas o contenido. La IA propone la hoja y la rúbrica, y después evalúa las entregas de tus alumnos.",
  },
  {
    id: "proyecto",
    etapa: "panel",
    orden: "2 e",
    objetivo: "nuevo-proyecto",
    titulo: "Paso 5: crea un proyecto",
    texto: "Proyectos por etapas con rúbrica, equipos y evaluadores invitados.",
  },
  {
    id: "al-curso",
    etapa: "panel",
    orden: "2 f",
    objetivo: "tarjeta-curso",
    irAlCurso: true,
    titulo: "Paso 6: administra tu curso",
    texto:
      "Dentro de cada curso está su **Administración del curso**. Vamos a entrar a tu curso para mostrártela.",
  },
  {
    id: "administracion",
    etapa: "curso",
    orden: "2 f",
    objetivo: "administracion",
    titulo: "Administración del curso",
    texto:
      "Planeación del curso, Actividades, **toma de asistencia**, **cuaderno de calificaciones**, **analítica del curso**, rutas de aprendizaje, avance del temario e insignias.",
  },
  {
    id: "perfil",
    etapa: "curso",
    orden: "2 g",
    objetivo: "alumnos-curso",
    titulo: "Perfil de razonamiento y aprendizaje",
    texto:
      "En **Alumnos** está la lista del grupo y el **Perfil de aprendizaje**: el nivel de razonamiento (SOLO) y el modelo CREAR de cada alumno y del grupo.",
  },
  {
    id: "fin",
    etapa: "curso",
    titulo: "¡Listo para empezar!",
    texto:
      "Ya conoces el recorrido: **asignatura → curso → planeación → actividades y proyectos → administración del curso**. Si quieres repetir esta guía, enciéndela en **Configuración** (engrane).",
  },
];

export const PASOS_ALUMNO: PasoGuia[] = [
  {
    id: "bienvenida",
    etapa: "panel",
    titulo: "¡Bienvenido a iEureka eskola!",
    texto:
      "Te mostramos en unos pasos dónde está cada cosa para que empieces a trabajar en tus cursos. Puedes salir cuando quieras y volver a encender esta guía en **Ajustes** (engrane de arriba a la derecha).",
  },
  {
    id: "franja",
    etapa: "panel",
    orden: "1",
    objetivo: "franja",
    titulo: "Distribución de la pantalla: lado izquierdo",
    texto:
      "En la franja izquierda están **Mis cursos** y tus **Herramientas**: Calendario, Avisos de tus profesores, Asesorías y Calificaciones. Dentro de un curso aparecen también sus accesos.",
  },
  {
    id: "fecha",
    etapa: "panel",
    orden: "2",
    objetivo: "fecha",
    titulo: "Parte superior: fecha, clima y hora",
    texto: "Arriba al centro siempre ves la fecha, la hora y el clima de tu ciudad.",
  },
  {
    id: "cuenta",
    etapa: "panel",
    orden: "3",
    objetivo: "cuenta",
    titulo: "Lado derecho: idioma, ayuda, ajustes y tu cuenta",
    texto:
      "Elige el idioma, abre la **ayuda** con el **?** y tus **Ajustes** con el engrane (nombre, clave de acceso, cursos archivados y esta guía).",
  },
  {
    id: "unirme",
    etapa: "panel",
    orden: "4",
    objetivo: "unirme",
    titulo: "Únete a un curso",
    texto: "Con el **código del curso** que te da tu profesor te inscribes aquí.",
  },
  {
    id: "cursos",
    etapa: "panel",
    orden: "5",
    objetivo: "cursos",
    titulo: "Al centro: tus cursos",
    texto: "Cada curso tiene su **tarjeta** con lo que tienes por entregar. Con un clic entras al curso.",
  },
  {
    id: "hoy",
    etapa: "panel",
    orden: "6",
    objetivo: "hoy",
    titulo: "Lo de hoy y Pascal",
    texto:
      "Aquí ves tus actividades de hoy y las próximas, y a **Pascal**, tu compañero de estudio, que te ayuda a practicar.",
  },
  {
    id: "al-curso",
    etapa: "panel",
    orden: "7",
    objetivo: "tarjeta-curso",
    irAlCurso: true,
    titulo: "Entra a tu curso",
    texto: "Vamos a entrar a tu curso para mostrarte sus accesos.",
  },
  {
    id: "mi-curso",
    etapa: "curso",
    orden: "7 a",
    objetivo: "mi-curso",
    titulo: "Mi curso",
    texto:
      "**Actividades** del profesor (para ver y entregar), tu **asistencia**, tu **cuaderno de calificaciones** y tus **analíticas**.",
  },
  {
    id: "mi-aprendizaje",
    etapa: "curso",
    orden: "7 b",
    objetivo: "mi-aprendizaje",
    titulo: "Mi aprendizaje",
    texto:
      "Tu **perfil de aprendizaje**, tu **ruta de aprendizaje** por unidad, el mapa del temario, **Mis actividades** (practicar con Pascal) y tus insignias.",
  },
  {
    id: "pendientes",
    etapa: "curso",
    orden: "7 c",
    objetivo: "centro",
    titulo: "Pendientes y actividades del curso",
    texto:
      "Al centro está la línea de tiempo del curso, lo **pendiente por entregar** y las actividades por unidad. Abre una actividad para ver sus instrucciones y entregar tu evidencia.",
  },
  {
    id: "fin",
    etapa: "curso",
    titulo: "¡Listo para empezar!",
    texto: "Si quieres repetir esta guía, enciéndela en **Ajustes** (engrane de arriba a la derecha).",
  },
];

export function pasosGuia(rol: RolGuia): PasoGuia[] {
  return rol === "profesor" ? PASOS_PROFESOR : PASOS_ALUMNO;
}

/**
 * Pasos que se muestran en una etapa. Sin curso, la etapa del panel termina con los pasos del curso
 * explicados al centro (no hay a dónde entrar) y sin el paso que lleva al curso.
 */
export function pasosDeEtapa(rol: RolGuia, etapa: EtapaGuia, hayCurso: boolean): PasoGuia[] {
  const todos = pasosGuia(rol);
  if (etapa === "curso") return todos.filter((p) => p.etapa === "curso");
  if (hayCurso) return todos.filter((p) => p.etapa === "panel");
  return todos
    .filter((p) => !p.irAlCurso)
    .map((p) => (p.etapa === "curso" ? { ...p, objetivo: undefined } : p));
}

/** Parte un texto con **negritas** en tramos. */
export function tramosNegritas(texto: string): { texto: string; negrita: boolean }[] {
  return texto
    .split("**")
    .map((t, i) => ({ texto: t, negrita: i % 2 === 1 }))
    .filter((t) => t.texto);
}
