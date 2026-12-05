import { describe, expect, it } from "vitest";
import {
  ajustarNumeroEquipos,
  entregasDeEtapa,
  nombreEtapaPorOmision,
  renombrarPorOmision,
  ajustarNumeroEtapas,
  evaluadoresEtapa,
  indiceNivel,
  limpiarEvaluadoresEtapa,
  limpiarCompetencias,
  limpiarCriterio,
  limpiarEntregables,
  limpiarEvaluacion,
  limpiarNiveles,
  nivelesDe,
  pasosAltaProyecto,
  puntajeDePuntos,
  puntosElemento,
  puedeEvaluarEtapa,
  rangosParejos,
  resultadoEtapa,
  revisarNiveles,
  revisarRubricaEtapa,
  tipoEtapaPorOrden,
} from "../proyectos";
import type { EtapaProyecto, Proyecto } from "../tipos";

const etapa = (extra: Partial<EtapaProyecto> = {}): EtapaProyecto => ({
  id: "e1",
  nombre: "Diagnóstico",
  tipo: "reporte",
  instrucciones: "",
  fecha: "2026-12-01",
  peso: 100,
  porEquipo: false,
  conEvidencia: true,
  criterios: [
    { id: "c1", nombre: "Problema", descripcion: "", porcentaje: 25, niveles: ["", "", "", ""] },
    { id: "c2", nombre: "Fuentes", descripcion: "", porcentaje: 75, niveles: ["", "", "", ""] },
  ],
  ...extra,
});

describe("niveles de desempeño con rango", () => {
  it("sin niveles propios usa los cuatro base con los nombres dados", () => {
    const n = nivelesDe({}, ["Excelente", "Bueno", "Suficiente", "Insuficiente"]);
    expect(n.map((x) => `${x.nombre} ${x.min}-${x.max}`)).toEqual(["Excelente 90-100", "Bueno 80-89", "Suficiente 70-79", "Insuficiente 0-69"]);
    expect(revisarNiveles(n)).toBeUndefined();
  });

  it("ubica un puntaje en su nivel, también entre rangos", () => {
    const n = nivelesDe({});
    expect(indiceNivel(n, 100)).toBe(0);
    expect(indiceNivel(n, 89.5)).toBe(1);
    expect(indiceNivel(n, 70)).toBe(2);
    expect(indiceNivel(n, 12)).toBe(3);
  });

  it("reparte rangos parejos para 2 a 6 niveles sin encimarse", () => {
    for (let k = 2; k <= 6; k++) {
      const n = rangosParejos(k).map((r, i) => ({ nombre: `N${i}`, ...r }));
      expect(n).toHaveLength(k);
      expect(revisarNiveles(n)).toBeUndefined();
    }
    expect(rangosParejos(3)).toEqual([
      { min: 85, max: 100 },
      { min: 70, max: 84 },
      { min: 0, max: 69 },
    ]);
  });

  it("detecta rangos encimados o que no cubren de 0 a 100", () => {
    expect(revisarNiveles([{ nombre: "A", min: 50, max: 100 }, { nombre: "B", min: 0, max: 60 }])).toBe("nivelesRango");
    expect(revisarNiveles([{ nombre: "A", min: 50, max: 90 }, { nombre: "B", min: 0, max: 49 }])).toBe("nivelesRango");
  });

  it("limpia los niveles del formulario (mínimo 2, rango 0-100)", () => {
    expect(limpiarNiveles([{ nombre: "Solo", min: 0, max: 100 }])).toBeUndefined();
    expect(limpiarNiveles([{ nombre: " Alto ", min: 120, max: 60 }, { nombre: "", min: -5, max: 59 }])).toEqual([
      { nombre: "Alto", min: 60, max: 100 },
      { nombre: "#2", min: 0, max: 59 },
    ]);
  });
});

