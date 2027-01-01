// Ayuda y manual de usuario (solo español). Sigue el orden de la franja izquierda: índice,
// herramientas, herramientas del curso, elementos de creación (asignatura, curso, planeación
// didáctica y actividades), configuración y seguridad; al final, la guía del alumno.
// Las capturas viven en public/ayuda/ y son de casos típicos con datos de ejemplo.
// En los textos, **así** se marca en negritas el nombre de un botón o de una opción.

export interface ImagenAyuda {
  /** Archivo dentro de public/ayuda/. */
  archivo: string;
  /** Pie de la imagen: qué caso típico muestra. */
  pie: string;
}

export interface SeccionAyuda {
  id: string;
  titulo: string;
  /** Emoji que acompaña al título en el índice. */
  icono: string;
  /** Para qué sirve, en una o dos frases. */
  resumen: string;
  /** Dónde se encuentra en la pantalla. */
  donde?: string;
  /** Uso paso a paso. */
  pasos: string[];
  /** Consejos y avisos. */
  consejos?: string[];
  imagenes?: ImagenAyuda[];
}

export interface ParteAyuda {
  id: string;
  titulo: string;
  intro: string;
  secciones: SeccionAyuda[];
}

// ─────────────────────────────── Profesor ───────────────────────────────

const pantallaProfesor: ParteAyuda = {
  id: "inicio",
  titulo: "Conoce tu pantalla",
  intro:
    "Todo iEureka eskola se usa desde una misma pantalla: el encabezado arriba, la franja de menú a la izquierda y tu trabajo al centro. Este manual sigue el orden de esa franja.",
  secciones: [
    {
      id: "pantalla",
      titulo: "Encabezado y franja izquierda",
      icono: "🧭",
      resumen:
        "El encabezado muestra la fecha, la hora y el clima de tu ciudad; a la derecha están la Ayuda (?), el engrane de Configuración y tu nombre. La franja izquierda reúne Mis cursos, Herramientas y Crear.",
      donde: "Siempre visible. En el teléfono, la franja se abre con el botón ☰ junto al logo.",
      pasos: [
        "Pasa el cursor sobre cualquier ícono de la franja para ver su nombre.",
        "El botón ☰ junto al logo pliega o despliega la franja para ganar espacio en la computadora.",
        "Dentro de un curso, la franja agrega dos grupos: **Alumnos** y **Administración del curso**.",
        "El botón de encendido al fondo de la franja cierra tu sesión: se pone rojo al pasar el cursor.",
        "El signo **?** junto al engrane abre este manual desde cualquier pantalla.",
      ],
      imagenes: [{ archivo: "p-pantalla.webp", pie: "Panel del profesor con dos cursos, la franja izquierda y las actividades de hoy y próximas." }],
    },
    {
      id: "mis-cursos",
      titulo: "Mis cursos (panel)",
      icono: "🗂️",
      resumen:
        "Es tu página de inicio: una tarjeta por curso, agrupadas por color, y a la derecha las actividades de hoy y de los próximos 3 días.",
      donde: "Primer enlace de la franja izquierda.",
      pasos: [
        "Da clic en la imagen o el nombre de una tarjeta para entrar al curso.",
        "Los íconos de abajo de la tarjeta llevan directo a los avisos, el calendario, las asesorías y la lista de alumnos de ese curso; los globos rojos indican pendientes.",
        "El engrane de la tarjeta abre las acciones del curso: editar nombre, color, imagen, fechas y horario, duplicar, archivar o borrar.",
        "En **Actividades de hoy** y **Actividades próximas** ves los cierres de entrega y tus asesorías; **Ver mi agenda** abre el calendario.",
      ],
      consejos: [
        "Archivar un curso lo quita del panel sin borrar nada; lo recuperas en Configuración → Cursos archivados.",
        "Duplicar un curso crea una copia vacía (sin alumnos ni entregas) con un código nuevo: ideal para el siguiente ciclo.",
      ],
    },
  ],
};

