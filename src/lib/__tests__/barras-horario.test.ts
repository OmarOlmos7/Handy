import { describe, expect, it } from "vitest";
import { barrasHorario } from "../perfil/tablero";

describe("barras del horario", () => {
  it("da el total por día y porcentajes por franja que suman 100", () => {
    const celdas = Array.from({ length: 7 }, () => [0, 0, 0, 0]);
    celdas[1] = [0, 1, 1, 1];
    celdas[3] = [0, 0, 2, 2];
    const b = barrasHorario(celdas);
    expect(b[1]).toEqual({ total: 3, porcentajes: [0, 34, 33, 33] });
    expect(b[3]).toEqual({ total: 4, porcentajes: [0, 0, 50, 50] });
    expect(b[0]).toEqual({ total: 0, porcentajes: [0, 0, 0, 0] });
  });
});
