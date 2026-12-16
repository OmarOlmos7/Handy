// IA de la planeación didáctica: lee los documentos del profesor (programa, syllabus, temario, libro
// de texto…) y propone la asignatura y, por unidad, la tabla de planeación y los recursos del libro.
// Solo recibe documentos del curso: nunca datos de alumnos.
import "server-only";
import type Anthropic from "@anthropic-ai/sdk";
import { z } from "zod";
import { pedir, type UsoIA } from "./ia";

const EsquemaPlaneacion = z.object({
  nombre: z.string(),
  nivel: z.string(),
  programa: z.string(),
  unidades: z.array(
    z.object({
      nombre: z.string(),
      temas: z.array(z.object({ nombre: z.string(), subtemas: z.array(z.string()) })),
      paginaInicioLibro: z.number(),
      paginaFinLibro: z.number(),
    }),
  ),
});
export type PlaneacionGenerada = z.infer<typeof EsquemaPlaneacion>;

const SISTEMA_PLANEACION = `Eres un asistente de planeación didáctica para profesores de secundaria, bachillerato y universidad en México.
Recibes los documentos del curso que subió el profesor (programa sintético, syllabus, temario, documentos de trabajo y, si hay, el índice del libro de texto) y sus indicaciones sobre cómo leerlos.
Arma el temario de la asignatura en tres niveles: unidades, temas de cada unidad y subtemas de cada tema.
- El programa, el syllabus o el temario mandan: transcribe fielmente sus unidades, temas y subtemas en su orden y con su numeración (por ejemplo "Unidad 2. Dinámica", "2.1 Leyes de Newton"). No inventes temas.
- Si solo hay libro de texto, usa sus unidades o bloques y sus temas.
- Sigue las indicaciones del profesor (por ejemplo, qué documento manda, qué unidades incluir o cómo agruparlas).
- Ignora objetivos, criterios de evaluación, bibliografía, horarios y datos de la escuela o del profesor.
- nombre: el nombre de la asignatura. nivel: el grado o nivel si aparece (cadena vacía si no). programa: el programa educativo o la carrera si aparece (cadena vacía si no).
- paginaInicioLibro y paginaFinLibro: las páginas DEL PDF del libro de texto (no la numeración impresa) donde empieza y termina el contenido de cada unidad. Guíate por el índice del libro que recibes: cada renglón "pN: …" es el principio del texto de la página N del PDF. Si no hay libro o no la encuentras, pon 0.
- Cada unidad debe tener al menos un tema.`;

/** Primer análisis: asignatura, temario y páginas del libro de cada unidad. */
export async function analizarPlaneacion(
  entrada: {
    indicaciones: string;
    apoyo: string;
    indiceLibro?: string;
    paginasLibro?: number;
    /** Libro escaneado: se mandan sus primeras páginas como PDF para que la IA lea el índice. */
    libroPdf?: Buffer;
    nombre?: string;
    nivel?: string;
    /** Temario ya dado de alta en la asignatura: se respeta tal cual (solo se ubican sus páginas en el libro). */
    temario?: { nombre: string; temas: { nombre: string; subtemas: string[] }[] }[];
  },
  uso: UsoIA,
): Promise<PlaneacionGenerada> {
  const contenido: Anthropic.Beta.BetaContentBlockParam[] = [];
  if (entrada.libroPdf) {
    contenido.push({ type: "text", text: "Primeras páginas del libro de texto (la página 1 de este documento es la página 1 del PDF del libro):" });
    contenido.push({ type: "document", source: { type: "base64", media_type: "application/pdf", data: entrada.libroPdf.toString("base64") } });
  }
  const partes = [
    entrada.nombre && `Asignatura (la escribió el profesor): ${entrada.nombre}`,
    entrada.temario &&
      `Temario YA DADO DE ALTA de la asignatura: devuelve exactamente estas unidades, temas y subtemas, en este orden y con estos nombres (no agregues ni quites nada); tu trabajo es ubicar las páginas del libro de cada unidad.\n${entrada.temario
        .map((u) => `${u.nombre}\n${u.temas.map((t) => `  - ${t.nombre}${t.subtemas.length ? ` (${t.subtemas.join("; ")})` : ""}`).join("\n")}`)
        .join("\n")}`,
    entrada.nivel && `Nivel (lo escribió el profesor): ${entrada.nivel}`,
    `Indicaciones del profesor sobre cómo leer los documentos:\n${entrada.indicaciones || "(sin indicaciones)"}`,
    entrada.apoyo && `Documentos del curso:\n${entrada.apoyo}`,
    entrada.indiceLibro && `Índice del libro de texto (${entrada.paginasLibro} páginas en el PDF):\n${entrada.indiceLibro}`,
  ].filter(Boolean);
  contenido.push({ type: "text", text: partes.join("\n\n") });
  return pedir({
    tipo: "planeacion",
    uso,
    system: SISTEMA_PLANEACION,
    esquema: EsquemaPlaneacion,
    contenido,
  });
}

