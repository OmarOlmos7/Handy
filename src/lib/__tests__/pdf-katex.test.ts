import { describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
import fs from "node:fs";
import { htmlResumen, htmlSolucion } from "../pdf-estudio";
import type { Actividad, Entrega } from "../tipos";

const actividad = {
  reactivos: [
    {
      numero: 1,
      tipo: "desarrollo",
      tema: "7.2 Áreas de regiones planas",
      puntos: 50,
      pagina: 1,
      habilidad: "",
      enunciado: "Sea la función $f(x) = -x^2 + 4x + 5$. Calcula el área en $[0, 4]$.",
      solucionPasos: ["Se plantea $A = \\int_0^4 (-x^2 + 4x + 5)\\,dx$", "$F(4) = -\\dfrac{64}{3} + 32 + 20 = \\dfrac{92}{3}$"],
      respuesta: "$A = \\dfrac{92}{3} \\approx 30.67\\ \\text{u}^2$",
    },
    { numero: 2, tipo: "abierto", tema: "Áreas", puntos: 50, pagina: 1, habilidad: "", enunciado: "Explica <b>por qué</b>.", respuesta: "(125)/(6) ~ 20.83 u^2" },
  ],
} as unknown as Actividad;

describe("PDF de retroalimentación con KaTeX", () => {
  it("la solución dibuja las fórmulas con KaTeX (integrales, fracciones) y escapa el texto", () => {
    const html = htmlSolucion(actividad, "");
    expect(html).toContain('class="katex"');
    expect(html).toContain("mop op-symbol"); // la integral
    expect(html).toContain("mfrac"); // las fracciones
    expect(html).not.toContain("_0^4");
    expect(html).toContain("&lt;b&gt;por qué&lt;/b&gt;");
    if (process.env.HTML_SOLUCION) fs.writeFileSync(process.env.HTML_SOLUCION, htmlSolucion(actividad, process.env.CSS_KATEX ?? ""));
  });
  it("el resumen muestra fórmulas de los comentarios con KaTeX", () => {
    const entrega = {
      positivos: ["Planteaste bien $\\int_0^4 f(x)\\,dx$."],
      mejoras: ["Revisa $F(-1)$."],
      resultados: [{ numero: 1, puntosObtenidos: 40, comentario: "Revisa $\\dfrac{92}{3}$", respuestaLeida: "", confianza: "alta" }],
    } as unknown as Entrega;
    const html = htmlResumen(actividad, entrega, true, "");
    expect(html).toContain("40/50");
    expect(html).toContain('class="katex"');
  });
});
