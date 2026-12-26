import { describe, expect, it } from "vitest";
import { intentosDeEntrega, puedeOtroIntento } from "../intentos";
import {
  avanceInsignia,
  clavesAlcanzadas,
  consejoPascal,
  contadoresAlumno,
  esAnticipada,
  esPuntual,
  idNuevo,
  limpiarInsignia,
  limpiarNiveles,
  logrosRecomendados,
  marcadorAlumno,
  motivoNoCanje,
  porCelebrar,
  rangoDe,
  tableroGrupo,
  type DatosLogros,
} from "../logros";
import type { Actividad, Entrega, LogrosCurso } from "../tipos";

const actividad = (id: string, extra: Partial<Actividad> = {}): Actividad =>
  ({
    id,
    grupoId: "g",
    titulo: id,
    descripcion: "",
    fechaAplicacion: "2026-12-10",
    envioHasta: "2026-12-10T23:00:00.000Z",
    paginas: 1,
    estado: "publicada",
    escala: 10,
    reactivos: [{ numero: 1, tipo: "seleccion_multiple", enunciado: "", respuesta: "a", puntos: 10 }],
    ...extra,
  }) as Actividad;

const entrega = (actividadId: string, matricula: string, puntos: number, fecha: string, extra: Partial<Entrega> = {}): Entrega => ({
  actividadId,
  matricula,
  estado: "aprobada",
  paginasRecibidas: 1,
  resultados: [{ numero: 1, puntosObtenidos: puntos, respuestaLeida: "", confianza: "alta", comentario: "" }],
  positivos: [],
  mejoras: [],
  entregadaEn: fecha,
  ...extra,
});

function datos(): DatosLogros {
  return {
    actividades: [actividad("a1"), actividad("a2"), actividad("a3"), actividad("otra", { grupoId: "h" })],
    entregas: [
      // a tiempo y con 2 días de anticipación, 100 %
      entrega("a1", "A1", 10, "2026-12-08T10:00:00.000Z"),
      // a tiempo, 9/10 = 90 %
      entrega("a2", "A1", 9, "2026-12-10T20:00:00.000Z"),
      // tarde, 5/10
      entrega("a3", "A1", 5, "2026-12-11T10:00:00.000Z"),
      // de otro curso: no cuenta
      entrega("otra", "A1", 10, "2026-12-01T10:00:00.000Z"),
      entrega("a1", "B2", 6, "2026-12-10T22:00:00.000Z"),
    ],
    asistencias: [
      { grupoId: "g", fecha: "2026-12-01", inicio: 480, fin: 540, metodo: "manual", actualizadoEn: "", marcas: [{ matricula: "A1", estado: "asistencia" }] },
      { grupoId: "g", fecha: "2026-12-02", inicio: 480, fin: 540, metodo: "manual", actualizadoEn: "", marcas: [{ matricula: "A1", estado: "asistencia" }] },
      { grupoId: "g", fecha: "2026-12-03", inicio: 480, fin: 540, metodo: "manual", actualizadoEn: "", marcas: [{ matricula: "A1", estado: "retardo" }] },
      { grupoId: "g", fecha: "2026-12-04", inicio: 480, fin: 540, metodo: "manual", actualizadoEn: "", marcas: [{ matricula: "A1", estado: "asistencia" }] },
    ],
    autoactividades: [],
    consultasPascal: [
      { alumnoId: "cuenta-a1", grupoId: "g", fecha: "2026-12-05T10:00:00.000Z", creditos: 0.25 },
      { alumnoId: "cuenta-a1", grupoId: "h", fecha: "2026-12-05T10:00:00.000Z", creditos: 0.25 },
    ],
    asesorias: [],
    accesos: [
      { grupoId: "g", matricula: "A1", actividadId: "a1", dia: "2026-12-07", veces: 2, segundos: 60, ultima: "" },
      { grupoId: "g", matricula: "A1", actividadId: "a2", dia: "2026-12-07", veces: 1, segundos: 60, ultima: "" },
      { grupoId: "g", matricula: "A1", actividadId: "a2", dia: "2026-12-09", veces: 1, segundos: 60, ultima: "" },
    ],
  };
}

const ahora = new Date("2026-12-15T12:00:00.000Z");

