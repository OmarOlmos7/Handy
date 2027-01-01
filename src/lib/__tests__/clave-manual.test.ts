import { describe, expect, it } from "vitest";
import { puntosReactivoCerrado } from "../calificar";
import { admiteClaveManual, claveDeSeleccion, seleccionDeClave } from "../clave-manual";
import { respuestaComoTexto } from "../plataforma";
import type { Reactivo } from "../tipos";

const r = (x: Partial<Reactivo>): Reactivo => ({ numero: 1, tipo: "opcion_multiple", enunciado: "¿?", respuesta: "", puntos: 2, tema: "", habilidad: "", pagina: 1, ...x });

describe("clave marcada a mano", () => {
  it("solo admite reactivos cerrados de plataforma", () => {
    expect(admiteClaveManual({ tipo: "opcion_multiple" })).toBe(true);
    expect(admiteClaveManual({ tipo: "numerica" })).toBe(true);
    expect(admiteClaveManual({ tipo: "abierto" })).toBe(false);
    expect(admiteClaveManual({ tipo: "desarrollo" })).toBe(false);
    expect(admiteClaveManual({ tipo: "carga_archivo" })).toBe(false);
  });

  it("convierte lo marcado al formato con que se califica y rechaza lo incompleto", () => {
    const om = r({ opciones: ["a) Uno", "b) Dos", "c) Tres"] });
    expect(claveDeSeleccion(om, { seleccion: ["b"] })).toBe("b");
    expect(claveDeSeleccion(om, { seleccion: ["d"] })).toBeNull();
    expect(claveDeSeleccion(om, { seleccion: [] })).toBeNull();
    expect(claveDeSeleccion(r({ tipo: "verdadero_falso" }), { seleccion: ["F"] })).toBe("F");
    expect(claveDeSeleccion(r({ tipo: "si_no" }), { seleccion: ["Sí"] })).toBe("Sí");
    expect(claveDeSeleccion(r({ tipo: "seleccion_multiple", opciones: ["a) A", "b) B", "c) C"] }), { seleccion: ["c", "a"] })).toBe("a, c");
    expect(claveDeSeleccion(r({ tipo: "orden", opciones: ["a) A", "b) B", "c) C"] }), { seleccion: ["c", "a", "b"] })).toBe("c, a, b");
    expect(claveDeSeleccion(r({ tipo: "orden", opciones: ["a) A", "b) B", "c) C"] }), { seleccion: ["c", "a"] })).toBeNull();
    const rel = r({ tipo: "relacion_columnas", columnaA: ["1. X", "2. Y"], columnaB: ["a) P", "b) Q", "c) R"] });
    expect(claveDeSeleccion(rel, { seleccion: ["c", "a"] })).toBe("1-c, 2-a");
    expect(claveDeSeleccion(rel, { seleccion: ["c", ""] })).toBeNull();
    expect(claveDeSeleccion(r({ tipo: "numerica" }), { seleccion: [], texto: "9,8 m/s²" })).toBe("9,8 m/s²");
    expect(claveDeSeleccion(r({ tipo: "numerica" }), { seleccion: [], texto: "nueve" })).toBeNull();
  });

  it("muestra la clave guardada ya marcada", () => {
    expect(seleccionDeClave(r({ tipo: "verdadero_falso", respuesta: "Falso" })).seleccion).toEqual(["F"]);
    expect(seleccionDeClave(r({ tipo: "relacion_columnas", columnaA: ["1. X", "2. Y"], columnaB: ["a) P", "b) Q"], respuesta: "1-b, 2-a" })).seleccion).toEqual(["b", "a"]);
    expect(seleccionDeClave(r({ tipo: "seleccion_multiple", opciones: ["a) A", "b) B", "c) C"], respuesta: "c, a" })).seleccion).toEqual(["a", "c"]);
  });

  it("lo que marca el alumno igual que la clave obtiene todos los puntos", () => {
    const casos: [Partial<Reactivo>, string[]][] = [
      [{ tipo: "opcion_multiple", opciones: ["a) A", "b) B"] }, ["b"]],
      [{ tipo: "verdadero_falso" }, ["V"]],
      [{ tipo: "si_no" }, ["No"]],
      [{ tipo: "seleccion_multiple", opciones: ["a) A", "b) B", "c) C"] }, ["a", "c"]],
      [{ tipo: "orden", opciones: ["a) A", "b) B", "c) C"] }, ["b", "c", "a"]],
      [{ tipo: "relacion_columnas", columnaA: ["1. X", "2. Y"], columnaB: ["a) P", "b) Q"] }, ["b", "a"]],
    ];
    for (const [x, seleccion] of casos) {
      const base = r(x);
      const clave = claveDeSeleccion(base, { seleccion })!;
      const conClave = { ...base, respuesta: clave };
      expect(puntosReactivoCerrado(conClave, respuestaComoTexto(conClave, { numero: 1, seleccion }))).toBe(2);
    }
  });
});
