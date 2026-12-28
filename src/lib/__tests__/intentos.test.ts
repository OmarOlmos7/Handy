import { describe, expect, it } from "vitest";
import { conResultadosFijos, intentoDe, intentosConVersiones, intentosDe, intentosDeEntrega, intentosPosibles, leerIntentos, leerMinutos, puedeOtroIntento, versionDelIntento } from "../intentos";
import type { Actividad, Reactivo, ResultadoReactivo } from "../tipos";

const r = (numero: number, tipo: Reactivo["tipo"]): Reactivo => ({ numero, tipo, enunciado: "", respuesta: "", puntos: 1, tema: "", habilidad: "", pagina: 1 });
const act = (extra: Partial<Actividad> = {}): Pick<Actividad, "formato" | "intentos" | "contenido" | "reactivos" | "versiones"> => ({
  formato: "plataforma",
  intentos: 3,
  reactivos: [r(1, "numerica"), r(2, "verdadero_falso"), r(3, "si_no")],
  ...extra,
});
const res = (numero: number, puntos: number): ResultadoReactivo => ({ numero, puntosObtenidos: puntos, respuestaLeida: "", confianza: "alta", comentario: "" }) as ResultadoReactivo;

describe("intentos de actividades en plataforma", () => {
  it("lee intentos y minutos del formulario dentro de sus límites", () => {
    expect(leerIntentos("3")).toBe(3);
    expect(leerIntentos("9")).toBe(5);
    expect(leerIntentos("x")).toBe(1);
    expect(leerMinutos("0")).toBeUndefined();
    expect(leerMinutos("45")).toBe(45);
    expect(leerMinutos("9999")).toBe(300);
  });

  it("solo la plataforma tiene más de un intento; si todo es falso/verdadero o sí/no, uno", () => {
    expect(intentosDe(act())).toBe(3);
    expect(intentosDe(act({ formato: undefined }))).toBe(1);
    expect(intentosDe(act({ reactivos: [r(1, "verdadero_falso"), r(2, "si_no")] }))).toBe(1);
  });

  it("permite otro intento solo con la entrega calificada y si quedan", () => {
    expect(puedeOtroIntento(act(), { estado: "entregada" })).toBe(false);
    expect(puedeOtroIntento(act(), { estado: "aprobada" })).toBe(true);
    const previo = { respuestas: [], resultados: [] };
    expect(puedeOtroIntento(act(), { estado: "aprobada", intentosPrevios: [previo, previo] })).toBe(false);
    expect(intentoDe({ intentosPrevios: [previo] })).toBe(2);
  });

  it("cada intento trae la siguiente versión a partir de la del alumno", () => {
    const conVersiones = act({ versiones: [{ letra: "B", reactivos: [] }, { letra: "C", reactivos: [] }] });
    expect(versionDelIntento(conVersiones, undefined, 1)).toBeUndefined();
    expect(versionDelIntento(conVersiones, undefined, 2)).toBe("B");
    expect(versionDelIntento(conVersiones, "C", 2)).toBeUndefined();
    expect(versionDelIntento(act(), undefined, 3)).toBeUndefined();
  });

  it("falso/verdadero y sí/no conservan la calificación del primer intento", () => {
    const entrega = { intentosPrevios: [{ respuestas: [], resultados: [res(1, 0), res(2, 1), res(3, 0)] }] };
    const nuevos = [res(1, 1), res(2, 0), res(3, 1)];
    expect(conResultadosFijos(act(), nuevos, entrega).map((x) => x.puntosObtenidos)).toEqual([1, 1, 0]);
    expect(conResultadosFijos(act(), nuevos, {})).toEqual(nuevos);
  });

  it("con versiones no hay más intentos que versiones (no se repite un ejercicio)", () => {
    const dos = { versiones: [{ letra: "B", reactivos: [] }] };
    expect(intentosDe(act({ ...dos, intentos: 5 }))).toBe(2);
    expect(intentosDeEntrega(act({ ...dos, intentos: 2 }), { intentosExtra: 2 })).toBe(2);
    expect(intentosPosibles(3)).toBe(3);
    expect(intentosPosibles(8)).toBe(5);
    expect(intentosConVersiones(4, 2)).toBe(2);
    expect(intentosConVersiones(4, undefined)).toBe(4);
  });

  it("manuscrita: intentos solo con versiones, uno por versión", () => {
    const tres = { versiones: [{ letra: "B", reactivos: [] }, { letra: "C", reactivos: [] }] };
    expect(intentosDe(act({ formato: undefined, intentos: 3 }))).toBe(1);
    expect(intentosDe(act({ formato: undefined, intentos: 3, ...tres }))).toBe(3);
    // En la hoja se reescribe todo: falso/verdadero y sí/no no limitan los intentos.
    expect(intentosDe(act({ formato: undefined, intentos: 2, reactivos: [r(1, "verdadero_falso")], ...tres }))).toBe(2);
    expect(puedeOtroIntento(act({ formato: undefined, ...tres }), { estado: "evaluada" })).toBe(true);
    const vistas = [1, 2, 3].map((n) => versionDelIntento(act(tres), "B", n) ?? "A");
    expect(new Set(vistas).size).toBe(3);
  });
});
