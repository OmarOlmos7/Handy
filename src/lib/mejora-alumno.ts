// Recomendaciones de mejora que Pascal le muestra solo al alumno, a partir de los resultados de sus
// actividades: intentar de nuevo (si le quedan intentos y la recepción sigue abierta), practicar con
// una actividad nueva creada por él (autoasignada) o repasar un tema. Lo que recomienda depende de su
// nivel de desempeño (calificación sobre 100) y, si el curso registra el perfil CREAR, del nivel SOLO
// de construcción del conocimiento que alcanzó. Todo lo calcula el código; no se usa la IA.
import { conPuntaje } from "./modalidad";
import { calificacion, escalaDe } from "./estadisticas";
import { intentoDe, intentosDeEntrega, puedeOtroIntento } from "./intentos";
import { estadoEnvio } from "./periodo";
import { actividadesVisibles, analiticasAlumnoActividad, resultadoVisible } from "./portal-alumno";
import { esNivelSolo, familiaSolo, ultimosIntentos } from "./perfil/solo";
import type { NivelSolo } from "./perfil/crear";
import type { Actividad, Alumno, Autoactividad, Entrega, Grupo, IntentoActividad, TipoAutoactividad } from "./tipos";

/** Nivel de desempeño en una actividad, de menor a mayor. */
export type NivelMejora = "apoyo" | "construccion" | "consolidacion" | "dominio";
const ORDEN: NivelMejora[] = ["apoyo", "construccion", "consolidacion", "dominio"];

/** Desde estos porcentajes (sobre 100) se pasa al siguiente nivel. */
export const UMBRALES_MEJORA = { construccion: 50, consolidacion: 70, dominio: 90 } as const;
/** Temas por debajo de este acierto se consideran flojos. */
const TEMA_FLOJO = 80;
/** Cuántas recomendaciones muestra Pascal como máximo. */
export const MAX_MEJORAS = 4;

export type TipoAccionMejora = "reintentar" | "practicar" | "repasar";

export interface AccionMejora {
  tipo: TipoAccionMejora;
  /** Reintentar: enlace al nuevo intento. */
  href?: string;
  /** Practicar o repasar: tipo de autoactividad y tema con que abre el formulario. */
  autoactividad?: TipoAutoactividad;
  tema?: string;
  /** Intentos que le quedan (solo reintentar). */
  quedan?: number;
  /** Ya creó una actividad propia de ese tema después de que se calificara esta. */
  hecha?: boolean;
}

export interface RecomendacionMejora {
  actividadId: string;
  grupoId: string;
  titulo: string;
  /** Calificación sobre 100 (ya visible para el alumno). */
  sobre100: number;
  nivel: NivelMejora;
  /** Nivel SOLO del último intento registrado, si lo hay. */
  solo?: NivelSolo;
  /** Tema más flojo de la actividad (o el de la actividad), si lo hay. */
  tema?: string;
  /** Acierto en ese tema. */
  aciertoTema?: number;
  acciones: AccionMejora[];
}

/** Nivel por la calificación sobre 100. */
export function nivelPorCalificacion(sobre100: number): NivelMejora {
  if (sobre100 >= UMBRALES_MEJORA.dominio) return "dominio";
  if (sobre100 >= UMBRALES_MEJORA.consolidacion) return "consolidacion";
  if (sobre100 >= UMBRALES_MEJORA.construccion) return "construccion";
  return "apoyo";
}

/** Nivel por la construcción del conocimiento (SOLO). */
export function nivelPorSolo(n: NivelSolo): NivelMejora {
  const f = familiaSolo(n);
  if (f === "preestructural") return "apoyo";
  if (f === "uniestructural") return "construccion";
  if (f === "multiestructural") return "consolidacion";
  return "dominio";
}

/** El más bajo de los dos: si la calificación es buena pero el conocimiento aún es aislado, se recomienda reforzar. */
export function nivelMejora(sobre100: number, solo?: NivelSolo): NivelMejora {
  const a = nivelPorCalificacion(sobre100);
  if (!solo) return a;
  const b = nivelPorSolo(solo);
  return ORDEN[Math.min(ORDEN.indexOf(a), ORDEN.indexOf(b))];
}

/**
 * Acciones según el nivel:
 * - Requiere apoyo: primero repasar el tema (lectura), luego practicar y, ya repasado, intentar de nuevo.
 * - En construcción: intentar de nuevo, practicar y repasar con tarjetas.
 * - En consolidación: intentar de nuevo para subir y practicar.
 */
