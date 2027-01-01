import { describe, expect, it } from "vitest";
import { vistaAlumno, vistaProfesor } from "../avisos-vista";
import { agruparConversaciones, destinoRespuesta, diaLocal, leerCalcomania, textoCalcomania } from "../conversaciones";
import type { Aviso, Grupo } from "../tipos";

const grupo: Grupo = {
  id: "g1",
  profesorId: "p1",
  nombre: "3° B",
  materia: "Física",
  ciclo: "2026",
  alumnos: [
    { matricula: "A1", nombre: "Ana", correo: "" },
    { matricula: "A2", nombre: "Beto", correo: "" },
  ],
} as Grupo;

const aviso = (id: string, extra: Partial<Aviso>): Aviso => ({
  id,
  grupoId: "g1",
  autor: { tipo: "profesor", profesorId: "p1" },
  destino: { tipo: "grupo" },
  destinatarios: ["A1", "A2"],
  asunto: "",
  texto: id,
  anexos: [],
  enviadoEn: "2026-12-01T10:00:00.000Z",
  leidos: {},
  ...extra,
});

// Aviso al grupo; Ana responde; el profesor le contesta a Ana; Beto también responde.
const todos: Aviso[] = [
  aviso("r", { asunto: "Tarea 3", leidos: { A1: "2026-12-01T10:05:00Z" } }),
  aviso("a1", { autor: { tipo: "alumno", matricula: "A1" }, destino: { tipo: "profesor" }, destinatarios: [], respondeA: "r", enviadoEn: "2026-12-01T11:00:00.000Z", leidos: { profesor: "2026-12-01T11:10:00Z" } }),
  aviso("p1", { destino: { tipo: "alumnos", matriculas: ["A1"] }, destinatarios: ["A1"], respondeA: "a1", enviadoEn: "2026-12-01T12:00:00.000Z" }),
  aviso("b1", { autor: { tipo: "alumno", matricula: "A2" }, destino: { tipo: "profesor" }, destinatarios: [], respondeA: "r", enviadoEn: "2026-12-01T13:00:00.000Z" }),
  aviso("otro", { asunto: "Otro tema", enviadoEn: "2026-11-30T10:00:00.000Z", leidos: { A1: "2026-12-01T15:00:00Z", A2: "2026-12-01T15:00:00Z" } }),
];
const ctx = { grupo, todos, nombreProfesor: "Profe", locale: "es" };
const deAna = todos.filter((a) => a.destinatarios.includes("A1") || (a.autor.tipo === "alumno" && a.autor.matricula === "A1"));

describe("conversaciones de avisos", () => {
  it("junta las respuestas con su aviso y pone primero la de actividad más reciente", () => {
    const cs = agruparConversaciones(deAna.map((a) => vistaAlumno(a, ctx, "A1")));
    expect(cs.map((c) => c.id)).toEqual(["r", "otro"]);
    expect(cs[0].mensajes.map((m) => m.id)).toEqual(["r", "a1", "p1"]);
    expect(cs[0].asunto).toBe("Tarea 3");
  });

  it("LED: rojo con mensajes sin leer, amarillo si falta contestar, azul si el último es propio", () => {
    const ana = agruparConversaciones(deAna.map((a) => vistaAlumno(a, ctx, "A1")));
    expect(ana[0].estado).toBe("sinLeer");
    expect(ana[0].sinLeer).toBe(1);
    expect(ana[1].estado).toBe("leido");
    const leida = agruparConversaciones(deAna.map((a) => vistaAlumno(a.id === "p1" ? { ...a, leidos: { A1: "2026-12-01T15:00:00Z" } } : a, ctx, "A1")));
    expect(leida[0].estado).toBe("leido");
    const prof = agruparConversaciones(todos.map((a) => vistaProfesor(a, ctx)));
    // Beto escribió y el profesor no lo ha leído.
    expect(prof[0].estado).toBe("sinLeer");
    const profLeido = agruparConversaciones(todos.map((a) => vistaProfesor(a.id === "b1" ? { ...a, leidos: { profesor: "2026-12-01T15:00:00Z" } } : a, ctx)));
    expect(profLeido[0].estado).toBe("leido");
    const contestado = agruparConversaciones(todos.filter((a) => a.id !== "b1").map((a) => vistaProfesor(a, ctx)));
    expect(contestado[0].estado).toBe("contestado");
  });

  it("la respuesta va al último que escribió, al globo elegido o, si nadie ha contestado, al mismo destino", () => {
    const prof = agruparConversaciones(todos.map((a) => vistaProfesor(a, ctx)));
    expect(destinoRespuesta(prof[0])).toMatchObject({ destino: "alumnos:A2", respondeA: "b1" });
    const anaGlobo = prof[0].mensajes.find((m) => m.id === "a1")!;
    expect(destinoRespuesta(prof[0], anaGlobo)).toMatchObject({ destino: "alumnos:A1", respondeA: "a1" });
    expect(destinoRespuesta(prof[1])).toMatchObject({ destino: "grupo", respondeA: "otro" });
    const ana = agruparConversaciones(deAna.map((a) => vistaAlumno(a, ctx, "A1")));
    expect(destinoRespuesta(ana[0], undefined, "profesor")).toMatchObject({ destino: "profesor", respondeA: "p1" });
  });

  it("si el aviso original no se ve, la respuesta empieza su propia conversación", () => {
    const soloRespuesta = [vistaAlumno(todos[2], ctx, "A1")];
    expect(agruparConversaciones(soloRespuesta).map((c) => c.id)).toEqual(["p1"]);
  });

  it("calcomanías: solo las de la lista", () => {
    expect(leerCalcomania(textoCalcomania("alegre"))).toBe("alegre");
    expect(leerCalcomania("[[pascal:nada]]")).toBeUndefined();
    expect(leerCalcomania("hola [[pascal:alegre]]")).toBeUndefined();
  });

  it("separa los días con la hora de México", () => {
    expect(diaLocal("2026-12-02T05:00:00.000Z")).toBe("2026-12-01");
  });
});