const herramientasProfesor: ParteAyuda = {
  id: "herramientas",
  titulo: "Herramientas",
  intro: "Las herramientas trabajan con todos tus cursos a la vez. Están en la franja izquierda, debajo de Mis cursos, en este orden.",
  secciones: [
    {
      id: "calendario",
      titulo: "Calendario",
      icono: "📅",
      resumen:
        "Reúne en un solo calendario los cierres de entrega, las asesorías, los eventos y los asuetos oficiales de todos tus cursos.",
      donde: "Herramientas → primer ícono (calendario). Un globo rojo avisa de invitaciones o asesorías nuevas.",
      pasos: [
        "Elige la vista **Día**, **Semana** o **Mes** y muévete con las flechas o con **Hoy**.",
        "Filtra por curso con los botones de arriba (**Todos los cursos** o uno en particular).",
        "Con **+ Nuevo evento** agendas una actividad e invitas a alumnos, a todo el grupo o a otros profesores por correo.",
        "En **Editar mi agenda** pintas tus horarios de asesoría por semana; los alumnos solo pueden pedir asesorías en esos bloques. Se guarda solo.",
        "Marca un bloque como **Actividad común** para publicarlo a los alumnos de un curso o de todos.",
      ],
      consejos: ["Los asuetos oficiales se marcan según tu país; puedes crear etiquetas propias (por ejemplo, Junta de academia)."],
      imagenes: [{ archivo: "p-calendario.webp", pie: "Vista Semana con el cierre de entrega de «Leyes de Newton» y el filtro por curso." }],
    },
    {
      id: "avisos",
      titulo: "Avisos",
      icono: "✉️",
      resumen: "Mensajes con tus alumnos al estilo de un chat: avisos a todo el grupo o conversaciones con un alumno.",
      donde: "Herramientas → ícono de sobre. El número entre paréntesis son mensajes sin leer.",
      pasos: [
        "Elige los destinatarios en la franja de arriba (todos o un curso) o, abajo, en **Para:** (todo el grupo o un alumno).",
        "Escribe un asunto opcional y tu mensaje en la línea de abajo; envía con Enter o con la flecha verde.",
        "Con **+** anexas archivos o imágenes; también hay emojis y calcomanías de Pascal.",
        "La paloma y la leyenda «Leído por n de m» te dicen cuántos alumnos ya lo vieron.",
      ],
      consejos: ["Los avisos automáticos de actividades (al publicar y un día antes de la entrega) se configuran en el engrane del curso."],
      imagenes: [{ archivo: "p-avisos.webp", pie: "Aviso «Examen de la Unidad 3» enviado a todo el grupo de Física 3.° B." }],
    },
    {
      id: "asesorias",
      titulo: "Asesorías",
      icono: "🙋",
      resumen: "Bitácora de las asesorías que te piden tus alumnos: solicitadas, por registrar, realizadas y tiempo total.",
      donde: "Herramientas → tercer ícono (dos personas).",
      pasos: [
        "Primero define tus horarios en **Abrir mi agenda** (o en Calendario → Editar mi agenda).",
        "Los alumnos eligen un bloque libre y la asesoría aparece en **Próximas**; recibes un aviso y un recordatorio por la mañana.",
        "Después de la asesoría, regístrala: qué se revisó y si el alumno asistió.",
        "Filtra por curso arriba o abre **Ver y registrar** en la tarjeta de un curso.",
      ],
      imagenes: [{ archivo: "p-asesorias.webp", pie: "Asesorías de todos los cursos con la bitácora y el resumen por curso." }],
    },
    {
      id: "temporizador",
      titulo: "Temporizador",
      icono: "⏱️",
      resumen: "Un reloj grande para proyectar en el salón durante una actividad o un examen.",
      donde: "Herramientas → ícono de cronómetro.",
      pasos: [
        "Suma tiempo con **+1 min**, **+5 min** o **+10 min**.",
        "Presiona **Iniciar** (o la barra espaciadora) para arrancar o pausar.",
        "**Pantalla completa** lo deja listo para el proyector; **Reiniciar** lo regresa a cero.",
      ],
      imagenes: [{ archivo: "p-temporizador.webp", pie: "Temporizador con 15 minutos listo para proyectar." }],
    },
    {
      id: "consultas",
      titulo: "Encuestas en vivo",
      icono: "📊",
      resumen:
        "Encuestas que proyectas en el salón y que tus alumnos contestan desde su teléfono con un código QR, sin cuenta y sin dar su nombre.",
      donde: "Herramientas → ícono de globo con barras.",
      pasos: [
        "Presiona **+ Nueva encuesta** y ponle título.",
        "Elige el tipo de pregunta: opción única, opción múltiple, verdadero/falso, sí/no, texto corto, nube de palabras o ranking.",
        "Escribe la pregunta y sus opciones; puedes subir una imagen para la pregunta y para cada opción.",
        "Agrega más preguntas con **+ Agregar pregunta**; ordénalas con Subir y Bajar.",
        "Presiona **Presentar**: aparece el QR. Abre y cierra las respuestas de cada pregunta y muestra u oculta los resultados.",
      ],
      consejos: ["Las respuestas son anónimas: úsalas para sondear dudas sin presión, no para calificar."],
      imagenes: [{ archivo: "p-consulta.webp", pie: "Editor de una encuesta de opción única sobre las leyes de Newton." }],
    },
    {
      id: "juega",
      titulo: "Juega con Pascal",
      icono: "⚽",
      resumen:
        "Concurso de preguntas en vivo: los alumnos entran con el QR y un apodo, contestan y avanzan por la cancha hacia la portería; al final hay podio.",
      donde: "Herramientas → ícono de balón.",
      pasos: [
        "Presiona **+ Nuevo juego**, ponle nombre y elige el bono de esfuerzo (recomendado: hasta +100 a cada alumno).",
        "Escribe cada pregunta con 2 a 4 opciones, marca la correcta con la paloma y elige el tiempo (por ejemplo 45 s).",
        "Presiona **Jugar**: proyecta la sala con el QR y espera a que entren.",
        "Después de cada pregunta se ve la respuesta, la carrera de los 5 primeros y, al final, el podio.",
      ],
      consejos: [
        "Cada acierto vale 100 puntos; el bono premia a quien contestó con calma, no solo al más rápido. La racha suma +10, +20 y +30.",
        "Puedes sacar a un jugador con un apodo inadecuado.",
      ],
      imagenes: [{ archivo: "p-juego.webp", pie: "Juego «Reto de Dinámica» con la opción correcta marcada en verde." }],
    },
  ],
};

