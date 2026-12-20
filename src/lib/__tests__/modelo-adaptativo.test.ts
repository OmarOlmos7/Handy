import { describe, expect, it } from "vitest";
import {
  adaptativoActivo,
  analizarModelo,
  anotarHistorial,
  candidatosDe,
  claseEvaluacion,
  esDudosa,
  lecturaDe,
  nuevaSeleccion,
  planDe,
  registrarMuestra,
  registrarUso,
  tamanoMuestra,
  type EntregaMuestra,
  type LecturaModelo,
  type SeleccionModelo,
} from "../modelo-adaptativo";
import type { Reactivo } from "../tipos";

const reactivo = (numero: number, tipo: Reactivo["tipo"] = "opcion_multiple", respuesta = "A"): Reactivo =>
  ({ numero, tipo, enunciado: "", puntos: 10, respuesta, tema: "" }) as unknown as Reactivo;

const lectura = (puntos: number[], bajas = 0): LecturaModelo => ({ puntos: Object.fromEntries(puntos.map((p, i) => [i + 1, p])), bajas });

function entrada(matricula: string, haiku: number[], sonnet: number[], opus: number[]): EntregaMuestra {
  return {
    matricula,
    fecha: "2026-12-20",
    maximos: Object.fromEntries(opus.map((_, i) => [i + 1, 10])),
    lecturas: { rapido: lectura(haiku), medio: lectura(sonnet), preciso: lectura(opus) },
  };
}

describe("tamaño de la muestra", () => {
  it("es hasta el 10% del grupo, al menos 1 y como máximo 5", () => {
    expect(tamanoMuestra(5)).toBe(1);
    expect(tamanoMuestra(30)).toBe(3);
    expect(tamanoMuestra(39)).toBe(3);
    expect(tamanoMuestra(200)).toBe(5);
    expect(tamanoMuestra(30, true)).toBe(1);
  });
});

describe("tipo de actividad", () => {
  it("distingue respuestas cortas, desarrollos y abiertas sin solución", () => {
    expect(claseEvaluacion({ reactivos: [reactivo(1), reactivo(2, "numerica", "4")] })).toBe("corta");
    expect(claseEvaluacion({ reactivos: [reactivo(1), reactivo(2, "desarrollo", "x=2")] })).toBe("desarrollo");
    expect(claseEvaluacion({ reactivos: [reactivo(1, "abierto", "")] })).toBe("abierta");
    expect(claseEvaluacion({ reactivos: [reactivo(1)], sinSolucion: true })).toBe("abierta");
  });

  it("sin solución base no compara a Haiku", () => {
    expect(candidatosDe("manuscrita", "abierta").map((p) => p.motor)).toEqual(["medio", "preciso"]);
    expect(candidatosDe("plataforma", "corta").map((p) => p.motor)).toEqual(["rapido", "medio", "preciso"]);
  });
});

describe("análisis contra Opus", () => {
  it("acepta un modelo que da casi las mismas calificaciones", () => {
    const a = analizarModelo("rapido", "preciso", [entrada("a", [10, 8, 5], [10, 8, 5], [10, 8, 5]), entrada("b", [10, 10, 0], [10, 10, 0], [10, 9.5, 0])]);
    expect(a.cumple).toBe(true);
    expect(a.diferenciaMaxima).toBeLessThanOrEqual(10);
    expect(a.coincidencia).toBe(1);
  });

  it("rechaza un modelo que se aleja de Opus o que no leyó una hoja", () => {
    expect(analizarModelo("rapido", "preciso", [entrada("a", [10, 0, 0], [10, 8, 5], [10, 8, 5])]).cumple).toBe(false);
    const fallo = entrada("b", [10, 8, 5], [10, 8, 5], [10, 8, 5]);
    fallo.lecturas.rapido = { puntos: {}, bajas: 0, fallo: true };
    const a = analizarModelo("rapido", "preciso", [fallo]);
    expect(a.fallos).toBe(1);
    expect(a.cumple).toBe(false);
  });
});

