import { describe, expect, it } from "vitest";
import { DIAS_PROXIMAS, diaMes, proximosDias, type ItemHoy } from "../agenda-hoy";

describe("proximosDias", () => {
  it("junta los siguientes 3 días con su fecha, sin hoy", () => {
    const delDia = (fecha: string): ItemHoy[] => [{ inicio: 480, tipo: "entrega", texto: `Tarea ${fecha}` }];
    const r = proximosDias("2026-12-30", delDia);
    expect(DIAS_PROXIMAS).toBe(3);
    expect(r.map((x) => x.fecha)).toEqual(["2026-12-31", "2027-01-01", "2027-01-02"]);
    expect(r[0].texto).toBe("Tarea 2026-12-31");
  });
  it("etiqueta día/mes", () => {
    expect(diaMes("2026-12-05")).toBe("5/12");
  });
});
