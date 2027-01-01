import { describe, expect, it } from "vitest";
import {
  creditosPrueba,
  creditosPruebaOmision,
  cuentasDelPeriodo,
  diferenciaSaldo,
  eliminarCuentaAlumno,
  eliminarProfesor,
  leerCreditos,
  leerPeriodo,
  movimientoPrueba,
  quitarGrupo,
} from "../cuentas-admin";
import type { BaseDeDatos } from "../tipos";

function base(): BaseDeDatos {
  return {
    version: 3,
    profesores: [
      { id: "p1", tipo: "administrador", nombre: "Admin", correo: "admin@x.mx", contrasena: "x", creadoEn: "2026-10-01T10:00:00Z" },
      { id: "p2", tipo: "profesor", nombre: "Beto Paz", correo: "beto@x.mx", contrasena: "x", creadoEn: "2026-12-28T10:00:00Z" },
    ],
    cuentasAlumno: [{ id: "c1", tipo: "alumno", correo: "luz@x.mx", nombre: "Luz", matricula: "A1", contrasena: "x", creadoEn: "2026-12-30T10:00:00Z" }],
    sesiones: [
      { token: "t1", expira: "2027-01-12T18:00:00Z", profesorId: "p2" },
      { token: "t2", expira: "2027-01-12T18:00:00Z", alumnoId: "c1" },
    ],
    recuperaciones: [{ hash: "h", tipo: "profesor", cuentaId: "p2", vence: "2027-01-01" }],
    grupos: [
      { id: "g1", nombre: "3B", materia: "Física", profesorId: "p2", alumnos: [{ matricula: "A1", nombre: "Luz" }] } as BaseDeDatos["grupos"][number],
      { id: "g2", nombre: "4A", materia: "Química", profesorId: "p1", alumnos: [] } as unknown as BaseDeDatos["grupos"][number],
    ],
    actividades: [{ id: "a1", grupoId: "g1" } as BaseDeDatos["actividades"][number], { id: "a2", grupoId: "g2" } as BaseDeDatos["actividades"][number]],
    entregas: [
      { actividadId: "a1", matricula: "A1", estado: "entregada", resultados: [], positivos: [], mejoras: [] },
      { actividadId: "a2", matricula: "B1", estado: "entregada", resultados: [], positivos: [], mejoras: [] },
    ] as unknown as BaseDeDatos["entregas"],
    movimientos: [
      { profesorId: "p2", fecha: "2026-12-28", concepto: "Créditos de bienvenida", cantidad: 50 },
      { profesorId: "p1", fecha: "2026-10-01", concepto: "Créditos de bienvenida", cantidad: 50 },
    ],
    consumoIA: [{ fecha: "2026-12-29T10:00:00Z", tipo: "evaluacion", profesorId: "p2", modelo: "m", entrada: 1, salida: 1, cacheLectura: 0, cacheEscritura: 0, ok: true }],
    asignaturas: [{ id: "s1", profesorId: "p2" } as unknown as NonNullable<BaseDeDatos["asignaturas"]>[number]],
    autoactividades: [{ id: "x1", alumnoId: "c1" } as unknown as NonNullable<BaseDeDatos["autoactividades"]>[number]],
    eventosCalendario: [
      { id: "e1", creador: { tipo: "profesor", id: "p2" } } as unknown as NonNullable<BaseDeDatos["eventosCalendario"]>[number],
      { id: "e2", creador: { tipo: "alumno", id: "c1" } } as unknown as NonNullable<BaseDeDatos["eventosCalendario"]>[number],
    ],
  };
}

