import { describe, expect, it } from "vitest";
import {
  barraGantt,
  escalaGantt,
  esFecha,
  estadoTarea,
  hitosDeProyecto,
  limpiarLiga,
  limpiarLigas,
  limpiarTarea,
  nuevoComentario,
  resumenPlanner,
  servicioDeLiga,
  tareasDeEquipo,
  carpetaTarea,
} from "../planner";
import type { TareaPlanner } from "../tipos";

const tarea = (x: Partial<TareaPlanner>): TareaPlanner => ({
  id: "t1",
  proyectoId: "p",
  equipoId: "q1",
  nombre: "Investigar",
  descripcion: "",
  inicio: "2026-12-01",
  fin: "2026-12-05",
  responsable: "",
  avance: 0,
  anexos: [],
  ligas: [],
  comentarios: [],
  creadaPor: "A1",
  creadaEn: "",
  actualizadaEn: "",
  ...x,
});

describe("fechas y estado", () => {
  it("reconoce fechas válidas", () => {
    expect(esFecha("2026-02-28")).toBe(true);
    expect(esFecha("2026-02-30")).toBe(false);
    expect(esFecha("28/02/2026")).toBe(false);
  });

  it("calcula el estado según el avance y hoy", () => {
    const t = { inicio: "2026-12-10", fin: "2026-12-15", avance: 40 };
    expect(estadoTarea(t, "2026-12-09")).toBe("pendiente");
    expect(estadoTarea(t, "2026-12-10")).toBe("en_curso");
    expect(estadoTarea(t, "2026-12-15")).toBe("en_curso");
    expect(estadoTarea(t, "2026-12-16")).toBe("atrasada");
    expect(estadoTarea({ ...t, avance: 100 }, "2026-12-20")).toBe("terminada");
  });
});

describe("ligas", () => {
  it("reconoce OneDrive y Google Drive", () => {
    expect(servicioDeLiga("https://1drv.ms/w/s!abc")).toBe("onedrive");
    expect(servicioDeLiga("https://tec.sharepoint.com/:w:/r/doc")).toBe("onedrive");
    expect(servicioDeLiga("https://docs.google.com/document/d/x/edit")).toBe("drive");
    expect(servicioDeLiga("https://drive.google.com/file/d/x")).toBe("drive");
    expect(servicioDeLiga("https://ejemplo.com/x")).toBe("otra");
    expect(servicioDeLiga("https://drive.google.com.malo.com/x")).toBe("otra");
  });

  it("rechaza ligas que no son web y pone título por omisión", () => {
    expect(limpiarLiga({ url: "javascript:alert(1)" })).toBeUndefined();
    expect(limpiarLiga({ url: "no es liga" })).toBeUndefined();
    expect(limpiarLiga({ url: "https://user:pw@ejemplo.com" })).toBeUndefined();
    expect(limpiarLiga({ url: "https://docs.google.com/x" })).toMatchObject({ titulo: "Google Drive", servicio: "drive" });
    expect(limpiarLiga({ url: "https://1drv.ms/x", titulo: " Reporte " })).toMatchObject({ titulo: "Reporte", servicio: "onedrive" });
  });

  it("quita repetidas y limita a 5", () => {
    const xs = Array.from({ length: 8 }, (_, i) => ({ url: `https://ejemplo.com/${i % 6}` }));
    expect(limpiarLigas(xs)).toHaveLength(5);
    expect(limpiarLigas("x")).toEqual([]);
  });
});

