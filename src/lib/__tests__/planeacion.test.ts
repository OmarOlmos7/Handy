import { describe, expect, it } from "vitest";
import {
  asignadasDelCurso,
  contarRecursos,
  indiceDeLibro,
  indiceTema,
  leerCantidad,
  limpiarUnidadIA,
  maximoPedido,
  paginasDeUnidades,
  pareceEscaneado,
  periodosPlaneacion,
  rangoValido,
  semanasDe,
  siguienteRecurso,
  textoDePaginas,
  MAX_SIN_LIBRO,
} from "../planeacion";
import type { RecursoLibro } from "../tipos";

const temas = ["1.1 Números reales", "1.2 Ecuaciones lineales", "1.3 Desigualdades"];

describe("temas que nombra la IA", () => {
  it("acepta número desde 1 o el nombre", () => {
    expect(indiceTema(2, temas)).toBe(1);
    expect(indiceTema("3", temas)).toBe(2);
    expect(indiceTema("Ecuaciones lineales", temas)).toBe(1);
    expect(indiceTema("1.3 desigualdades", temas)).toBe(2);
  });
  it("si no se reconoce, va al primer tema", () => {
    expect(indiceTema(9, temas)).toBe(0);
    expect(indiceTema("Trigonometría", temas)).toBe(0);
  });
});

describe("páginas del libro", () => {
  it("rango dentro del libro y en orden", () => {
    expect(rangoValido(30, 20, 100)).toEqual({ desde: 20, hasta: 30 });
    expect(rangoValido(90, 140, 100)).toEqual({ desde: 90, hasta: 100 });
    expect(rangoValido("x", 3, 100)).toBeUndefined();
  });
  it("cada unidad termina donde empieza la siguiente", () => {
    expect(paginasDeUnidades([{ desde: 10 }, { desde: 40, hasta: 70 }, { desde: 71 }], 120)).toEqual([
      { desde: 10, hasta: 39 },
      { desde: 40, hasta: 70 },
      { desde: 71, hasta: 120 },
    ]);
  });
  it("sin inicio no hay páginas", () => {
    expect(paginasDeUnidades([undefined, { desde: 5 }], 50)).toEqual([undefined, { desde: 5, hasta: 50 }]);
  });
  it("texto con marcas de página y corte", () => {
    const texto = textoDePaginas(["uno", "dos", "tres"], 2, 3);
    expect(texto).toContain("=== Página 2 del PDF ===\ndos");
    expect(texto).toContain("=== Página 3 del PDF ===\ntres");
    expect(textoDePaginas(["a".repeat(50), "b".repeat(50)], 1, 2, 80)).toContain("faltan las páginas 2 a 2");
  });
  it("índice con el principio de cada página", () => {
    expect(indiceDeLibro(["Unidad 1  Números", "", "Actividad 1"])).toBe("p1: Unidad 1 Números\np3: Actividad 1");
  });
  it("detecta libro escaneado", () => {
    expect(pareceEscaneado(["", " ", "x"])).toBe(true);
    expect(pareceEscaneado(["Este libro sí tiene bastante texto seleccionable en cada página."])).toBe(false);
  });
});

describe("lo que propone la IA para una unidad", () => {
  const salida = {
    filas: [
      { tema: 2, actividad: " Actividad 2 ", ensenanza: "Explica", aprendizaje: "Resuelve" },
      { tema: 2, actividad: "repetida", ensenanza: "", aprendizaje: "" },
    ],
    recursos: [
      { tipo: "actividad", titulo: "Actividad 1", tema: 1, desde: 12, hasta: 13, formato: "manuscrita", descripcion: "Resuelve" },
      { tipo: "lectura", titulo: "Lectura", tema: "Desigualdades", desde: 15, hasta: 40, formato: "plataforma", descripcion: "" },
      { tipo: "otro", titulo: "x", tema: 1, desde: 12, hasta: 12, formato: "manuscrita", descripcion: "" },
      { tipo: "practica", titulo: "Fuera", tema: 1, desde: 3, hasta: 4, formato: "manuscrita", descripcion: "" },
      { tipo: "actividad", titulo: "Actividad 1", tema: 1, desde: 12, hasta: 13, formato: "manuscrita", descripcion: "" },
    ],
  };
  const r = limpiarUnidadIA(salida, temas, { desde: 10, hasta: 50 }, (i) => `r${i}`);
  it("una fila por tema", () => {
    expect(r.filas).toHaveLength(3);
    expect(r.filas[1]).toEqual({ tema: 1, actividad: "Actividad 2", ensenanza: "Explica", aprendizaje: "Resuelve" });
    expect(r.filas[0].actividad).toBe("");
  });
  it("recursos válidos, sin repetir, recortados a 6 páginas y dentro de la unidad", () => {
    expect(r.recursos.map((x) => x.titulo)).toEqual(["Actividad 1", "Lectura"]);
    expect(r.recursos[1]).toMatchObject({ tema: 2, desde: 15, hasta: 20, formato: "plataforma" });
  });
  it("sin libro no hay recursos", () => {
    expect(limpiarUnidadIA(salida, temas, undefined, String).recursos).toEqual([]);
  });
});

