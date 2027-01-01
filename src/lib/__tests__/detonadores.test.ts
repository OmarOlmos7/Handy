import { describe, expect, it } from "vitest";
import { claveTipo, detonadoresDe, disparosPendientes, limpiarDetonadores, reglaDe, tiposDelCurso } from "../detonadores";
import type { Actividad, Entrega, Grupo } from "../tipos";

const grupo = (extra: Partial<Grupo> = {}): Grupo => ({
  id: "g1",
  profesorId: "p1",
  nombre: "3° B",
  materia: "Física",
  ciclo: "2026",
  alumnos: [
    { matricula: "A1", nombre: "Ana", correo: "" },
    { matricula: "A2", nombre: "Beto", correo: "" },
  ],
  ...extra,
});

const actividad = (extra: Partial<Actividad> = {}): Actividad =>
  ({
    id: "a1",
    grupoId: "g1",
    titulo: "Leyes de Newton",
    descripcion: "",
    fechaAplicacion: "",
    paginas: 1,
    estado: "esperando_entregas",
    reactivos: [],
    etiqueta: "Tarea",
    ...extra,
  }) as Actividad;

const ahora = new Date("2026-12-10T18:00:00Z");
const hace = (h: number) => new Date(ahora.getTime() - h * 3_600_000).toISOString();
const en = (h: number) => new Date(ahora.getTime() + h * 3_600_000).toISOString();
const entrega = (matricula: string): Entrega => ({ actividadId: "a1", matricula, estado: "recibida", paginasRecibidas: 1, resultados: [], positivos: [], mejoras: [] }) as unknown as Entrega;

describe("configuración del detonador", () => {
  it("sin configuración, todo encendido", () => {
    const c = detonadoresDe(grupo());
    expect(c.activo).toBe(true);
    expect(reglaDe(c, "Examen")).toEqual({ publicacion: true, recordatorio: true });
  });
  it("regla propia por tipo (sin importar mayúsculas) y general para los demás", () => {
    const c = detonadoresDe(grupo({ detonadores: { activo: true, general: { publicacion: true, recordatorio: false }, porTipo: { examen: { publicacion: false, recordatorio: true } } } }));
    expect(reglaDe(c, "EXAMEN")).toEqual({ publicacion: false, recordatorio: true });
    expect(reglaDe(c, "Tarea")).toEqual({ publicacion: true, recordatorio: false });
    expect(reglaDe(c, undefined)).toEqual({ publicacion: true, recordatorio: false });
  });
  it("apagado en el curso: nada", () => {
    const c = detonadoresDe(grupo({ detonadores: { activo: false, general: { publicacion: true, recordatorio: true } } }));
    expect(reglaDe(c, "Tarea")).toEqual({ publicacion: false, recordatorio: false });
  });
  it("limpia lo que manda el formulario", () => {
    const c = limpiarDetonadores({ activo: true, general: { publicacion: "sí", recordatorio: true }, porTipo: { "  Quiz ": { publicacion: true }, "": { publicacion: true } } });
    expect(c).toEqual({ activo: true, general: { publicacion: false, recordatorio: true }, porTipo: { quiz: { publicacion: true, recordatorio: false } } });
    expect(claveTipo(" Examen  Final ")).toBe("examen final");
  });
  it("tipos del curso sin repetir", () => {
    expect(tiposDelCurso(["Tarea", "Quiz"], { planEvaluacion: { pesos: [{ etiqueta: "tarea", porcentaje: 50 }, { etiqueta: "Proyecto", porcentaje: 50 }], actualizadoEn: "" } }, [{ etiqueta: "Lectura" }, {}])).toEqual([
      "Tarea",
      "Quiz",
      "Proyecto",
      "Lectura",
    ]);
  });
});

describe("disparos pendientes", () => {
  const db = (a: Actividad, g: Grupo = grupo(), entregas: Entrega[] = []) => ({ grupos: [g], actividades: [a], entregas });

  it("aviso de publicación a todo el grupo al llegar la fecha de alta", () => {
    const d = disparosPendientes(db(actividad({ visibleDesde: hace(1), envioHasta: en(72) })), ahora);
    expect(d).toHaveLength(1);
    expect(d[0]).toMatchObject({ clase: "publicacion", destinatarios: ["A1", "A2"], omitirRecordatorio: false });
  });
  it("sin fecha de alta usa la creación; no antes de la fecha de alta ni actividades viejas", () => {
    expect(disparosPendientes(db(actividad({ creadaEn: hace(0.1) })), ahora)[0]?.clase).toBe("publicacion");
    expect(disparosPendientes(db(actividad({ visibleDesde: en(2) })), ahora)).toHaveLength(0);
    expect(disparosPendientes(db(actividad({ creadaEn: hace(30) })), ahora)).toHaveLength(0);
  });
  it("no repite el aviso ya enviado", () => {
    expect(disparosPendientes(db(actividad({ creadaEn: hace(1), avisosAuto: { publicacion: hace(1) } })), ahora)).toHaveLength(0);
  });
  it("recordatorio un día antes, solo a quien no ha entregado", () => {
    const a = actividad({ creadaEn: hace(100), envioHasta: en(20) });
    const d = disparosPendientes(db(a, grupo(), [entrega("A1")]), ahora);
    expect(d).toHaveLength(1);
    expect(d[0]).toMatchObject({ clase: "recordatorio", destinatarios: ["A2"] });
    expect(disparosPendientes(db(actividad({ creadaEn: hace(100), envioHasta: en(30) })), ahora)).toHaveLength(0);
    expect(disparosPendientes(db(a, grupo(), [entrega("A1"), entrega("A2")]), ahora)).toHaveLength(0);
  });
  it("si se publica a menos de un día de la entrega, solo sale el aviso de publicación", () => {
    const d = disparosPendientes(db(actividad({ creadaEn: hace(1), envioHasta: en(10) })), ahora);
    expect(d).toHaveLength(1);
    expect(d[0]).toMatchObject({ clase: "publicacion", omitirRecordatorio: true });
  });
  it("respeta la regla del tipo, cursos archivados, ejemplos y entregas cerradas", () => {
    const sinPub = grupo({ detonadores: { activo: true, general: { publicacion: true, recordatorio: true }, porTipo: { tarea: { publicacion: false, recordatorio: false } } } });
    expect(disparosPendientes(db(actividad({ creadaEn: hace(1) }), sinPub), ahora)).toHaveLength(0);
    expect(disparosPendientes(db(actividad({ creadaEn: hace(1) }), grupo({ archivado: hace(5) })), ahora)).toHaveLength(0);
    expect(disparosPendientes(db(actividad({ creadaEn: hace(1), demo: true })), ahora)).toHaveLength(0);
    expect(disparosPendientes(db(actividad({ creadaEn: hace(1), envioHasta: hace(0.5) })), ahora)).toHaveLength(0);
  });
});
