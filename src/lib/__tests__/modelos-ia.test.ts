import { describe, expect, it, vi } from "vitest";
import { costoGenerar, precisionEvaluarAutoestudio, precisionGenerar } from "../autoestudio";
import { costoConsulta } from "../pascal-chat";
import {
  COLORES_ESCALA,
  ESCALA,
  degradadoEscala,
  precisionPascal,
  precisionDisenoPropia,
  MODELOS_PREDETERMINADOS,
  PRECISION_RESPALDO,
  modelosDe,
  precisionDeClave,
  precisionEvaluacion,
  precisionInicialEvaluacion,
  precisionPropia,
  puntosSuperiores,
  modeloSuperior,
} from "../configuracion";
import { SinSaldoRespaldo, conRespaldo, sinRespuestaIA } from "../respaldo-ia";
import type { Actividad, PrecisionIA } from "../tipos";

const haikuAlto: PrecisionIA = { motor: "rapido", esfuerzo: "alto" };
const reactivo = { numero: 1, respuesta: "4" } as Actividad["reactivos"][number];
const act = (x: Partial<Actividad> = {}) => ({ formato: undefined, precision: undefined, sinSolucion: undefined, reactivos: [reactivo], ...x }) as Actividad;

describe("modelos por uso", () => {
  it("predeterminados: diseño Sonnet medio, manuscrita Haiku alto, plataforma Haiku bajo", () => {
    expect(modelosDe(undefined)).toEqual({
      diseno: { motor: "medio", esfuerzo: "medio" },
      manuscrita: { motor: "rapido", esfuerzo: "alto" },
      plataforma: { motor: "rapido", esfuerzo: "bajo" },
      pascal: { motor: "rapido", esfuerzo: "medio" },
    });
  });

  it("Pascal usa Haiku medio y pasa a Sonnet bajo si el tipo de actividad lo requiere", () => {
    expect(precisionPascal(undefined)).toEqual({ motor: "rapido", esfuerzo: "medio" });
    expect(precisionPascal(undefined, true)).toEqual(PRECISION_RESPALDO);
    expect(precisionGenerar("practica")).toEqual({ motor: "rapido", esfuerzo: "medio" });
    expect(precisionGenerar("manuscrita")).toEqual(PRECISION_RESPALDO);
    expect(precisionEvaluarAutoestudio(0)).toEqual({ motor: "rapido", esfuerzo: "medio" });
    expect(precisionEvaluarAutoestudio(2)).toEqual(PRECISION_RESPALDO);
    // Un modelo de Pascal ya superior se respeta.
    const opus = { modelos: { pascal: { motor: "preciso" as const, esfuerzo: "bajo" as const } } };
    expect(precisionGenerar("manuscrita", opus)).toEqual({ motor: "preciso", esfuerzo: "bajo" });
    expect(costoGenerar("practica")).toBe(0.4);
    expect(costoGenerar("manuscrita")).toBe(2.4);
    expect(costoConsulta()).toBe(0.1);
  });

  it("la barra va de verde (Haiku) a rojo intenso (Sonnet alto)", () => {
    expect(COLORES_ESCALA).toHaveLength(ESCALA.length);
    expect(degradadoEscala()).toMatch(/^linear-gradient\(to right, #16a34a 0%, .*#dc2626 71%, .*#7f1d1d 100%\)$/);
  });

  it("respeta lo guardado y descarta valores no válidos", () => {
    const m = modelosDe({ modelos: { diseno: { motor: "preciso", esfuerzo: "bajo" }, plataforma: { motor: "x", esfuerzo: "bajo" } as never } });
    expect(m.diseno).toEqual({ motor: "preciso", esfuerzo: "bajo" });
    expect(m.plataforma).toEqual(MODELOS_PREDETERMINADOS.plataforma);
  });

  it("el modelo de diseño del alta solo se guarda si es distinto del de Configuración", () => {
    expect(precisionDisenoPropia("preciso-bajo", undefined)).toEqual({ motor: "preciso", esfuerzo: "bajo" });
    expect(precisionDisenoPropia("medio-medio", undefined)).toBeUndefined();
    expect(precisionDisenoPropia(null, undefined)).toBeUndefined();
  });

  it("lee la clave de un punto de la escala", () => {
    expect(precisionDeClave("medio-medio")).toEqual({ motor: "medio", esfuerzo: "medio" });
    expect(precisionDeClave("otro")).toBeUndefined();
  });
});

describe("nivel de una actividad", () => {
  it("sin nivel propio sigue a la Configuración de su formato", () => {
    const config = { modelos: { manuscrita: { motor: "medio" as const, esfuerzo: "alto" as const } } };
    expect(precisionEvaluacion(act(), config)).toEqual({ motor: "medio", esfuerzo: "alto" });
    expect(precisionEvaluacion(act({ formato: "plataforma" }), config)).toEqual({ motor: "rapido", esfuerzo: "bajo" });
  });

  it("el nivel propio solo vale para la actividad y no se guarda si es igual al general", () => {
    const propia = { motor: "preciso" as const, esfuerzo: "bajo" as const };
    expect(precisionEvaluacion(act({ precision: propia }), undefined)).toEqual(propia);
    expect(precisionPropia(propia, act(), undefined)).toEqual(propia);
    expect(precisionPropia(haikuAlto, act(), undefined)).toBeUndefined();
  });

  it("sin solución base empieza con Sonnet bajo en vez de Haiku", () => {
    expect(precisionInicialEvaluacion(act(), undefined)).toEqual(haikuAlto);
    expect(precisionInicialEvaluacion(act({ sinSolucion: true }), undefined)).toEqual(PRECISION_RESPALDO);
    expect(precisionInicialEvaluacion(act({ reactivos: [{ ...reactivo, respuesta: "" }] }), undefined)).toEqual(PRECISION_RESPALDO);
    // Un nivel propio que no es Haiku se respeta.
    expect(precisionInicialEvaluacion(act({ sinSolucion: true, precision: { motor: "preciso", esfuerzo: "medio" } }), undefined)).toEqual({ motor: "preciso", esfuerzo: "medio" });
  });

  it("modelos superiores para re-evaluar", () => {
    expect(puntosSuperiores(haikuAlto).map((e) => e.clave)).toEqual(["medio-bajo", "medio-medio", "medio-alto", "preciso-bajo", "preciso-medio"]);
    expect(puntosSuperiores({ motor: "preciso", esfuerzo: "medio" })).toEqual([]);
  });

  it("modelo superior de un clic: el siguiente modelo, o el siguiente esfuerzo con Opus", () => {
    expect(modeloSuperior(haikuAlto)?.clave).toBe("medio-bajo");
    expect(modeloSuperior({ motor: "rapido", esfuerzo: "bajo" })?.clave).toBe("medio-bajo");
    expect(modeloSuperior({ motor: "medio", esfuerzo: "medio" })?.clave).toBe("preciso-bajo");
    expect(modeloSuperior({ motor: "preciso", esfuerzo: "bajo" })?.clave).toBe("preciso-medio");
    expect(modeloSuperior({ motor: "preciso", esfuerzo: "medio" })).toBeUndefined();
  });
});

describe("respaldo de la evaluación", () => {
  const lleno = [{ respuestaLeida: "x = 2", puntosObtenidos: 1 }];
  const vacio = [{ respuestaLeida: "", puntosObtenidos: 0 }];

  it("detecta una evaluación sin respuesta", () => {
    expect(sinRespuestaIA([])).toBe(true);
    expect(sinRespuestaIA(vacio)).toBe(true);
    expect(sinRespuestaIA(lleno)).toBe(false);
  });

  it("con respuesta de Haiku no llama al respaldo", async () => {
    const llamar = vi.fn(async () => lleno);
    const r = await conRespaldo(haikuAlto, llamar, sinRespuestaIA);
    expect(r).toEqual({ resultado: lleno, precision: haikuAlto, respaldo: false });
    expect(llamar).toHaveBeenCalledTimes(1);
  });

  it("sin respuesta o con error de Haiku pasa a Sonnet bajo", async () => {
    const vacia = vi.fn(async (p: PrecisionIA) => (p.motor === "rapido" ? vacio : lleno));
    expect(await conRespaldo(haikuAlto, vacia, sinRespuestaIA)).toEqual({ resultado: lleno, precision: PRECISION_RESPALDO, respaldo: true });
    const falla = vi.fn(async (p: PrecisionIA) => {
      if (p.motor === "rapido") throw new Error("formato inesperado");
      return lleno;
    });
    expect((await conRespaldo(haikuAlto, falla, sinRespuestaIA)).precision).toEqual(PRECISION_RESPALDO);
  });

  it("no hay respaldo desde Sonnet u Opus y sin saldo avisa", async () => {
    const sonnet = { motor: "medio" as const, esfuerzo: "medio" as const };
    const r = await conRespaldo(sonnet, async () => vacio, sinRespuestaIA);
    expect(r.respaldo).toBe(false);
    await expect(conRespaldo(sonnet, async () => Promise.reject(new Error("x")), sinRespuestaIA)).rejects.toThrow("x");
    await expect(conRespaldo(haikuAlto, async () => vacio, sinRespuestaIA, () => false)).rejects.toBeInstanceOf(SinSaldoRespaldo);
  });
});
