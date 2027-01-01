import { describe, expect, it } from "vitest";
import { agruparTemaSubtema, calendarioPlaneacion, contarRecursos, generadasPorPunto, limitarFechaPunto, maximoPedido, siguienteRecurso, sincronizarPlaneacion, ubicarEnTemario } from "../planeacion";
import type { Actividad, BaseDeDatos, Planeacion, RecursoLibro } from "../tipos";

const unidades = [
  { temas: [{ nombre: "Tema A", subtemas: ["a1", "a2"] }, { nombre: "Tema B", subtemas: [] }] },
  { temas: [{ nombre: "Tema C", subtemas: ["c1"] }] },
];

describe("línea de tiempo de la planeación", () => {
  it("numera los subtemas por unidad y los reparte en partes iguales", () => {
    const cal = calendarioPlaneacion(unidades, "2027-01-01", "2027-01-24");
    expect(cal[0].unidad).toEqual({ desde: "2027-01-01", hasta: "2027-01-12" });
    expect(cal[0].puntos.map((p) => [p.numero, p.clave, p.nombre, p.desde, p.hasta])).toEqual([
      ["1.1", "0.0", "a1", "2027-01-01", "2027-01-03"],
      ["1.2", "0.1", "a2", "2027-01-04", "2027-01-06"],
      ["1.3", "1.-1", "Tema B", "2027-01-07", "2027-01-12"],
    ]);
    expect(cal[0].temas).toEqual([
      { desde: "2027-01-01", hasta: "2027-01-06" },
      { desde: "2027-01-07", hasta: "2027-01-12" },
    ]);
    expect(cal[1].puntos[0].numero).toBe("2.1");
  });

  it("usa la fecha que movió el profesor y recorre el periodo de su tema", () => {
    const cal = calendarioPlaneacion(unidades, "2027-01-01", "2027-01-24", [{ "0.1": "2027-01-05" }]);
    const [a1, a2, b] = cal[0].puntos;
    expect(a1.hasta).toBe("2027-01-04");
    expect(a2).toMatchObject({ desde: "2027-01-05", hasta: "2027-01-06", movido: true });
    expect(b.movido).toBe(false);
    expect(cal[0].temas[0]).toEqual({ desde: "2027-01-01", hasta: "2027-01-06" });
  });

  it("no deja salir de la unidad ni brincar a los vecinos", () => {
    const cal = calendarioPlaneacion(unidades, "2027-01-01", "2027-01-24")[0];
    expect(limitarFechaPunto(cal, "0.1", "2027-01-20")).toBe("2027-01-07");
    expect(limitarFechaPunto(cal, "0.1", "2026-12-01")).toBe("2027-01-01");
    expect(limitarFechaPunto(cal, "1.-1", "2027-03-01")).toBe("2027-01-12");
    expect(limitarFechaPunto(cal, "9.9", "2027-01-02")).toBeNull();
    expect(limitarFechaPunto(cal, "0.0", "mañana")).toBeNull();
  });

  it("sin fechas del curso no hay puntos", () => {
    expect(calendarioPlaneacion(unidades, undefined, undefined)[0]).toEqual({ temas: [undefined, undefined], puntos: [] });
  });

  it("las actividades del tema en general van al primer subtema", () => {
    const mapa = generadasPorPunto(unidades[0].temas, [
      { general: ["g"], subtemas: [["x"], ["y"]] },
      { general: ["z"], subtemas: [] },
    ]);
    expect(mapa.get("0.0")).toEqual(["g", "x"]);
    expect(mapa.get("0.1")).toEqual(["y"]);
    expect(mapa.get("1.-1")).toEqual(["z"]);
  });
});

