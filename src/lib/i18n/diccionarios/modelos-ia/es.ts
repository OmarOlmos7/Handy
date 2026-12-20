// Modelo de IA por uso: tres selectores en Configuración (diseño, evaluación manuscrita y en
// plataforma), el nivel propio de una actividad y la re-evaluación de una entrega con un modelo superior.
const modelosIA = {
  titulo: "Modelo de IA y esfuerzo por uso",
  texto:
    "Elige con qué modelo y esfuerzo trabaja la IA en cada tarea. Se aplica a todas tus actividades, salvo a las que tengan un nivel propio. Más precisión lee mejor los procedimientos largos y la letra difícil, pero tarda más y consume más.",
  usos: {
    diseno: {
      titulo: "Diseño de actividades",
      texto: "Para generar la actividad, sus versiones, la solución, la rúbrica y las ediciones con IA.",
    },
    manuscrita: {
      titulo: "Evaluación de actividades manuscritas",
      texto: "Para leer y evaluar las fotos de las hojas que el alumno resolvió a mano.",
    },
    plataforma: {
      titulo: "Evaluación de actividades en plataforma",
      texto: "Para evaluar las respuestas escritas y los desarrollos que el alumno entrega en la app. Los reactivos cerrados se califican sin IA.",
    },
    pascal: { titulo: "Asistente Pascal", texto: "Para las consultas a Pascal y las actividades de autoestudio que crea y evalúa el alumno. Si el tipo de actividad lo requiere (ejercicios a mano con desarrollo o leer fotos), usa Sonnet 5.5 - Bajo." },
  },
  predeterminado: "Predeterminado: {m}",
  respaldo:
    "Si Haiku no devuelve respuesta, o la actividad no tiene solución base, la evaluación pasa sola a Sonnet 5.5 - Bajo y se cobra ese nivel.",
  guardar: "Guardar modelos",
  guardados: "Guardamos los modelos de IA.",
  sinCobro: "El diseño no cobra créditos por página.",
  // Alta de actividad
  alta: "Diseño con {d} · evaluación con {e} (≈ {c}). Son los de tu Configuración.",
  altaPropia: "Diseño con {d} (solo esta actividad) · evaluación con {e} (≈ {c}), de tu Configuración.",
  // Nivel propio de una actividad
  soloEsta: "El nivel que elijas aquí solo se aplica a esta actividad; tu Configuración general no cambia.",
  sigueConfig: "Si lo dejas en {m}, la actividad sigue a tu Configuración.",
  // Re-evaluar una entrega con un modelo superior
  evaluadaCon: "Evaluada con {m}",
  conRespaldo: "Evaluada con {m} (Haiku no dio respuesta)",
  superior: "Re-evaluar con un modelo superior",
  elegir: "Elige un modelo",
  opcion: "{m} · ≈ {c}",
  creditos: "{n} créditos",
  boton: "Re-evaluar",
  evaluando: "Evaluando…",
  listo: "Listo: re-evaluada con {m}.",
  soloEntrega: "Solo cambia esta entrega; la actividad y tu Configuración no cambian.",
  sinSuperior: "Ya se evaluó con el modelo más preciso.",
  // Alta (diseño) y evaluación: modelo solo para esta actividad
  personalizar: "Personalizar el modelo para diseñar esta actividad",
  ocultar: "Ocultar",
  disenoAviso: "Esta selección solo aplicará al diseño de esta actividad (generarla, sus versiones, la solución y la rúbrica). Tu Configuración no cambia.",
  evalTitulo: "Modelo de IA para evaluar esta actividad",
  evalActual: "Se evalúa con {m}",
  evalConfig: "de tu Configuración",
  evalPropio: "elegido para esta actividad",
  evalBoton: "Cambiar modelo",
  evalAviso: "Esta selección solo aplica a la actividad que se está evaluando; tu Configuración y tus demás actividades no cambian.",
  evalGuardar: "Guardar para esta actividad",
  evalGuardado: "Guardado: las próximas evaluaciones de esta actividad usarán {m}.",
  // Selección adaptativa del modelo de evaluación (muestra con Haiku, Sonnet y Opus).
  adaptativo: {
    titulo: "Selección adaptativa del modelo de evaluación",
    interruptor: "Elegir el modelo de evaluación automáticamente",
    si: "Encendida",
    no: "Apagada",
    ayuda: "Con cada actividad, hasta el 10% de las entregas (mínimo 1, máximo 5) se evalúa con Haiku, Sonnet y Opus. Se comparan con Opus y el resto se evalúa con el modelo más barato que da las mismas calificaciones. Al alumno de la muestra le queda la evaluación de Opus y solo se cobra esa.",
    apagada: "Apagada: cada actividad se evalúa con el modelo de evaluación (manuscrita o en plataforma) que elijas abajo.",
    alta: "El modelo para evaluar esta actividad lo elige la IA sola: prueba una muestra de entregas con Haiku, Sonnet y Opus y usa el más barato que iguale a Opus.",
    altaFija: "Diseño con {d} · evaluación con {e} (≈ {c}). Son los de tu Configuración.",
    cambiar: "Modelos en Configuración",
    panel: "Modelo de IA para evaluar esta actividad",
    tipo: {
      corta: "respuestas cortas",
      desarrollo: "con desarrollos",
      abierta: "abierta, sin solución base",
    },
    formato: {
      manuscrita: "manuscrita",
      plataforma: "en plataforma",
    },
    muestra: "Calibrando: {n} de {t} entregas de la muestra evaluadas con Haiku, Sonnet y Opus. Las demás esperan a la decisión con el modelo de referencia.",
    muestraVacia: "Calibrando: las primeras {t} entregas (al azar si llegan juntas) se evaluarán con Haiku, Sonnet y Opus para elegir el modelo.",
    verificacion: "Tus dos últimas actividades de este tipo eligieron el mismo modelo: basta verificarlo con 1 entrega.",
    elegido: "Se evalúa con {m}",
    razonBarato: "Fue el más barato que igualó a Opus en la muestra.",
    razonOpus: "Ningún modelo más barato igualó a Opus en la muestra.",
    subidas: "Entregas dudosas que subieron al siguiente modelo: {n}.",
    cambio: "Subió de {a} a {m} porque el modelo elegido dudó en varias entregas.",
    tabla: "Comparación con Opus en la muestra",
    colModelo: "Modelo",
    colDif: "Diferencia promedio",
    colMax: "Diferencia máxima",
    colCoin: "Reactivos que coinciden",
    colOk: "¿Iguala a Opus?",
    puntos: "{n} pts",
    referencia: "Referencia",
    siTxt: "Sí",
    noTxt: "No",
    fallos: "no leyó {n}",
    fija: "Se evalúa con {m}, de tu Configuración (selección adaptativa apagada).",
    muestraEntrega: "Evaluada con {m} (muestra de calibración: también la evaluaron Haiku y Sonnet para elegir el modelo)",
    subidaEntrega: "Evaluada con {m} (el modelo elegido dudó y subió al siguiente)",
  },
};

export default modelosIA;
