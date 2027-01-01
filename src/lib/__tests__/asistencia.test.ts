import { describe, expect, it } from "vitest";
import {
  ErrorAsistencia,
  asistenciaDeAlumno,
  conservarMarcasQr,
  estadoPorQr,
  leerTolerancia,
  registrarPorQr,
  conteoLista,
  idSesion,
  leerHorario,
  leerIdSesion,
  leerMarcas,
  estadoSesion,
  marcasPorSesion,
  semanasDeSesiones,
  marcarTodos,
  cambiarMarca,
  sesionEditable,
  siguienteMarca,
  minutosPorSemana,
  periodoAsistencia,
  porcentajeAsistencia,
  quitarAlumnoDeAsistencia,
  renombrarMatriculaAsistencia,
  resumenCurso,
  resumenPorAlumno,
  sesionDeHoy,
  sesionesDelCurso,
} from "../asistencia";
import type { Grupo, RegistroAsistencia } from "../tipos";

const grupo = (extra: Partial<Grupo> = {}): Grupo => ({
  id: "g1",
  nombre: "3° B",
  materia: "Física",
  ciclo: "2026-B",
  alumnos: [
    { matricula: "A1", nombre: "Beto", correo: "" },
    { matricula: "A2", nombre: "Ana", correo: "" },
    { matricula: "A3", nombre: "Carla", correo: "" },
  ],
  ...extra,
});

const registro = (fecha: string, marcas: RegistroAsistencia["marcas"], inicio = 480): RegistroAsistencia => ({
  grupoId: "g1",
  fecha,
  inicio,
  fin: inicio + 60,
  marcas,
  metodo: "manual",
  actualizadoEn: "2026-11-01T00:00:00Z",
});

describe("horario", () => {
  it("lee horas en texto o minutos, ordena y rechaza clases encimadas o al revés", () => {
    expect(
      leerHorario([
        { dia: 3, inicio: "10:00", fin: "11:30" },
        { dia: 1, inicio: 480, fin: 540 },
      ]),
    ).toEqual([
      { dia: 1, inicio: 480, fin: 540 },
      { dia: 3, inicio: 600, fin: 690 },
    ]);
    expect(() => leerHorario([{ dia: 1, inicio: "9:00", fin: "8:00" }])).toThrow(ErrorAsistencia);
    expect(() => leerHorario([{ dia: 8, inicio: "8:00", fin: "9:00" }])).toThrow(ErrorAsistencia);
    expect(() =>
      leerHorario([
        { dia: 2, inicio: "8:00", fin: "10:00" },
        { dia: 2, inicio: "9:00", fin: "11:00" },
      ]),
    ).toThrow(ErrorAsistencia);
    expect(leerHorario([])).toEqual([]);
  });

  it("cuenta las horas por semana (la mitad si es cada dos semanas)", () => {
    const h = [
      { dia: 1, inicio: 480, fin: 540 },
      { dia: 3, inicio: 480, fin: 570 },
    ];
    expect(minutosPorSemana(h)).toBe(150);
    expect(minutosPorSemana(h, 2)).toBe(75);
  });
});

describe("sesiones", () => {
  it("arma una sesión por clase en cada semana del curso, con asuetos marcados", () => {
    // Del lunes 2 al viernes 13 de noviembre de 2026: lunes y miércoles a las 8.
    const g = grupo({ inicio: "2026-11-02", fin: "2026-11-13", horario: [{ dia: 1, inicio: 480, fin: 540 }, { dia: 3, inicio: 480, fin: 540 }] });
    const s = sesionesDelCurso(g, "2026-11-10", [], (f) => (f === "2026-11-02" ? "Día de Muertos" : undefined));
    expect(s.map((x) => x.fecha)).toEqual(["2026-11-02", "2026-11-04", "2026-11-09", "2026-11-11"]);
    expect(s[0].asueto).toBe("Día de Muertos");
    expect(s[1].id).toBe("2026-11-04-0800");
  });

  it("cada dos semanas cuenta desde la semana en que empieza el curso", () => {
    const g = grupo({ inicio: "2026-11-04", fin: "2026-11-30", horario: [{ dia: 5, inicio: 600, fin: 660 }], cadaSemanas: 2 });
    expect(sesionesDelCurso(g, "2026-11-10").map((x) => x.fecha)).toEqual(["2026-11-06", "2026-11-20"]);
  });

  it("incluye una clase en sábado de la primera semana y las listas fuera de horario", () => {
    const g = grupo({ inicio: "2026-11-07", fin: "2026-11-14", horario: [{ dia: 6, inicio: 540, fin: 600 }] });
    const extra = registro("2026-11-10", [], 700);
    expect(sesionesDelCurso(g, "2026-11-10", [extra]).map((x) => x.id)).toEqual(["2026-11-07-0900", "2026-11-10-1140", "2026-11-14-0900"]);
  });

  it("sin fechas del curso muestra semanas alrededor de hoy", () => {
    const p = periodoAsistencia({}, "2026-11-25");
    expect(p.desde < "2026-11-25" && p.hasta > "2026-11-25").toBe(true);
  });

  it("id de sesión de ida y vuelta, y la sesión de hoy", () => {
    expect(leerIdSesion(idSesion("2026-11-28", 7 * 60 + 5))).toEqual({ fecha: "2026-11-28", inicio: 425 });
    expect(leerIdSesion("2026-13-01-0800")).toBeUndefined();
    expect(leerIdSesion("2026-11-01-2500")).toBeUndefined();
    const s = [
      { id: "a", fecha: "2026-11-28", inicio: 480, fin: 540 },
      { id: "b", fecha: "2026-11-28", inicio: 720, fin: 780 },
    ];
    expect(sesionDeHoy(s, "2026-11-28", 500)?.id).toBe("a");
    expect(sesionDeHoy(s, "2026-11-28", 600)?.id).toBe("b");
    expect(sesionDeHoy(s, "2026-11-28", 900)?.id).toBe("b");
    expect(sesionDeHoy(s, "2026-11-29", 500)).toBeUndefined();
  });
});

