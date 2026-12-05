import { describe, expect, it } from "vitest";
import { SEPARACION_ETIQUETA, coloresPorRenglon, xEtiqueta } from "../marcas-hoja";

describe("coloresPorRenglon", () => {
  it("da color 0 a la marca sola en su renglón y colores distintos, de izquierda a derecha, a las que lo comparten", () => {
    const c = coloresPorRenglon([
      { clave: "1.1", pagina: 1, y: 0.2, x: 0.5 },
      { clave: "1.2", pagina: 1, y: 0.405, x: 0.6 },
      { clave: "1.3", pagina: 1, y: 0.4, x: 0.1 },
      { clave: "1.4", pagina: 1, y: 0.41, x: 0.3 },
      { clave: "2.1", pagina: 2, y: 0.4, x: 0.2 },
    ]);
    expect(Object.fromEntries(c)).toEqual({ "1.1": 0, "1.3": 0, "1.4": 1, "1.2": 2, "2.1": 0 });
  });

  it("separa renglones que no están cerca", () => {
    const c = coloresPorRenglon([
      { clave: "a", pagina: 1, y: 0.3, x: 0.5 },
      { clave: "b", pagina: 1, y: 0.33, x: 0.2 },
    ]);
    expect([c.get("a"), c.get("b")]).toEqual([0, 0]);
  });
});

describe("xEtiqueta", () => {
  it("deja la separación después del final de la expresión sin salirse de la hoja", () => {
    expect(xEtiqueta(0.5)).toBeCloseTo(0.5 + SEPARACION_ETIQUETA);
    expect(xEtiqueta(0.99)).toBe(0.96);
  });
});