describe("puntos de la rúbrica", () => {
  it("convierte el puntaje a puntos del elemento y de vuelta, dentro del rango del nivel", () => {
    expect(puntosElemento(80, 25)).toBe(20);
    expect(puntajeDePuntos(21, 25, { min: 80, max: 89 })).toBe(84);
    // Fuera del rango del nivel, se queda en su límite.
    expect(puntajeDePuntos(25, 25, { min: 80, max: 89 })).toBe(89);
    expect(puntajeDePuntos(5, 25, { min: 80, max: 89 })).toBe(80);
  });

  it("guarda puntajes con un decimal y el resultado nombra el nivel de la etapa", () => {
    const e = etapa({ niveles: [{ nombre: "Logrado", min: 70, max: 100 }, { nombre: "En proceso", min: 0, max: 69 }], criterios: [
      { id: "c1", nombre: "Problema", descripcion: "", porcentaje: 100, niveles: ["", ""] },
    ] });
    const limpia = limpiarEvaluacion(e, { criterios: [{ criterioId: "c1", puntaje: 84.44 }], terminada: true });
    expect(limpia.criterios[0].puntaje).toBe(84.4);
    const p: Proyecto = { id: "p", grupoId: "g", profesorId: "prof", titulo: "R", descripcion: "", creadoEn: "", etapas: [e], evaluadores: [], equipos: [] };
    const r = resultadoEtapa(p, e, [{ proyectoId: "p", etapaId: "e1", sujeto: "A1", evaluadorId: "prof", ...limpia, actualizadaEn: "" }], "A1");
    expect(r.porCriterio[0].nivelIndice).toBe(0);
  });

  it("ajusta las descripciones de cada criterio al número de niveles", () => {
    expect(limpiarCriterio({ nombre: "X", niveles: ["a", "b", "c", "d", "e"] }, 0, 3).niveles).toEqual(["a", "b", "c"]);
    expect(limpiarCriterio({ nombre: "X", niveles: ["a"] }, 0, 3).niveles).toEqual(["a", "", ""]);
  });
});

describe("ruta de alta del proyecto", () => {
  const base: Proyecto = { id: "p", grupoId: "g", profesorId: "prof", titulo: "Agua limpia", objetivo: "Purificar agua", descripcion: "", creadoEn: "", etapas: [etapa()], evaluadores: [], equipos: [] };

  it("marca A con título, objetivo, fechas y pesos; B con rúbricas completas; C con todo cerrado", () => {
    expect(pasosAltaProyecto(base)).toEqual({ informacion: true, rubrica: true, equipos: true, evaluacion: false });
    expect(pasosAltaProyecto({ ...base, objetivo: "" }).informacion).toBe(false);
    expect(pasosAltaProyecto({ ...base, etapas: [etapa({ fecha: undefined })] }).informacion).toBe(false);
    expect(pasosAltaProyecto({ ...base, etapas: [etapa({ criterios: [] })] }).rubrica).toBe(false);
    expect(pasosAltaProyecto({ ...base, etapas: [etapa({ cerradaEn: "2026-12-02" })] }).evaluacion).toBe(true);
  });

  it("revisa la rúbrica de una etapa", () => {
    expect(revisarRubricaEtapa(etapa())).toBeUndefined();
    expect(revisarRubricaEtapa(etapa({ criterios: [] }))).toBe("sinCriterios");
    expect(revisarRubricaEtapa(etapa({ niveles: [{ nombre: "A", min: 0, max: 90 }, { nombre: "B", min: 0, max: 50 }] }))).toBe("nivelesRango");
  });

  it("limpia entregables y competencias", () => {
    const d = limpiarEntregables([{ id: "d1", nombre: " Reporte ", descripcion: "" }, { nombre: "" }, { id: "d1", nombre: "Bitácora" }]);
    expect(d.map((x) => x.nombre)).toEqual(["Reporte", "Bitácora"]);
    expect(new Set(d.map((x) => x.id)).size).toBe(2);
    expect(limpiarCompetencias("- Trabajo en equipo\n\n2) Comunicación\nTrabajo en equipo")).toEqual(["Trabajo en equipo", "Comunicación"]);
  });
});

