import { describe, expect, it, vi } from "vitest";
import { modeloSuperior } from "../configuracion";
import { reforzarSiDuda } from "../respaldo-ia";
import type { PrecisionIA } from "../tipos";

const haiku: PrecisionIA = { motor: "rapido", esfuerzo: "alto" };
const sonnet = modeloSuperior(haiku)!.precision;
type C = "alta" | "media" | "baja";
const ev = (...c: C[]) => ({ resultados: c.map((confianza) => ({ confianza, respuestaLeida: "x", puntosObtenidos: 1 })) });

describe("refuerzo por baja confianza", () => {
  it("sin reactivos dudosos no vuelve a llamar a la IA", async () => {
    const llamar = vi.fn();
    const r = await reforzarSiDuda({ resultado: ev("alta", "media"), precision: haiku }, sonnet, llamar, () => true);
    expect(llamar).not.toHaveBeenCalled();
    expect(r).toMatchObject({ precision: haiku, reforzada: false });
  });

  it("con uno en confianza baja re-evalúa con el modelo superior y se queda con ella", async () => {
    const llamar = vi.fn(async () => ev("alta", "alta"));
    const r = await reforzarSiDuda({ resultado: ev("alta", "baja"), precision: haiku }, sonnet, llamar, () => true);
    expect(llamar).toHaveBeenCalledWith(sonnet);
    expect(r).toMatchObject({ precision: sonnet, reforzada: true });
  });

  it("conserva la primera si el superior duda más, falla, no hay saldo o no hay superior", async () => {
    const primera = { resultado: ev("alta", "baja"), precision: haiku };
    expect((await reforzarSiDuda(primera, sonnet, async () => ev("baja", "baja"), () => true)).reforzada).toBe(false);
    expect((await reforzarSiDuda(primera, sonnet, async () => Promise.reject(new Error("x")), () => true)).reforzada).toBe(false);
    const llamar = vi.fn();
    expect((await reforzarSiDuda(primera, sonnet, llamar, () => false)).reforzada).toBe(false);
    expect((await reforzarSiDuda(primera, undefined, llamar, () => true)).reforzada).toBe(false);
    expect(llamar).not.toHaveBeenCalled();
  });
});
