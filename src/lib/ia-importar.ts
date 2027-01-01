// IA de "Cargar reactivos a plataforma": lee las páginas de un examen que ya tiene el profesor
// (PDF, fotos o Word convertido) y transcribe sus reactivos al formato de la app, respetando el tipo
// de respuesta y señalando los recursos que hay que conservar (audios, lecturas, imágenes). Solo
// recibe el examen del profesor: nunca datos de alumnos.
import "server-only";
import type Anthropic from "@anthropic-ai/sdk";
import { ErrorIA, pedir, type ImagenParaIA, type UsoIA } from "./ia";
import { EsquemaImportada, type SalidaImportada } from "./importar-reactivos";

const SISTEMA_IMPORTAR = `Eres un asistente que pasa exámenes y actividades ya hechos por el profesor a una plataforma digital donde el alumno los responde en la app (computadora o celular).
Recibes las páginas del examen como imágenes numeradas (Página 1, Página 2…), o su texto si venía en Word, y la lista de audios o videos que subió el profesor.
Transcribe TODOS los reactivos fielmente, en el mismo orden e idioma del examen, sin inventar, resumir ni traducir. Cada pregunta, inciso o afirmación que el alumno debe contestar por separado es un reactivo.

Tipo de cada reactivo, según cómo se responde en el examen:
- verdadero_falso: marcar Verdadero/Falso (Vrai/Faux, True/False, V/F). Una afirmación por reactivo.
- si_no: responder Sí o No.
- opcion_multiple: elegir UNA opción (casillas, círculos, letras). opciones: cada opción con su letra "a) …", "b) …" aunque el examen las numere o use casillas.
- seleccion_multiple: la instrucción pide marcar varias o "las casillas correctas" y puede haber más de una correcta. opciones con letra.
- relacion_columnas: asociar o relacionar (columna con columna, imagen con etapa, palabra con definición). columnaA: lo que el alumno contesta, numerado "1. …"; columnaB: las opciones con letra "a) …". Si se asocian imágenes, columnaB nombra cada imagen ("a) Foto a") y las imágenes van en figuras con su etiqueta.
- orden: ordenar elementos. opciones con letra en el orden en que aparecen.
- numerica: un resultado numérico.
- texto_corto: pregunta abierta que se contesta con una o dos frases (comprensión de lectura o de audio, "réponds aux questions", completar un dato).
- texto_largo: redacción, ensayo, carta, correo o producción escrita (incluye las instrucciones completas, la extensión pedida y, si el alumno elige un tema, todos los temas en el enunciado).
- desarrollo: problema con procedimiento que el alumno resuelve a mano y sube en foto.
- carga_archivo: el examen pide entregar un archivo.
- grabacion_voz: producción oral que el alumno puede grabar con su voz (exposición, lectura en voz alta, monólogo). La interacción oral en vivo con el profesor no se puede hacer en la app: no la conviertas en reactivo y anótala en omitidas.

Recursos (lo que el alumno escucha, lee u observa antes de contestar y comparten varios reactivos):
- audio: cada audio o video que se escucha (por ejemplo "Écoute le dialogue", "Deuxième audio"). audio: el número del archivo de la lista de audios subidos que le corresponde, en el orden en que aparecen en el examen; 0 si el profesor no subió ese audio. texto: la indicación breve del examen sobre el audio, o cadena vacía. pagina 0 y caja en 0.
- lectura: cada texto, escenario o caso que se lee para contestar (artículo, página web, carta, tabla, situación). NO lo transcribas: el alumno verá el recorte original de la página. texto: cadena vacía. pagina y la caja que encierra el texto COMPLETO (título, todas sus columnas y bloques), sin preguntas ni instrucciones de otras secciones. Si ocupa más de una página, un recurso por página con la misma palabra en el titulo ("Premier texte (1/2)", "(2/2)"). Solo si el examen llegó como texto (Word sin imágenes) copia el texto de la lectura en texto.
- imagen: una imagen, gráfica, mapa o tabla que acompaña a varios reactivos. texto: cadena vacía (no la describas ni transcribas). pagina y caja de su región.
- clave: un identificador corto y único ("A1", "L1", "I1"). titulo: el rótulo del examen ("Premier texte", "Audio 1").
- En cada reactivo, recurso es la clave del recurso que usa o cadena vacía. Todos los incisos de un mismo audio o lectura llevan la misma clave.
- figuras: imágenes que acompañan a un solo reactivo (por ejemplo las fotos a, b, c para asociar). Cada una con su pagina, su caja y su etiqueta ("a", "b", "c"). Lista vacía si no lleva.

Cajas: x, y, ancho y alto son fracciones (0 a 1) del ancho y alto de la página, medidas desde la esquina superior izquierda. Mide con cuidado: que no quede fuera ningún renglón ni borde de la región, con un margen mínimo. En figuras encierra SOLO la imagen: sin la letra, los renglones para responder ni el texto de la sección siguiente.

Más reglas:
- enunciado: el texto del reactivo tal cual, sin la letra del inciso, sin las opciones, sin casillas, sin renglones para responder y sin los puntos. Si es un inciso, incluye lo necesario de la instrucción del bloque para entenderlo solo (por ejemplo "Avec cette nouvelle forme de travail, les salariés sont moins productifs."). Expresiones matemáticas en LaTeX entre $…$.
- instrucciones: de 1 a 4 instrucciones generales del examen para el alumno (las de cada sección van en sus reactivos), en el idioma del examen. Lista vacía si no hay.
- puntos: los que indica el examen para el reactivo. Si da puntos por bloque, repártelos entre sus incisos (pueden ser decimales). Si el examen no indica puntos, 0.
- respuesta: solo si el examen trae la respuesta correcta (clave, casilla ya marcada, respuestas al final). Verdadero/falso: "V" o "F"; opción múltiple: la letra; varias: "a, c"; relación: "1-b, 2-a". Si no la trae, cadena vacía: el profesor la confirma en el paso de Solución. No adivines.
- tema y habilidad: breves (por ejemplo "Compréhension orale", "Comprensión auditiva").
- omitidas: partes que no se pueden pasar a la plataforma (evaluación oral en vivo, actividades con material físico), con una frase cada una. Lista vacía si todo se pasó.
- Ignora encabezados, logotipos, nombre de la escuela, del profesor y campos para el nombre del alumno.`;