const cursoProfesor: ParteAyuda = {
  id: "curso",
  titulo: "Dentro de un curso: Alumnos y Administración del curso",
  intro:
    "Al entrar a un curso, la franja izquierda agrega sus propias herramientas. Lo que crees desde ahí (actividades, proyectos) llega con ese curso ya elegido.",
  secciones: [
    {
      id: "alumnos",
      titulo: "Lista de alumnos",
      icono: "👥",
      resumen: "Altas, cambios y bajas de alumnos, y el código del curso para que se inscriban.",
      donde: "Dentro del curso → Alumnos.",
      pasos: [
        "Comparte el **Código del curso** (botón **Copiar**) o envíalo por correo a los alumnos seleccionados.",
        "En **Dar de alta un alumno** escribe matrícula, nombre y correo (opcional).",
        "Con el lápiz de cada alumno corriges sus datos; con el bote lo das de baja.",
      ],
      consejos: [
        "La lista es opcional: cada alumno se suma solo al entregar su primera actividad o al activar el curso con su código.",
        "Si registras el correo del alumno, verá sus resultados al crear su cuenta con ese mismo correo.",
      ],
      imagenes: [{ archivo: "p-alumnos.webp", pie: "Lista de alumnos de Física 3.° B con el código del curso FIS-3B7K." }],
    },
    {
      id: "actividades-curso",
      titulo: "Actividades y línea de tiempo",
      icono: "🗒️",
      resumen:
        "Portada del curso: la línea de tiempo reparte las unidades del temario entre las fechas del curso y debajo están las actividades de cada unidad.",
      donde: "Dentro del curso → Administración del curso → Actividades.",
      pasos: [
        "La unidad en curso hoy aparece con borde rojo; da clic en otra unidad para ver sus actividades.",
        "Cada renglón muestra el estado (**Activo** o **Cerrado**), las entregas y el promedio. Da clic en la fecha para cambiar la fecha de entrega.",
        "Con el lápiz editas, con el ícono de copiar duplicas (aquí o en otro curso) y con el bote borras la actividad.",
        "Arrastra una actividad a otra unidad o tema para reacomodarla.",
        "El basculante **Actividades proyecto** muestra la línea de tiempo del proyecto del curso.",
      ],
      consejos: ["Sin asignatura enlazada no hay línea de tiempo: enlázala con el engrane de la tarjeta o al crear el curso."],
      imagenes: [{ archivo: "p-curso.webp", pie: "Curso con 4 unidades: la Unidad 4 está en curso hoy y las anteriores muestran su avance." }],
    },
    {
      id: "asistencia",
      titulo: "Asistencia",
      icono: "✅",
      resumen: "Tabla de alumnos por sesión según el horario del curso: asistencia, retardo o falta, con totales y porcentajes.",
      donde: "Dentro del curso → Administración del curso → Asistencia.",
      pasos: [
        "Define el horario de clase en el engrane del curso (días, hora de inicio y fin).",
        "La columna de hoy parpadea en verde. Toca una casilla para cambiar: asistencia → retardo → falta → sin marca.",
        "**✓ Todos** marca asistencia a todo el grupo de una vez; luego corrige a quien faltó.",
        "**QR de asistencia de hoy** proyecta un código para que cada alumno registre su llegada desde su teléfono.",
      ],
      imagenes: [{ archivo: "p-asistencia.webp", pie: "Tabla de asistencia con la sesión de hoy marcada." }],
    },
    {
      id: "cuaderno",
      titulo: "Cuaderno de calificaciones",
      icono: "📒",
      resumen: "Las calificaciones de cada alumno por actividad y por tipo, con el promedio final calculado según tu plan de evaluación.",
      donde: "Dentro del curso → Administración del curso → Cuaderno.",
      pasos: [
        "Revisa las columnas por actividad; los colores indican alto, medio y bajo, y NE es «no entregó» (cuenta 0).",
        "En **Plan de evaluación** defines cuánto vale cada tipo (tareas, exámenes, autoestudio…).",
        "**Descargar cuaderno** genera el Excel o el PDF.",
      ],
      imagenes: [{ archivo: "p-cuaderno.webp", pie: "Cuaderno de Física 3.° B con promedios sobre 10 y la sección de autoestudio." }],
    },
    {
      id: "analiticas",
      titulo: "Analítica del grupo, rutas y avance",
      icono: "📈",
      resumen:
        "Indicadores del grupo calculados por el sistema (promedio, mediana, aprobación, entregas), rutas de aprendizaje por unidad y avance del temario.",
      donde: "Dentro del curso → Administración del curso → Analítica Grupo, Rutas de aprendizaje y Avance del temario.",
      pasos: [
        "**Analítica Grupo**: lee los hallazgos y descarga el reporte en PDF.",
        "**Rutas de aprendizaje**: ve cuántos alumnos completaron cada unidad y quiénes necesitan apoyo.",
        "**Avance del temario**: el grafo de unidades y temas se colorea según lo que el grupo ya trabajó.",
        "**Insignias y puntos**: activa la gamificación del curso y entrega los premios que canjean tus alumnos.",
      ],
      imagenes: [
        { archivo: "p-analiticas.webp", pie: "Analítica del grupo: 75 % de aprobación y 92 % de entregas." },
        { archivo: "p-avance.webp", pie: "Avance del temario por unidades y temas." },
      ],
    },
  ],
};

