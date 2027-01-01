import { describe, expect, it } from "vitest";
import { proximasActividades, semanaSiguiente } from "../proximas-actividades";
import type { ActividadDelAlumno } from "../portal-alumno";

const item = (id: string, campos: Record<string, string | undefined>, estado?: string) =>
  ({ actividad: { id, titulo: id, fechaAplicacion: "2026-11-01", ...campos }, entrega: estado ? { estado } : undefined }) as unknown as ActividadDelAlumno;

describe("próximas actividades", () => {
  it("la semana siguiente va de lunes a domingo, también si hoy es domingo", () => {
    expect(semanaSiguiente("2026-11-29")).toEqual({ desde: "2026-11-30", hasta: "2026-12-06" });
    expect(semanaSiguiente("2026-11-23")).toEqual({ desde: "2026-11-30", hasta: "2026-12-06" });
    expect(semanaSiguiente("2026-11-27")).toEqual({ desde: "2026-11-30", hasta: "2026-12-06" });
  });

  it("muestra lo que vence, abre o se aplica la próxima semana, sin lo entregado", () => {
    const r = proximasActividades(
      [
        item("vence", { envioHasta: "2026-12-03T05:59:00.000Z" }), // 2 dic en México
        item("abre", { envioDesde: "2026-12-01T15:00:00.000Z", envioHasta: "2026-12-10T05:59:00.000Z" }),
        item("aplica", { fechaAplicacion: "2026-12-04" }),
        item("esta-semana", { envioHasta: "2026-11-28T05:59:00.000Z" }),
        item("entregada", { envioHasta: "2026-12-02T20:00:00.000Z" }, "evaluada"),
      ],
      "2026-11-29",
    );
    expect(r.map((x) => [x.actividad.id, x.motivo, x.fecha])).toEqual([
      ["abre", "abre", "2026-12-01"],
      ["vence", "vence", "2026-12-02"],
      ["aplica", "aplica", "2026-12-04"],
    ]);
  });
});
