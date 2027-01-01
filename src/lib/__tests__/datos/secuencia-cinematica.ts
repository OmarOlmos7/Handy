// Secuencia de ejemplo (como la que devolvería la IA) basada en la actividad "Introducción a la
// cinemática rotacional" que compartió el profesor. Sirve para las pruebas y las capturas.
import type { SecuenciaIA } from "../../secuencia";

const sinOpciones = { opciones: [] as string[], correcta: 0 };

export const secuenciaCinematica: SecuenciaIA = {
  preguntaGuia: "Si gira con rapidez constante… ¿está acelerando?",
  paraEmpezar:
    "En una rueda de la fortuna todas las canastillas completan la vuelta al mismo tiempo. ¿Todas van igual de rápido? Y si la rueda gira siempre con la misma rapidez, ¿las canastillas están acelerando?\nHoy lo descubrirás con dos simuladores y una catarina sobre una tornamesa.",
  objetivo: "Relacionar las variables angulares (θ, ω, α) con las lineales (v, a) e identificar los vectores de velocidad y aceleración en el movimiento circular.",
  aprendizajes: ["Distinguir aceleración radial y tangencial.", "Convertir °/s a rad/s y calcular $v = \\omega r$.", "Interpretar las gráficas de θ, ω y α.", "Explicar por qué un MCU tiene aceleración."],
  comoTrabajar: "Anota datos, bosquejos y desarrollos en los espacios indicados; tu procedimiento cuenta tanto como tu resultado.",
  recursos: [
    { nombre: "Motion in 2D", uso: "Fase 1", url: "https://phet.colorado.edu/sims/cheerpj/motion-2d/latest/motion-2d.html?simulation=motion-2d" },
    { nombre: "Ladybug Revolution", uso: "Fases 2 a 5", url: "https://phet.colorado.edu/sims/cheerpj/rotation/latest/rotation.html?simulation=rotation" },
  ],
  herramientas: [
    { concepto: "Ángulo", formula: "1\\ \\text{vuelta} = 360^\\circ = 2\\pi\\ \\text{rad}", nota: "Para convertir grados a radianes, multiplica por π/180°." },
    { concepto: "Velocidad tangencial", formula: "v = \\omega r", nota: "Tangente a la trayectoria; ω debe estar en rad/s." },
    { concepto: "Aceleración radial", formula: "a_r = \\dfrac{v^2}{r} = \\omega^2 r", nota: "Apunta hacia el centro del círculo." },
    { concepto: "Aceleración tangencial", formula: "a_t = \\alpha r", nota: "Aparece solo cuando la rapidez cambia." },
  ],
  fases: [
    {
      titulo: "¿Qué vector es cuál?",
      subtitulo: "Vectores de velocidad y aceleración en el movimiento circular · Motion in 2D",
      prediccion: "En un movimiento circular, ¿hacia dónde crees que apunta la velocidad? ¿Y la aceleración?",
      pasos: [
        { accion: "Abre el simulador", detalle: "Motion in 2D.", tabla: [], preguntas: [] },
        { accion: "Configura", detalle: "Haz clic en “Show Both” en la parte superior y en “Circular” en la parte inferior.", tabla: [], preguntas: [] },
        {
          accion: "Observa e identifica",
          detalle: "¿Qué color de vector representa la velocidad y cuál la aceleración? ¿De qué tipo es cada uno?",
          tabla: [
            ["Vector", "Color", "Tipo"],
            ["Velocidad", "", ""],
            ["Aceleración", "", ""],
          ],
          preguntas: [{ tipo: "abierto", enunciado: "¿Coincidió con tu predicción? Si no, ¿qué te sorprendió?", ...sinOpciones, respuesta: "Compara su predicción con lo observado: velocidad tangente, aceleración hacia el centro.", puntos: 2, lineas: 3 }],
        },
      ],
    },
    {
      titulo: "La catarina en la orilla",
      subtitulo: "Velocidad tangencial y aceleración radial · Ladybug Revolution, pestaña “Intro”",
      prediccion: "Si mueves la catarina a la orilla de la plataforma y mantienes la misma ω, ¿qué pasará con cada vector? ¿Crecerá, se reducirá o quedará igual?",
      pasos: [
        { accion: "Observa", detalle: "Ajusta $\\omega = 90^\\circ/\\text{s}$, presiona play y fíjate en el tamaño del vector velocidad (verde) y del vector aceleración (rosa).", tabla: [], preguntas: [] },
        { accion: "Cambia el radio", detalle: "Presiona “Reset”, mueve la catarina hasta el borde y vuelve a ajustar ω = 90°/s.", tabla: [], preguntas: [] },
        {
          accion: "Calcula",
          detalle: "Mide el radio (cada división = 1 cm) y determina la rapidez tangencial. Primero convierte ω a rad/s.",
          tabla: [],
          preguntas: [
            { tipo: "desarrollo", enunciado: "Convierte $\\omega = 90^\\circ/\\text{s}$ a rad/s y calcula $v = \\omega r$.", ...sinOpciones, respuesta: "$\\omega = 1.57\\ \\text{rad/s}$; $v = 1.57\\,r$ cm/s", puntos: 4, lineas: 8 },
            { tipo: "numerica", enunciado: "¿Cuánto vale ω en rad/s?", ...sinOpciones, respuesta: "1.57", puntos: 2, lineas: 0 },
          ],
        },
        {
          accion: "Razona",
          detalle: "¿Cuál es la aceleración tangencial de la catarina? ¿Por qué?",
          tabla: [],
          preguntas: [{ tipo: "verdadero_falso", enunciado: "Con ω constante, la aceleración tangencial de la catarina es cero.", ...sinOpciones, respuesta: "V", puntos: 1, lineas: 0 }],
        },
      ],
    },
    {
      titulo: "Ahora sí: aceleración angular",
      subtitulo: "Gráficas de θ, ω y α con aceleración angular constante · pestaña “Rotation”",
      prediccion: "Si α es constante, ¿qué forma tendrá la gráfica de ω contra t? ¿Y la de θ contra t?",
      pasos: [
        { accion: "Configura", detalle: "Presiona “Reset All”, elige la segunda opción (θ, ω, α) y ajusta α = 30°/s².", tabla: [], preguntas: [] },
        {
          accion: "Bosqueja",
          detalle: "Dibuja la forma de las gráficas de θ, ω y α contra t.",
          tabla: [],
          preguntas: [
            { tipo: "opcion_multiple", enunciado: "Con α constante, la gráfica de ω contra t es…", opciones: ["una recta horizontal", "una recta inclinada", "una parábola"], correcta: 1, respuesta: "", puntos: 1, lineas: 0 },
            { tipo: "abierto", enunciado: "Bosqueja las tres gráficas y explica qué relación hay entre ellas.", ...sinOpciones, respuesta: "θ parabólica, ω lineal, α constante; cada una es la pendiente de la anterior.", puntos: 3, lineas: 10 },
          ],
        },
      ],
    },
  ],
  regresa: "Si la rueda de la fortuna gira con rapidez constante, ¿las canastillas aceleran? ¿Hacia dónde?",
  revision: "Antes de entregar, revisa que todos los bosquejos, cálculos (con unidades) y respuestas estén completos.",
  creditos: "Actividad traducida y adaptada de “Physics Web Search: Rotational Motion”.",
};