const crearProfesor: ParteAyuda = {
  id: "crear",
  titulo: "Elementos de creación",
  intro:
    "El orden recomendado es: primero la asignatura (el temario), luego el curso (el grupo), después la planeación didáctica y al final las actividades. Todo está en la sección Crear de la franja izquierda.",
  secciones: [
    {
      id: "asignatura",
      titulo: "1. Asignatura",
      icono: "📚",
      resumen:
        "La asignatura es el temario de tu materia: unidades, temas y subtemas. De ella salen la línea de tiempo, el mapa del curso y los temas de cada actividad.",
      donde: "Crear → Nueva asignatura (ícono de libro).",
      pasos: [
        "Escribe el **Nombre de la asignatura** igual que la materia de tus cursos (por ejemplo Física) y el nivel o grado.",
        "Elige cómo cargar el temario: **Subir archivo** (PDF, Word o txt), **Pegar lista** o **Generar con IA**.",
        "Con **Pegar lista**, copia tu índice tal cual: reconoce «Unidad 1», numeración 1.1 y 1.1.1, viñetas y sangrías.",
        "Presiona **Crear temario** y revisa la tabla: corrige nombres, agrega temas y subtemas (uno por renglón).",
        "Presiona **Guardar cambios**. El botón **Mapa** muestra el temario como diagrama.",
      ],
      consejos: ["Crear la asignatura no consume créditos."],
      imagenes: [
        { archivo: "p-asignatura-nueva.webp", pie: "Alta de la asignatura Física pegando la lista de unidades y temas." },
        { archivo: "p-asignatura-tabla.webp", pie: "Temario creado: 4 unidades, 9 temas y 3 subtemas, listo para corregir." },
      ],
    },
    {
      id: "nuevo-curso",
      titulo: "2. Curso",
      icono: "🏫",
      resumen: "El curso es tu grupo: materia, grupo, asignatura enlazada, fechas y alumnos.",
      donde: "Crear → Nuevo curso (ícono de carpeta con +).",
      pasos: [
        "Escribe la materia (por ejemplo Física) y el grupo (por ejemplo 3.° B).",
        "En **Asignatura (temario)** elige la tuya; si aún no existe, **+ Crear asignatura nueva** te lleva al alta y la enlaza.",
        "Pega la lista de alumnos (opcional): matrícula, nombre y correo por renglón, directo desde Excel.",
        "Presiona **Crear curso**.",
        "Ya en el panel, abre el engrane de la tarjeta para poner las **fechas del curso**, el **horario** de clase, el color y una imagen.",
      ],
      consejos: ["Las fechas del curso reparten las unidades en la línea de tiempo: sin ellas no se marca la unidad de hoy."],
      imagenes: [{ archivo: "p-curso-nuevo.webp", pie: "Formulario de Nuevo curso con la asignatura enlazada." }],
    },
    {
      id: "planeacion",
      titulo: "3. Planeación didáctica",
      icono: "🗓️",
      resumen:
        "Sube el programa, el syllabus o el libro de texto y la IA arma la tabla de planeación del curso por unidad, tema y subtema, con las actividades del libro y las que generes.",
      donde: "Crear → Planeación Didáctica iA (ícono de tabla). En un curso: Administración del curso → Planeación académica.",
      pasos: [
        "**1.** Indica cómo debe leer la IA tus documentos: cuál manda, qué unidades incluir y qué actividades prefieres.",
        "**2.** Carga tus documentos (PDF, Word o txt, hasta 100 MB cada uno) y di qué es cada archivo. El libro de texto debe ser PDF para recortar sus actividades.",
        "**3.** Elige el curso y la asignatura ya creados, y las fechas de inicio y final.",
        "**4.** Marca en el catálogo los tipos de actividad que usarás (tarea, examen, lectura, práctica…).",
        "**5.** (Opcional) Escribe cuántas actividades quieres por sección, por ejemplo «En 1.1: 1 tarea con 3 problemas».",
        "Presiona **Analizar documentos y crear planeación**. Revisa la tabla, mueve los subtemas en la línea de tiempo y presiona **iA Generar** para crear las actividades de cada renglón.",
      ],
      consejos: [
        "La planeación no consume créditos. Las actividades que genera quedan en el curso con su fecha y su tema.",
        "Si mueves un subtema en la línea de tiempo, sus actividades cambian de fecha; **Restablecer fechas** lo deshace.",
      ],
      imagenes: [{ archivo: "p-planeacion.webp", pie: "Los cinco pasos de una nueva Planeación Didáctica iA." }],
    },
    {
      id: "actividades",
      titulo: "4. Actividades",
      icono: "📝",
      resumen:
        "Cada actividad recorre cinco pasos: Alta, Solución, Rúbrica, Entregas y Evaluación. A la izquierda siempre ves en qué paso estás; el siguiente parpadea en verde.",
      donde: "Crear → Nueva actividad (botón azul). Desde un curso llega con ese curso y la unidad elegida.",
      pasos: [
        "**Alta.** Elige el curso, la fecha de aplicación, el título y los temas del temario.",
        "Define el **formato** (Manuscrita, que se imprime con QR, o Plataforma, que se contesta en la app), el número de versiones, el idioma, si es individual o en equipo y el **tipo** (tarea, quiz, examen, secuencia didáctica, contenido…).",
        "Elige cómo crearla: **Nueva actividad con IA** (describe reactivos y temas), **Cargar actividad escaneada** (fotos o PDF), **Cargar reactivos a plataforma** (desde un examen que ya tienes) o **Creación manual** (escribes tú la estructura y el contenido).",
        "**Solución.** Escanea tu solución resuelta a mano o genérala con IA con tus condiciones (método, redondeo, pasos que debe mostrar).",
        "**Rúbrica.** Revisa criterios y puntos; pide mejoras a la IA en una línea y presiona **Confirmar rúbrica**.",
        "**Entregas.** Los alumnos escanean el QR de la hoja (o el que proyectas) y suben una foto por hoja; en plataforma contestan en la app. Puedes suspender o reabrir la recepción.",
        "**Evaluación.** Con la rúbrica confirmada, cada entrega se califica sola al llegar. Revisa alumno por alumno, ajusta puntos y comentarios con **Revisar**, y descarga el PDF corregido.",
      ],
      consejos: [
        "La IA solo lee las hojas y redacta comentarios; la calificación la suma el sistema con tu rúbrica.",
        "Las entregas marcadas con **Baja confianza** son las que la IA no leyó bien: revísalas primero.",
        "Si te quedas sin créditos, las evaluaciones esperan y se reanudan solas al recargar saldo.",
        "Un **Proyecto** (Crear → ícono de trofeo) va por etapas: A Información general, B Rúbrica por etapa y C Equipos; luego evalúas cada etapa.",
      ],
      imagenes: [
        { archivo: "p-alta.webp", pie: "Paso 1, Alta de actividad: curso, temas, formato, versiones y tipo." },
        { archivo: "p-alta-modos.webp", pie: "Las cuatro formas de crear la actividad." },
        { archivo: "p-evaluacion.webp", pie: "Paso 5, Evaluación individual: PDF corregido, calificación y puntos por reactivo." },
      ],
    },
  ],
};