describe("muestra y decisión", () => {
  const act = { formato: "manuscrita" as const, reactivos: [reactivo(1), reactivo(2), reactivo(3, "desarrollo", "x")] };

  it("las primeras entregas van a la muestra y al completarla elige el más barato que iguala a Opus", () => {
    let sel = nuevaSeleccion(act, 20, undefined);
    expect(sel.tamano).toBe(2);
    expect(planDe(sel).modo).toBe("muestra");
    sel = registrarMuestra(sel, entrada("a", [10, 8, 5], [10, 8, 5], [10, 8, 5]));
    expect(sel.elegido).toBeUndefined();
    sel = registrarMuestra(sel, entrada("b", [10, 10, 2], [10, 10, 2], [10, 10, 2]));
    expect(sel.elegido?.motor).toBe("rapido");
    expect(sel.analisis?.find((a) => a.motor === "rapido")?.cumple).toBe(true);
    const plan = planDe(sel);
    expect(plan).toMatchObject({ modo: "elegido", precision: { motor: "rapido" }, siguiente: { motor: "medio" } });
  });

  it("si Haiku se aleja pero Sonnet no, elige Sonnet; si ninguno, Opus", () => {
    let sel = nuevaSeleccion(act, 10, undefined);
    sel = registrarMuestra(sel, entrada("a", [0, 0, 0], [10, 8, 5], [10, 8, 5]));
    expect(sel.elegido?.motor).toBe("medio");
    let otra = nuevaSeleccion(act, 10, undefined);
    otra = registrarMuestra(otra, entrada("a", [0, 0, 0], [0, 0, 10], [10, 8, 5]));
    expect(otra.elegido?.motor).toBe("preciso");
  });

  it("una re-evaluación no entra a la muestra", () => {
    expect(planDe(nuevaSeleccion(act, 30, undefined), true)).toMatchObject({ modo: "elegido", precision: { motor: "preciso" } });
  });

  it("con dos actividades previas del mismo tipo que eligieron igual, solo verifica con una entrega", () => {
    let sel = nuevaSeleccion(act, 30, undefined);
    sel = registrarMuestra({ ...sel, tamano: 1 }, entrada("a", [10, 8, 5], [10, 8, 5], [10, 8, 5]));
    let historial = anotarHistorial(undefined, sel);
    historial = anotarHistorial(historial, sel);
    const verif = nuevaSeleccion(act, 30, historial);
    expect(verif.verificacion).toBe(true);
    expect(verif.tamano).toBe(1);
    // Otro tipo de actividad no usa esa memoria.
    expect(nuevaSeleccion({ ...act, formato: "plataforma" }, 30, historial).verificacion).toBeUndefined();
  });

  it("si la verificación no confirma, completa una muestra normal", () => {
    const verif = { ...nuevaSeleccion(act, 30, undefined), tamano: 1, verificacion: true, tamanoNormal: 3 };
    const sel = registrarMuestra(verif, entrada("a", [0, 0, 0], [0, 0, 0], [10, 8, 5]));
    expect(sel.elegido).toBeUndefined();
    expect(sel.verificacion).toBeUndefined();
    expect(sel.tamano).toBe(3);
  });
});

describe("vigilancia del modelo elegido", () => {
  it("una evaluación con muchas respuestas de confianza baja o vacía es dudosa", () => {
    expect(esDudosa(lecturaDe([]), 3)).toBe(true);
    expect(esDudosa({ puntos: { 1: 5 }, bajas: 1 }, 3)).toBe(true);
    expect(esDudosa({ puntos: { 1: 5 }, bajas: 0 }, 3)).toBe(false);
  });

  it("con subidas repetidas el resto de la actividad pasa al siguiente modelo", () => {
    let sel: SeleccionModelo = { ...nuevaSeleccion({ formato: "manuscrita", reactivos: [reactivo(1)] }, 30, undefined), elegido: { motor: "rapido", esfuerzo: "alto" } };
    const sonnet = { motor: "medio" as const, esfuerzo: "bajo" as const };
    sel = registrarUso(sel, true, sonnet);
    expect(sel.elegido?.motor).toBe("rapido");
    sel = registrarUso(sel, false, sonnet);
    sel = registrarUso(sel, true, sonnet);
    expect(sel.elegido?.motor).toBe("medio");
    expect(sel.cambioDesde?.motor).toBe("rapido");
  });
});

it("la selección adaptativa está encendida salvo que el profesor la apague", () => {
  expect(adaptativoActivo(undefined)).toBe(true);
  expect(adaptativoActivo({ evaluacionAdaptativa: false })).toBe(false);
});
