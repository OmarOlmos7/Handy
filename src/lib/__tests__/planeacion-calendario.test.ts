import { describe, expect, it } from "vitest";
import { calendarioPlaneacion, generadasPorPunto, limitarFechaPunto } from "../planeacion";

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
