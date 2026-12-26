// Página de inicio: atributos de la plataforma (cinco pilares, "y además" y llamada final).
const portada = {
  nav: "La plataforma",
  etiqueta: "Plataforma educativa con IA · en papel y en pantalla",
  titulo: "El poder de la IA para potenciar el aprendizaje.",
  texto:
    "Crea actividades, evalúa hasta las hechas a mano y acompaña a cada alumno con su ruta personal y con Pascal, su asistente con IA. Tú conservas siempre la última palabra.",
  conocer: "Conoce la plataforma",
  pascalAlt: "Pascal, el asistente con IA de iEureka eskola, saludando",
  seccionTitulo: "Todo lo que necesitas para enseñar, evaluar y aprender mejor",
  seccionTexto: "Cinco atributos que hacen de iEureka eskola una herramienta completa para profesores y estudiantes.",
  pilares: [
    {
      titulo: "El poder de la IA para potenciar el aprendizaje",
      lema: "La IA hace el trabajo pesado; tú decides.",
      items: [
        {
          titulo: "Creación de actividades asistida por IA",
          texto:
            "Exámenes, tareas, quizzes y secuencias didácticas con tus temas, tipos de reactivo y ponderaciones. Imprímelas o aplícalas en plataforma, en varias versiones.",
        },
        {
          titulo: "Evaluación asistida por IA",
          texto:
            "Califica hojas hechas a mano y respuestas en plataforma contra tu rúbrica: hoja corregida con aciertos, errores y comentarios. Tú revisas y apruebas.",
        },
        {
          titulo: "Modo adaptativo personalizado",
          texto:
            "Un perfil de aprendizaje por alumno, modelado con IA (modelo CREAR y taxonomía SOLO), que ajusta recomendaciones y ruta de mejora a su medida.",
        },
        {
          titulo: "Pascal, asistente con IA",
          texto:
            "Acompaña al alumno con preguntas socráticas, sin darle las respuestas, y lo lleva a practicar justo lo que le cuesta.",
        },
      ],
    },
    {
      titulo: "Herramientas interactivas y dinámicas",
      lema: "Clases que se viven, no solo se escuchan.",
      items: [
        {
          titulo: "Juega con Pascal",
          texto: "Concursos en vivo con código QR: preguntas con imágenes, ecuaciones o video, carrera en la cancha y podio de ganadores.",
        },
        {
          titulo: "Encuestas en vivo",
          texto: "Encuestas anónimas que proyectas en el salón: opción múltiple, nube de palabras, ranking y más, desde el teléfono.",
        },
        {
          titulo: "Proyectos por etapas",
          texto: "Retos en equipo con entregables, fechas, ponderación por etapa y evaluadores invitados.",
        },
        {
          titulo: "Rúbricas",
          texto: "Rúbricas por criterios y niveles generadas con IA, editables y visibles para el alumno antes de entregar.",
        },
        {
          titulo: "Creación de contenidos",
          texto: "Anexos en PDF, Word, Excel, PowerPoint, audio y video, con instrucciones redactadas con IA.",
        },
      ],
    },
    {
      titulo: "Ambiente gamificado",
      lema: "Motivación que se gana con esfuerzo y se celebra en equipo.",
      items: [
        {
          titulo: "Puntos y rangos",
          texto: "Cada esfuerzo suma: entregar, asistir, practicar y preguntar. De «Cachorro curioso» a «Leyenda de la manada».",
        },
        {
          titulo: "Insignias por logros reales",
          texto: "Bronce, plata, oro y diamante, calculadas con lo que el alumno hace de verdad, no con clics.",
        },
        {
          titulo: "Premios canjeables",
          texto: "Los puntos se canjean por premios que define el profesor, como una segunda oportunidad en una actividad.",
        },
        {
          titulo: "Trabajo en equipo",
          texto: "Proyectos por equipos y concursos donde el esfuerzo también da puntos, no solo la rapidez.",
        },
      ],
    },
    {
      titulo: "Analíticas de aprendizaje",
      lema: "Datos claros para estudiantes y profesores.",
      items: [
        {
          titulo: "Para profesores",
          texto: "Cuaderno de calificaciones, desempeño por tema y unidad, reactivos con menor acierto y alumnos que necesitan apoyo.",
        },
        {
          titulo: "Para estudiantes",
          texto: "Sus propias analíticas: avance por curso, fortalezas, áreas de mejora y calificaciones al día.",
        },
        {
          titulo: "Avance del grupo",
          texto: "Cuántos alumnos completaron, están en proceso o no han iniciado cada unidad, de un vistazo.",
        },
        {
          titulo: "Reportes y exportación",
          texto: "Reportes por alumno y por grupo, en PDF y Excel, más un CSV listo para Canvas.",
        },
      ],
    },
    {
      titulo: "Estudio para elevar el aprendizaje",
      lema: "Cada alumno avanza a su ritmo, con un camino claro.",
      items: [
        {
          titulo: "Actividades de estudio",
          texto: "El alumno crea con IA práctica, ejercicios a mano, videos, lecturas y tarjetas de estudio de sus temas.",
        },
        {
          titulo: "Ruta de estudio personal",
          texto: "Valoración inicial por unidad y un mapa de avance de Inicio a Completado, con lo que falta en cada paso.",
        },
        {
          titulo: "Certificación por unidad",
          texto: "Exámenes de certificación que marcan cada unidad dominada (70 % mínimo, ajustable).",
        },
        {
          titulo: "Recomendaciones a la medida",
          texto: "Sugerencias de qué estudiar según sus resultados y su perfil de aprendizaje.",
        },
      ],
    },
  ],
  ademasTitulo: "Y además",
  ademas: [
    { titulo: "En papel y en pantalla", texto: "Aplica en papel como siempre o en plataforma; la evaluación funciona igual." },
    { titulo: "Planeación didáctica con IA", texto: "De tus documentos a la asignatura, el curso y la planeación por unidad." },
    { titulo: "Calendario, asesorías y avisos", texto: "Agenda del curso, citas de asesoría, recordatorios y mensajes." },
    { titulo: "Asistencia con QR", texto: "Pasa lista en segundos con un código en pantalla." },
    { titulo: "Desde el teléfono", texto: "Los alumnos entregan, estudian y consultan su avance desde su celular." },
    { titulo: "Siete idiomas", texto: "Español, inglés, francés, alemán, portugués, japonés y chino." },
    { titulo: "Tú tienes la última palabra", texto: "Revisas y ajustas cualquier calificación que sugiera la IA." },
    { titulo: "Privacidad primero", texto: "A la IA no se envían nombres ni matrículas de los alumnos." },
  ],
  papelEtiqueta: "Actividades impresas",
  finalTitulo: "Lleva tu clase al siguiente nivel",
  finalTexto: "Crea tu cuenta de profesor y prueba la plataforma con tus propios grupos.",
};

export default portada;