describe("limpiarTarea", () => {
  const base = { nombre: " Encuesta ", inicio: "2026-12-01", fin: "2026-12-03", responsable: "A2", avance: "47" };
  it("acepta una actividad válida y redondea el avance", () => {
    const r = limpiarTarea(base, ["A1", "A2"]);
    expect(r).toEqual({ datos: expect.objectContaining({ nombre: "Encuesta", avance: 47, responsable: "A2", ligas: [] }) });
  });
  it("detecta los errores", () => {
    expect(limpiarTarea({ ...base, nombre: "  " }, ["A2"])).toEqual({ error: "nombre" });
    expect(limpiarTarea({ ...base, fin: "" }, ["A2"])).toEqual({ error: "fechas" });
    expect(limpiarTarea({ ...base, fin: "2026-11-30" }, ["A2"])).toEqual({ error: "orden" });
    expect(limpiarTarea({ ...base, fin: "2028-01-01" }, ["A2"])).toEqual({ error: "duracion" });
    expect(limpiarTarea(base, ["A1"])).toEqual({ error: "responsable" });
  });
  it("limita el avance de 0 a 100 y permite sin responsable", () => {
    const r = limpiarTarea({ ...base, responsable: "", avance: 250 }, []);
    expect("datos" in r && r.datos.avance).toBe(100);
  });
});

describe("Gantt", () => {
  it("empieza en lunes, cubre al menos dos semanas y ubica hoy", () => {
    const e = escalaGantt([{ inicio: "2026-12-02", fin: "2026-12-04" }], [], "2026-12-03");
    expect(e.desde).toBe("2026-11-30"); // lunes
    expect(e.dias).toBe(14);
    expect(e.paso).toBe(1);
    expect(e.hoy).toBeCloseTo((3.5 / 14) * 100);
  });

  it("usa marcas semanales en planes medianos e incluye los hitos", () => {
    const e = escalaGantt([{ inicio: "2026-12-01", fin: "2026-12-20" }], [{ fecha: "2027-01-29", nombre: "Final" }], "2026-12-01");
    expect(e.paso).toBe(7);
    expect(e.hasta >= "2027-01-29").toBe(true);
    expect(e.marcas[0]).toMatchObject({ fecha: "2026-11-30", izquierda: 0, mes: true });
    expect(e.marcas.some((m) => m.mes && m.fecha.startsWith("2026-12"))).toBe(true);
  });

  it("coloca las barras en porcentaje", () => {
    const e = { desde: "2026-11-30", dias: 14 };
    const b = barraGantt(e, "2026-12-02", "2026-12-04");
    expect(b.izquierda).toBeCloseTo((2 / 14) * 100);
    expect(b.ancho).toBeCloseTo((3 / 14) * 100);
  });
});

describe("resumen y orden", () => {
  it("resume estados y pondera el avance por días", () => {
    const xs = [
      tarea({ id: "a", inicio: "2026-12-01", fin: "2026-12-01", avance: 100 }),
      tarea({ id: "b", inicio: "2026-12-01", fin: "2026-12-03", avance: 0, comentarios: [{ id: "c", rol: "alumno", autor: "A1", texto: "x", fecha: "" }] }),
    ];
    const r = resumenPlanner(xs, "2026-12-05");
    expect(r).toMatchObject({ total: 2, terminadas: 1, atrasadas: 1, avance: 25, comentarios: 1 });
    expect(resumenPlanner([], "2026-12-05").avance).toBe(0);
  });

  it("filtra por equipo y ordena por fecha de inicio", () => {
    const xs = [tarea({ id: "2", inicio: "2026-12-05", fin: "2026-12-06" }), tarea({ id: "1" }), tarea({ id: "3", equipoId: "q2" })];
    expect(tareasDeEquipo(xs, "p", "q1").map((x) => x.id)).toEqual(["1", "2"]);
  });

  it("toma como hitos las fechas de entrega de las etapas", () => {
    const etapas = [{ nombre: "Avance", fecha: "2026-12-10" }, { nombre: "Sin fecha" }] as never;
    expect(hitosDeProyecto({ etapas })).toEqual([{ fecha: "2026-12-10", nombre: "Avance" }]);
  });

  it("crea comentarios recortados y rechaza vacíos", () => {
    expect(nuevoComentario("alumno", "A1", "   ", "x")).toBeUndefined();
    expect(nuevoComentario("profesor", "p1", " Mejorar la gráfica ", "f")).toMatchObject({ rol: "profesor", autor: "p1", texto: "Mejorar la gráfica" });
  });

  it("arma una carpeta segura para los archivos", () => {
    expect(carpetaTarea("p1", "q/../x", "t1")).toBe("proyectos/p1/planner/q____x/t1");
  });
});
