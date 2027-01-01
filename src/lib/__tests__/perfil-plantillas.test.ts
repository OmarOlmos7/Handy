import { describe, expect, it } from "vitest";
import {
  COLOR_ETAPA,
  ETAPAS_CREAR,
  LARGO_NOMBRE_PLANTILLA,
  clavePropia,
  disciplinaValida,
  guardarPlantillaPropia,
  limpiarEtapas,
  limpiarNombrePlantilla,
  nombrePlantilla,
  plantilla,
  plantillaDe,
  plantillasDe,
} from "../perfil/crear";

const ahora = new Date("2026-12-03T18:00:00Z");
let n = 0;
const id = () => `p${++n}`;

describe("plantillas CREAR propias del profesor", () => {
  it("guarda una plantilla nueva y la reemplaza si el nombre se repite", () => {
    const etapas = plantilla("matematicas");
    etapas.comprender.elementos = "Datos del problema de ingeniería";
    const uno = guardarPlantillaPropia([], "prof1", "Cálculo ingeniería", etapas, id, ahora);
    expect(uno.lista).toHaveLength(1);
    expect(uno.plantilla).toMatchObject({ profesorId: "prof1", nombre: "Cálculo ingeniería" });
    const otra = plantilla("matematicas");
    const dos = guardarPlantillaPropia(uno.lista, "prof1", "cálculo INGENIERÍA", otra, id, ahora);
    expect(dos.lista).toHaveLength(1);
    expect(dos.plantilla.id).toBe(uno.plantilla.id);
    // Otro profesor con el mismo nombre tiene la suya.
    const tres = guardarPlantillaPropia(dos.lista, "prof2", "Cálculo ingeniería", otra, id, ahora);
    expect(tres.lista).toHaveLength(2);
    expect(plantillasDe(tres.lista, "prof1")).toHaveLength(1);
  });

  it("valida, carga y nombra plantillas propias y de la app", () => {
    const etapas = plantilla("fisica");
    etapas.aplicar.procesos = "Resuelve con diagramas de cuerpo libre";
    const { plantilla: p } = guardarPlantillaPropia([], "prof1", "Física de taller", etapas, id, ahora);
    const clave = clavePropia(p);
    expect(disciplinaValida(clave, [p])).toBe(true);
    expect(disciplinaValida("fisica", [])).toBe(true);
    expect(disciplinaValida(clave, [])).toBe(false);
    expect(disciplinaValida("propia:otra", [p])).toBe(false);
    expect(plantillaDe(clave, [p]).aplicar.procesos).toBe("Resuelve con diagramas de cuerpo libre");
    expect(plantillaDe("quimica", [p])).toEqual(plantilla("quimica"));
    expect(nombrePlantilla(clave, [p], { fisica: "Física", general: "General" })).toBe("Física de taller");
    expect(nombrePlantilla("fisica", [p], { fisica: "Física", general: "General" })).toBe("Física");
    // Un campo vacío toma el texto de la plantilla propia, no el de la general.
    const limpias = limpiarEtapas({ aplicar: { procesos: "" } }, clave, [p]);
    expect(limpias.aplicar.procesos).toBe("Resuelve con diagramas de cuerpo libre");
  });

  it("limpia el nombre", () => {
    expect(limpiarNombrePlantilla("  Mi   plantilla \n")).toBe("Mi plantilla");
    expect(limpiarNombrePlantilla(42)).toBe("");
    expect(limpiarNombrePlantilla("x".repeat(200))).toHaveLength(LARGO_NOMBRE_PLANTILLA);
  });

  it("tiene color para cada etapa", () => {
    for (const e of ETAPAS_CREAR) expect(COLOR_ETAPA[e].fondo).toMatch(/^#[0-9a-f]{6}$/);
  });
});
