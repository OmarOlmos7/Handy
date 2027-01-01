import { beforeEach, describe, expect, it, vi } from "vitest";
import { enEsperaDeCreditos, esperaCreditosDe, evaluacionAbandonada, pendientesPorReanudar } from "../espera-creditos";
import type { Actividad, BaseDeDatos, Entrega, Grupo, Movimiento } from "../tipos";

vi.mock("server-only", () => ({}));

const ahora = Date.parse("2026-12-04T18:00:00Z");
const hace = (min: number) => new Date(ahora - min * 60_000).toISOString();

function entrega(matricula: string, cambios: Partial<Entrega> = {}): Entrega {
  return { actividadId: "examen", matricula, estado: "entregada", paginasRecibidas: 0, resultados: [], positivos: [], mejoras: [], respuestas: [], ...cambios };
}

function base(entregas: Entrega[], movimientos: Movimiento[] = []) {
  return {
    grupos: [{ id: "g1", profesorId: "p1", materia: "Física", nombre: "A", alumnos: [] } as unknown as Grupo],
    actividades: [{ id: "examen", grupoId: "g1", titulo: "Examen", rubricaConfirmada: true, reactivos: [{ numero: 1 }] } as unknown as Actividad],
    entregas,
    movimientos,
  } as unknown as BaseDeDatos;
}

describe("entregas en espera de créditos", () => {
  it("reconoce la marca nueva y el error que guardaban las versiones anteriores", () => {
    expect(enEsperaDeCreditos(entrega("A", { esperaCreditos: hace(5) }))).toBe(true);
    expect(enEsperaDeCreditos(entrega("B", { error: "No hay créditos suficientes para evaluar. Compra créditos y vuelve a intentar." }))).toBe(true);
    expect(enEsperaDeCreditos(entrega("C", { error: "Haiku no dio respuesta y no hay créditos suficientes para evaluar con Sonnet 5.5 bajo." }))).toBe(true);
    expect(enEsperaDeCreditos(entrega("D", { error: "No se pudo evaluar la entrega." }))).toBe(false);
  });

  it("nunca toma entregas ya evaluadas (no se cobran dos veces) ni copias de equipo", () => {
    expect(enEsperaDeCreditos(entrega("A", { estado: "aprobada", esperaCreditos: hace(5) }))).toBe(false);
    expect(enEsperaDeCreditos(entrega("B", { estado: "evaluada", esperaCreditos: hace(5) }))).toBe(false);
    expect(enEsperaDeCreditos(entrega("C", { esperaCreditos: hace(5), equipoDe: "A" }))).toBe(false);
  });

  it("una evaluación en curso por más de 10 minutos sin error se da por abandonada", () => {
    expect(evaluacionAbandonada(entrega("A", { evaluandoDesde: hace(11) }), ahora)).toBe(true);
    expect(evaluacionAbandonada(entrega("A", { evaluandoDesde: hace(3) }), ahora)).toBe(false);
    expect(evaluacionAbandonada(entrega("A"), ahora)).toBe(false);
  });

  it("agrupa lo que falta por profesor y actividad, y omite rúbricas sin confirmar", () => {
    const db = base([
      entrega("A", { estado: "aprobada" }),
      entrega("B", { esperaCreditos: hace(5) }),
      entrega("C", { error: "No hay créditos suficientes para evaluar." }),
      entrega("D", { evaluandoDesde: hace(30) }),
      entrega("E", { esperaCreditos: hace(5), respuestas: undefined }),
    ]);
    expect(pendientesPorReanudar(db, ahora).get("p1")?.get("examen")).toEqual(["B", "C", "D"]);
    db.actividades[0].rubricaConfirmada = false;
    expect(pendientesPorReanudar(db, ahora).size).toBe(0);
  });

  it("resume para el panel cuántas esperan créditos en cada actividad", () => {
    const db = base([entrega("A", { estado: "aprobada" }), entrega("B", { esperaCreditos: hace(5) }), entrega("C", { esperaCreditos: hace(5) })]);
    expect(esperaCreditosDe(db, "p1")).toEqual([{ actividadId: "examen", titulo: "Examen", n: 2 }]);
    expect(esperaCreditosDe(db, "otro")).toEqual([]);
  });
});

// Reanudación: la base vive en memoria y la evaluación se simula (sin IA).
let db: BaseDeDatos;
const evaluarVarias = vi.fn();
const marcarEnFila = vi.fn();
vi.mock("../almacen", () => ({ leerAhora: () => db }));
vi.mock("../evaluacion", () => ({ evaluarVarias: (...a: unknown[]) => evaluarVarias(...a), marcarEnFila: (...a: unknown[]) => marcarEnFila(...a) }));

const credito = (cantidad: number): Movimiento => ({ profesorId: "p1", fecha: "2026-12-04", concepto: "x", cantidad });

describe("reanudar evaluaciones al recargar saldo", () => {
  beforeEach(() => {
    vi.resetModules();
    evaluarVarias.mockReset();
    marcarEnFila.mockReset();
  });

  it("sin saldo no hace nada; con saldo manda a evaluar las que esperan", async () => {
    const { reanudarEvaluaciones } = await import("../reanudar-evaluaciones");
    db = base([entrega("A", { estado: "aprobada" }), entrega("B", { esperaCreditos: hace(5) })], [credito(0)]);
    expect(await reanudarEvaluaciones()).toBe(0);
    expect(evaluarVarias).not.toHaveBeenCalled();

    db.movimientos.push(credito(50));
    evaluarVarias.mockResolvedValue({ evaluadas: 1, sinSaldo: false });
    expect(await reanudarEvaluaciones("p1")).toBe(1);
    expect(marcarEnFila).toHaveBeenCalledWith("examen", ["B"]);
    expect(evaluarVarias).toHaveBeenCalledWith("examen", ["B"]);
  });

  it("si vuelve a faltar saldo, no reintenta hasta que el saldo cambie", async () => {
    const { reanudarEvaluaciones } = await import("../reanudar-evaluaciones");
    db = base([entrega("B", { esperaCreditos: hace(5) }), entrega("C", { esperaCreditos: hace(5) })], [credito(3)]);
    evaluarVarias.mockResolvedValue({ evaluadas: 1, sinSaldo: true });
    await reanudarEvaluaciones();
    expect(evaluarVarias).toHaveBeenCalledTimes(1);
    await reanudarEvaluaciones();
    expect(evaluarVarias).toHaveBeenCalledTimes(1);
    // Recarga (compra, ajuste o renovación): se reanuda sola.
    db.movimientos.push(credito(100));
    evaluarVarias.mockResolvedValue({ evaluadas: 2, sinSaldo: false });
    await reanudarEvaluaciones();
    expect(evaluarVarias).toHaveBeenCalledTimes(2);
  });

  it("otro profesor no dispara las del primero", async () => {
    const { reanudarEvaluaciones } = await import("../reanudar-evaluaciones");
    db = base([entrega("B", { esperaCreditos: hace(5) })], [credito(100)]);
    expect(await reanudarEvaluaciones("p2")).toBe(0);
    expect(evaluarVarias).not.toHaveBeenCalled();
  });
});