describe("créditos de prueba", () => {
  it("usa los que fijó el administrador y si no, los de omisión", () => {
    const db = base();
    expect(creditosPrueba(db, 50)).toBe(50);
    db.plataforma = { creditosPrueba: 0 };
    expect(creditosPrueba(db, 50)).toBe(0);
    db.plataforma = { creditosPrueba: 120 };
    expect(creditosPrueba(db, 50)).toBe(120);
  });

  it("lee la variable del servidor con 50 de respaldo", () => {
    expect(creditosPruebaOmision(undefined)).toBe(50);
    expect(creditosPruebaOmision("80")).toBe(80);
    expect(creditosPruebaOmision("abc")).toBe(50);
  });

  it("acepta solo enteros de 0 al tope", () => {
    expect(leerCreditos("25")).toBe(25);
    expect(leerCreditos(" 0 ")).toBe(0);
    expect(leerCreditos("-3")).toBeUndefined();
    expect(leerCreditos("2.5")).toBeUndefined();
    expect(leerCreditos("")).toBeUndefined();
    expect(leerCreditos("1000000")).toBeUndefined();
  });

  it("crea el movimiento de bienvenida solo si hay créditos", () => {
    expect(movimientoPrueba("p9", 0)).toBeUndefined();
    expect(movimientoPrueba("p9", 30, new Date("2026-12-31T12:00:00Z"))).toEqual({
      profesorId: "p9",
      fecha: "2026-12-31",
      concepto: "Créditos de bienvenida",
      cantidad: 30,
    });
  });

  it("calcula el ajuste para dejar el saldo exacto", () => {
    expect(diferenciaSaldo(47.6, 100)).toBe(52.4);
    expect(diferenciaSaldo(80, 20)).toBe(-60);
    expect(diferenciaSaldo(20, 20)).toBe(0);
  });
});

describe("cuentas nuevas por periodo", () => {
  it("filtra por fecha de alta y ordena de la más reciente", () => {
    const db = base();
    const ahora = new Date("2026-12-31T12:00:00Z");
    expect(cuentasDelPeriodo(db.profesores, "7", ahora).map((p) => p.id)).toEqual(["p2"]);
    expect(cuentasDelPeriodo(db.profesores, "todas", ahora).map((p) => p.id)).toEqual(["p2", "p1"]);
    expect(leerPeriodo("90")).toBe("90");
    expect(leerPeriodo("x")).toBe("30");
  });
});

describe("baja de cuentas", () => {
  it("quita un curso con sus actividades y entregas", () => {
    const db = base();
    const carpetas = quitarGrupo(db, "g1");
    expect(db.grupos.map((g) => g.id)).toEqual(["g2"]);
    expect(db.actividades.map((a) => a.id)).toEqual(["a2"]);
    expect(db.entregas.map((e) => e.actividadId)).toEqual(["a2"]);
    expect(carpetas).toContain("actividades/a1");
  });

  it("borra al profesor con sus cursos, créditos, sesiones y datos propios; conserva el consumo", () => {
    const db = base();
    const r = eliminarProfesor(db, "p2", { yo: "p1", admins: new Set(["admin@x.mx"]) });
    expect(r.ok).toBe(true);
    expect(db.profesores.map((p) => p.id)).toEqual(["p1"]);
    expect(db.grupos.map((g) => g.id)).toEqual(["g2"]);
    expect(db.entregas).toHaveLength(1);
    expect(db.movimientos.every((m) => m.profesorId !== "p2")).toBe(true);
    expect(db.sesiones.some((s) => s.profesorId === "p2")).toBe(false);
    expect(db.sesiones.some((s) => s.alumnoId === "c1")).toBe(true);
    expect(db.asignaturas).toEqual([]);
    expect(db.recuperaciones).toEqual([]);
    expect(db.eventosCalendario?.map((e) => e.id)).toEqual(["e2"]);
    expect(db.consumoIA).toHaveLength(1);
    expect(r.ok && r.carpetas).toContain("profesores/p2");
  });

  it("no borra la propia cuenta ni la de un administrador", () => {
    const db = base();
    expect(eliminarProfesor(db, "p1", { yo: "p1", admins: new Set() }).ok).toBe(false);
    expect(eliminarProfesor(db, "p1", { yo: "p2", admins: new Set(["admin@x.mx"]) }).ok).toBe(false);
    expect(eliminarProfesor(db, "nadie", { yo: "p1", admins: new Set() }).ok).toBe(false);
    expect(db.profesores).toHaveLength(2);
  });

  it("borra la cuenta del alumno y lo que guardó, pero sigue en la lista del curso", () => {
    const db = base();
    expect(eliminarCuentaAlumno(db, "c1").ok).toBe(true);
    expect(db.cuentasAlumno).toEqual([]);
    expect(db.sesiones.some((s) => s.alumnoId === "c1")).toBe(false);
    expect(db.autoactividades).toEqual([]);
    expect(db.eventosCalendario?.map((e) => e.id)).toEqual(["e1"]);
    expect(db.grupos[0].alumnos).toHaveLength(1);
  });
});