/** Página del examen para la IA: imagen JPG o texto (Word sin conversión a PDF). */
export type PaginaExamen = ImagenParaIA | { texto: string; nombre: string };

export async function importarReactivos(
  datos: { titulo: string; materia: string; paginas: PaginaExamen[]; audios: string[]; indicaciones: string; escala: number },
  uso: UsoIA,
): Promise<SalidaImportada> {
  const contenido: Anthropic.Beta.BetaContentBlockParam[] = [];
  let n = 0;
  for (const p of datos.paginas) {
    if ("texto" in p) {
      contenido.push({ type: "text", text: `Documento "${p.nombre}" (texto, sin imágenes; usa pagina 0 en los recursos y figuras):\n${p.texto}` });
      continue;
    }
    n += 1;
    contenido.push({ type: "text", text: `Página ${n}:` });
    contenido.push(
      p.mediaType === "application/pdf"
        ? { type: "document", source: { type: "base64", media_type: "application/pdf", data: p.base64 } }
        : { type: "image", source: { type: "base64", media_type: p.mediaType, data: p.base64 } },
    );
  }
  contenido.push({
    type: "text",
    text:
      `Materia: ${datos.materia}\nTítulo de la actividad: ${datos.titulo}\nEscala de calificación: sobre ${datos.escala}\n` +
      `Audios o videos que subió el profesor, en orden: ${datos.audios.length ? datos.audios.map((x, i) => `${i + 1}) "${x}"`).join(", ") : "ninguno"}\n` +
      `Indicaciones del profesor: ${datos.indicaciones.trim() || "ninguna"}\n\nTranscribe los reactivos del examen.`,
  });
  const salida = await pedir({ tipo: "importar", uso, system: SISTEMA_IMPORTAR, esquema: EsquemaImportada, contenido, maxTokens: 32000 });
  if (!salida.reactivos.length) throw new ErrorIA("La IA no encontró reactivos en el examen. Revisa que las páginas se lean bien.");
  return salida;
}
