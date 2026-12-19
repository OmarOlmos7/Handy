import { describe, expect, it } from "vitest";
import { altaLista, pasosNuevos } from "../flujo";
import type { Actividad } from "../tipos";

const base = { reactivos: [] } as unknown as Actividad;
const seccion = (bloques: number) => ({ id: "s", titulo: "S", bloques: Array.from({ length: bloques }, (_, i) => ({ id: `b${i}`, tipo: "texto" as const })) });

describe("altaLista", () => {
  it("da por hecha el alta de las actividades que no son de creación manual", () => {
    expect(altaLista(base)).toBe(true);
  });

  it("en creación manual sigue en curso hasta guardar al menos un reactivo", () => {
    const manual = { ...base, manual: { estructura: "S", secciones: [seccion(1)] } } as Actividad;
    expect(altaLista(manual)).toBe(false);
    expect(altaLista({ ...manual, reactivos: [{ numero: 1 }] } as unknown as Actividad)).toBe(true);
  });

  it("en material solo de consulta basta un bloque guardado", () => {
    const material = { ...base, contenido: {}, manual: { estructura: "S", secciones: [seccion(0)] } } as unknown as Actividad;
    expect(altaLista(material)).toBe(false);
    expect(altaLista({ ...material, manual: { estructura: "S", secciones: [seccion(2)] } })).toBe(true);
  });
});

describe("pasosNuevos", () => {
  it("devuelve los pasos terminados desde la última vez", () => {
    expect(pasosNuevos([1], [1, 2])).toEqual([2]);
    expect(pasosNuevos([1, 2], [1, 2])).toEqual([]);
  });

  it("la primera vez solo anima el último paso terminado", () => {
    expect(pasosNuevos(null, [1, 2, 3])).toEqual([3]);
    expect(pasosNuevos(null, [])).toEqual([]);
  });
});