const configuracionYSeguridad: ParteAyuda = {
  id: "cuenta",
  titulo: "Configuración y seguridad",
  intro: "El engrane del encabezado guarda tus preferencias. Al final, cómo cuidamos tu cuenta y los datos de tus alumnos.",
  secciones: [
    {
      id: "configuracion",
      titulo: "Configuración (engrane)",
      icono: "⚙️",
      resumen: "Créditos, idioma, ciudad del clima, nombre y contraseña, logo propio, modelo de IA por uso, colores por tipo y cursos archivados.",
      donde: "Engrane del encabezado, a la derecha del signo ?.",
      pasos: [
        "En **Créditos** ves tu saldo y con **Ver créditos** compras más.",
        "Cambia el idioma de la aplicación y la ciudad del clima si la automática no es la tuya.",
        "Sube tu logo: aparece en la barra, en las hojas impresas y en los PDF.",
        "Revisa los **Cursos archivados** para desarchivarlos y la conservación de la información por curso.",
        "En **Guía de primer ingreso** enciendes o apagas el recorrido paso a paso por la pantalla; con **Ver la guía ahora** lo repites desde el principio.",
      ],
      imagenes: [{ archivo: "p-configuracion.webp", pie: "Configuración con créditos, idioma y ciudad del clima." }],
    },
    {
      id: "seguridad",
      titulo: "Seguridad y privacidad",
      icono: "🔒",
      resumen:
        "Tu cuenta y los datos de tus alumnos (muchos son menores de edad) se protegen en cada paso. Esto es lo que hace el sistema y lo que te toca a ti.",
      pasos: [
        "**Contraseña.** Usa al menos 8 caracteres y no la repitas en otros sitios. Se guarda cifrada (nunca en texto claro) y nadie del equipo puede verla.",
        "**Sesión.** Cierra sesión con el botón de encendido al usar una computadora compartida. La sesión caduca sola a los 30 días.",
        "**¿Olvidaste tu contraseña?** En la pantalla de ingreso pide el enlace: llega a tu correo, sirve una sola vez y vale una hora.",
        "**Conexión cifrada.** Toda la aplicación va por HTTPS; los archivos se descargan con enlaces firmados que caducan.",
        "**IA sin datos personales.** A la IA solo van las fotos de las hojas, la rúbrica y los textos de la actividad: nunca el nombre ni la matrícula del alumno. Pide a tus alumnos que no escriban otros datos personales en sus hojas.",
        "**Encuestas y juegos anónimos.** Los alumnos entran sin cuenta, con un apodo o de forma anónima.",
        "**Archivos.** Antes de subir fotos o documentos se pide permiso y se recuerda no subir contenido de terceros sin autorización.",
        "**Respaldos.** La información se respalda todos los días y se prueba su restauración.",
        "**Avisos legales.** El Aviso de privacidad, la Política de datos y los Términos están al pie de las páginas públicas.",
      ],
      consejos: [
        "¿Viste algo raro o crees que alguien entró a tu cuenta? Cambia tu contraseña y escribe a support@ieureka-eskola.com con el asunto «Seguridad».",
        "Al dar de baja a un alumno o borrar un curso, su información se elimina; archivar solo lo oculta.",
      ],
      imagenes: [{ archivo: "p-ingreso.webp", pie: "Pantalla de ingreso con el enlace para recuperar la contraseña." }],
    },
  ],
};

