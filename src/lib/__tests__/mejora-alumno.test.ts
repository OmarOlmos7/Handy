import { describe, expect, it } from "vitest";
import { accionesPorNivel, nivelMejora, recomendacionesMejora } from "../mejora-alumno";
import type { Actividad, Autoactividad, Entrega, Grupo, IntentoActividad } from "../tipos";

const ahora = new Date("2026-11-20T12:00:00Z");

function actividad(id: string, extra: Partial<Actividad> = {}): Actividad {
  return {
    id,
    grupoId: "g",
    titulo: `Actividad ${id}`,
    fechaAplicacion: "2026-11-10",
    escala: 100,
    reactivos: [
      { numero: 1, tipo: "desarrollo", enunciado: "", respuesta: "", puntos: 5, tema: "Vectores", habilidad: "", pagina: 1 },
      { numero: 2, tipo: "desarrollo", enunciado: "", respuesta: "", puntos: 5, tema: "Fuerzas", habilidad: "", pagina: 1 },
    ],
    ...extra,
  } as Actividad;
}

function entrega(actividadId: string, p1: number, p2: number, extra: Partial<Entrega> = {}): Entrega {
  return {
    actividadId,
    matricula: "A0",
    estado: "aprobada",
    paginasRecibidas: 1,
    resultados: [
      { numero: 1, puntosObtenidos: p1, respuestaLeida: "", confianza: "alta", comentario: "" },
      { numero: 2, puntosObtenidos: p2, respuestaLeida: "", confianza: "alta", comentario: "" },
    ],
    positivos: [],
    mejoras: [],
    evaluadaEn: "2026-11-12T00:00:00Z",
    ...extra,
  } as Entrega;
}

const grupo: Grupo = { id: "g", materia: "Física", nombre: "3B", ciclo: "", alumnos: [{ matricula: "A0", nombre: "Ana", correo: "" }] } as Grupo;
const cursos = [{ grupo, alumno: grupo.alumnos[0] }];

describe("nivel de mejora", () => {
  it("toma la calificación y baja al nivel SOLO si el conocimiento aún es aislado", () => {
    expect(nivelMejora(40)).toBe("apoyo");
    expect(nivelMejora(60)).toBe("construccion");
    expect(nivelMejora(80)).toBe("consolidacion");
    expect(nivelMejora(95)).toBe("dominio");
    expect(nivelMejora(95, "uniestructural")).toBe("construccion");
    expect(nivelMejora(40, "relacional_avanzado")).toBe("apoyo");
  });

  it("ordena las acciones según el nivel", () => {
    const r = { href: "/entregar/x?intento=nuevo", quedan: 2 };
    expect(accionesPorNivel("apoyo", r, "Vectores").map((a) => a.tipo)).toEqual(["repasar", "practicar", "reintentar"]);
    expect(accionesPorNivel("construccion", r, "Vectores").map((a) => a.tipo)).toEqual(["reintentar", "practicar", "repasar"]);
    expect(accionesPorNivel("consolidacion", undefined, "Vectores").map((a) => a.tipo)).toEqual(["practicar"]);
    expect(accionesPorNivel("dominio", r, "Vectores")).toEqual([]);
  });
});

describe("recomendaciones de mejora", () => {
  it("recomienda reintentar solo con intentos y recepción abierta, y el tema más flojo", () => {
    const acts = [
      actividad("p", { formato: "plataforma", intentos: 3, envioHasta: "2026-11-30T00:00:00Z" } as Partial<Actividad>),
      actividad("cerrada", { formato: "plataforma", intentos: 3, envioHasta: "2026-11-15T00:00:00Z" } as Partial<Actividad>),
      actividad("bien"),
    ];
    const ents = [entrega("p", 5, 1), entrega("cerrada", 5, 1), entrega("bien", 5, 5)];
    const r = recomendacionesMejora({ actividades: acts, entregas: ents }, "al1", cursos, ahora);
    expect(r.map((x) => x.actividadId)).toEqual(["p", "cerrada"]);
    expect(r[0].tema).toBe("Fuerzas");
    expect(r[0].nivel).toBe("construccion");
    expect(r[0].acciones[0]).toMatchObject({ tipo: "reintentar", href: "/entregar/p?intento=nuevo", quedan: 2 });
    expect(r[1].acciones.some((a) => a.tipo === "reintentar")).toBe(false);
  });

  it("no muestra calificaciones que el alumno aún no puede ver", () => {
    const acts = [actividad("a", { resultadosDesde: "2026-12-01T00:00:00Z" }), actividad("b")];
    const ents = [entrega("a", 0, 0), entrega("b", 0, 0, { estado: "evaluada" })];
    expect(recomendacionesMejora({ actividades: acts, entregas: ents }, "al1", cursos, ahora)).toEqual([]);
  });

  it("pone primero lo que requiere apoyo, usa el nivel SOLO y marca lo ya practicado", () => {
    const acts = [actividad("media"), actividad("baja"), actividad("alta")];
    const ents = [entrega("media", 4, 2), entrega("baja", 1, 1), entrega("alta", 5, 5)];
    const intentosPerfil = [{ alumnoId: "al1", grupoId: "g", actividadId: "alta", numero: 1, nivel: "uniestructural" }] as IntentoActividad[];
    const autoactividades = [{ alumnoId: "al1", grupoId: "g", tema: "fuerzas", creadaEn: "2026-11-15T00:00:00Z" }] as Autoactividad[];
    const r = recomendacionesMejora({ actividades: acts, entregas: ents, intentosPerfil, autoactividades }, "al1", cursos, ahora);
    expect(r.map((x) => [x.actividadId, x.nivel])).toEqual([
      ["baja", "apoyo"],
      ["media", "construccion"],
      ["alta", "construccion"],
    ]);
    expect(r[1].acciones.find((a) => a.tipo === "practicar")).toMatchObject({ tema: "Fuerzas", hecha: true });
  });
});
