import { describe, expect, it } from "vitest";
import { camposContenidoSimple, cuestionarioContenido, esCuestionarioContenido, esSoloMaterial, leerPreguntasComprension, puntosPorPregunta, reactivoContenido, reactivosComprension, seRespondeEnApp } from "../contenido";
import type { Actividad } from "../tipos";
import { agruparPorTema, cajasRecorte, esSeccionAjena, indiceSubtema, subtemaPorTexto, ubicarFrase, type PaginaPosicionada } from "../planeacion";

describe("preguntas de comprensión", () => {
  const tarea = reactivoContenido("Lectura 1", ["Lee el texto"], 100, true);

  it("lee el selector y el número", () => {
    expect(leerPreguntasComprension("", 5)).toBe(0);
    expect(leerPreguntasComprension("1", 7)).toBe(7);
    expect(leerPreguntasComprension("1", 40)).toBe(10);
    expect(leerPreguntasComprension(true, "x")).toBe(5);
  });

  it("convierte las preguntas en reactivos de opción múltiple con clave calculada por código", () => {
    const r = reactivosComprension(tarea, [
      { enunciado: "¿Qué es A?", opciones: ["a) Uno", "Dos", "Tres", "Cuatro"], correcta: 0 },
      { enunciado: "¿Qué es B?", opciones: ["Uno", "Dos", "Tres", "Cuatro"], correcta: 0 },
      { enunciado: "Sin clave", opciones: ["Uno", "Dos"], correcta: 5 },
      { enunciado: "¿Qué es C?", opciones: ["Uno", "Dos", "Tres"], correcta: 2 },
    ]);
    expect(r).toHaveLength(3);
    expect(r.map((x) => x.numero)).toEqual([2, 3, 4]);
    expect(r.every((x) => x.tipo === "opcion_multiple" && x.puntos === 10)).toBe(true);
    // La correcta cambia de letra de una pregunta a otra.
    expect(r[0].respuesta).toBe("a");
    expect(r[0].opciones?.[0]).toBe("a) Uno");
    expect(r[1].respuesta).toBe("b");
    expect(r[1].opciones?.[1]).toBe("b) Uno");
    expect(r[2].respuesta).toBe("c");
    expect(r[2].opciones?.[2]).toBe("c) Tres");
  });

  it("respeta el máximo pedido y la escala de 10", () => {
    const t10 = reactivoContenido("L", ["x"], 10, true);
    const p = { enunciado: "¿?", opciones: ["Uno", "Dos"], correcta: 1 };
    const r = reactivosComprension(t10, [p, p, p], 2);
    expect(r).toHaveLength(2);
    expect(r[0].puntos).toBe(1);
  });

  it("se responde en la app con evidencia digital o con preguntas", () => {
    expect(seRespondeEnApp({ contenido: { anexos: [], entrega: "manuscrita" } })).toBe(false);
    expect(seRespondeEnApp({ contenido: { anexos: [], entrega: "manuscrita", comprension: 3 } })).toBe(true);
    expect(seRespondeEnApp({ contenido: { anexos: [], entrega: "digital" } })).toBe(true);
    expect(seRespondeEnApp({})).toBe(false);
  });
});

describe("recorte del texto de una lectura", () => {
  // Página carta (612 × 792) con un encabezado, una actividad arriba, la lectura y el número de página.
  const linea = (texto: string, y: number, x = 72, ancho = 400) => ({ texto, x, y, ancho, alto: 11 });
  const pagina: PaginaPosicionada = {
    caja: { x0: 0, y0: 0, x1: 612, y1: 792 },
    textos: [
      linea("Matemáticas 2", 760, 72, 80),
      linea("Actividad 3. Resuelve los problemas", 700),
      linea("1. Calcula el área del triángulo", 680),
      linea("Lectura: La historia del cero", 500, 90, 300),
      linea("El cero llegó a Europa desde la India", 480, 90, 380),
      linea("gracias a los matemáticos árabes del siglo IX.", 460, 90, 350),
      linea("Ejercicios adicionales", 300),
      linea("45", 30, 300, 12),
    ],
  };

  it("ubica las primeras y las últimas palabras aunque cambien acentos y mayúsculas", () => {
    expect(ubicarFrase(pagina.textos, "LECTURA: la historia del cero el cero llego", "inicio")).toBe(3);
    expect(ubicarFrase(pagina.textos, "de los matematicos arabes del siglo IX", "fin")).toBe(5);
    expect(ubicarFrase(pagina.textos, "texto que no está", "inicio")).toBe(-1);
  });

  it("recorta solo el renglón de la lectura en una página compartida", () => {
    const [c] = cajasRecorte([pagina], "Lectura: La historia del cero", "matemáticos árabes del siglo IX.");
    expect(c).not.toBeNull();
    expect(c!.y).toBe(460 - 14);
    expect(c!.y + c!.alto).toBe(511 + 14);
    expect(c!.x).toBe(90 - 14);
    expect(c!.x + c!.ancho).toBe(90 + 380 + 14);
  });

  it("en páginas intermedias quita encabezados y números de página", () => {
    const [, medio] = cajasRecorte([pagina, pagina, pagina], "Lectura: La historia del cero", "matemáticos árabes del siglo IX.");
    expect(medio!.y).toBe(300 - 14);
    expect(medio!.y + medio!.alto).toBe(711 + 14);
  });

  it("sin texto (página escaneada) deja la página completa", () => {
    expect(cajasRecorte([{ caja: pagina.caja, textos: [] }], "x", "y")).toEqual([null]);
  });

  it("reconoce los rótulos de otras secciones del libro", () => {
    expect(esSeccionAjena("Actividades")).toBe(true);
    expect(esSeccionAjena("Actividad 1. Áreas sombreadas en función de a y b")).toBe(true);
    expect(esSeccionAjena("En familia")).toBe(true);
    expect(esSeccionAjena("Ejercicios adicionales")).toBe(true);
    expect(esSeccionAjena("La actividad física es parte de la salud y del bienestar.")).toBe(false);
    expect(esSeccionAjena("Lectura: La historia del cero")).toBe(false);
  });

  it("termina el recorte antes de la sección de actividades aunque el final de la IA se pase", () => {
    const libro: PaginaPosicionada = {
      caja: pagina.caja,
      textos: [
        linea("Lección 1. Álgebra con figuras", 700, 90, 300),
        linea("Los griegos usaron figuras para representar magnitudes", 660, 90, 400),
        linea("¿Qué ventajas tiene calcular el valor de una variable?", 600, 90, 400),
        linea("Actividades", 520, 200, 120),
        linea("1. En parejas, sustituyan los valores en la fórmula", 500, 90, 420),
        linea("2. Representen las áreas de las figuras", 400, 90, 420),
      ],
    };
    // Sin final: corta en el rótulo.
    const [a] = cajasRecorte([libro], "Lección 1. Álgebra con figuras", "");
    expect(a!.y).toBe(600 - 14);
    // Con un final que cae dentro de las actividades: también corta en el rótulo.
    const [b] = cajasRecorte([libro], "Lección 1. Álgebra con figuras", "Representen las áreas de las figuras");
    expect(b!.y).toBe(600 - 14);
    // Sin inicio ubicado no se corta (la lectura podría estar debajo de la actividad).
    const [c] = cajasRecorte([libro], "texto que no está", "");
    expect(c!.y).toBe(400 - 14);
  });
});