describe("listas", () => {
  it("solo acepta alumnos del curso y estados válidos; la última marca manda", () => {
    const g = grupo();
    expect(
      leerMarcas(g, [
        { matricula: "A1", estado: "falta" },
        { matricula: "A1", estado: "retardo" },
      ]),
    ).toEqual([{ matricula: "A1", estado: "retardo" }]);
    expect(() => leerMarcas(g, [{ matricula: "ZZ", estado: "falta" }])).toThrow(ErrorAsistencia);
    expect(() => leerMarcas(g, [{ matricula: "A1", estado: "presente" }])).toThrow(ErrorAsistencia);
  });

  it("marca a todos o solo a los que no tienen marca", () => {
    const m = marcarTodos(["A1", "A2", "A3"], { A2: "falta" }, "asistencia", true);
    expect(m).toEqual({ A1: "asistencia", A2: "falta", A3: "asistencia" });
    expect(marcarTodos(["A1", "A2"], { A2: "falta" }, "retardo")).toEqual({ A1: "retardo", A2: "retardo" });
  });

  it("cuenta la lista y calcula el % con los retardos como asistencia", () => {
    const g = grupo();
    expect(conteoLista(g, registro("2026-11-02", [{ matricula: "A1", estado: "asistencia" }, { matricula: "A2", estado: "falta" }]))).toEqual({
      asistencia: 1,
      retardo: 0,
      falta: 1,
      sinMarca: 1,
    });
    expect(porcentajeAsistencia({ asistencia: 2, retardo: 1, falta: 1 })).toBe(75);
    expect(porcentajeAsistencia({ asistencia: 0, retardo: 0, falta: 0 })).toBeNull();
  });

  it("resume por alumno en orden alfabético y por curso", () => {
    const g = grupo({ inicio: "2026-11-02", fin: "2026-11-13", horario: [{ dia: 1, inicio: 480, fin: 540 }] });
    const regs = [
      registro("2026-11-02", [
        { matricula: "A1", estado: "asistencia" },
        { matricula: "A2", estado: "retardo" },
        { matricula: "A3", estado: "falta" },
      ]),
    ];
    const por = resumenPorAlumno(g, regs);
    expect(por.map((a) => a.nombre)).toEqual(["Ana", "Beto", "Carla"]);
    expect(por[0]).toMatchObject({ retardo: 1, porcentaje: 100 });
    expect(por[2]).toMatchObject({ falta: 1, porcentaje: 0 });
    const sesiones = sesionesDelCurso(g, "2026-11-10", regs);
    const r = resumenCurso(g, sesiones, regs, "2026-11-10", 600);
    expect(r).toMatchObject({ pasadas: 2, tomadas: 1, pendientes: 1, retardos: 1, faltas: 1 });
    expect(r.porcentaje).toBeCloseTo(66.7, 1);
  });

  it("sigue al alumno si cambia su matrícula y lo quita al darlo de baja", () => {
    const db = {
      asistencias: [registro("2026-11-02", [{ matricula: "A1", estado: "asistencia" }])],
    };
    renombrarMatriculaAsistencia(db, "g1", "A1", "B1");
    expect(db.asistencias[0].marcas[0].matricula).toBe("B1");
    quitarAlumnoDeAsistencia(db, "g1", "B1");
    expect(db.asistencias[0].marcas).toEqual([]);
  });
});

