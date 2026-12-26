import { describe, expect, it } from "vitest";
import type { IntentoActividad } from "../tipos";
import { frecuenciaTrabajo, histogramaCalificaciones } from "../perfil/tablero";

const intento = (actividadId: string, numero: number, fecha: string, hora: number, calificacion: number, segundos?: number): IntentoActividad =>
  ({ id: `${actividadId}-${numero}`, alumnoId: "a", grupoId: "g", actividadId, numero, origen: numero === 1 ? "entrega" : "caso", calificacion, porEtapa: {}, nivel: "relacional", fecha, dia: 1, hora, segundos }) as unknown as IntentoActividad;

describe("histograma de calificaciones", () => {
  it("cuenta cada intento en su rango", () => {
    expect(histogramaCalificaciones([{ calificacion: 40 }, { calificacion: 60 }, { calificacion: 69 }, { calificacion: 70 }, { calificacion: 89 }, { calificacion: 90 }, { calificacion: 100 }])).toEqual([0, 0, 0, 0, 1, 0, 2, 1, 1, 2]);
  });
});

describe("frecuencia de trabajo", () => {
  it("cuenta horas, días, semanas (con huecos) y % de actividades aprobadas", () => {
    const f = frecuenciaTrabajo([
      // Lunes 2026-11-02 18:00 en México = 2026-11-03 00:00 UTC
      intento("x", 1, "2026-11-03T00:00:00.000Z", 18, 60, 600),
      intento("x", 2, "2026-11-03T02:00:00.000Z", 20, 80, 1200),
      // Semana del 16 (la del 9 queda en cero)
      intento("y", 1, "2026-11-17T16:00:00.000Z", 10, 50),
    ]);
    expect(f.porHora[18]).toBe(1);
    expect(f.porHora[20]).toBe(1);
    expect(f.porHora[10]).toBe(1);
    expect(f.diasActivos).toBe(2);
    expect(f.porSemana).toEqual([
      { lunes: "2026-11-02", intentos: 2 },
      { lunes: "2026-11-09", intentos: 0 },
      { lunes: "2026-11-16", intentos: 1 },
    ]);
    expect(f.semanasActivas).toBe(2);
    expect(f.promedioSemanal).toBe(1);
    expect(f.minutosPorIntento).toBe(15);
    expect(f.aprobadas).toBe(50);
  });

  it("sin intentos no inventa números", () => {
    const f = frecuenciaTrabajo([]);
    expect(f.porSemana).toEqual([]);
    expect([f.promedioSemanal, f.minutosPorIntento, f.aprobadas]).toEqual([null, null, null]);
  });
});