export function accionesPorNivel(
  nivel: NivelMejora,
  reintento: { href: string; quedan: number } | undefined,
  tema: string | undefined,
): AccionMejora[] {
  const reintentar: AccionMejora[] = reintento ? [{ tipo: "reintentar", href: reintento.href, quedan: reintento.quedan }] : [];
  const conTema = (a: AccionMejora): AccionMejora[] => (tema ? [{ ...a, tema }] : []);
  const practicar = conTema({ tipo: "practicar", autoactividad: "practica" });
  if (nivel === "apoyo") return [...conTema({ tipo: "repasar", autoactividad: "lectura" }), ...practicar, ...reintentar];
  if (nivel === "construccion") return [...reintentar, ...practicar, ...conTema({ tipo: "repasar", autoactividad: "tarjetas" })];
  if (nivel === "consolidacion") return [...reintentar, ...practicar];
  return [];
}

const normal = (s: string) => s.trim().toLowerCase();

/** Recomendaciones de mejora del alumno en sus cursos, de lo más urgente a lo menos (máximo MAX_MEJORAS). */
export function recomendacionesMejora(
  db: { actividades: Actividad[]; entregas: Entrega[]; autoactividades?: Autoactividad[]; intentosPerfil?: IntentoActividad[] },
  alumnoId: string,
  cursos: { grupo: Grupo; alumno: Alumno }[],
  ahora: Date = new Date(),
): RecomendacionMejora[] {
  const ultimos = ultimosIntentos((db.intentosPerfil ?? []).filter((x) => x.alumnoId === alumnoId));
  const propias = (db.autoactividades ?? []).filter((a) => a.alumnoId === alumnoId);
  const lista: (RecomendacionMejora & { fecha: string })[] = [];
  for (const { grupo, alumno } of cursos) {
    for (const act of actividadesVisibles(db.actividades, grupo.id, ahora).filter(conPuntaje)) {
      const entrega = db.entregas.find((e) => e.actividadId === act.id && e.matricula === alumno.matricula);
      if (!entrega || !resultadoVisible(act, entrega, ahora)) continue;
      const sobre100 = Math.round((calificacion(act, entrega) / escalaDe(act)) * 1000) / 10;
      const intento = ultimos.find((x) => x.actividadId === act.id && x.grupoId === grupo.id);
      const solo = intento && esNivelSolo(intento.nivel) ? intento.nivel : undefined;
      const nivel = nivelMejora(sobre100, solo);
      if (nivel === "dominio") continue;
      // Tema más flojo de la actividad; si no hay por reactivo, el primero de su temario.
      const temas = analiticasAlumnoActividad(act, db.entregas, alumno.matricula)?.temas ?? [];
      const flojo = [...temas].reverse().find((t) => t.acierto < TEMA_FLOJO) ?? temas[temas.length - 1];
      const tema = flojo?.nombre ?? act.temario?.temas[0]?.trim() ?? undefined;
      const quedan = Math.max(0, intentosDeEntrega(act, entrega) - intentoDe(entrega));
      const reintento = puedeOtroIntento(act, entrega) && estadoEnvio(act, ahora) !== "cerrado" ? { href: `/entregar/${act.id}?intento=nuevo`, quedan } : undefined;
      const desde = entrega.evaluadaEn ?? entrega.entregadaEn ?? act.fechaAplicacion;
      const hecha = (t?: string) =>
        !!t && propias.some((p) => p.grupoId === grupo.id && normal(p.tema) === normal(t) && p.creadaEn >= desde);
      const acciones = accionesPorNivel(nivel, reintento, tema).map((a) => (a.tipo === "reintentar" ? a : { ...a, hecha: hecha(a.tema) }));
      if (!acciones.length) continue;
      lista.push({
        actividadId: act.id,
        grupoId: grupo.id,
        titulo: act.titulo,
        sobre100,
        nivel,
        solo,
        tema,
        aciertoTema: flojo?.acierto,
        acciones,
        fecha: desde,
      });
    }
  }
  // Primero lo que más apoyo requiere; dentro del mismo nivel, lo que tiene otro intento y lo más reciente.
  lista.sort(
    (a, b) =>
      ORDEN.indexOf(a.nivel) - ORDEN.indexOf(b.nivel) ||
      Number(b.acciones.some((x) => x.tipo === "reintentar")) - Number(a.acciones.some((x) => x.tipo === "reintentar")) ||
      b.fecha.localeCompare(a.fecha),
  );
  return lista.slice(0, MAX_MEJORAS).map(({ fecha, ...r }) => (void fecha, r));
}

