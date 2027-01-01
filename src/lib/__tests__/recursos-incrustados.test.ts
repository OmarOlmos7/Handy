import { describe, expect, it } from "vitest";
import { figurasParaAlumno, recursosParaAlumno } from "../plataforma";

describe("recursos y figuras de reactivos cargados a plataforma", () => {
  const act = {
    recursosReactivos: [
      { id: "r1", tipo: "lectura" as const, titulo: "Lectura", imagen: "actividades/x/recursos/r1.jpg", imagenesExtra: ["actividades/x/recursos/r1-2.jpg"] },
      { id: "r2", tipo: "audio" as const, titulo: "Audio", archivo: "actividades/x/recursos/a.mp3" },
    ],
  };

  it("por omisión usa la dirección de /api/archivos", () => {
    const [lectura, audio] = recursosParaAlumno(act);
    expect(lectura.imagen).toBe("/api/archivos/actividades/x/recursos/r1.jpg");
    expect(lectura.imagenesExtra).toEqual(["/api/archivos/actividades/x/recursos/r1-2.jpg"]);
    expect(audio.audio).toBe("/api/archivos/actividades/x/recursos/a.mp3");
  });

  it("la impresión puede incrustar las imágenes (el audio sigue con su dirección)", () => {
    const url = (ruta: string) => `data:${ruta}`;
    const [lectura, audio] = recursosParaAlumno(act, url);
    expect(lectura.imagen).toBe("data:actividades/x/recursos/r1.jpg");
    expect(lectura.imagenesExtra).toEqual(["data:actividades/x/recursos/r1-2.jpg"]);
    expect(audio.audio).toBe("/api/archivos/actividades/x/recursos/a.mp3");
    expect(figurasParaAlumno({ figuras: [{ archivo: "f.jpg", etiqueta: "A" }] }, url)).toEqual([{ url: "data:f.jpg", etiqueta: "A" }]);
  });
});