describe("asistencia con QR", () => {
  const datos = (matricula: string, minutos: number) => ({ grupo: grupo(), fecha: "2026-11-30", inicio: 480, fin: 540, matricula, minutos, tolerancia: 10, ahora: new Date("2026-11-30T14:05:00Z") });

  it("marca asistencia dentro de la tolerancia y retardo después", () => {
    expect(estadoPorQr(480, 470, 10)).toBe("asistencia");
    expect(estadoPorQr(480, 490, 10)).toBe("asistencia");
    expect(estadoPorQr(480, 491, 10)).toBe("retardo");
    expect(leerTolerancia("15")).toBe(15);
    expect(leerTolerancia("7")).toBe(10);
  });

  it("crea la lista de la sesión con el primer alumno que escanea", () => {
    const lista: RegistroAsistencia[] = [];
    expect(registrarPorQr(lista, datos("A1", 485))).toEqual({ estado: "asistencia", ya: false });
    expect(lista).toHaveLength(1);
    expect(lista[0]).toMatchObject({ grupoId: "g1", fecha: "2026-11-30", inicio: 480, fin: 540, metodo: "qr", marcas: [{ matricula: "A1", estado: "asistencia" }] });
    expect(lista[0].qr).toEqual([{ matricula: "A1", hora: "2026-11-30T14:05:00.000Z" }]);
    expect(registrarPorQr(lista, datos("A2", 500))).toEqual({ estado: "retardo", ya: false });
    expect(lista[0].marcas).toHaveLength(2);
  });

  it("no duplica al alumno que escanea dos veces", () => {
    const lista: RegistroAsistencia[] = [];
    registrarPorQr(lista, datos("A1", 485));
    expect(registrarPorQr(lista, datos("A1", 520))).toEqual({ estado: "asistencia", ya: true });
    expect(lista[0].qr).toHaveLength(1);
    expect(lista[0].marcas).toHaveLength(1);
  });

  it("respeta la marca del profesor, salvo una falta", () => {
    const lista = [registro("2026-11-30", [{ matricula: "A1", estado: "retardo" }, { matricula: "A2", estado: "falta" }])];
    expect(registrarPorQr(lista, datos("A1", 470)).estado).toBe("retardo");
    expect(registrarPorQr(lista, datos("A2", 470)).estado).toBe("asistencia");
    expect(lista[0].metodo).toBe("manual");
  });

  it("rechaza a quien no está en la lista del curso", () => {
    expect(() => registrarPorQr([], datos("X9", 470))).toThrow(ErrorAsistencia);
  });

  it("al guardar conserva a los que escanearon y la pantalla aún no conocía", () => {
    const previo: RegistroAsistencia = { ...registro("2026-11-30", [{ matricula: "A1", estado: "asistencia" }, { matricula: "A2", estado: "asistencia" }, { matricula: "A3", estado: "falta" }]), qr: [{ matricula: "A1", hora: "" }, { matricula: "A2", hora: "" }] };
    // A1 ya la veía el profesor y la quitó; A2 escaneó después; A3 no es del QR.
    expect(conservarMarcasQr([{ matricula: "A3", estado: "retardo" }], previo, ["A1"])).toEqual([
      { matricula: "A3", estado: "retardo" },
      { matricula: "A2", estado: "asistencia" },
    ]);
  });
});

describe("tabla de asistencia", () => {
  const ses = (fecha: string, inicio = 480) => ({ id: idSesion(fecha, inicio), fecha, inicio, fin: inicio + 60 });

  it("agrupa por semana de lunes a domingo y numera desde la primera", () => {
    // 2026-08-10 es lunes; el sábado 15 sigue en la semana 1; la semana del 17 no tiene clases.
    const semanas = semanasDeSesiones([ses("2026-08-27"), ses("2026-08-10"), ses("2026-08-15"), ses("2026-08-13")]);
    expect(semanas.map((s) => [s.numero, s.lunes, s.sesiones.map((x) => x.fecha)])).toEqual([
      [1, "2026-08-10", ["2026-08-10", "2026-08-13", "2026-08-15"]],
      [3, "2026-08-24", ["2026-08-27"]],
    ]);
    expect(semanasDeSesiones([])).toEqual([]);
  });

  it("da la marca de cada alumno por sesión y el estado de cada sesión", () => {
    const s1 = ses("2026-12-01");
    const s2 = ses("2026-12-03");
    const registros: RegistroAsistencia[] = [
      { grupoId: "g1", fecha: "2026-12-01", inicio: 480, fin: 540, marcas: [{ matricula: "A1", estado: "retardo" }], metodo: "manual", actualizadoEn: "" },
      { grupoId: "g2", fecha: "2026-12-03", inicio: 480, fin: 540, marcas: [{ matricula: "A1", estado: "falta" }], metodo: "manual", actualizadoEn: "" },
    ];
    const m = marcasPorSesion({ id: "g1" }, [s1, s2], registros);
    expect(m.get(s1.id)?.get("A1")).toBe("retardo");
    expect(m.has(s2.id)).toBe(false);
    expect(estadoSesion(s1, "2026-12-04", 600, true)).toBe("lista");
    expect(estadoSesion(s2, "2026-12-04", 600, false)).toBe("pendiente");
    expect(estadoSesion(s2, "2026-12-02", 600, false)).toBe("proxima");
    expect(estadoSesion({ ...s2, asueto: "X" }, "2026-12-04", 600, false)).toBe("asueto");
    expect(estadoSesion(s2, "2026-12-03", 400, false)).toBe("proxima");
  });
});