describe("actividades por tema y subtema", () => {
  const temas = [
    { nombre: "Álgebra", subtemas: ["Áreas", "Volúmenes"] },
    { nombre: "Ecuaciones", subtemas: [] },
  ];
  const act = (titulo: string, fechaAplicacion: string, elegidos: string[]) => ({ titulo, fechaAplicacion, temario: { temas: elegidos } });

  it("reconoce tema y subtema en el temario de la actividad", () => {
    expect(ubicarEnTemario(temas, ["álgebra", "volúmenes"])).toEqual({ tema: 0, subtema: 1 });
    expect(ubicarEnTemario(temas, ["Áreas"])).toEqual({ tema: 0, subtema: 0 });
    expect(ubicarEnTemario(temas, ["Ecuaciones"])).toEqual({ tema: 1, subtema: -1 });
    expect(ubicarEnTemario(temas, ["Otra cosa"])).toEqual({ tema: -1, subtema: -1 });
  });

  it("agrupa tema → subtema en orden de fecha y numera como la planeación", () => {
    const g = agruparTemaSubtema(0, temas, [
      act("b", "2027-02-01", ["Álgebra", "Áreas"]),
      act("a", "2027-01-15", ["Álgebra", "Áreas"]),
      act("c", "2027-01-01", ["Álgebra"]),
      act("d", "2027-01-01", ["Ecuaciones"]),
      act("e", "2027-01-01", []),
    ]);
    expect(g.temas[0].subtemas.map((s) => [s.numero, s.items.map((x) => x.titulo)])).toEqual([
      ["1.1", ["a", "b"]],
      ["1.2", []],
    ]);
    expect(g.temas[0].general.map((x) => x.titulo)).toEqual(["c"]);
    expect(g.temas[1]).toMatchObject({ numero: "1.3", general: [{ titulo: "d" }] });
    expect(g.otras.map((x) => x.titulo)).toEqual(["e"]);
  });
});

describe("recursos del libro por subtema", () => {
  const unidad = {
    recursos: [
      { id: "r1", tipo: "actividad", titulo: "A", tema: 0, subtema: 1, desde: 1, hasta: 1, formato: "manuscrita", descripcion: "" },
      { id: "r2", tipo: "actividad", titulo: "B", tema: 0, desde: 2, hasta: 2, formato: "manuscrita", descripcion: "" },
    ] as RecursoLibro[],
  };
  it("primero los del subtema y luego los del tema en general", () => {
    expect(siguienteRecurso(unidad, 0, "actividad", 1)?.id).toBe("r1");
    expect(siguienteRecurso(unidad, 0, "actividad", 0)?.id).toBe("r2");
    expect(maximoPedido(unidad, 0, "actividad", true, 1)).toBe(2);
    expect(maximoPedido(unidad, 0, "actividad", true, 0)).toBe(1);
    expect(contarRecursos(unidad.recursos, { tema: 0, subtema: -1 }).actividad).toBe(1);
  });
});

describe("poner al día las actividades de la planeación", () => {
  it("toman la fecha y el subtema de la línea de tiempo", () => {
    const actividad = (id: string, temas: string[]) => ({ id, grupoId: "g", titulo: id, fechaAplicacion: "2027-01-01", temario: { asignaturaId: "as", unidad: "U1", temas } }) as unknown as Actividad;
    const db = {
      asignaturas: [{ id: "as", unidades: [{ nombre: "U1", temas: [{ nombre: "Tema A", subtemas: ["a1", "a2"] }] }] }],
      grupos: [{ id: "g", inicio: "2027-01-01", fin: "2027-01-10" }],
      actividades: [actividad("x", ["Tema A", "a2"]), actividad("y", ["Tema A"])],
    } as unknown as Pick<BaseDeDatos, "actividades" | "asignaturas" | "grupos">;
    const plan = { asignaturaId: "as", grupoId: "g", unidades: [{ filas: [], recursos: [], generadas: ["x", "y"], fechas: { "0.1": "2027-01-08" } }] } as unknown as Planeacion;
    expect(sincronizarPlaneacion(db, plan, "todas")).toBe(1);
    expect(db.actividades[0].fechaAplicacion).toBe("2027-01-08");
    // La del tema en general va a la fecha del primer subtema (ya era el 1 de enero).
    expect(db.actividades[1].fechaAplicacion).toBe("2027-01-01");
    expect(sincronizarPlaneacion(db, plan, "todas")).toBe(0);
  });
});
