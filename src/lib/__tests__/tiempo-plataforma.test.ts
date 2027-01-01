import { describe, expect, it } from "vitest";
import { MAX_BARRAS, registrarPulsoPlataforma, tiempoCurso, tiempoSemana, type DatosTiempoAlumno } from "../tiempo-plataforma";
import type { AccesoActividad, TiempoPlataforma } from "../tipos";

// 2026-12-03 es jueves; las 18:00 UTC son las 12:00 en el centro de México.
const en = (iso: string) => new Date(iso);

describe("tiempo en la plataforma", () => {
  it("suma pulsos por día con tope e ignora los que llegan muy seguidos", () => {
    const db: { tiempoPlataforma?: TiempoPlataforma[] } = {};
    expect(registrarPulsoPlataforma(db, "al1", 30, en("2026-12-03T18:00:00Z"))).toBe(30);
    expect(registrarPulsoPlataforma(db, "al1", 30, en("2026-12-03T18:00:05Z"))).toBe(0);
    expect(registrarPulsoPlataforma(db, "al1", 500, en("2026-12-03T18:00:40Z"))).toBe(60);
    expect(registrarPulsoPlataforma(db, "al2", 20, en("2026-12-03T18:00:41Z"))).toBe(20);
    expect(db.tiempoPlataforma).toHaveLength(2);
    expect(db.tiempoPlataforma!.find((x) => x.alumnoId === "al1")).toMatchObject({ dia: "2026-12-03", segundos: 90 });
    // Medianoche en México: día nuevo.
    registrarPulsoPlataforma(db, "al1", 30, en("2026-12-04T06:30:00Z"));
    expect(db.tiempoPlataforma!.filter((x) => x.alumnoId === "al1").map((x) => x.dia)).toEqual(["2026-12-03", "2026-12-04"]);
  });

  it("no guarda pulsos vacíos o inválidos", () => {
    const db: { tiempoPlataforma?: TiempoPlataforma[] } = {};
    expect(registrarPulsoPlataforma(db, "al1", "x", en("2026-12-03T18:00:00Z"))).toBe(0);
    expect(registrarPulsoPlataforma(db, "al1", -5, en("2026-12-03T18:00:00Z"))).toBe(0);
    expect(db.tiempoPlataforma ?? []).toHaveLength(0);
  });
});

describe("histogramas de tiempo", () => {
  const acc = (actividadId: string, dia: string, segundos: number, extra: Partial<AccesoActividad> = {}): AccesoActividad => ({
    grupoId: "g",
    matricula: "A1",
    actividadId,
    dia,
    veces: 1,
    segundos,
    ultima: `${dia}T12:00:00Z`,
    ...extra,
  });
  const base: DatosTiempoAlumno = {
    grupoId: "g",
    matricula: "A1",
    alumnoId: "al1",
    nombres: [
      { id: "a", nombre: "Tarea A" },
      { id: "b", nombre: "Quiz B" },
      { id: "p", nombre: "Mi práctica", propia: true },
    ],
    accesos: [
      acc("a", "2026-11-25", 600), // semana pasada
      acc("a", "2026-12-01", 300),
      acc("b", "2026-12-02", 900),
      acc("p", "2026-12-03", 120, { propia: true }),
      acc("b", "2026-12-02", 999, { grupoId: "otro" }), // otro curso: no cuenta
    ],
    tiempos: [{ actividadId: "a", matricula: "A1", segundos: 1500, porHora: [], porDia: [], primeraVez: "", ultimaVez: "" }],
    plataforma: [
      { alumnoId: "al1", dia: "2026-11-20", segundos: 1000, ultima: "" },
      { alumnoId: "al1", dia: "2026-12-02", segundos: 2000, ultima: "" },
      { alumnoId: "al2", dia: "2026-12-02", segundos: 5000, ultima: "" },
    ],
  };

  it("la semana actual cuenta de lunes a hoy, por actividad, de más a menos", () => {
    const h = tiempoSemana(base, "2026-12-03");
    expect(h.desde).toBe("2026-11-30");
    expect(h.barras.map((b) => [b.id, b.segundos])).toEqual([
      ["b", 900],
      ["a", 300],
      ["p", 120],
    ]);
    expect(h.barras.find((b) => b.id === "p")?.propia).toBe(true);
    expect(h.actividades).toBe(1320);
    expect(h.plataforma).toBe(2000);
  });

  it("el curso acumula desde su inicio y usa el cronómetro histórico si es mayor", () => {
    const h = tiempoCurso(base, "2026-12-03", "2026-11-23");
    expect(h.barras.map((b) => [b.id, b.segundos])).toEqual([
      ["a", 1500],
      ["b", 900],
      ["p", 120],
    ]);
    expect(h.plataforma).toBe(2000);
    expect(tiempoCurso(base, "2026-12-03").plataforma).toBe(3000);
  });

  it("junta en «Otras» lo que no cabe", () => {
    const nombres = Array.from({ length: 9 }, (_, i) => ({ id: `x${i}`, nombre: `Act ${i}` }));
    const h = tiempoSemana({ ...base, nombres, accesos: nombres.map((n, i) => acc(n.id, "2026-12-02", 100 * (i + 1))) }, "2026-12-03");
    expect(h.barras).toHaveLength(MAX_BARRAS);
    const otras = h.barras.at(-1)!;
    expect(otras).toMatchObject({ id: "otras", juntas: 9 - (MAX_BARRAS - 1) });
    expect(h.barras.reduce((s, b) => s + b.segundos, 0)).toBe(h.actividades);
  });
});

describe("desempeño por unidad", () => {
  it("promedia las evaluadas de cada unidad y deja sin valor las que no tienen", async () => {
    const { desempenoPorUnidad } = await import("../analiticas-alumno");
    const asignatura = { id: "as", unidades: [{ nombre: "U1" }, { nombre: "U2" }, { nombre: "U3" }] };
    const tem = (unidad: string) => ({ asignaturaId: "as", unidad, temas: [] });
    const r = desempenoPorUnidad(
      asignatura,
      [
        { id: "a", temario: tem("U1") },
        { id: "b", temario: tem("U1") },
        { id: "c", temario: tem("U3") },
        { id: "d", temario: tem("U2") }, // sin evaluar
      ],
      [
        { id: "a", sobre100: 80 },
        { id: "b", sobre100: 61 },
        { id: "c", sobre100: 50 },
      ],
    );
    expect(r.map((u) => [u.nombre, u.valor, u.cantidad])).toEqual([
      ["U1", 70.5, 2],
      ["U2", null, 0],
      ["U3", 50, 1],
    ]);
  });
});
