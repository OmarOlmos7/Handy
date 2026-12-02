import { describe, expect, it } from "vitest";
import { compilarExpresion } from "../expresion";
import { calcularGrafica, marcas, normalizarPaginas } from "../graficas";
import { altoAbierto, altoDesarrollo } from "../cuadros-hoja";

describe("compilarExpresion", () => {
  const v = (e: string, x: number) => compilarExpresion(e)!(x);
  it("evalúa polinomios, potencias y signos", () => {
    expect(v("12 - 3*x", 2)).toBe(6);
    expect(v("-1.5*x^2 + 12*x - 20", 2)).toBe(-2);
    expect(v("-x^2", 3)).toBe(-9);
    expect(v("2^-1", 0)).toBe(0.5);
  });
  it("acepta multiplicación implícita, LaTeX básico y prefijos", () => {
    expect(v("2x", 4)).toBe(8);
    expect(v("3(x-1)", 3)).toBe(6);
    expect(v("V(x) = 12 - 3x", 1)).toBe(9);
    expect(v("$\\frac{x}{2}$".replace("\\frac{x}{2}", "x/2"), 4)).toBe(2);
    expect(v("x^{2} \\cdot 2", 3)).toBe(18);
    expect(v("−4·x", 1)).toBe(-4);
  });
  it("conoce funciones y constantes", () => {
    expect(v("sin(pi/2)", 0)).toBeCloseTo(1);
    expect(v("sqrt(x)", 9)).toBe(3);
    expect(v("2pi", 0)).toBeCloseTo(2 * Math.PI);
    expect(v("exp(0) + ln(e)", 0)).toBe(2);
  });
  it("rechaza lo que no es una expresión", () => {
    expect(compilarExpresion("alert(1)")).toBeNull();
    expect(compilarExpresion("12 kN")).toBeNull();
    expect(compilarExpresion("(x+1")).toBeNull();
    expect(compilarExpresion("")).toBeNull();
  });
});

describe("calcularGrafica", () => {
  const cortante = {
    titulo: "V(x)",
    ejeX: "x (m)",
    ejeY: "V (kN)",
    tramos: [
      { desde: 0, hasta: 2, expresion: "10" },
      { desde: 2, hasta: 6, expresion: "-5" },
    ],
    puntos: [
      { x: 0, etiqueta: "V(0)" },
      { x: 2, etiqueta: "V(2⁺)" },
      { x: 9, etiqueta: "fuera" },
    ],
  };
  it("muestra los tramos y evalúa los puntos con el código", () => {
    const s = calcularGrafica(cortante)!;
    expect(s.xMin).toBe(0);
    expect(s.xMax).toBe(6);
    expect(s.tramos).toHaveLength(2);
    expect(s.yMax).toBeGreaterThan(10);
    expect(s.yMin).toBeLessThan(-5);
    // En el cambio de tramo vale el tramo que empieza; el punto fuera del dominio se descarta.
    expect(s.puntos.map((p) => p.y)).toEqual([10, -5]);
  });
  it("descarta gráficas sin tramos legibles", () => {
    expect(calcularGrafica({ ...cortante, tramos: [{ desde: 0, hasta: 1, expresion: "kN" }] })).toBeNull();
    expect(normalizarPaginas([{ titulo: "x", texto: [" "], graficas: [{ ...cortante, tramos: [] }] }])).toBeUndefined();
    expect(normalizarPaginas([{ titulo: "Diagramas", texto: [], graficas: [cortante] }])).toHaveLength(1);
  });
  it("marcas bonitas", () => {
    expect(marcas(0, 6, 6)).toEqual([0, 1, 2, 3, 4, 5, 6]);
    expect(marcas(-5.6, 11.2, 6)).toEqual([-5, 0, 5, 10]);
    expect(marcas(0, 7.3, 8)).toEqual([0, 1, 2, 3, 4, 5, 6, 7]);
  });
});

describe("cuadros de escritura", () => {
  it("crecen al subir los renglones (antes se topaban en 290 px)", () => {
    expect(altoDesarrollo({ lineas: 12 })).toBe(240);
    expect(altoDesarrollo({ lineas: 16 })).toBeLessThan(altoDesarrollo({ lineas: 24 }));
    expect(altoDesarrollo({ lineas: 45 })).toBe(800);
    expect(altoAbierto({ lineas: 6 })).toBeLessThan(altoAbierto({ lineas: 12 }));
  });
});
