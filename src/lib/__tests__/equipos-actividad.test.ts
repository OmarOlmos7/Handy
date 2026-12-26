import { describe, expect, it } from "vitest";
import { entregaPrincipal, integrantesDe, leerIntegrantes, matriculaPrincipal, resolverIntegrantes, sincronizarEquipos } from "../equipos-actividad";
import type { CuentaAlumno, Entrega } from "../tipos";

const base = (matricula: string, extra: Partial<Entrega> = {}): Entrega => ({
  actividadId: "act",
  matricula,
  estado: "entregada",
  paginasRecibidas: 1,
  resultados: [],
  positivos: [],
  mejoras: [],
  ...extra,
});

const grupo = {
  alumnos: [
    { matricula: "A1", nombre: "Ana", correo: "ana@x.mx" },
    { matricula: "B2", nombre: "Beto", correo: "beto@x.mx" },
    { matricula: "C3", nombre: "Caro", correo: "" },
  ],
};

describe("leerIntegrantes", () => {
  it("separa por comas, espacios y renglones, normaliza y quita repetidos", () => {
    expect(leerIntegrantes(" b2, Beto@X.mx\nc3;  b2 ")).toEqual(["B2", "beto@x.mx", "C3"]);
    expect(leerIntegrantes(undefined)).toEqual([]);
  });
});

describe("resolverIntegrantes", () => {
  it("encuentra por matrícula o correo", () => {
    const r = resolverIntegrantes({ entregas: [] }, grupo, "act", "A1", ["B2", "C3"]);
    expect(r.ok && r.alumnos.map((a) => a.matricula)).toEqual(["B2", "C3"]);
    const c = resolverIntegrantes({ entregas: [] }, grupo, "act", "A1", ["beto@x.mx"]);
    expect(c.ok && c.alumnos[0].matricula).toBe("B2");
  });
  it("agrega al curso a quien tiene cuenta pero aún no está en la lista", () => {
    const cuentasAlumno = [{ correo: "dani@x.mx", matricula: "D4", nombre: "Dani" } as CuentaAlumno];
    const r = resolverIntegrantes({ entregas: [], cuentasAlumno }, grupo, "act", "A1", ["dani@x.mx"]);
    expect(r.ok && r.nuevos.map((a) => a.matricula)).toEqual(["D4"]);
  });
  it("rechaza desconocidos, al propio alumno y a quien ya entregó", () => {
    expect(resolverIntegrantes({ entregas: [] }, grupo, "act", "A1", ["Z9"])).toEqual({ ok: false, error: "desconocidos", lista: ["Z9"] });
    expect(resolverIntegrantes({ entregas: [] }, grupo, "act", "A1", ["A1"])).toMatchObject({ ok: false, error: "tuMismo" });
    expect(resolverIntegrantes({ entregas: [base("B2")] }, grupo, "act", "A1", ["B2"])).toMatchObject({ ok: false, error: "yaEntregaron", lista: ["Beto"] });
    // La copia de su propio equipo sí se puede reemplazar al reenviar.
    expect(resolverIntegrantes({ entregas: [base("B2", { equipoDe: "A1" })] }, grupo, "act", "A1", ["B2"]).ok).toBe(true);
  });
});

describe("sincronizarEquipos", () => {
  it("copia calificación, comentarios y estado de la principal a cada compañero", () => {
    const db = { entregas: [base("A1", { equipo: ["B2", "C3"], estado: "aprobada", positivos: ["Bien"], calificacionManual: 9 })] };
    sincronizarEquipos(db);
    const b = db.entregas.find((e) => e.matricula === "B2")!;
    expect(b).toMatchObject({ equipoDe: "A1", estado: "aprobada", positivos: ["Bien"], calificacionManual: 9 });
    expect(b.equipo).toBeUndefined();
    expect(db.entregas).toHaveLength(3);
    // Un cambio en la principal llega a las copias.
    db.entregas[0].mejoras = ["Revisa unidades"];
    sincronizarEquipos(db);
    expect(db.entregas.find((e) => e.matricula === "C3")!.mejoras).toEqual(["Revisa unidades"]);
  });
  it("borra las copias si la principal se borra o el equipo cambia", () => {
    const db = { entregas: [base("A1", { equipo: ["B2", "C3"] })] };
    sincronizarEquipos(db);
    db.entregas[0].equipo = ["B2"];
    sincronizarEquipos(db);
    expect(db.entregas.map((e) => e.matricula).sort()).toEqual(["A1", "B2"]);
    db.entregas = db.entregas.filter((e) => e.matricula !== "A1");
    sincronizarEquipos(db);
    expect(db.entregas).toEqual([]);
  });
  it("respeta la entrega propia de un compañero que entregó por su cuenta", () => {
    const db = { entregas: [base("B2", { positivos: ["Propia"] }), base("A1", { equipo: ["B2"] })] };
    sincronizarEquipos(db);
    expect(db.entregas.find((e) => e.matricula === "B2")!.positivos).toEqual(["Propia"]);
  });
});

describe("principal del equipo", () => {
  it("lleva de la copia a la principal", () => {
    const db = { entregas: [base("A1", { equipo: ["B2"] })] };
    sincronizarEquipos(db);
    const copia = db.entregas.find((e) => e.matricula === "B2");
    expect(entregaPrincipal(db.entregas, copia)?.matricula).toBe("A1");
    expect(matriculaPrincipal(db.entregas, "act", "B2")).toBe("A1");
    expect(matriculaPrincipal(db.entregas, "act", "C3")).toBe("C3");
    expect(integrantesDe(db.entregas, copia!)).toEqual(["A1", "B2"]);
  });
});
