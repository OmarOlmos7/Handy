import { describe, expect, it } from "vitest";
import {
  aliasLibre,
  bonoRacha,
  campana,
  insigniasJuego,
  limpiarAlias,
  limpiarPreguntas,
  marcador,
  percentil,
  preguntasJugables,
  puntuarPregunta,
  registrarRespuestaJuego,
  repartirEntero,
  vistaJugador,
  type Juego,
  type Jugador,
  type PreguntaJuego,
  type RespuestaJuego,
} from "../juegos";

const p1: PreguntaJuego = { id: "p0001", pregunta: "2+2", opciones: ["3", "4", "5", "6"], correcta: 1, segundos: 60 };
const p2: PreguntaJuego = { id: "p0002", pregunta: "3·3", opciones: ["9", "6"], correcta: 0, segundos: 60 };
const p3: PreguntaJuego = { id: "p0003", pregunta: "10/2", opciones: ["2", "5"], correcta: 1, segundos: 60 };
const jugadores: Jugador[] = ["ana", "beto", "caro", "dani", "eli"].map((a) => ({ id: `j-${a}-0000`, alias: a, unido: "" }));
const r = (preguntaId: string, alias: string, opcion: number, s: number): RespuestaJuego => ({ preguntaId, jugador: `j-${alias}-0000`, opcion, ms: s * 1000, en: "" });

describe("percentil y campana", () => {
  it("interpola el percentil 40", () => {
    expect(percentil([10, 20, 30, 40, 50, 60], 0.4)).toBeCloseTo(30);
    expect(percentil([5], 0.4)).toBe(5);
  });
  it("centra la campana en el percentil 40 con piso de anchura", () => {
    const { mu, sigma } = campana([20, 20, 20], 60);
    expect(mu).toBe(20);
    expect(sigma).toBeCloseTo(4.8); // 8 % de 60 s
  });
});

describe("puntuarPregunta", () => {
  // Ana contesta al aventón (2 s); Beto, Caro y Dani piensan (20-30 s); Eli se equivoca.
  const respuestas = [r("p0001", "ana", 1, 2), r("p0001", "beto", 1, 20), r("p0001", "caro", 1, 24), r("p0001", "dani", 1, 30), r("p0001", "eli", 0, 15)];
  it("da 100 por acierto y más esfuerzo a quien se tomó el tiempo que la mayoría que a quien contestó rapidísimo", () => {
    const res = puntuarPregunta(p1, respuestas, "campana");
    const de = (a: string) => res.respuestas.find((x) => x.jugador === `j-${a}-0000`)!;
    expect(de("beto").acierto).toBe(100);
    expect(de("caro").esfuerzo).toBeGreaterThan(de("ana").esfuerzo);
    expect(de("beto").esfuerzo).toBeGreaterThan(80);
    expect(de("ana").esfuerzo).toBeLessThan(40);
    expect(de("eli")).toMatchObject({ correcta: false, acierto: 0, esfuerzo: 0 });
    expect(res.conteos).toEqual([1, 4, 0, 0]);
  });
  it("con reparto en bolsa reparte exactamente 100 puntos entre quienes acertaron", () => {
    const res = puntuarPregunta(p1, respuestas, "bolsa");
    expect(res.respuestas.reduce((a, x) => a + x.esfuerzo, 0)).toBe(100);
  });
  it("ignora respuestas fuera de tiempo", () => {
    const res = puntuarPregunta(p1, [r("p0001", "ana", 1, 70)], "campana");
    expect(res.respuestas).toHaveLength(0);
  });
});

describe("repartirEntero", () => {
  it("suma exacta", () => {
    expect(repartirEntero([1, 1, 1], 100).reduce((a, b) => a + b)).toBe(100);
    expect(repartirEntero([], 100)).toEqual([]);
  });
});

describe("marcador y racha", () => {
  const juego: Pick<Juego, "preguntas" | "reparto" | "racha"> = { preguntas: [p1, p2, p3], reparto: "campana", racha: true };
  const respuestas = [
    r("p0001", "ana", 1, 10), r("p0001", "beto", 0, 10),
    r("p0002", "ana", 0, 10), r("p0002", "beto", 0, 10),
    r("p0003", "ana", 1, 10), r("p0003", "beto", 1, 10),
  ];
  it("suma racha a partir del segundo acierto seguido", () => {
    expect([1, 2, 3, 4, 5].map(bonoRacha)).toEqual([0, 10, 20, 30, 30]);
    const filas = marcador(juego, jugadores, respuestas, 3);
    const ana = filas.find((f) => f.alias === "ana")!;
    // 3 × (100 + 100 de esfuerzo: un solo tiempo = centro de la campana) + 10 + 20 de racha.
    expect(ana.puntos).toBe(630);
    expect(ana.mejorRacha).toBe(3);
    expect(ana.lugar).toBe(1);
    expect(ana.avance).toBe(1);
    const beto = filas.find((f) => f.alias === "beto")!;
    expect(beto.puntos).toBe(410);
    expect(beto.avance).toBeCloseTo(410 / 630);
    expect(beto.lugarAnterior).toBe(2);
  });
  it("el líder avanza parejo antes del final", () => {
    const filas = marcador(juego, jugadores, respuestas, 1);
    expect(filas[0].avance).toBeCloseTo(1 / 3);
  });
  it("insignias del podio y de racha", () => {
    const filas = marcador(juego, jugadores, respuestas, 3);
    const ins = insigniasJuego(filas, 3);
    expect(ins.find((i) => i.clave === "oro")?.jugadores).toEqual(["j-ana-0000"]);
    expect(ins.find((i) => i.clave === "perfecto")?.jugadores).toEqual(["j-ana-0000"]);
    expect(ins.find((i) => i.clave === "racha")?.jugadores).toEqual(["j-ana-0000"]);
  });
});

