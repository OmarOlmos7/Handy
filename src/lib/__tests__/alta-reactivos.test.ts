import { describe, expect, it } from "vitest";
import {
  esEtiquetaEntrega,
  esEtiquetaQuiz,
  leerEntregaPermite,
  leerInstruccionesActividad,
  leerTiposQuiz,
  parrafosInstrucciones,
  renglonesInstrucciones,
  permiteEntrega,
  pistaTiposQuiz,
  reactivosConArchivo,
} from "../alta-reactivos";
import { extensionGrabacion } from "../contenido";
import { esCerrado, puntosReactivoCerrado } from "../calificar";
import { creditosPlataforma, loCalificaProfesor } from "../plataforma";
import type { Actividad, Reactivo } from "../tipos";

describe("etiquetas del alta", () => {
  it("reconoce Quiz y Examen en varios idiomas", () => {
    for (const e of ["Quiz", "Examen", "Examen parcial", "Exam", "Prova", "試験", "考试"]) expect(esEtiquetaQuiz(e)).toBe(true);
    expect(esEtiquetaQuiz("Tarea")).toBe(false);
  });
  it("reconoce Tarea, Actividad y Ensayo, pero no Quiz ni Examen", () => {
    for (const e of ["Tarea", "Actividad", "Ensayo", "Homework", "Essay", "Atividade", "作文"]) expect(esEtiquetaEntrega(e)).toBe(true);
    for (const e of ["Quiz", "Examen", "Proyecto", "Contenido"]) expect(esEtiquetaEntrega(e)).toBe(false);
  });
});

describe("tipos de reactivo de Quiz y Examen", () => {
  it("lee solo los tipos válidos, en el orden de los chips", () => {
    expect(leerTiposQuiz(JSON.stringify(["carga_archivo", "opcion", "inventado"]))).toEqual(["opcion", "carga_archivo"]);
    expect(leerTiposQuiz("texto,numerica")).toEqual(["numerica", "texto"]);
    expect(leerTiposQuiz("")).toEqual([]);
    expect(leerTiposQuiz(undefined)).toEqual([]);
  });
  it("arma la pista para la IA según el formato", () => {
    expect(pistaTiposQuiz([])).toBe("");
    expect(pistaTiposQuiz(["multirespuesta"], "plataforma")).toContain("seleccion_multiple");
    expect(pistaTiposQuiz(["carga_archivo"], "manuscrita")).toContain("carga_archivo");
  });
});

describe("instrucciones para la actividad", () => {
  it("limpia espacios y renglones vacíos repetidos", () => {
    expect(leerInstruccionesActividad("  Trabaja   en equipo.\r\n\r\n\r\nUsa pluma.  ")).toBe("Trabaja en equipo.\n\nUsa pluma.");
    expect(leerInstruccionesActividad("   ")).toBeUndefined();
    expect(parrafosInstrucciones("Uno\n\nDos")).toEqual(["Uno", "Dos"]);
  });
});

describe("lo que permite la entrega", () => {
  it("solo cuenta en Tarea, Actividad y Ensayo y nunca deja la entrega sin forma de enviarse", () => {
    expect(leerEntregaPermite("Tarea", "1", "1")).toBeUndefined();
    expect(leerEntregaPermite("Tarea", "0", "1")).toEqual({ archivo: false, foto: true });
    expect(leerEntregaPermite("Ensayo", "1", "0")).toEqual({ archivo: true, foto: false });
    expect(leerEntregaPermite("Tarea", "0", "0")).toBeUndefined();
    expect(leerEntregaPermite("Examen", "0", "1")).toBeUndefined();
    expect(permiteEntrega({})).toEqual({ archivo: true, foto: true });
  });
});

describe("reactivo de carga de archivo", () => {
  const r: Reactivo = { numero: 1, tipo: "carga_archivo", enunciado: "Sube tu reporte", respuesta: "Incluye gráfica", puntos: 10, tema: "t", habilidad: "h", pagina: 1 };
  it("no es cerrado: lo califica la IA o el profesor", () => {
    expect(esCerrado(r)).toBe(false);
    expect(puntosReactivoCerrado(r, "")).toBeNull();
  });
  it("si lo califica el profesor, no cuesta créditos", () => {
    const act = { reactivos: [r], archivosCalifica: "profesor" } as Actividad;
    expect(loCalificaProfesor(act, r)).toBe(true);
    expect(creditosPlataforma(act, [{ numero: 1, archivos: ["a.pdf"], paginas: 2 }])).toBe(0);
    const conIA = { reactivos: [r] } as Actividad;
    expect(creditosPlataforma(conIA, [{ numero: 1, archivos: ["a.pdf"], paginas: 2 }])).toBeGreaterThan(0);
  });
});

describe("reactivo de grabación de voz", () => {
  const voz: Reactivo = { numero: 2, tipo: "carga_archivo", grabacion: true, enunciado: "Lee el poema en voz alta", respuesta: "", puntos: 10, tema: "t", habilidad: "h", pagina: 1 };
  it("se elige como tipo de Quiz y la IA recibe la pista", () => {
    expect(leerTiposQuiz(JSON.stringify(["grabacion_voz", "opcion"]))).toEqual(["opcion", "grabacion_voz"]);
    expect(pistaTiposQuiz(["grabacion_voz"], "plataforma")).toContain("grabacion_voz");
  });
  it("siempre lo califica el profesor y no cuesta créditos (el audio no va a la IA)", () => {
    const act = { reactivos: [voz] } as Actividad;
    expect(loCalificaProfesor(act, voz)).toBe(true);
    expect(creditosPlataforma(act, [{ numero: 2, archivos: ["grabacion-r2.weba"] }])).toBe(0);
  });
  it("se entrega como el archivo del reactivo", () => {
    expect(reactivosConArchivo({ reactivos: [voz] }).map((r) => r.numero)).toEqual([2]);
  });
  it("guarda la grabación con la extensión de su formato", () => {
    expect(extensionGrabacion("audio/webm;codecs=opus")).toBe("weba");
    expect(extensionGrabacion("audio/mp4")).toBe("m4a");
    expect(extensionGrabacion("audio/ogg;codecs=opus")).toBe("ogg");
  });
});

describe("renglonesInstrucciones", () => {
  it("respeta cada salto de línea y deja un solo renglón en blanco entre bloques", () => {
    expect(renglonesInstrucciones("Uno\nDos\n\n\nTres\n")).toEqual(["Uno", "Dos", "", "Tres"]);
    expect(renglonesInstrucciones("\n  \nSolo")).toEqual(["Solo"]);
    expect(renglonesInstrucciones(undefined)).toEqual([]);
  });
});