describe("cantidades por tipo", () => {
  const recursos: RecursoLibro[] = [
    { id: "a", tipo: "actividad", titulo: "A", tema: 0, desde: 1, hasta: 1, formato: "manuscrita", descripcion: "" },
    { id: "b", tipo: "actividad", titulo: "B", tema: 0, desde: 2, hasta: 2, formato: "manuscrita", descripcion: "", actividadId: "x" },
    { id: "c", tipo: "lectura", titulo: "C", tema: 1, desde: 3, hasta: 3, formato: "manuscrita", descripcion: "" },
  ];
  it("cuenta por unidad, por tema y libres", () => {
    expect(contarRecursos(recursos)).toMatchObject({ actividad: 2, lectura: 1, diagnostico: 0 });
    expect(contarRecursos(recursos, { tema: 0, libres: true }).actividad).toBe(1);
  });
  it("máximo: lo del libro, o unas cuantas con IA si el libro no trae ese tipo", () => {
    expect(maximoPedido({ recursos }, 0, "actividad", true)).toBe(1);
    expect(maximoPedido({ recursos }, 0, "practica", true)).toBe(MAX_SIN_LIBRO);
    expect(maximoPedido({ recursos: recursos.map((r) => ({ ...r, actividadId: "y" })) }, 0, "actividad", true)).toBe(0);
  });
  it("siguiente recurso sin usar", () => {
    expect(siguienteRecurso({ recursos }, 0, "actividad")?.id).toBe("a");
    expect(siguienteRecurso({ recursos }, 1, "actividad")).toBeUndefined();
  });
  it("lee la cantidad pedida", () => {
    expect(leerCantidad("4", 3)).toBe(3);
    expect(leerCantidad("-1", 3)).toBe(0);
    expect(leerCantidad("2.7", 3)).toBe(2);
  });
});

describe("periodos", () => {
  it("reparte el curso por unidad y por tema", () => {
    const p = periodosPlaneacion([{ temas: [1, 2] }, { temas: [1] }], "2027-01-01", "2027-01-20");
    expect(p[0].unidad).toEqual({ desde: "2027-01-01", hasta: "2027-01-10" });
    expect(p[0].temas).toEqual([
      { desde: "2027-01-01", hasta: "2027-01-05" },
      { desde: "2027-01-06", hasta: "2027-01-10" },
    ]);
    expect(p[1].unidad).toEqual({ desde: "2027-01-11", hasta: "2027-01-20" });
  });
  it("sin fechas no hay periodos", () => {
    expect(periodosPlaneacion([{ temas: [1] }], undefined, undefined)[0]).toEqual({ temas: [undefined] });
  });
  it("semanas", () => {
    expect(semanasDe({ desde: "2027-01-01", hasta: "2027-01-10" })).toBe(2);
    expect(semanasDe({ desde: "2027-01-01", hasta: "2027-01-07" })).toBe(1);
  });
});

describe("asignadasDelCurso", () => {
  const unidades = [
    { nombre: "Unidad Uno", temas: [{ nombre: "Estimación", subtemas: [] }, { nombre: "Intervalos", subtemas: ["Media", "Proporciones"] }] },
    { nombre: "Unidad Dos", temas: [{ nombre: "Hipótesis", subtemas: [] }] },
  ];
  const cal = [
    { unidad: { desde: "2027-01-01", hasta: "2027-01-31" }, puntos: [{ tema: 0, subtema: -1, desde: "2027-01-01", hasta: "2027-01-10" }, { tema: 1, subtema: 0, desde: "2027-01-11", hasta: "2027-01-20" }, { tema: 1, subtema: 1, desde: "2027-01-21", hasta: "2027-01-31" }] },
    { unidad: { desde: "2027-02-01", hasta: "2027-02-28" }, puntos: [{ tema: 0, subtema: -1, desde: "2027-02-01", hasta: "2027-02-28" }] },
  ] as unknown as Parameters<typeof asignadasDelCurso>[1];
  const act = (id: string, fecha: string, temario?: { unidad: string; temas: string[] }, grupoId = "g1") => ({ id, titulo: id, grupoId, fechaAplicacion: fecha, ...(temario ? { temario } : {}) });
  it("acomoda por temario y, si no lo reconoce, por la fecha", () => {
    const r = asignadasDelCurso(
      unidades,
      cal,
      "g1",
      [
        act("a", "2027-03-01", { unidad: "Unidad uno", temas: ["Intervalos", "Proporciones"] }),
        act("b", "2027-01-05", { unidad: "Otra asignatura", temas: [] }),
        act("c", "2027-02-10"),
        act("d", "2027-01-15", { unidad: "Unidad Uno", temas: ["Otro tema"] }),
        act("e", "2027-01-05", undefined, "g2"),
        act("f", "2027-01-05"),
        act("g", "2026-12-01"),
      ],
      new Set(["f"]),
    );
    expect(r[0].temas[1].subtemas[1].map((a) => a.id)).toEqual(["a"]);
    expect(r[0].temas[0].general.map((a) => a.id)).toEqual(["b"]);
    expect(r[0].temas[1].subtemas[0].map((a) => a.id)).toEqual(["d"]);
    expect(r[1].temas[0].general.map((a) => a.id)).toEqual(["c"]);
    expect(r.flatMap((u) => [...u.unidad, ...u.temas.flatMap((t) => [...t.general, ...t.subtemas.flat()])]).map((a) => a.id).sort()).toEqual(["a", "b", "c", "d"]);
  });
});
