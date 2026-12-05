import { describe, expect, it } from "vitest";
import { escalaEje, trazoCurva } from "../curva-suave";

describe("trazoCurva", () => {
  it("pasa por todos los puntos", () => {
    const d = trazoCurva([
      { x: 0, y: 10 },
      { x: 10, y: 0 },
      { x: 20, y: 5 },
    ]);
    expect(d.startsWith("M0,10")).toBe(true);
    expect(d).toContain(" 10,0 C");
    expect(d.endsWith(" 20,5")).toBe(true);
  });

  it("no se sale del rango de los datos (curva monótona)", () => {
    const ys = [100, 100, 0, 100, 100];
    const d = trazoCurva(ys.map((y, i) => ({ x: i * 10, y })));
    const numeros = [...d.matchAll(/-?\d+(\.\d+)?,(-?\d+(\.\d+)?)/g)].map((m) => Number(m[2]));
    expect(Math.min(...numeros)).toBeGreaterThanOrEqual(0);
    expect(Math.max(...numeros)).toBeLessThanOrEqual(100);
  });

  it("vacío y un solo punto", () => {
    expect(trazoCurva([])).toBe("");
    expect(trazoCurva([{ x: 3, y: 4 }])).toBe("M3,4");
  });
});

describe("escalaEje", () => {
  it("redondea el tope a un paso entero", () => {
    expect(escalaEje(0)).toEqual({ tope: 4, paso: 1 });
    expect(escalaEje(1)).toEqual({ tope: 1, paso: 1 });
    expect(escalaEje(7)).toEqual({ tope: 8, paso: 2 });
    expect(escalaEje(23)).toEqual({ tope: 30, paso: 10 });
  });
});
