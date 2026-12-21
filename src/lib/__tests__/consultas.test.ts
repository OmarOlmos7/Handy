import { describe, expect, it } from "vitest";
import {
  ajustarImagenesOpciones,
  cambiarTipo,
  imagenesDe,
  clavePalabra,
  limpiarDiapositivas,
  nuevoCodigo,
  opcionesDe,
  ordenNube,
  participantes,
  registrarRespuesta,
  resultadosDe,
  validarRespuesta,
  vistaAlumno,
  type Consulta,
  type Diapositiva,
  type RespuestaConsulta,
} from "../consultas";

const fijas = { vf: ["Verdadero", "Falso"] as [string, string], sino: ["Sí", "No"] as [string, string] };
const d = (tipo: Diapositiva["tipo"], opciones: string[] = ["A", "B", "C"]): Diapositiva => ({ id: "p1", tipo, pregunta: "¿?", opciones });
const r = (participante: string, valor: RespuestaConsulta["valor"], en = "2026-12-20T10:00:00Z"): RespuestaConsulta => ({ diapositivaId: "p1", participante, valor, en });

describe("validar respuestas", () => {
  it("opción única, V/F y sí/no aceptan un índice dentro del rango", () => {
    expect(validarRespuesta(d("unica"), 2)).toBe(2);
    expect(validarRespuesta(d("unica"), 3)).toBeUndefined();
    expect(validarRespuesta(d("vf", []), 1)).toBe(1);
    expect(validarRespuesta(d("sino", []), 2)).toBeUndefined();
    expect(validarRespuesta(d("unica"), "1")).toBeUndefined();
  });
  it("opción múltiple quita repetidos y ordena", () => {
    expect(validarRespuesta(d("multiple"), [2, 0, 2])).toEqual([0, 2]);
    expect(validarRespuesta(d("multiple"), [])).toBeUndefined();
    expect(validarRespuesta(d("multiple"), [5])).toBeUndefined();
  });
  it("ranking exige todas las opciones una sola vez", () => {
    expect(validarRespuesta(d("ranking"), [2, 0, 1])).toEqual([2, 0, 1]);
    expect(validarRespuesta(d("ranking"), [0, 0, 1])).toBeUndefined();
    expect(validarRespuesta(d("ranking"), [0, 1])).toBeUndefined();
  });
  it("texto corto recorta espacios y largo; nube toma hasta 3 palabras sueltas", () => {
    expect(validarRespuesta(d("texto"), "  hola   mundo ")).toBe("hola mundo");
    expect(validarRespuesta(d("texto"), "   ")).toBeUndefined();
    expect((validarRespuesta(d("texto"), "x".repeat(500)) as string).length).toBe(200);
    expect(validarRespuesta(d("palabra"), ["Energía", "fuerza masa", "", "a", "b"])).toEqual(["Energía", "fuerza", "a"]);
    expect(validarRespuesta(d("palabra"), "velocidad")).toEqual(["velocidad"]);
  });
});

describe("resultados", () => {
  it("cuenta opciones (múltiple suma cada marca)", () => {
    const res = resultadosDe(d("multiple"), [r("a", [0, 1]), r("b", [1]), { ...r("c", [2]), diapositivaId: "otra" }]);
    expect(res).toEqual({ tipo: "opciones", total: 2, conteos: [1, 2, 0] });
  });
  it("una respuesta por participante: la nueva reemplaza a la anterior", () => {
    let lista: RespuestaConsulta[] = [];
    lista = registrarRespuesta(lista, r("a", 0));
    lista = registrarRespuesta(lista, r("a", 2));
    lista = registrarRespuesta(lista, r("b", 2));
    expect(resultadosDe(d("unica"), lista)).toEqual({ tipo: "opciones", total: 2, conteos: [0, 0, 2] });
    expect(participantes(lista)).toBe(2);
  });
  it("nube de palabras junta mayúsculas y acentos y da más peso a la más repetida", () => {
    const res = resultadosDe(d("palabra", []), [r("a", ["Energía", "masa"]), r("b", ["energia"]), r("c", ["ENERGÍA", "fuerza"])]);
    if (res.tipo !== "palabra") throw new Error();
    expect(res.palabras[0]).toEqual({ palabra: "energía", veces: 3, peso: 1 });
    expect(res.palabras.map((p) => p.palabra)).toEqual(["energía", "fuerza", "masa"]);
    expect(res.palabras[2].peso).toBe(0);
    expect(clavePalabra("¡Energía!")).toBe("energia");
  });
  it("ranking por conteo de Borda con lugar promedio", () => {
    const res = resultadosDe(d("ranking"), [r("a", [2, 0, 1]), r("b", [2, 1, 0]), r("c", [0, 2, 1])]);
    if (res.tipo !== "ranking") throw new Error();
    expect(res.orden.map((o) => o.opcion)).toEqual([2, 0, 1]);
    expect(res.orden[0]).toEqual({ opcion: 2, puntos: 5, lugarPromedio: 1.3 });
  });
  it("texto corto muestra lo más reciente primero", () => {
    const res = resultadosDe(d("texto", []), [r("a", "primero", "2026-12-20T10:00:00Z"), r("b", "segundo", "2026-12-20T10:05:00Z")]);
    expect(res).toEqual({ tipo: "texto", total: 2, textos: ["segundo", "primero"] });
  });
});

