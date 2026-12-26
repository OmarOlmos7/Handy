import { describe, expect, it } from "vitest";
import { CAMBIO_QR_MS, VALIDEZ_QR_MS, leerQrAsistencia, ligaQrAsistencia, vencimientoQr } from "../firma-asistencia";

const clave = Buffer.alloc(32, 7);
const datos = { grupoId: "g-1", sesion: "2026-11-30-0800", fin: 540, tolerancia: 10 };
const parametros = (liga: string) => Object.fromEntries(new URL(liga, "https://x").searchParams);

describe("QR de asistencia", () => {
  const ahora = Date.UTC(2026, 10, 30, 14, 0, 10);

  it("usa la misma liga durante medio minuto y cambia después", () => {
    expect(ligaQrAsistencia(datos, ahora, clave)).toBe(ligaQrAsistencia(datos, ahora + 5_000, clave));
    expect(ligaQrAsistencia(datos, ahora, clave)).not.toBe(ligaQrAsistencia(datos, ahora + CAMBIO_QR_MS, clave));
    expect(ligaQrAsistencia(datos, ahora, clave)).toMatch(/^\/asistencia\/g-1\/2026-11-30-0800\?f=540&r=10&e=\d+&s=[\w-]+$/);
  });

  it("acepta la firma vigente y la rechaza vencida o alterada", () => {
    const q = parametros(ligaQrAsistencia(datos, ahora, clave));
    expect(leerQrAsistencia("g-1", "2026-11-30-0800", q, ahora + 60_000, clave)).toEqual({ ok: true, datos });
    expect(leerQrAsistencia("g-1", "2026-11-30-0800", q, vencimientoQr(ahora) + 1, clave)).toEqual({ ok: false, motivo: "vencido" });
    expect(leerQrAsistencia("g-2", "2026-11-30-0800", q, ahora, clave)).toEqual({ ok: false, motivo: "invalido" });
    expect(leerQrAsistencia("g-1", "2026-11-30-0800", { ...q, r: "30" }, ahora, clave)).toEqual({ ok: false, motivo: "invalido" });
    expect(leerQrAsistencia("g-1", "2026-11-30-0800", q, ahora, Buffer.alloc(32, 8))).toEqual({ ok: false, motivo: "invalido" });
    expect(leerQrAsistencia("g-1", "2026-11-30-0800", {}, ahora, clave)).toEqual({ ok: false, motivo: "invalido" });
  });

  it("vale unos minutos después de dejar de mostrarse", () => {
    expect(vencimientoQr(ahora) - ahora).toBeGreaterThan(VALIDEZ_QR_MS);
    expect(vencimientoQr(ahora) - ahora).toBeLessThanOrEqual(VALIDEZ_QR_MS + CAMBIO_QR_MS);
  });
});