const EsquemaUnidad = z.object({
  filas: z.array(
    z.object({
      tema: z.number(),
      actividad: z.string(),
      ensenanza: z.string(),
      aprendizaje: z.string(),
    }),
  ),
  recursos: z.array(
    z.object({
      tipo: z.enum(["diagnostico", "lectura", "actividad", "familia", "practica", "ejercicio"]),
      titulo: z.string(),
      tema: z.number(),
      subtema: z.number(),
      desde: z.number(),
      hasta: z.number(),
      formato: z.enum(["manuscrita", "plataforma"]),
      descripcion: z.string(),
      inicio: z.string(),
      fin: z.string(),
    }),
  ),
});
export type UnidadGenerada = z.infer<typeof EsquemaUnidad>;

const SISTEMA_UNIDAD = `Eres un asistente de planeación didáctica. Recibes una unidad del temario (sus temas numerados) y las páginas del libro de texto que le corresponden, cada una marcada con su número de página del PDF.
1) filas: un renglón por cada tema de la unidad (tema = su número, desde 1), con:
- actividad: nombre breve de una actividad propuesta a partir del contenido del libro para ese tema (por ejemplo "Actividad 3. Resolvamos ecuaciones lineales").
- ensenanza: estrategia de enseñanza del docente (qué hace el profesor), 1 a 3 frases.
- aprendizaje: estrategia de aprendizaje del alumno (qué hace el estudiante), 1 a 3 frases.
2) recursos: TODOS los recursos que el libro trae en esas páginas, cada uno con su tipo:
- diagnostico: examen o evaluación diagnóstica ("¿Qué sé?", "Evaluación diagnóstica", "Recupera lo que sabes").
- lectura: lectura de contenido para el alumno ("Lee", "Lectura", "Para saber más").
- actividad: actividad del alumno en clase ("Actividad", "Resuelve", "Analiza", "Aplica").
- familia: actividad para hacer en familia o en casa con la familia ("En familia", "Con tu familia").
- practica: práctica, experimento o práctica de laboratorio.
- ejercicio: ejercicios adicionales, de repaso, de reforzamiento o autoevaluación al final.
Para cada recurso: titulo (como aparece en el libro, con su número si tiene), tema (el número del tema que trabaja), subtema (el número del subtema de ese tema que trabaja, desde 1; 0 si trabaja todo el tema o varios subtemas), desde y hasta (páginas DEL PDF donde empieza y termina; casi siempre 1 o 2 páginas), formato ("manuscrita" si el alumno contesta a mano en el libro o en su cuaderno; "plataforma" si pide un trabajo digital, en computadora o en línea) descripcion (qué pide, en una frase), inicio (las primeras 8 a 10 palabras del recurso, copiadas tal cual del libro, empezando por su título) y fin (sus últimas 8 a 10 palabras, copiadas tal cual; en una lectura, las últimas de la lectura misma, antes de cualquier sección que siga como "Actividades", "En familia" o ejercicios, que no forman parte de ella). inicio y fin sirven para recortar solo el texto del recurso cuando comparte página con otros contenidos; si recibes el PDF escaneado y no las puedes copiar, déjalas vacías.
No inventes recursos que no estén en las páginas. Usa solo números de página que aparezcan en las marcas "=== Página N del PDF ===" (o, si recibes el PDF, cuenta sus páginas a partir de la primera indicada).`;

