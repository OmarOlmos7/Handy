import { describe, expect, it } from "vitest";
import {
  ErrorEvento,
  asesoriasNuevas,
  claveParticipante,
  cursosInvitables,
  eventosDelDia,
  invitacionesNuevas,
  itemsDeEventos,
  limpiarEvento,
  marcarInvitacionesVistas,
  participanteDeClave,
  revisarInvitados,
  unirInvitados,
  type PersonaCalendario,
} from "../eventos-calendario";
import type { EventoCalendario } from "../tipos";

const grupo = { id: "g1", materia: "Física", nombre: "3B", profesorId: "p1", alumnos: [ { matricula: "A1", nombre: "Ana", correo: "" }, { matricula: "A2", nombre: "Beto", correo: "" } ] };
const ana: PersonaCalendario = { tipo: "alumno", id: "cA", cursos: [{ grupoId: "g1", matricula: "A1" }] };
const beto: PersonaCalendario = { tipo: "alumno", id: "cB", cursos: [{ grupoId: "g1", matricula: "A2" }] };
const profe: PersonaCalendario = { tipo: "profesor", id: "p1" };

function evento(x: Partial<EventoCalendario> = {}): EventoCalendario {
  return {
    id: "e1",
    creador: { tipo: "alumno", id: "cA" },
    titulo: "Estudio",
    tipo: "reunion",
    fecha: "2026-12-02",
    inicio: 960,
    fin: 1020,
    grupoId: "g1",
    invitados: [
      { tipo: "alumno", grupoId: "g1", matricula: "A2", visto: false },
      { tipo: "profesor", id: "p1", visto: false },
    ],
    creadoEn: "",
    actualizadoEn: "",
    ...x,
  };
}

describe("eventos del calendario", () => {
  it("valida título, fecha hábil de hoy en adelante y horas", () => {
    const hoy = "2026-11-30";
    expect(limpiarEvento({ titulo: "  Repaso  ", fecha: "2026-12-01", inicio: 960, fin: 1020, tipo: "reunion" }, hoy)).toMatchObject({ titulo: "Repaso", tipo: "reunion" });
    const err = (d: Record<string, unknown>) => {
      try {
        limpiarEvento(d, hoy);
      } catch (e) {
        return (e as ErrorEvento).clave;
      }
    };
    expect(err({ titulo: "", fecha: "2026-12-01", inicio: 960, fin: 1020 })).toBe("titulo");
    expect(err({ titulo: "x", fecha: "2026-11-27", inicio: 960, fin: 1020 })).toBe("fecha");
    expect(err({ titulo: "x", fecha: "2026-12-05", inicio: 960, fin: 1020 })).toBe("finDeSemana");
    expect(err({ titulo: "x", fecha: "2026-12-01", inicio: 1020, fin: 960 })).toBe("horas");
    expect(err({ titulo: "x", fecha: "2026-12-01", inicio: 965, fin: 1020 })).toBe("horas");
  });

  it("el alumno invita a su profesor y compañeros, no a otro profesor ni a sí mismo", () => {
    const ok = revisarInvitados(ana, grupo, [
      { tipo: "profesor", id: "p1" },
      { tipo: "alumno", grupoId: "g1", matricula: "A2" },
      { tipo: "alumno", grupoId: "g1", matricula: "A1" },
      { tipo: "alumno", grupoId: "g1", matricula: "A2" },
    ]);
    expect(ok.map(claveParticipante)).toEqual(["profesor:p1", "alumno:g1:A2"]);
    expect(() => revisarInvitados(ana, grupo, [{ tipo: "profesor", id: "otro" }])).toThrow(ErrorEvento);
    expect(() => revisarInvitados(ana, grupo, [{ tipo: "alumno", grupoId: "g1", matricula: "ZZ" }])).toThrow(ErrorEvento);
    // El profesor puede invitar a otros profesores (se revisan por correo aparte).
    expect(revisarInvitados(profe, grupo, [{ tipo: "profesor", id: "p2" }]).length).toBe(1);
  });

  it("cada quien ve sus eventos y el aviso cuenta solo invitaciones sin ver", () => {
    const lista = [evento(), evento({ id: "e2", fecha: "2026-11-01" })];
    const hoy = "2026-11-30";
    expect(eventosDelDia(lista, ana, "2026-12-02").map((e) => e.id)).toEqual(["e1"]);
    expect(eventosDelDia(lista, beto, "2026-12-02").length).toBe(1);
    expect(invitacionesNuevas(lista, beto, hoy)).toBe(1);
    expect(invitacionesNuevas(lista, profe, hoy)).toBe(1);
    expect(invitacionesNuevas(lista, ana, hoy)).toBe(0); // la creadora no recibe aviso
    expect(itemsDeEventos(lista, beto, "2026-12-02", { href: () => "#", curso: () => "Física · 3B" })[0]).toMatchObject({ invitado: true, nuevo: true, evento: "e1" });
    expect(marcarInvitacionesVistas(lista, beto)).toBe(2);
    expect(invitacionesNuevas(lista, beto, hoy)).toBe(0);
    // Quien lo quita de su calendario ya no lo ve.
    lista[0].invitados[0].rechazado = true;
    expect(eventosDelDia(lista, beto, "2026-12-02")).toEqual([]);
  });

  it("al cambiar fecha u hora se vuelve a avisar a los invitados", () => {
    const antes = [{ tipo: "alumno" as const, grupoId: "g1", matricula: "A2", visto: true }];
    const nuevos = [{ tipo: "alumno" as const, grupoId: "g1", matricula: "A2" }, { tipo: "profesor" as const, id: "p1" }];
    expect(unirInvitados(antes, nuevos, false)).toEqual([
      { tipo: "alumno", grupoId: "g1", matricula: "A2", visto: true },
      { tipo: "profesor", id: "p1", visto: false },
    ]);
    expect(unirInvitados(antes, nuevos, true)[0].visto).toBe(false);
  });

  it("cuenta las asesorías nuevas del profesor y arma la lista de invitables", () => {
    const asesorias = [
      { profesorId: "p1", estado: "agendada" as const, fecha: "2026-12-01", vistaProfesor: false },
      { profesorId: "p1", estado: "agendada" as const, fecha: "2026-12-01" },
      { profesorId: "p1", estado: "cancelada" as const, fecha: "2026-12-01", vistaProfesor: false },
    ];
    expect(asesoriasNuevas(asesorias, "p1", "2026-11-30")).toBe(1);
    const c = cursosInvitables(ana, [grupo], [{ id: "p1", nombre: "Profe" }]);
    expect(c[0].profesor?.nombre).toBe("Profe");
    expect(c[0].alumnos.map((a) => a.nombre)).toEqual(["Beto"]);
    expect(participanteDeClave("alumno:g1:A2")).toEqual({ tipo: "alumno", grupoId: "g1", matricula: "A2" });
    expect(participanteDeClave("raro")).toBeUndefined();
  });
});
