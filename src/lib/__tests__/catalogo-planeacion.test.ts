import { describe, expect, it } from "vitest";
import { CATALOGO_INICIAL, OPCIONES_TIPO, TIPOS_CATALOGO, catalogoDe, formatoDeOpciones, leerCatalogo, leerOpciones, opcionesIniciales, promptOpciones } from "../catalogo-planeacion";

describe("catálogo de tipos de actividad de la planeación", () => {
  it("lee los tipos válidos sin repetir y en el orden del catálogo", () => {
    expect(leerCatalogo("examen,tarea,xyz,tarea")).toEqual(["tarea", "examen"]);
    expect(leerCatalogo(["ensayo", "otro", 3])).toEqual(["ensayo", "otro"]);
    expect(leerCatalogo(undefined)).toEqual([]);
  });

  it("las planeaciones anteriores usan el catálogo inicial; una vacía se respeta", () => {
    expect(catalogoDe({})).toEqual(CATALOGO_INICIAL);
    expect(catalogoDe({ catalogo: [] })).toEqual([]);
  });

  it("cada tipo tiene opciones con valor inicial", () => {
    for (const tipo of TIPOS_CATALOGO) {
      expect(OPCIONES_TIPO[tipo].length).toBeGreaterThan(0);
      expect(Object.keys(opcionesIniciales(tipo)).length).toBe(OPCIONES_TIPO[tipo].length);
    }
  });

  it("valida las opciones: rango de números, valores conocidos y campos del tipo", () => {
    const o = leerOpciones("examen", { reactivos: 500, tiposReactivo: ["abierta", "inventada"], dificultad: "imposible", palabras: 10, formato: "manuscrita" });
    expect(o.reactivos).toBe(50);
    expect(o.tiposReactivo).toEqual(["abierta"]);
    expect(o.dificultad).toBe("media");
    expect(o.palabras).toBeUndefined();
    expect(formatoDeOpciones(o)).toBe("manuscrita");
    expect(formatoDeOpciones(leerOpciones("quiz", {}))).toBe("plataforma");
  });

  it("el código arma el pedido a la IA con lo que eligió el profesor", () => {
    const texto = promptOpciones("examen", leerOpciones("examen", { reactivos: 12, tiposReactivo: ["opcion_multiple", "numerica"], indicaciones: "Sin calculadora" }));
    expect(texto).toContain("examen");
    expect(texto).toContain("Número de reactivos o ejercicios: 12");
    expect(texto).toContain("opción múltiple, respuesta numérica");
    expect(texto).toContain("Sin calculadora");
    expect(promptOpciones("otro", leerOpciones("otro", { nombre: "Mapa mental" }))).toContain("Mapa mental");
  });
});