// ─────────────────────────────── Alumno ───────────────────────────────

const guiaAlumno: ParteAyuda[] = [
  {
    id: "alumno-inicio",
    titulo: "Guía del alumno: primeros pasos",
    intro:
      "El alumno usa iEureka eskola desde su teléfono o computadora para entregar actividades, ver su retroalimentación y estudiar con Pascal, su asistente.",
    secciones: [
      {
        id: "alumno-cuenta",
        titulo: "Crear cuenta y entrar",
        icono: "🔑",
        resumen: "La primera vez el alumno crea su cuenta con nombre, matrícula, correo y una clave de acceso.",
        pasos: [
          "Escanea el QR de su primera actividad (o abre la liga que le dio su profesor).",
          "Elige **Crear cuenta**: nombre completo, matrícula, correo y clave (dos veces). Acepta los avisos de privacidad.",
          "Las siguientes veces entra en **Ingresa a tu cuenta**, elige **Alumno** y escribe su correo y su clave.",
          "Si su profesor le dio el código del curso, lo activa en **Activar otro curso con su código**.",
        ],
        consejos: ["Si el profesor registró su correo en la lista, debe usar ese mismo correo para ver sus resultados."],
        imagenes: [{ archivo: "a-registro.webp", pie: "Alta de la cuenta del alumno." }],
      },
      {
        id: "alumno-panel",
        titulo: "Mis cursos y herramientas",
        icono: "🗂️",
        resumen:
          "El panel del alumno muestra sus cursos con lo que tiene por entregar, las actividades de hoy y próximas, y a Pascal.",
        pasos: [
          "Da clic en la tarjeta de un curso para entrar.",
          "Herramientas: **Calendario** (entregas, asesorías e invitaciones), **Avisos** (mensajes de su profesor), **Asesorías** (pide una en el horario libre del profesor) y **Calificaciones** (promedio por curso y por tipo).",
          "El engrane abre sus **Ajustes**: nombre, cambio de clave, cursos archivados y la **Guía de primer ingreso** (encenderla o apagarla). Arriba también puede cambiar el idioma.",
        ],
        imagenes: [{ archivo: "a-panel.webp", pie: "Panel de Sofía con sus dos cursos, una actividad próxima y Pascal." }],
      },
    ],
  },
  {
    id: "alumno-curso",
    titulo: "Guía del alumno: dentro de un curso",
    intro: "En la franja izquierda del curso hay dos grupos: Mi aprendizaje y Mi curso.",
    secciones: [
      {
        id: "alumno-actividades",
        titulo: "Mi curso: actividades",
        icono: "🗒️",
        resumen: "La línea de tiempo del curso, los pendientes por entregar y las actividades de cada unidad.",
        pasos: [
          "La unidad en curso hoy se marca en rojo; cada tarjeta muestra su avance.",
          "En **Pendientes por entregar** están las actividades abiertas, de la que vence primero a la última.",
          "**Asistencia**, **Cuaderno** y **Analíticas** muestran solo sus propios datos.",
        ],
        imagenes: [{ archivo: "a-curso.webp", pie: "Curso de Física visto por el alumno, con la valoración inicial pendiente." }],
      },
      {
        id: "alumno-entregar",
        titulo: "Entregar una actividad",
        icono: "📷",
        resumen: "Las actividades impresas se entregan con una foto por hoja; las de plataforma se contestan en la app.",
        pasos: [
          "Escanea el QR de la hoja o abre la actividad desde **Pendientes por entregar**.",
          "Lee la actividad, los apoyos y la rúbrica con la que se evaluará.",
          "En **Entrega de actividad** elige **Tomar foto** (hoja impresa) o **Cargar PDF** (escrito en tableta).",
          "Toma una foto por hoja sobre una mesa, con buena luz y las 4 esquinas visibles; luego presiona **Enviar páginas**.",
          "Cuando el profesor libere el resultado, verá su calificación, los comentarios y el PDF corregido.",
        ],
        consejos: ["Fuera de la fecha de cierre la actividad queda en solo lectura y ya no recibe entregas."],
        imagenes: [{ archivo: "a-entregar.webp", pie: "Entrega de «Leyes de Newton» con las opciones Tomar foto y Cargar PDF." }],
      },
      {
        id: "alumno-aprendizaje",
        titulo: "Mi aprendizaje y Pascal",
        icono: "🐶",
        resumen:
          "Valoración inicial, ruta de aprendizaje, mapa del curso, actividades autoasignadas e insignias, con Pascal como compañero de estudio.",
        pasos: [
          "**Valoración inicial**: indica qué tanto conoce cada unidad (de Avanzado a No tengo idea). No cuenta para la calificación; sirve para armar su ruta.",
          "**Mapa del curso**: cada tema en su fecha, coloreado según su dominio.",
          "**Mis actividades**: con **Crear mi nueva actividad** Pascal le prepara ejercicios, lecturas, videos o tarjetas del tema que elija.",
          "**Pregúntale a Pascal**: en modo «Guíame con preguntas» lo ayuda a razonar sin darle las respuestas de sus actividades.",
          "**Mis insignias**: puntos e insignias del curso, si su profesor activó la gamificación.",
        ],
        consejos: ["A Pascal no se le envía el nombre ni la matrícula del alumno, y la conversación no se guarda."],
        imagenes: [
          { archivo: "a-valoracion.webp", pie: "Valoración inicial por unidad." },
          { archivo: "a-autoestudio.webp", pie: "Mis actividades autoasignadas con Pascal a la derecha." },
        ],
      },
      {
        id: "alumno-seguridad",
        titulo: "Seguridad para el alumno",
        icono: "🔒",
        resumen: "Recomendaciones para cuidar su cuenta y sus datos.",
        pasos: [
          "No compartas tu clave; si la olvidaste, pide ayuda a tu profesor.",
          "Cierra sesión con el botón de encendido en teléfonos o computadoras prestadas.",
          "En tus hojas escribe solo tu nombre: no agregues teléfono, dirección ni otros datos.",
          "En las encuestas y los juegos usa un apodo respetuoso: tu profesor puede sacar apodos inadecuados.",
        ],
      },
    ],
  },
];

export const manualProfesor: ParteAyuda[] = [pantallaProfesor, herramientasProfesor, cursoProfesor, crearProfesor, configuracionYSeguridad, ...guiaAlumno];
export const manualAlumno: ParteAyuda[] = guiaAlumno;

/** Todas las imágenes de un manual (para revisar que existan). */
export function imagenesDe(manual: ParteAyuda[]): string[] {
  return manual.flatMap((p) => p.secciones.flatMap((s) => (s.imagenes ?? []).map((i) => i.archivo)));
}

/** Parte un texto en tramos normales y en negritas (**así**). */
export function tramosNegritas(texto: string): { texto: string; negrita: boolean }[] {
  return texto
    .split("**")
    .map((t, i) => ({ texto: t, negrita: i % 2 === 1 }))
    .filter((t) => t.texto);
}
