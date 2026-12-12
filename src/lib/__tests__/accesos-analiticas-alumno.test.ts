import { describe, expect, it } from "vitest";
import { franjaDeMinuto, frecuenciaAcceso, lunesDeSemana, registrarAcceso, sumarSegundosAcceso } from "../accesos";
import { hallazgosCurso, recomendacionesAutoestudio, topTemas } from "../analiticas-alumno";
import type { AnaliticasAlumnoCurso } from "../portal-alumno";
import type { AccesoActividad, Autoactividad } from "../tipos";

const clave = { grupoId: "g", matricula: "A1", actividadId: "act" };
// 2026-12-02 es miércoles; las 18:00 UTC son las 12:00 en el centro de México.
const en = (iso: string) => new Date(iso);

describe("registro de accesos", () => {
  it("cuenta una visita al abrir y la misma visita si vuelve antes de 30 min", () => {
    const db: { accesos?: AccesoActividad[] } = {};
    expect(registrarAcceso(db, clave, en("2026-12-02T18:00:00Z"))).toBe(true);
    expect(registrarAcceso(db, clave, en("2026-12-02T18:10:00Z"))).toBe(false);
    expect(registrarAcceso(db, clave, en("2026-12-02T19:00:00Z"))).toBe(true);
    expect(db.accesos).toHaveLength(1);
    expect(db.accesos![0]).toMatchObject({ dia: "2026-12-02", veces: 2 });
  });

  it("los segundos del cronómetro se suman al día y abren la visita si faltaba", () => {
    const db: { accesos?: AccesoActividad[] } = {};
    sumarSegundosAcceso(db, clave, 30, en("2026-12-02T18:00:00Z"));
    sumarSegundosAcceso(db, clave, 30, en("2026-12-02T18:00:30Z"));
    expect(db.accesos![0]).toMatchObject({ veces: 1, segundos: 60 });
  });

  it("usa el día del centro de México", () => {
    const db: { accesos?: AccesoActividad[] } = {};
    registrarAcceso(db, clave, en("2026-12-03T03:00:00Z")); // 21:00 del día 2 en México
    expect(db.accesos![0].dia).toBe("2026-12-02");
  });
});

describe("frecuencia de acceso", () => {
  const r = (dia: string, veces: number, segundos = 600): AccesoActividad => ({ ...clave, dia, veces, segundos, ultima: `${dia}T12:00:00Z` });

  it("semana de lunes a domingo, comparación, racha y día favorito", () => {
    expect(lunesDeSemana("2026-12-06")).toBe("2026-11-30");
    const f = frecuenciaAcceso([r("2026-11-30", 2), r("2026-12-01", 1), r("2026-12-02", 3), r("2026-11-24", 1)], "2026-12-02");
    expect(f.semana.map((d) => d.veces)).toEqual([2, 1, 3, 0, 0, 0, 0]);
    expect(f.estaSemana).toMatchObject({ veces: 6, diasActivos: 3, minutos: 30 });
    expect(f.semanaPasada.veces).toBe(1);
    expect(f.racha).toBe(3);
    expect(f.diasSinEntrar).toBe(0);
    expect(f.diaFavorito).toBe(3); // miércoles
    expect(f.historial).toHaveLength(8);
    expect(f.historial.at(-1)!.lunes).toBe("2026-11-30");
  });

  it("sin visitas", () => {
    const f = frecuenciaAcceso([], "2026-12-02");
    expect(f).toMatchObject({ total: 0, racha: 0, ultimoDia: null, diasSinEntrar: null, diaFavorito: null });
  });
});