describe("puntualidad", () => {
  it("compara con el cierre o, sin cierre, con el día de la actividad", () => {
    expect(esPuntual({ envioHasta: "2026-12-10T23:00:00.000Z", fechaAplicacion: "x" }, "2026-12-10T22:59:00.000Z")).toBe(true);
    expect(esPuntual({ envioHasta: "2026-12-10T23:00:00.000Z", fechaAplicacion: "x" }, "2026-12-10T23:01:00.000Z")).toBe(false);
    expect(esPuntual({ fechaAplicacion: "2026-12-10" }, "2026-12-10T23:01:00.000Z")).toBe(true);
    expect(esAnticipada({ envioHasta: "2026-12-10T23:00:00.000Z" }, "2026-12-09T22:00:00.000Z")).toBe(true);
    expect(esAnticipada({ envioHasta: "2026-12-10T23:00:00.000Z" }, "2026-12-10T01:00:00.000Z")).toBe(false);
    expect(esAnticipada({}, "2026-12-01T00:00:00.000Z")).toBe(false);
  });
});

describe("contadores del alumno", () => {
  const l = logrosRecomendados("g");
  const c = contadoresAlumno(datos(), "g", "A1", l, "cuenta-a1", ahora);

  it("cuenta solo sus entregas del curso", () => {
    expect(c.entregas).toHaveLength(3);
    expect(c.puntuales).toHaveLength(2);
    expect(c.anticipadas).toHaveLength(1);
    expect(c.excelentes).toHaveLength(2);
    expect(c.perfectas).toHaveLength(1);
  });

  it("asistencia total incluye retardos y la racha solo asistencias seguidas", () => {
    expect(c.asistencias).toHaveLength(4);
    expect(c.racha.maxima).toBe(2);
    expect(c.racha_asistencia).toHaveLength(2);
  });

  it("Pascal y días activos del curso", () => {
    expect(c.pascal).toHaveLength(1);
    expect(c.dias_activos).toHaveLength(2);
  });

  it("no cuenta calificaciones aún no publicadas", () => {
    const d = datos();
    d.entregas[0].estado = "evaluada";
    const c2 = contadoresAlumno(d, "g", "A1", l, undefined, ahora);
    expect(c2.perfectas).toHaveLength(0);
    d.entregas[0].estado = "aprobada";
    d.actividades[0].resultadosDesde = "2026-12-20T00:00:00.000Z";
    expect(contadoresAlumno(d, "g", "A1", l, undefined, ahora).perfectas).toHaveLength(0);
  });

  it("detecta mejora en reintento", () => {
    const d = datos();
    d.entregas[2].intentosPrevios = [{ respuestas: [], resultados: [{ numero: 1, puntosObtenidos: 2, respuestaLeida: "", confianza: "alta", comentario: "" }] }];
    expect(contadoresAlumno(d, "g", "A1", l, undefined, ahora).mejora).toHaveLength(1);
  });
});

describe("niveles y puntos", () => {
  it("alcanza niveles en orden con la fecha de la n-ésima vez", () => {
    const ins = { ...logrosRecomendados("g").insignias[1] }; // Cola que no para: 5, 10, 20
    const fechas = Array.from({ length: 11 }, (_, i) => `2026-12-${String(i + 1).padStart(2, "0")}`);
    const a = avanceInsignia(ins, fechas);
    expect(a.nivel).toBe(2);
    expect(a.fechas).toEqual(["2026-12-05", "2026-12-10"]);
    expect(a.siguiente).toBe(20);
    expect(a.puntos).toBe(150);
  });

  it("suma puntos por acción, por insignias y ajustes; resta canjes no rechazados", () => {
    const l: LogrosCurso = { ...logrosRecomendados("g"), activo: true };
    l.ajustes.push({ id: "x", matricula: "A1", puntos: 10, motivo: "Participación", fecha: "" });
    l.canjes.push({ id: "c1", premioId: "grito-de-gloria", matricula: "A1", costo: 100, fecha: "", estado: "solicitado" });
    l.canjes.push({ id: "c2", premioId: "grito-de-gloria", matricula: "A1", costo: 100, fecha: "", estado: "rechazado" });
    const m = marcadorAlumno(datos(), l, "A1", "cuenta-a1", ahora);
    // Acciones: 3 entregas×5 + 2 puntuales×5 + 1 anticipada×5 + 2 excelentes×10 + 4 asistencias×2
    expect(m.puntos.eventos).toBe(15 + 10 + 5 + 20 + 8);
    // Insignias: primer ladrido 20, reloj suizo? (2 de 3) no, olfato de 10 bronce 40, hueso de oro 60
    expect(m.puntos.insignias).toBe(20 + 40 + 60);
    expect(m.puntos.ajustes).toBe(10);
    expect(m.puntos.ganados).toBe(58 + 120 + 10);
    expect(m.puntos.gastados).toBe(100);
    expect(m.puntos.disponibles).toBe(88);
    expect(m.rango.nombre).toBe("Olfateador");
  });

  it("insignias manuales cuentan los otorgamientos", () => {
    const l = logrosRecomendados("g");
    l.otorgadas.push({ id: "o", insigniaId: "buen-companero", matricula: "A1", fecha: "2026-12-12T00:00:00.000Z" });
    const m = marcadorAlumno(datos(), l, "A1", undefined, ahora);
    expect(m.insignias.find((i) => i.insignia.id === "buen-companero")?.nivel).toBe(1);
  });

  it("rangos por puntos", () => {
    expect(rangoDe(0).nombre).toBe("Cachorro curioso");
    expect(rangoDe(260).nombre).toBe("Rastreador veloz");
    expect(rangoDe(5000).siguiente).toBeUndefined();
  });
});