describe("validación", () => {
  it("limpia preguntas y detecta las jugables", () => {
    const l = limpiarPreguntas([{ id: "abcd1", pregunta: "¿?", opciones: ["a", "b", "c", "d", "e"], correcta: 9, segundos: 7 }, { id: "x" }]);
    expect(l).toHaveLength(1);
    expect(l[0]).toMatchObject({ opciones: ["a", "b", "c", "d"], correcta: 0, segundos: 45 });
    expect(preguntasJugables([...l, { ...p1, pregunta: "" }])).toHaveLength(1);
  });
  it("apodos: limpia, rechaza groserías y evita repetidos", () => {
    expect(limpiarAlias("  Luz <3 ")).toBe("Luz 3");
    expect(limpiarAlias("x")).toBe("");
    expect(limpiarAlias("Pendejo")).toBe("");
    expect(aliasLibre("Ana", jugadores)).toBe("Ana 2");
  });
  it("solo cuenta la primera respuesta", () => {
    const l = registrarRespuestaJuego([r("p0001", "ana", 0, 3)], r("p0001", "ana", 1, 5));
    expect(l).toHaveLength(1);
    expect(l[0].opcion).toBe(0);
  });
});

describe("vistaJugador", () => {
  const juego: Juego = { id: "123456", profesorId: "p", titulo: "T", creado: "", actualizado: "", preguntas: [p1], reparto: "campana", racha: true, enVivo: { fase: "pregunta", indice: 0, abiertaEn: new Date(0).toISOString(), iniciado: "" } };
  it("no revela la correcta mientras la pregunta está abierta", () => {
    const v = vistaJugador(juego, jugadores, [], "j-ana-0000", 10_000);
    expect(v.correcta).toBeUndefined();
    expect(v.pregunta?.msRestantes).toBe(50_000);
  });
  it("en respuesta muestra lo ganado", () => {
    const v = vistaJugador({ ...juego, enVivo: { ...juego.enVivo!, fase: "respuesta" } }, jugadores, [r("p0001", "ana", 1, 10)], "j-ana-0000");
    expect(v.correcta).toBe(1);
    expect(v.ganado?.total).toBe(200);
    expect(v.lugar).toBe(1);
  });
});

describe("anexos", () => {
  it("limpia anexos: tipos, nombres de archivo, un solo video y máximo 4", async () => {
    const { limpiarAnexos, archivosDeJuego, anexosVisibles } = await import("../juegos");
    const l = limpiarAnexos([
      { tipo: "imagen", valor: "abc123def456.webp" },
      { tipo: "imagen", valor: "../secreto.webp" },
      { tipo: "video", valor: "abc123def457.mp4" },
      { tipo: "video", valor: "abc123def458.webm" },
      { tipo: "ecuacion", valor: "x^2" },
      { tipo: "otro", valor: "x" },
      { tipo: "texto", valor: "" },
      { tipo: "texto", valor: "de más" },
    ]);
    expect(l.map((a) => a.tipo)).toEqual(["imagen", "video", "ecuacion", "texto"]);
    expect(anexosVisibles(l)).toHaveLength(3);
    expect(archivosDeJuego([{ ...p1, anexos: l }])).toEqual(["abc123def456.webp", "abc123def457.mp4"]);
  });
  it("las preguntas guardan sus anexos y el teléfono los recibe", () => {
    const [q] = limpiarPreguntas([{ id: "abcd1", pregunta: "¿?", opciones: ["a", "b"], correcta: 0, segundos: 20, anexos: [{ tipo: "ecuacion", valor: "E=mc^2" }] }]);
    expect(q.anexos).toEqual([{ tipo: "ecuacion", valor: "E=mc^2" }]);
    const juego: Juego = { id: "123456", profesorId: "p", titulo: "T", creado: "", actualizado: "", preguntas: [q], reparto: "campana", racha: true, enVivo: { fase: "pregunta", indice: 0, abiertaEn: new Date(0).toISOString(), iniciado: "" } };
    expect(vistaJugador(juego, jugadores, [], "j-ana-0000", 1000).pregunta?.anexos).toEqual([{ tipo: "ecuacion", valor: "E=mc^2" }]);
  });
});