describe("alta del proyecto por etapas y equipos", () => {
  const base: Proyecto = { id: "p", grupoId: "g", profesorId: "prof", titulo: "Agua", objetivo: "x", descripcion: "", creadoEn: "", etapas: [etapa()], evaluadores: ["otro", "tercero"], equipos: [] };

  it("C. Equipos: hecho sin etapas por equipo, o con equipos con nombre e integrantes", () => {
    expect(pasosAltaProyecto({ ...base, etapas: [etapa({ porEquipo: true })] }).equipos).toBe(false);
    expect(pasosAltaProyecto({ ...base, equipos: [{ id: "q1", nombre: "Equipo 1", matriculas: [] }] }).equipos).toBe(false);
    expect(pasosAltaProyecto({ ...base, equipos: [{ id: "q1", nombre: "Equipo 1", matriculas: ["A1"] }] }).equipos).toBe(true);
  });

  it("ajusta el número de etapas conservando las primeras y repartiendo pesos", () => {
    const nueva = (i: number) => etapa({ id: `n${i}`, nombre: `Etapa ${i + 1}`, tipo: tipoEtapaPorOrden(i) });
    const tres = ajustarNumeroEtapas([etapa()], 3, nueva);
    expect(tres.map((e) => e.id)).toEqual(["e1", "n1", "n2"]);
    expect(tres.map((e) => e.peso)).toEqual([34, 33, 33]);
    expect(tres[2].tipo).toBe("entrevista");
    expect(ajustarNumeroEtapas(tres, 1, nueva).map((e) => [e.id, e.peso])).toEqual([["e1", 100]]);
    expect(ajustarNumeroEtapas([], 99, nueva)).toHaveLength(10);
    expect(tipoEtapaPorOrden(4)).toBe("reporte");
  });

  it("ajusta el número de equipos con tarjetas vacías", () => {
    let k = 0;
    const eq = ajustarNumeroEquipos([{ id: "q1", nombre: "Los Pumas", matriculas: ["A1"] }], 3, (i) => `Equipo ${i + 1}`, () => `id${k++}`);
    expect(eq.map((q) => q.nombre)).toEqual(["Los Pumas", "Equipo 2", "Equipo 3"]);
    expect(ajustarNumeroEquipos(eq, 2, String)).toHaveLength(2);
  });

  it("asigna evaluadores por etapa (sin lista, todos)", () => {
    expect(evaluadoresEtapa(base, {})).toEqual(["prof", "otro", "tercero"]);
    expect(evaluadoresEtapa(base, { evaluadores: ["tercero", "prof"] })).toEqual(["prof", "tercero"]);
    expect(evaluadoresEtapa(base, { evaluadores: ["fuera"] })).toEqual(["prof", "otro", "tercero"]);
    expect(puedeEvaluarEtapa(base, { evaluadores: ["otro"] }, "tercero")).toBe(false);
    expect(limpiarEvaluadoresEtapa(base, ["otro", "fuera"])).toEqual(["otro"]);
    expect(limpiarEvaluadoresEtapa(base, [])).toBeUndefined();
  });

  it("solo promedia a los evaluadores asignados a la etapa", () => {
    const e = etapa({ evaluadores: ["prof", "otro"] });
    const p = { ...base, etapas: [e] };
    const ev = (evaluadorId: string, puntaje: number) => ({
      proyectoId: "p",
      etapaId: "e1",
      sujeto: "A1",
      evaluadorId,
      criterios: [
        { criterioId: "c1", puntaje, comentario: "" },
        { criterioId: "c2", puntaje, comentario: "" },
      ],
      comentario: "",
      mejoras: [],
      terminada: true,
      actualizadaEn: "",
    });
    const r = resultadoEtapa(p, e, [ev("prof", 80), ev("otro", 100), ev("tercero", 0)], "A1");
    expect(r.calificacion).toBe(90);
    expect(r.esperadas).toBe(2);
  });
});

describe("nombres por omisión y entregas de la etapa", () => {
  const nombres = { inicial: "Etapa inicial", n: "Etapa {n}", final: "Entrega final" };

  it("nombra Etapa inicial, Etapa 1, Etapa 2… Entrega final", () => {
    expect([0, 1, 2, 3].map((i) => nombreEtapaPorOmision(i, 4, nombres))).toEqual(["Etapa inicial", "Etapa 1", "Etapa 2", "Entrega final"]);
    expect(nombreEtapaPorOmision(0, 1, nombres)).toBe("Entrega final");
  });

  it("al cambiar el número de etapas renombra solo las automáticas", () => {
    const xs = [etapa({ id: "a", nombre: "Etapa inicial" }), etapa({ id: "b", nombre: "Prototipo" }), etapa({ id: "c", nombre: "Entrega final" }), etapa({ id: "d", nombre: "Avance de reporte" })];
    expect(renombrarPorOmision(xs, nombres, ["Avance de reporte"]).map((e) => e.nombre)).toEqual(["Etapa inicial", "Prototipo", "Etapa 2", "Entrega final"]);
  });

  it("calcula el % de equipos que entregaron", () => {
    const alumnos = ["A1", "A2", "A3"].map((matricula) => ({ matricula, nombre: matricula }) as never);
    const p = { id: "p", equipos: [{ id: "q1", nombre: "Uno", matriculas: ["A1", "A2"] }, { id: "q2", nombre: "Dos", matriculas: ["A3"] }] };
    const r = entregasDeEtapa(p, { id: "e1", porEquipo: true }, alumnos, [{ proyectoId: "p", etapaId: "e1", sujeto: "equipo:q1" }]);
    expect(r).toEqual({ entregadas: 1, total: 2, porEquipo: true, porcentaje: 50 });
    expect(entregasDeEtapa(p, { id: "e1", porEquipo: false }, alumnos, []).porcentaje).toBe(0);
  });
});