describe("editor", () => {
  it("limpia lo que llega: tipos, ids repetidos, opciones mínimas e imágenes", () => {
    const limpias = limpiarDiapositivas([
      { id: "abcd1234", tipo: "ranking", pregunta: "Ordena", opciones: ["uno"], imagen: "../../etc.webp" },
      { id: "abcd1234", tipo: "unica" },
      { id: "efgh5678", tipo: "raro", pregunta: 5, opciones: ["a", "b"], imagen: "f00-1.webp" },
      { id: "x" },
    ]);
    expect(limpias).toEqual([
      { id: "abcd1234", tipo: "ranking", pregunta: "Ordena", opciones: ["uno", ""] },
      { id: "efgh5678", tipo: "unica", pregunta: "", opciones: ["a", "b"], imagen: "f00-1.webp" },
    ]);
  });
  it("cambiar de tipo conserva la pregunta y deja al menos 2 opciones", () => {
    const texto: Diapositiva = { id: "p1", tipo: "texto", pregunta: "Hola", opciones: [] };
    expect(cambiarTipo(texto, "multiple")).toMatchObject({ tipo: "multiple", pregunta: "Hola", opciones: ["", ""] });
    expect(opcionesDe({ tipo: "vf", opciones: [] }, fijas)).toEqual(["Verdadero", "Falso"]);
    expect(opcionesDe({ tipo: "texto", opciones: ["x"] }, fijas)).toEqual([]);
  });
  it("códigos de 6 dígitos sin repetir", () => {
    const azar = [0, 0, 0.5];
    const codigo = nuevoCodigo(new Set(["100000"]), () => azar.shift() ?? 0.9);
    expect(codigo).toBe("550000");
  });
  it("la nube pone las palabras grandes al centro", () => {
    expect(ordenNube([1, 2, 3, 4, 5])).toEqual([4, 2, 1, 3, 5]);
  });
});

describe("imágenes en las opciones", () => {
  it("se guardan solo en opción única y múltiple, alineadas a las opciones", () => {
    const [unica, ranking] = limpiarDiapositivas([
      { id: "abcd1234", tipo: "unica", opciones: ["a", "b", "c"], imagenesOpciones: ["x1.webp", "../malo.webp", ""] },
      { id: "efgh5678", tipo: "ranking", opciones: ["a", "b"], imagenesOpciones: ["x1.webp", "x2.webp"] },
    ]);
    expect(unica.imagenesOpciones).toEqual(["x1.webp", "", ""]);
    expect(ranking.imagenesOpciones).toBeUndefined();
    expect(imagenesDe({ ...unica, imagen: "p.webp" })).toEqual(["p.webp", "x1.webp"]);
  });
  it("se ajustan al quitar opciones o cambiar a un tipo sin imágenes", () => {
    const base: Diapositiva = { id: "p1", tipo: "multiple", pregunta: "", opciones: ["a", "b", "c"], imagenesOpciones: ["", "", "c.webp"] };
    expect(ajustarImagenesOpciones({ ...base, opciones: ["a", "b"], imagenesOpciones: ["", ""] }).imagenesOpciones).toBeUndefined();
    expect(ajustarImagenesOpciones({ ...base, opciones: [...base.opciones, "d"] }).imagenesOpciones).toEqual(["", "", "c.webp", ""]);
    expect(ajustarImagenesOpciones(cambiarTipo(base, "texto")).imagenesOpciones).toBeUndefined();
  });
  it("el teléfono recibe la dirección de cada imagen", () => {
    const c: Consulta = {
      id: "123456",
      profesorId: "p",
      titulo: "",
      creada: "",
      actualizada: "",
      diapositivas: [{ id: "p1", tipo: "unica", pregunta: "", opciones: ["a", "b"], imagenesOpciones: ["", "b.webp"] }],
      enVivo: { indice: 0, abierta: true, resultados: true, iniciada: "" },
    };
    expect(vistaAlumno(c, fijas).diapositiva?.imagenesOpciones).toEqual(["", "/api/consultas/123456/imagen/b.webp"]);
  });
});

describe("vista del alumno", () => {
  const c: Consulta = {
    id: "123456",
    profesorId: "p",
    titulo: "Repaso",
    creada: "",
    actualizada: "",
    diapositivas: [d("vf", []), { ...d("unica"), id: "p2", imagen: "img-1.webp" }],
  };
  it("sin estar en vivo no muestra pregunta", () => {
    expect(vistaAlumno(c, fijas)).toEqual({ activa: false, titulo: "Repaso", indice: 0, total: 2, abierta: false });
  });
  it("en vivo muestra la pregunta actual con sus opciones e imagen", () => {
    const v = vistaAlumno({ ...c, enVivo: { indice: 1, abierta: true, resultados: true, iniciada: "" } }, fijas);
    expect(v.diapositiva).toEqual({ id: "p2", tipo: "unica", pregunta: "¿?", opciones: ["A", "B", "C"], imagen: "/api/consultas/123456/imagen/img-1.webp" });
    const vf = vistaAlumno({ ...c, enVivo: { indice: 0, abierta: false, resultados: true, iniciada: "" } }, fijas);
    expect(vf.diapositiva?.opciones).toEqual(["Verdadero", "Falso"]);
    expect(vf.abierta).toBe(false);
  });
});
