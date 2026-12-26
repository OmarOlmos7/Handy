import { describe, expect, it } from "vitest";
import { lineaTiempoProyecto } from "../linea-proyecto";

describe("lineaTiempoProyecto", () => {
  const etapas = [
    { fechaInicio: "2026-11-01", fecha: "2026-11-10" },
    { fecha: "2026-11-20" },
    { fechaInicio: "2026-11-25", fecha: "2026-11-30" },
  ];

  it("encadena las etapas sin fecha de inicio y mide cada tramo en días", () => {
    const l = lineaTiempoProyecto(etapas, "2026-10-01")!;
    expect(l.inicio).toBe("2026-11-01");
    expect(l.fin).toBe("2026-11-30");
    expect(l.etapas.map((e) => [e.desde, e.hasta, e.dias])).toEqual([
      ["2026-11-01", "2026-11-10", 10],
      ["2026-11-11", "2026-11-20", 10],
      ["2026-11-25", "2026-11-30", 6],
    ]);
    expect(l.transcurrido).toBe(0);
    expect(l.etapas.every((e) => e.estado === "pendiente")).toBe(true);
  });

  it("marca la etapa de hoy, las pasadas y las cerradas", () => {
    const l = lineaTiempoProyecto([{ ...etapas[0], cerradaEn: "2026-11-11T00:00:00Z" }, etapas[1], etapas[2]], "2026-11-15")!;
    expect(l.etapas.map((e) => e.estado)).toEqual(["cerrada", "en_curso", "pendiente"]);
    expect(l.transcurrido).toBe(50);
    expect(lineaTiempoProyecto(etapas, "2026-12-05")!.etapas.map((e) => e.estado)).toEqual(["cubierta", "cubierta", "cubierta"]);
  });

  it("sin fecha de entrega en alguna etapa no hay línea", () => {
    expect(lineaTiempoProyecto([{ fecha: "2026-11-10" }, {}], "2026-11-01")).toBeNull();
    expect(lineaTiempoProyecto([], "2026-11-01")).toBeNull();
  });
});