/** Segundo análisis, por unidad: tabla de planeación y recursos del libro con sus páginas. */
export async function analizarUnidadLibro(
  entrada: {
    asignatura: string;
    unidad: string;
    temas: { nombre: string; subtemas: string[] }[];
    indicaciones: string;
    textoLibro?: string;
    /** Libro escaneado: las páginas de la unidad como PDF, que empieza en `primeraPagina`. */
    pdfUnidad?: { datos: Buffer; primeraPagina: number };
  },
  uso: UsoIA,
): Promise<UnidadGenerada> {
  const contenido: Anthropic.Beta.BetaContentBlockParam[] = [];
  if (entrada.pdfUnidad) {
    contenido.push({ type: "text", text: `Páginas del libro de la unidad. La primera página de este documento es la página ${entrada.pdfUnidad.primeraPagina} del PDF del libro.` });
    contenido.push({ type: "document", source: { type: "base64", media_type: "application/pdf", data: entrada.pdfUnidad.datos.toString("base64") } });
  }
  const temas = entrada.temas.map((t, i) => `${i + 1}. ${t.nombre}${t.subtemas.length ? ` (subtemas: ${t.subtemas.map((s, k) => `${k + 1}) ${s}`).join("; ")})` : ""}`).join("\n");
  const partes = [
    `Asignatura: ${entrada.asignatura}`,
    `Unidad: ${entrada.unidad}`,
    `Temas de la unidad:\n${temas}`,
    entrada.indicaciones && `Indicaciones del profesor:\n${entrada.indicaciones}`,
    entrada.textoLibro ? `Texto del libro de la unidad:\n${entrada.textoLibro}` : !entrada.pdfUnidad ? "No hay libro de texto: deja recursos vacío y propón las filas con el temario." : "",
  ].filter(Boolean);
  contenido.push({ type: "text", text: partes.join("\n\n") });
  return pedir({
    tipo: "planeacion_unidad",
    uso,
    system: SISTEMA_UNIDAD,
    esquema: EsquemaUnidad,
    contenido,
  });
}

const EsquemaInstrucciones = z.object({
  pedidos: z.array(
    z.object({
      puntos: z.array(z.string()),
      tipo: z.string(),
      cantidad: z.number(),
      formato: z.string(),
      reactivos: z.number(),
      tiposReactivo: z.array(z.string()),
      indicaciones: z.string(),
    }),
  ),
});

const SISTEMA_INSTRUCCIONES = `Eres un asistente de planeación didáctica. El profesor escribió instrucciones sobre qué actividades quiere en cada unidad o sección de su temario. Conviértelas en una lista de pedidos.
Recibes el temario como renglones "número — Unidad › Tema › Subtema" y los tipos de actividad permitidos como "clave: nombre".
Cada pedido: puntos (los números de renglón a los que aplica, tal cual aparecen, por ejemplo ["1.1"]; si dice "en cada unidad" o "en todas las secciones", pon todos los renglones que correspondan; si nombra un tema con varios subtemas, el primero de sus renglones), tipo (una clave de la lista; "quiz", "examen rápido" o "ex. rápido" = quiz), cantidad (cuántas actividades de ese tipo por renglón), formato ("manuscrita" si dice a mano, en papel, en el cuaderno o de desarrollo manual; "plataforma" si dice en la plataforma, en línea u opción múltiple en la app; "" si no lo dice), reactivos (cuántos problemas, ejercicios, reactivos o preguntas tiene cada actividad; 0 si no lo dice), tiposReactivo (de: opcion_multiple, verdadero_falso, abierta, numerica, relacionar, completar; "de desarrollo" o "problemas" = abierta y numerica; [] si no lo dice) e indicaciones (lo demás que pida sobre esas actividades, en una frase; "" si nada).
No inventes pedidos que el profesor no escribió.`;

/** Convierte las instrucciones del profesor por tipo de actividad (sección 5) en pedidos por renglón. */
export async function interpretarInstrucciones(
  entrada: { instrucciones: string; puntos: { numero: string; nombre: string }[]; tipos: { clave: string; nombre: string }[] },
  uso: UsoIA,
): Promise<z.infer<typeof EsquemaInstrucciones>> {
  const texto = [
    `Temario:\n${entrada.puntos.map((p) => `${p.numero} — ${p.nombre}`).join("\n")}`,
    `Tipos de actividad:\n${entrada.tipos.map((t) => `${t.clave}: ${t.nombre}`).join("\n")}`,
    `Instrucciones del profesor:\n${entrada.instrucciones}`,
  ].join("\n\n");
  return pedir({ tipo: "planeacion", uso, system: SISTEMA_INSTRUCCIONES, esquema: EsquemaInstrucciones, contenido: [{ type: "text", text: texto }] });
}
