import { describe, expect, it } from "vitest";
import { firmaImpresionValida, firmarImpresion, ligaImpresion } from "../firma-impresion";

const clave = Buffer.alloc(32, 7);
const datos = { id: "act-1", version: "B", base: "https://ejemplo.mx" };

describe("firma de impresión", () => {
  it("acepta la firma vigente de los mismos datos", () => {
    const { e, f } = firmarImpresion(datos, 1_000, clave);
    expect(firmaImpresionValida(datos, e, f, 2_000, clave)).toBe(true);
  });

  it("rechaza otra actividad, otra versión, otra base, firma vencida o clave distinta", () => {
    const { e, f } = firmarImpresion(datos, 1_000, clave);
    expect(firmaImpresionValida({ ...datos, id: "act-2" }, e, f, 2_000, clave)).toBe(false);
    expect(firmaImpresionValida({ ...datos, version: "" }, e, f, 2_000, clave)).toBe(false);
    expect(firmaImpresionValida({ ...datos, base: "https://otro.mx" }, e, f, 2_000, clave)).toBe(false);
    expect(firmaImpresionValida(datos, e, f, 1_000 + 16 * 60_000, clave)).toBe(false);
    expect(firmaImpresionValida(datos, e, f, 2_000, Buffer.alloc(32, 8))).toBe(false);
    expect(firmaImpresionValida(datos, undefined, f, 2_000, clave)).toBe(false);
  });

  it("arma la liga con sus parámetros", () => {
    expect(ligaImpresion(datos, { auto: "1" })).toMatch(/^\/imprimir\/act-1\?v=B&b=https%3A%2F%2Fejemplo.mx&e=\d+&f=[\w-]+&auto=1$/);
  });
});