describe("insights y recomendaciones", () => {
  const temas = [
    { nombre: "Matriz inversa por Gauss-Jordan", acierto: 100, puntos: 10 },
    { nombre: "Determinantes", acierto: 75, puntos: 10 },
    { nombre: "Sistemas de ecuaciones", acierto: 55, puntos: 10 },
    { nombre: "Matriz inversa y sistemas de ecuaciones", acierto: 5, puntos: 10 },
  ];
  const auto = (tema: string, calificacion: number): Autoactividad =>
    ({ id: tema, alumnoId: "a", grupoId: "g", matricula: "A1", tipo: "practica", titulo: tema, tema, creadaEn: "", estado: "completada", calificacion }) as Autoactividad;

  it("top de temas sin repetir", () => {
    const { mejores, peores } = topTemas(temas, 5);
    expect(mejores.map((x) => x.acierto)).toEqual([100, 75]);
    expect(peores.map((x) => x.acierto)).toEqual([5, 55]);
  });

  it("recomienda según el acierto y repetir si la práctica no alcanzó", () => {
    const rec = recomendacionesAutoestudio(temas, [auto("2.1 Sistemas de ecuaciones", 40)]);
    expect(rec.map((x) => [x.tema, x.tipo, x.motivo])).toEqual([
      ["Matriz inversa y sistemas de ecuaciones", "videos", "conceptos"],
      ["Sistemas de ecuaciones", "practica", "repetir"],
      ["Determinantes", "tarjetas", "repaso"],
    ]);
    expect(rec[1]).toMatchObject({ hechas: 1, mejor: 40 });
  });

  it("ordena los insights: alertas primero", () => {
    const a = {
      evaluadas: [70, 80, 60, 50, 40].map((v, i) => ({ id: String(i), titulo: "", fecha: "", escala: 100, calificacion: v, sobre100: v, grupo100: 70 })),
      promedio: 60,
      mediana: 60,
      promedioGrupo: 70,
      aprobadas: 3,
      entregadas: 5,
      esperadas: 5,
      tasaEntrega: 100,
      porTipo: [],
      temas,
      habilidades: [],
    } as unknown as AnaliticasAlumnoCurso;
    const f = frecuenciaAcceso([], "2026-12-02");
    const h = hallazgosCurso(a, f, [], 2, 10);
    expect(h[0].tono).toBe("alerta");
    expect(h.map((x) => x.clave)).toEqual(expect.arrayContaining(["bajoGrupo", "bajando", "peorTema", "entregaCompleta", "pendientes", "sinAutoestudio"]));
  });
});

describe("franjas del día", () => {
  it("cuenta cada visita en su franja (hora del centro de México) y las suma por día", () => {
    const db: { accesos?: AccesoActividad[] } = {};
    const c = { grupoId: "g", matricula: "A1", actividadId: "x" };
    registrarAcceso(db, c, new Date("2026-12-02T15:00:00Z")); // 9:00 mañana
    registrarAcceso(db, c, new Date("2026-12-02T20:00:00Z")); // 14:00 tarde
    registrarAcceso(db, c, new Date("2026-12-03T03:00:00Z")); // 21:00 noche (día 2)
    registrarAcceso(db, c, new Date("2026-12-03T08:00:00Z")); // 2:00 madrugada (día 3)
    expect(franjaDeMinuto(5 * 60 + 59)).toBe(3);
    expect(franjaDeMinuto(12 * 60)).toBe(1);
    const f = frecuenciaAcceso(db.accesos!, "2026-12-03");
    const dia2 = f.semana.find((d) => d.dia === "2026-12-02")!;
    expect(dia2.veces).toBe(3);
    expect(dia2.franjas).toEqual([1, 1, 1, 0]);
    expect(f.semana.find((d) => d.dia === "2026-12-03")!.franjas).toEqual([0, 0, 0, 1]);
    expect(f.historial.at(-1)!.dias).toHaveLength(7);
  });
});

describe("ordenHallazgos", () => {
  it("muestra primero lo favorable, luego recomendaciones y al final las áreas de mejora", async () => {
    const { ordenHallazgos } = await import("../analiticas-alumno");
    const h = (clave: string, tono: "bien" | "info" | "atencion" | "alerta") => ({ clave, tono, icono: "", valores: {} }) as never;
    const r = ordenHallazgos([h("a", "alerta"), h("b", "info"), h("c", "bien"), h("d", "atencion"), h("e", "bien")]);
    expect(r.map((x: { clave: string }) => x.clave)).toEqual(["c", "e", "b", "d", "a"]);
  });
});
