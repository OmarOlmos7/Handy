import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { imagenesDe, manualAlumno, manualProfesor, tramosNegritas } from "../ayuda";

describe("manual de ayuda", () => {
  it("cada sección tiene un id único (sirven de anclas del índice)", () => {
    for (const manual of [manualProfesor, manualAlumno]) {
      const ids = manual.flatMap((p) => [p.id, ...p.secciones.map((s) => s.id)]);
      expect(new Set(ids).size).toBe(ids.length);
    }
  });

  it("todas las imágenes existen en public/ayuda", () => {
    for (const archivo of imagenesDe(manualProfesor)) {
      expect(fs.existsSync(path.join(process.cwd(), "public", "ayuda", archivo)), archivo).toBe(true);
    }
  });

  it("el profesor ve la creación en el orden asignatura, curso, planeación y actividades", () => {
    const crear = manualProfesor.find((p) => p.id === "crear")!;
    expect(crear.secciones.map((s) => s.id)).toEqual(["asignatura", "nuevo-curso", "planeacion", "actividades"]);
  });

  it("la guía del alumno va al final del manual del profesor", () => {
    expect(manualProfesor.slice(-manualAlumno.length)).toEqual(manualAlumno);
  });

  it("marca las negritas", () => {
    expect(tramosNegritas("Presiona **Iniciar** ya")).toEqual([
      { texto: "Presiona ", negrita: false },
      { texto: "Iniciar", negrita: true },
      { texto: " ya", negrita: false },
    ]);
  });
});
