import { describe, expect, it } from "vitest";
import { leerPreguntasComprension, reactivoContenido, reactivosComprension, seRespondeEnApp } from "../contenido";
import { cajasRecorte, ubicarFrase, type PaginaPosicionada } from "../planeacion";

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
});