describe("celebración y Pascal", () => {
  it("celebra solo los niveles no vistos", () => {
    const l = logrosRecomendados("g");
    const m = marcadorAlumno(datos(), l, "A1", undefined, ahora);
    const todas = clavesAlcanzadas(m);
    expect(porCelebrar(m, []).length).toBeGreaterThan(0);
    expect(porCelebrar(m, todas)).toHaveLength(0);
  });

  it("Pascal celebra, avisa un premio o señala la siguiente meta", () => {
    const l = logrosRecomendados("g");
    const m = marcadorAlumno(datos(), l, "A1", undefined, ahora);
    expect(consejoPascal(m, 2).pose).toBe("alegre");
    expect(consejoPascal(m, 0, l.premios[0]).pose).toBe("guino");
    const s = consejoPascal(m, 0);
    expect(["corre", "senala"]).toContain(s.pose);
    expect(s.insigniaId).toBeDefined();
  });
});

describe("premios", () => {
  it("bloquea por puntos o por límite", () => {
    const l = logrosRecomendados("g");
    const m = marcadorAlumno(datos(), l, "A1", undefined, ahora);
    const caro = { ...l.premios[0], costo: 99999 };
    expect(motivoNoCanje(caro, m, [], "A1")).toBe("puntos");
    const barato = { ...l.premios[0], costo: 1, maxPorAlumno: 1 };
    expect(motivoNoCanje(barato, m, [], "A1")).toBeUndefined();
    expect(motivoNoCanje(barato, m, [{ id: "c", premioId: barato.id, matricula: "A1", costo: 1, fecha: "", estado: "entregado" }], "A1")).toBe("limite");
  });

  it("el intento extra suma intentos solo en plataforma", () => {
    const act = actividad("q", { formato: "plataforma", intentos: 1 });
    const e = entrega("q", "A1", 5, "2026-12-01T00:00:00.000Z", { intentosExtra: 1 });
    expect(intentosDeEntrega(act, e)).toBe(2);
    expect(puedeOtroIntento(act, e)).toBe(true);
    expect(puedeOtroIntento(act, { ...e, intentosExtra: 0 })).toBe(false);
    expect(intentosDeEntrega(actividad("m"), e)).toBe(1);
  });
});

describe("tablero y validación", () => {
  it("ordena por puntos y comparte lugar en empates", () => {
    const l = logrosRecomendados("g");
    const base = marcadorAlumno(datos(), l, "A1", undefined, ahora);
    const cero = marcadorAlumno(datos(), l, "Z9", undefined, ahora);
    const filas = tableroGrupo([
      { matricula: "Z9", nombre: "Zoe", marcador: cero },
      { matricula: "A1", nombre: "Ana", marcador: base },
      { matricula: "Y8", nombre: "Yair", marcador: cero },
    ]);
    expect(filas.map((f) => [f.nombre, f.lugar])).toEqual([
      ["Ana", 1],
      ["Yair", 2],
      ["Zoe", 2],
    ]);
  });

  it("limpia niveles: metas crecientes y máximo 4", () => {
    expect(limpiarNiveles([{ meta: 3, puntos: 10 }, { meta: 2, puntos: 5 }, { meta: 6, puntos: 20 }])).toEqual([
      { meta: 3, puntos: 10 },
      { meta: 6, puntos: 20 },
    ]);
    expect(limpiarNiveles([])).toEqual([{ meta: 1, puntos: 10 }]);
    expect(limpiarNiveles(Array.from({ length: 6 }, (_, i) => ({ meta: i + 1, puntos: 1 })))).toHaveLength(4);
  });

  it("limpia insignias con valores desconocidos", () => {
    const i = limpiarInsignia({ nombre: "  Hola  ", icono: "xyz", color: "neón", disparador: "otro" as never, niveles: [{ meta: 1, puntos: 5 }] }, "hola");
    expect(i).toMatchObject({ nombre: "Hola", icono: "medalla", color: "azul", disparador: "manual" });
    expect(idNuevo("Héroe del día", ["heroe-del-dia"])).toBe("heroe-del-dia-2");
  });
});
