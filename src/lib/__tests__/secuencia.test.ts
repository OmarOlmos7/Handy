import { describe, expect, it } from "vitest";
import { compilarManual, normalizarSecciones } from "../manual";
import { estructuraDeSecciones, leerEnfoque, leerFases, leerMinutos, peticionSecuencia, repartirPuntos, secuenciaASecciones } from "../secuencia";
import { diccionarioDe } from "../i18n/diccionario";
import type { ReactivoManual } from "../tipos";
import { secuenciaCinematica } from "./datos/secuencia-cinematica";

const rotulos = diccionarioDe("es").secuencia.rotulos;
const reactivosDe = (s: ReturnType<typeof secuenciaASecciones>) => s.flatMap((x) => x.bloques.flatMap((b) => (b.reactivo ? [b.reactivo] : []))) as ReactivoManual[];

describe("repartirPuntos", () => {
  it("proporcional al peso y la suma exacta sobre 100 (enteros)", () => {
    const r = repartirPuntos([1, 2, 3, 4], 100);
    expect(r.reduce((s, x) => s + x, 0)).toBe(100);
    expect(r).toEqual([10, 20, 30, 40]);
    const raro = repartirPuntos([1, 1, 1], 100);
    expect(raro.reduce((s, x) => s + x, 0)).toBe(100);
    expect(raro.every(Number.isInteger)).toBe(true);
  });
  it("sobre 10 en medios puntos, sin dejar ninguno en cero", () => {
    const r = repartirPuntos([1, 1, 1, 1, 1, 1, 1, 10], 10);
    expect(r.reduce((s, x) => s + x, 0)).toBe(10);
    expect(r.every((x) => x >= 0.5 && Number.isInteger(x * 2))).toBe(true);
  });
  it("sin pesos válidos, partes iguales", () => {
    expect(repartirPuntos([0, 0], 100)).toEqual([50, 50]);
    expect(repartirPuntos([], 100)).toEqual([]);
  });
});

describe("secuenciaASecciones", () => {
  const secciones = secuenciaASecciones(secuenciaCinematica, { formato: "manuscrita", total: 100, enfoque: "simulador", rotulos });

  it("inicio, una sección por fase y cierre", () => {
    expect(secciones.map((s) => s.titulo)).toEqual([
      "Si gira con rapidez constante… ¿está acelerando?",
      "Fase 1 · ¿Qué vector es cuál?",
      "Fase 2 · La catarina en la orilla",
      "Fase 3 · Ahora sí: aceleración angular",
      "Cierre",
    ]);
    expect(estructuraDeSecciones(secciones).split("\n")).toHaveLength(5);
  });

  it("el inicio lleva los recuadros, las ligas de los simuladores y la caja de herramientas", () => {
    const inicio = secciones[0].bloques;
    expect(inicio.filter((b) => b.tipo === "recuadro").map((b) => [b.etiqueta, b.color])).toEqual([
      ["Para empezar a pensar", "ambar"],
      ["Objetivo", "azul"],
      ["Al terminar podrás…", "verde"],
      ["Cómo trabajar", "gris"],
    ]);
    expect(inicio.find((b) => b.etiqueta === "Cómo trabajar")?.texto).toContain("**1 PREDICE**");
    expect(inicio.filter((b) => b.tipo === "liga").map((b) => b.url)).toHaveLength(2);
    const tabla = inicio.find((b) => b.tipo === "tabla")?.tabla;
    expect(tabla?.[0]).toEqual(["Concepto", "Fórmula", "Cuándo y cómo usarla"]);
    expect(tabla?.[2][1]).toBe("$v = \\omega r$");
  });

  it("cada predicción va en un recuadro morado seguida de su espacio de respuesta", () => {
    const fase = secciones[1].bloques;
    const i = fase.findIndex((b) => b.tipo === "recuadro" && b.color === "morado");
    expect(fase[i].etiqueta).toBe("Predice");
    expect(fase[i + 1].reactivo?.tipo).toBe("abierto");
    expect(fase.some((b) => b.tipo === "tabla")).toBe(true);
  });

  it("los puntos suman la escala; en la hoja impresa la numérica pasa a desarrollo", () => {
    const rs = reactivosDe(secciones);
    expect(rs.reduce((s, r) => s + r.puntos, 0)).toBe(100);
    expect(rs.some((r) => r.tipo === "numerica")).toBe(false);
    const om = rs.find((r) => r.tipo === "opcion_multiple");
    expect(om?.correctas).toEqual([1]);
    expect(rs.find((r) => r.tipo === "verdadero_falso")?.respuesta).toBe("V");
  });

  it("en plataforma la numérica se queda con su número y su margen", () => {
    const s = secuenciaASecciones(secuenciaCinematica, { formato: "plataforma", total: 10, enfoque: "simulador", rotulos });
    const num = reactivosDe(s).find((r) => r.tipo === "numerica");
    expect(num?.respuesta).toBe("1.57");
    expect(num?.tolerancia).toBeGreaterThan(0);
    expect(reactivosDe(s).reduce((t, r) => t + r.puntos, 0)).toBe(10);
  });

  it("sobrevive a la revisión del editor y se compila en reactivos y contenido", () => {
    const revisadas = normalizarSecciones(JSON.parse(JSON.stringify(secciones)), "act", "manuscrita");
    expect(revisadas).toEqual(secciones);
    const { reactivos, recursos } = compilarManual(revisadas);
    expect(reactivos.length).toBe(reactivosDe(secciones).length);
    expect(reactivos.map((r) => r.numero)).toEqual(reactivos.map((_, i) => i + 1));
    expect(recursos[0].bloques?.some((b) => b.tipo === "recuadro")).toBe(true);
    expect(recursos[0].texto).toContain("Para empezar a pensar: En una rueda de la fortuna");
  });
});

describe("lectura de opciones del alta", () => {
  it("valores fuera de rango toman el predeterminado o el límite", () => {
    expect(leerEnfoque("otro")).toBe("simulador");
    expect(leerEnfoque("lectura")).toBe("lectura");
    expect(leerFases("9")).toBe(6);
    expect(leerFases("1")).toBe(2);
    expect(leerFases("x")).toBe(4);
    expect(leerMinutos("50")).toBe(50);
    expect(leerMinutos("5")).toBe(90);
  });
  it("la petición para la IA lleva el enfoque, las fases y el formato", () => {
    const p = peticionSecuencia({ titulo: "Cinemática", materia: "Física", peticion: "MCU", recursos: "", enfoque: "simulador", momentos: rotulos.momentos.simulador, fases: 4, minutos: 90, formato: "manuscrita" });
    expect(p).toContain("Predice → Simula → Mide → Calcula → Explica");
    expect(p).toContain("Número de fases: 4");
    expect(p).toContain("no uses preguntas numéricas");
  });
});

describe("tipo de actividad «Secuencia didáctica»", () => {
  it("se reconoce en los idiomas de la app y lleva su ícono", async () => {
    const { esEtiquetaSecuencia, iconoTipoActividad } = await import("../iconos-tipo");
    for (const l of ["es", "en", "fr", "de", "pt", "ja", "zh"] as const) expect(esEtiquetaSecuencia(diccionarioDe(l).secuencia.tarjeta)).toBe(true);
    expect(esEtiquetaSecuencia("secuencia didactica")).toBe(true);
    expect(esEtiquetaSecuencia("Actividad")).toBe(false);
    expect(iconoTipoActividad("Secuencia didáctica")).toBe("🧭");
  });
});
