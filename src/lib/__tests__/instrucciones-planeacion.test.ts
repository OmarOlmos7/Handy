import { describe, expect, it } from "vitest";
import { pedidosDeInstrucciones, pedidosSinIA } from "../catalogo-planeacion";
import { puntosTemario } from "../planeacion";

const unidades = [
  { nombre: "Funciones", temas: [{ nombre: "Dominio", subtemas: ["Definición", "Gráficas"] }, { nombre: "Límites", subtemas: [] }] },
  { nombre: "Derivadas", temas: [{ nombre: "Reglas", subtemas: ["Potencia"] }] },
];

describe("instrucciones por tipo de actividad (numeral 5)", () => {
  it("numera los puntos del temario como la tabla", () => {
    const p = puntosTemario(unidades);
    expect(p.map((x) => x.numero)).toEqual(["1.1", "1.2", "1.3", "2.1"]);
    expect(p[2]).toMatchObject({ unidad: 0, tema: 1, subtema: -1 });
    expect(p[1].nombre).toBe("Funciones › Dominio › Gráficas");
  });

  it("valida lo que entendió la IA: renglones y tipos existentes, cantidades con tope y suma de repetidos", () => {
    const puntos = puntosTemario(unidades);
    const r = pedidosDeInstrucciones(
      [
        { puntos: ["1.1"], tipo: "tarea", cantidad: 1, formato: "", reactivos: 3, tiposReactivo: [], indicaciones: "" },
        { puntos: ["1.1", "9.9"], tipo: "tarea", cantidad: 9, formato: "", reactivos: 0, tiposReactivo: [], indicaciones: "" },
        { puntos: ["2.1"], tipo: "inventado", cantidad: 1, formato: "", reactivos: 0, tiposReactivo: [], indicaciones: "" },
      ],
      puntos,
    );
    expect(r).toHaveLength(1);
    expect(r[0]).toMatchObject({ unidad: 0, tema: 0, subtema: 0, tipo: "tarea", cantidad: 5 });
  });

  it("sin IA lee el caso de Omar: 1 tarea con 3 problemas y 1 quiz con 3 ejercicios de desarrollo manual en 1.1", () => {
    const crudos = pedidosSinIA("Para la sección 1.1 genera 1 tarea con 3 problemas, 1 quiz con 3 ejercicios de desarrollo manual");
    const r = pedidosDeInstrucciones(crudos, puntosTemario(unidades));
    expect(r).toHaveLength(2);
    const tarea = r.find((x) => x.tipo === "tarea")!;
    const quiz = r.find((x) => x.tipo === "quiz")!;
    expect(tarea).toMatchObject({ unidad: 0, tema: 0, subtema: 0, cantidad: 1 });
    expect(tarea.opciones.reactivos).toBe(3);
    expect(quiz).toMatchObject({ unidad: 0, tema: 0, subtema: 0, cantidad: 1 });
    expect(quiz.opciones).toMatchObject({ formato: "manuscrita", reactivos: 3, tiposReactivo: ["abierta", "numerica"] });
  });

  it("sin IA: números escritos, varias secciones y renglón sin sección (ese se deja a la IA)", () => {
    const r = pedidosDeInstrucciones(pedidosSinIA("En 1.2 y 2.1: dos exámenes rápidos con 5 preguntas en plataforma.\nUna lectura en cada unidad"), puntosTemario(unidades));
    expect(r.map((x) => `${x.unidad}.${x.tema}.${x.subtema}:${x.tipo}x${x.cantidad}`)).toEqual(["0.0.1:quizx2", "1.0.0:quizx2"]);
    expect(r[0].opciones).toMatchObject({ formato: "plataforma", reactivos: 5 });
  });
});
