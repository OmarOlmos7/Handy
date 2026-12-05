import { describe, expect, it } from "vitest";
import { ejeTiempo, posicionesEnEje, semaforoAprobadas, semaforoPromedio } from "../perfil/eje-tiempo";

const dia = (s: string) => Date.parse(`${s}T00:00:00Z`);

describe("ejeTiempo", () => {
  it("va del inicio del curso a hoy con cuatro marcas parejas", () => {
    const eje = ejeTiempo(["2026-11-10T12:00:00Z"], () => "", "2026-11-01", new Date("2026-11-28T00:00:00Z"))!;
    expect(eje.inicio).toBe(dia("2026-11-01"));
    expect(eje.fin).toBe(dia("2026-11-28"));
    expect(eje.marcas.map((m) => m.t)).toEqual([dia("2026-11-01"), dia("2026-11-10"), dia("2026-11-19"), dia("2026-11-28")]);
  });

  it("sin fecha de inicio del curso empieza en el primer intento", () => {
    const eje = ejeTiempo(["2026-11-20T00:00:00Z", "2026-11-05T00:00:00Z"], () => "", undefined, new Date("2026-11-30T00:00:00Z"))!;
    expect(eje.inicio).toBe(dia("2026-11-05"));
  });

  it("sin intentos no hay eje", () => {
    expect(ejeTiempo([], () => "")).toBeUndefined();
  });
});

describe("posicionesEnEje", () => {
  it("reparte por fecha y separa intentos simultáneos", () => {
    const eje = { inicio: dia("2026-11-01"), fin: dia("2026-11-11") };
    expect(posicionesEnEje(["2026-11-01T00:00:00Z", "2026-11-06T00:00:00Z", "2026-11-06T00:00:00Z"], eje, 10, 100)).toEqual([10, 60, 60.5]);
  });
});

describe("semáforos", () => {
  it("promedio", () => {
    expect([69, 70, 85, 85.5, 86, 95, 96].map(semaforoPromedio)).toEqual(["rojo", "amarillo", "amarillo", "amarillo", "verde", "verde", "azul"]);
  });
  it("actividades aprobadas", () => {
    expect([0, 40, 41, 60, 61, 80, 81].map(semaforoAprobadas)).toEqual(["rojo", "rojo", "amarillo", "amarillo", "verde", "verde", "azul"]);
  });
});