describe("asistenciaDeAlumno", () => {
  it("solo usa la marca del alumno y cuenta sus totales", () => {
    const g = grupo({ horario: [{ dia: 1, inicio: 480, fin: 540 }, { dia: 3, inicio: 480, fin: 540 }], inicio: "2026-08-10", fin: "2026-08-23" });
    const regs: RegistroAsistencia[] = [
      { grupoId: "g1", fecha: "2026-08-10", inicio: 480, fin: 540, metodo: "manual", actualizadoEn: "", marcas: [{ matricula: "A1", estado: "asistencia" }, { matricula: "A2", estado: "falta" }] },
      { grupoId: "g1", fecha: "2026-08-12", inicio: 480, fin: 540, metodo: "manual", actualizadoEn: "", marcas: [{ matricula: "A1", estado: "retardo" }] },
      { grupoId: "g1", fecha: "2026-08-17", inicio: 480, fin: 540, metodo: "manual", actualizadoEn: "", marcas: [{ matricula: "A2", estado: "asistencia" }] },
      { grupoId: "otro", fecha: "2026-08-19", inicio: 480, fin: 540, metodo: "manual", actualizadoEn: "", marcas: [{ matricula: "A1", estado: "falta" }] },
    ];
    const ses = sesionesDelCurso(g, "2026-08-19", regs.filter((x) => x.grupoId === "g1"));
    const a = asistenciaDeAlumno(g, ses, regs, "A1", "2026-08-19", 600);
    expect(a.semanas.map((w) => w.sesiones.map((s) => s.estado))).toEqual([
      ["asistencia", "retardo"],
      ["sinMarca", "sinLista"],
    ]);
    expect([a.asistencia, a.retardo, a.falta, a.sinMarca, a.sinLista, a.conMarca]).toEqual([1, 1, 0, 1, 1, 2]);
    expect(a.porcentaje).toBe(100);
    const b = asistenciaDeAlumno(g, ses, regs, "A2", "2026-08-12", 400);
    expect(b.semanas.flatMap((w) => w.sesiones.map((s) => s.estado))).toEqual(["falta", "sinMarca", "asistencia", "proxima"]);
    expect(b.porcentaje).toBe(50);
  });
});

describe("marcar desde la tabla del curso", () => {
  it("cada toque pasa a la siguiente marca y regresa a sin marca", () => {
    expect(siguienteMarca(undefined)).toBe("asistencia");
    expect(siguienteMarca("asistencia")).toBe("retardo");
    expect(siguienteMarca("retardo")).toBe("falta");
    expect(siguienteMarca("falta")).toBeUndefined();
  });

  it("solo se marcan sesiones de hoy o anteriores que no son asueto, salvo que ya tengan lista", () => {
    expect(sesionEditable({ fecha: "2026-12-21" }, "2026-12-21", false)).toBe(true);
    expect(sesionEditable({ fecha: "2026-12-01" }, "2026-12-21", false)).toBe(true);
    expect(sesionEditable({ fecha: "2026-12-22" }, "2026-12-21", false)).toBe(false);
    expect(sesionEditable({ fecha: "2026-12-01", asueto: "Asueto" }, "2026-12-21", false)).toBe(false);
    expect(sesionEditable({ fecha: "2026-12-01", asueto: "Asueto" }, "2026-12-21", true)).toBe(true);
  });

  it("cambiar una marca no toca las de los demás", () => {
    const marcas = [
      { matricula: "A1", estado: "asistencia" as const },
      { matricula: "A2", estado: "falta" as const },
    ];
    expect(cambiarMarca(marcas, "A2", "retardo")).toEqual([
      { matricula: "A1", estado: "asistencia" },
      { matricula: "A2", estado: "retardo" },
    ]);
    expect(cambiarMarca(marcas, "A3", "asistencia")).toHaveLength(3);
    expect(cambiarMarca(marcas, "A1", undefined)).toEqual([{ matricula: "A2", estado: "falta" }]);
    expect(marcas).toHaveLength(2);
  });
});
