import { describe, expect, it } from "vitest";
import { distribucion, etapasDeActividad, familiaSolo, indiceSolo, nivelDeIntentos, nivelMediano, nivelQueExige, progresionSolo, tableroSolo, ultimosIntentos } from "../perfil/solo";
import type { Actividad, IntentoActividad, Reactivo } from "../tipos";

const reactivo = (x: Partial<Reactivo> & Pick<Reactivo, "numero" | "tipo" | "puntos">): Reactivo => ({ enunciado: "", respuesta: "", tema: "", habilidad: "", pagina: 1, ...x });

const actividades: Pick<Actividad, "id" | "temario" | "reactivos" | "criterios">[] = [
  {
    id: "a1",
    temario: { asignaturaId: "s", unidad: "U1", temas: [] },
    reactivos: [reactivo({ numero: 1, tipo: "opcion_multiple", puntos: 2, etapaCrear: "comprender" }), reactivo({ numero: 2, tipo: "desarrollo", puntos: 8, etapaCrear: "aplicar", pasos: [{ nombre: "Resultado", peso: 1, etapaCrear: "resultado" }] })],
  },
  { id: "a2", temario: { asignaturaId: "s", unidad: "U2", temas: [] }, reactivos: [reactivo({ numero: 1, tipo: "opcion_multiple", puntos: 5, etapaCrear: "representar" })] },
];

const intento = (x: Partial<IntentoActividad> & Pick<IntentoActividad, "alumnoId" | "actividadId" | "numero" | "porEtapa" | "nivel">): IntentoActividad => ({
  grupoId: "g",
  origen: x.numero > 1 ? "caso" : "actividad",
  clave: `${x.alumnoId}${x.actividadId}${x.numero}`,
  calificacion: 70,
  fecha: `2026-09-0${x.numero}T10:00:00Z`,
  dia: 1,
  hora: 10,
  ...x,
});

const intentos = [
  intento({ alumnoId: "x", actividadId: "a1", numero: 1, porEtapa: { comprender: 90, aplicar: 40, resultado: 30 }, nivel: "multiestructural_basico" }),
  intento({ alumnoId: "x", actividadId: "a1", numero: 2, porEtapa: { comprender: 90, aplicar: 80, resultado: 75 }, nivel: "relacional_consolidado" }),
  intento({ alumnoId: "x", actividadId: "a2", numero: 1, porEtapa: { representar: 80 }, nivel: "multiestructural_avanzado" }),
  intento({ alumnoId: "y", actividadId: "a1", numero: 1, porEtapa: { comprender: 50, aplicar: 20 }, nivel: "uniestructural" }),
];

describe("taxonomía SOLO", () => {
  it("ordena, agrupa y resume niveles", () => {
    expect(indiceSolo("preestructural")).toBe(0);
    expect(indiceSolo("abstracto_extendido")).toBe(7);
    expect(familiaSolo("relacional_avanzado")).toBe("relacional");
    expect(distribucion(["uniestructural", "uniestructural", "relacional_basico"]).uniestructural).toBe(2);
    expect(nivelMediano(["relacional_basico", "uniestructural", "abstracto_extendido"])).toBe("relacional_basico");
    expect(nivelMediano(["relacional_basico", "uniestructural"])).toBe("uniestructural");
    expect(nivelMediano([])).toBeUndefined();
  });

  it("sabe qué nivel exige una actividad por sus etapas", () => {
    expect(etapasDeActividad(actividades[0])).toEqual(["comprender", "aplicar", "resultado"]);
    expect(nivelQueExige(actividades[0])).toBe("relacional_consolidado");
    expect(nivelQueExige(actividades[1])).toBe("multiestructural_avanzado");
    expect(nivelQueExige({ reactivos: [] })).toBeUndefined();
  });

  it("usa el último intento y el logro promedio por etapa", () => {
    expect(ultimosIntentos(intentos)).toHaveLength(3);
    expect(nivelDeIntentos([{ porEtapa: { comprender: 80, representar: 60 } }])).toBe("multiestructural_basico");
    expect(nivelDeIntentos([])).toBeUndefined();
    expect(progresionSolo(intentos.filter((i) => i.alumnoId === "x")).map((p) => p.nivel)).toEqual(["multiestructural_basico", "multiestructural_avanzado", "relacional_consolidado"]);
  });

  it("caracteriza curso, unidad, actividad y estudiante", () => {
    const t = tableroSolo(intentos, ["x", "y", "z"], "g", actividades, ["U1", "U2"]);
    expect(t.estudiantes.map((e) => e.alumnoId)).toEqual(["x", "y"]);
    expect(t.estudiantes[0].actividades.a1).toBe("relacional_consolidado");
    expect(t.estudiantes[0].unidades).toEqual(["relacional_consolidado", "multiestructural_avanzado"]);
    expect(t.estudiantes[1].curso).toBe("uniestructural");
    expect(t.curso.n).toBe(2);
    expect(t.unidades[0].distribucion.uniestructural).toBe(1);
    expect(t.unidades[1].n).toBe(1);
    const a1 = t.actividades.find((a) => a.actividadId === "a1")!;
    expect(a1.exige).toBe("relacional_consolidado");
    expect(a1.n).toBe(2);
    expect(tableroSolo(intentos, ["x"], "otro", actividades, []).curso.n).toBe(0);
  });
});