describe("actividades por tema y subtema", () => {
  const temas = [
    { subtemas: ["Representación algebraica de áreas de figuras", "Volúmenes de prismas"] },
    { subtemas: [] },
  ];

  it("lee el subtema que da la IA", () => {
    expect(indiceSubtema(2, temas[0].subtemas)).toBe(1);
    expect(indiceSubtema(0, temas[0].subtemas)).toBe(-1);
    expect(indiceSubtema("volúmenes de prismas", temas[0].subtemas)).toBe(1);
    expect(indiceSubtema(1, [])).toBe(-1);
  });

  it("ubica el subtema por palabras en común", () => {
    expect(subtemaPorTexto("Actividades 3 y 4. Volumen de prismas y tabla", temas[0].subtemas)).toBe(1);
    expect(subtemaPorTexto("Calcula volúmenes de prismas rectangulares", temas[0].subtemas)).toBe(1);
    expect(subtemaPorTexto("Áreas sombreadas: representación algebraica de figuras", temas[0].subtemas)).toBe(0);
    expect(subtemaPorTexto("Introducción", temas[0].subtemas)).toBe(-1);
  });

  it("acomoda por tema, subtema y unidad", () => {
    const g = agruparPorTema(temas, [
      { tema: 0, subtema: 1, texto: "x", valor: "a" },
      { tema: 0, texto: "Representación algebraica de áreas de figuras", valor: "b" },
      { tema: 0, texto: "Introducción al álgebra", valor: "c" },
      { tema: 1, texto: "Ecuaciones", valor: "d" },
      { tema: -1, texto: "Diagnóstico", valor: "e" },
    ]);
    expect(g.unidad).toEqual(["e"]);
    expect(g.temas[0]).toEqual({ general: ["c"], subtemas: [["b"], ["a"]] });
    expect(g.temas[1]).toEqual({ general: ["d"], subtemas: [] });
  });
});

describe("contenido simplificado", () => {
  const p = (correcta: number) => ({ enunciado: `¿Pregunta ${correcta}?`, opciones: ["Uno", "Dos", "Tres"], correcta });

  it("reparte la escala entre las preguntas en puntos enteros", () => {
    expect(puntosPorPregunta(3, 100)).toEqual([34, 33, 33]);
    expect(puntosPorPregunta(4, 10)).toEqual([3, 3, 2, 2]);
    expect(puntosPorPregunta(0, 100)).toEqual([]);
  });

  it("arma un cuestionario de opción múltiple numerado desde 1 que suma la escala", () => {
    const r = cuestionarioContenido("Lectura", [p(0), p(1), p(2)], 100);
    expect(r.map((x) => x.numero)).toEqual([1, 2, 3]);
    expect(r.every((x) => x.tipo === "opcion_multiple")).toBe(true);
    expect(r.reduce((s, x) => s + x.puntos, 0)).toBe(100);
  });

  it("sin preguntas es solo material; con preguntas, cuestionario de 1 intento sin rúbrica que revisar", () => {
    const solo = { contenido: { anexos: [], entrega: "digital" as const }, ...camposContenidoSimple([]) } as Pick<Actividad, "contenido" | "reactivos">;
    expect(esSoloMaterial(solo)).toBe(true);
    expect(esCuestionarioContenido(solo)).toBe(false);
    const preguntas = cuestionarioContenido("L", [p(0), p(1)], 10);
    const campos = camposContenidoSimple(preguntas);
    expect(campos).toMatchObject({ intentos: 1, rubricaConfirmada: true, formato: "plataforma", sinPuntaje: false });
    const quiz = { contenido: { anexos: [], entrega: "digital" as const, comprension: 2 }, reactivos: preguntas };
    expect(esCuestionarioContenido(quiz)).toBe(true);
    expect(esSoloMaterial(quiz)).toBe(false);
    // Las actividades de contenido de antes (tarea con evidencia) siguen igual.
    const tarea = reactivoContenido("T", ["x"], 100, true);
    expect(esCuestionarioContenido({ contenido: quiz.contenido, reactivos: [tarea, ...preguntas] })).toBe(false);
  });
});
