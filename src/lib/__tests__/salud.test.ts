import { describe, expect, it } from "vitest";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { ARCHIVO_ESTADO_RESPALDOS, avisosRespaldos, comprobarSalud } from "../salud";

const carpetaNueva = () => fs.mkdtempSync(path.join(os.tmpdir(), "salud-prueba-"));

describe("comprobarSalud", () => {
  it("está bien sin base todavía (la app la crea en la primera petición)", () => {
    const s = comprobarSalud(carpetaNueva(), 0);
    expect(s.estado).toBe("ok");
    expect(s.comprobaciones.find((c) => c.nombre === "base")?.detalle).toBe("aún no existe");
  });

  it("está bien con una base válida y no deja archivos de prueba", () => {
    const carpeta = carpetaNueva();
    fs.writeFileSync(path.join(carpeta, "db.json"), JSON.stringify({ grupos: [] }));
    expect(comprobarSalud(carpeta, 0).estado).toBe("ok");
    expect(fs.readdirSync(carpeta)).toEqual(["db.json"]);
  });

  it("falla si db.json está dañado", () => {
    const carpeta = carpetaNueva();
    fs.writeFileSync(path.join(carpeta, "db.json"), "{ incompleto");
    const s = comprobarSalud(carpeta, 0);
    expect(s.estado).toBe("falla");
    expect(s.comprobaciones.find((c) => c.nombre === "base")).toMatchObject({ ok: false, detalle: "JSON dañado" });
  });

  it("falla si el disco no tiene el espacio mínimo", () => {
    const s = comprobarSalud(carpetaNueva(), Number.MAX_SAFE_INTEGER);
    expect(s.estado).toBe("falla");
    expect(s.comprobaciones.find((c) => c.nombre === "disco")?.ok).toBe(false);
  });

  it("falla si la carpeta de datos no se puede escribir", () => {
    const carpeta = carpetaNueva();
    const archivo = path.join(carpeta, "no-es-carpeta");
    fs.writeFileSync(archivo, "x");
    const s = comprobarSalud(archivo, 0);
    expect(s.estado).toBe("falla");
    expect(s.comprobaciones.find((c) => c.nombre === "datos")?.ok).toBe(false);
  });

  it("no expone rutas del servidor en la respuesta", () => {
    const carpeta = carpetaNueva();
    expect(JSON.stringify(comprobarSalud(carpeta, 0))).not.toContain(carpeta);
  });
});

describe("avisosRespaldos", () => {
  const ahora = Date.parse("2026-12-18T12:00:00Z");
  const conEstado = (estado: object) => {
    const carpeta = carpetaNueva();
    fs.writeFileSync(path.join(carpeta, ARCHIVO_ESTADO_RESPALDOS), JSON.stringify(estado));
    return carpeta;
  };

  it("avisa si nunca se instalaron los respaldos automáticos", () => {
    expect(avisosRespaldos(carpetaNueva(), ahora)).toHaveLength(1);
  });

  it("sin avisos con respaldo de anoche y prueba de esta semana correcta", () => {
    const c = conEstado({ ultimoRespaldo: "2026-12-18T09:30:00Z", ultimaPrueba: "2026-12-14T10:00:00Z", pruebaOk: true });
    expect(avisosRespaldos(c, ahora)).toEqual([]);
  });

  it("avisa respaldo atrasado y prueba fallida", () => {
    const c = conEstado({ ultimoRespaldo: "2026-12-15T09:30:00Z", ultimaPrueba: "2026-12-17T10:00:00Z", pruebaOk: false });
    const avisos = avisosRespaldos(c, ahora);
    expect(avisos).toHaveLength(2);
    expect(avisos[0]).toContain("74 horas");
  });

  it("avisa si la prueba de restauración no se ha hecho en más de 9 días", () => {
    const c = conEstado({ ultimoRespaldo: "2026-12-18T09:30:00Z", ultimaPrueba: "2026-12-01T10:00:00Z", pruebaOk: true });
    expect(avisosRespaldos(c, ahora)[0]).toContain("9 días");
  });

  it("los avisos no cambian el estado de salud (no deben provocar reinicios)", () => {
    const anterior = process.env.NODE_ENV;
    (process.env as Record<string, string>).NODE_ENV = "production";
    try {
      const s = comprobarSalud(carpetaNueva(), 0);
      expect(s.avisos.length).toBeGreaterThan(0);
      expect(s.estado).toBe("ok");
    } finally {
      (process.env as Record<string, string>).NODE_ENV = anterior!;
    }
  });
});
