import { describe, expect, it } from "vitest";
import { acomodoCarriles, fechasDeTemas } from "../mapa-carriles";

const asignatura = {
  unidades: [
    { nombre: "U1", temas: [{ nombre: "A", subtemas: ["a1"] }, { nombre: "B", subtemas: [] }] },
    { nombre: "U2", temas: [{ nombre: "C", subtemas: [] }, { nombre: "D", subtemas: [] }] },
    { nombre: "U3", temas: [{ nombre: "E", subtemas: [] }] },
  ],
};

describe("mapa del curso en carriles", () => {
  it("pone cada unidad en su carril y los temas en orden de izquierda a derecha", () => {
    const m = acomodoCarriles(asignatura, []);
    const p = m.posiciones;
    expect(p["U1 › A"].y).toBe(p["U1 › B"].y);
    expect(p["U2 › C"].y).toBeGreaterThan(p["U1 › A"].y);
    const xs = ["U1 › A", "U1 › B", "U2 › C", "U2 › D", "U3 › E"].map((k) => p[k].x);
    for (let i = 1; i < xs.length; i++) expect(xs[i] - xs[i - 1]).toBeGreaterThanOrEqual(m.paso);
    expect(m.eje).toBeNull();
    expect(m.numeros["U2 › D"]).toBe("2.2");
    // Secuencia: dentro de cada unidad y del último tema de una al primero de la siguiente.
    expect(m.secuencia.map((s) => `${s.a}→${s.b}`)).toEqual(["U1 › A→U1 › B", "U1 › B→U2 › C", "U2 › C→U2 › D", "U2 › D→U3 › E"]);
  });

  it("acomoda los temas según las fechas del curso y marca hoy", () => {
    const f = fechasDeTemas(asignatura.unidades, "2027-01-01", "2027-06-30", "2027-03-15")!;
    expect(f.temas[0][0]).toBe("2027-01-01");
    const m = acomodoCarriles(asignatura, [], f);
    expect(m.eje?.marcas.map((x) => x.fecha.slice(0, 7))).toEqual(["2027-01", "2027-02", "2027-03", "2027-04", "2027-05", "2027-06"]);
    expect(m.eje?.hoy).toBeGreaterThan(m.posiciones["U1 › B"].x);
    expect(m.eje?.hoy).toBeLessThan(m.posiciones["U3 › E"].x);
  });

  it("une temas afines por arriba, en ángulo recto, del tema anterior al posterior", () => {
    const m = acomodoCarriles(asignatura, [{ a: "U3 › E", b: "U1 › A › a1", motivo: "x" }]);
    expect(m.afines).toHaveLength(1);
    const [ini, sube, avanza, fin] = m.afines[0].puntos;
    expect(ini).toEqual(m.posiciones["U1 › A"]);
    expect(fin).toEqual(m.posiciones["U3 › E"]);
    expect(sube.x).toBe(ini.x);
    expect(sube.y).toBeLessThan(ini.y);
    expect(avanza.y).toBe(sube.y);
    expect(avanza.x).toBe(fin.x);
  });
});
