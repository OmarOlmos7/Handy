// Lectura del tablero de analíticas del alumno en un curso: hallazgos (insights) y recomendaciones
// de actividades autogestionadas. Todo lo calcula el código con sus calificaciones, su frecuencia de
// acceso y sus autoasignadas; no se usa IA (no gasta créditos) y no sale ningún dato del alumno.
import type { FrecuenciaAcceso } from "./accesos";
import { agruparPorUnidad } from "./linea-tiempo";
import { APROBATORIA } from "./analiticas";
import type { Acierto, AnaliticasAlumnoCurso } from "./portal-alumno";
import type { Autoactividad, TipoAutoactividad } from "./tipos";

export type TonoHallazgo = "bien" | "atencion" | "alerta" | "info";

/** Clave del texto del hallazgo (en el diccionario `analiticasAlumno.hallazgos`). */
export type ClaveHallazgo =
  | "sobreGrupo"
  | "bajoGrupo"
  | "parejoGrupo"
  | "subiendo"
  | "bajando"
  | "estable"
  | "mejorTema"
  | "peorTema"
  | "entregaCompleta"
  | "entregaBaja"
  | "racha"
  | "sinEntrar"
  | "masQueAntes"
  | "menosQueAntes"
  | "pendientes"
  | "pendientes1"
  | "sinAutoestudio"
  | "autoestudioBien";

export interface Hallazgo {
  clave: ClaveHallazgo;
  tono: TonoHallazgo;
  icono: string;
  valores: Record<string, string | number>;
}

export interface Recomendacion {
  tema: string;
  acierto: number;
  tipo: TipoAutoactividad;
  /** Motivo del tipo sugerido (clave en `analiticasAlumno.recomendaciones.motivos`). */
  motivo: "conceptos" | "practica" | "repaso" | "repetir";
  /** Autoasignadas que ya hizo sobre el tema (terminadas) y su mejor nota. */
  hechas: number;
  mejor: number | null;
}

const r1 = (n: number) => Math.round(n * 10) / 10;
const normal = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/^\s*\d+(\.\d+)*[.)]?\s+/, "")
    .trim();

/** Autoasignadas del alumno sobre un tema (sin acentos, mayúsculas ni numeración). */
export function autoactividadesDelTema(propias: Autoactividad[], tema: string): Autoactividad[] {
  const t = normal(tema);
  if (!t) return [];
  return propias.filter((a) => {
    const x = normal(a.tema);
    if (!x) return false;
    if (x === t) return true;
    // Uno dentro del otro solo si son casi el mismo texto ("Sistemas" no es "Matriz inversa y sistemas").
    const [corto, largo] = x.length < t.length ? [x, t] : [t, x];
    return largo.includes(corto) && corto.length / largo.length >= 0.6;
  });
}

/** Mejores y peores temas por acierto (los mismos temas no se repiten si hay pocos). */
export function topTemas(temas: Acierto[], n = 5): { mejores: Acierto[]; peores: Acierto[] } {
  const orden = [...temas].sort((a, b) => b.acierto - a.acierto || a.nombre.localeCompare(b.nombre, "es"));
  const mejores = orden.slice(0, Math.min(n, Math.ceil(orden.length / 2)));
  const peores = orden
    .slice(mejores.length)
    .reverse()
    .slice(0, n);
  return { mejores, peores };
}

/** Tipo de autoasignada que conviene según el acierto en el tema. */
function tipoSugerido(acierto: number): Pick<Recomendacion, "tipo" | "motivo"> {
  if (acierto < 40) return { tipo: "videos", motivo: "conceptos" };
  if (acierto < APROBATORIA + 10) return { tipo: "practica", motivo: "practica" };
  return { tipo: "tarjetas", motivo: "repaso" };
}

/**
 * Recomendaciones de autoestudio: los temas con menos acierto (bajo 85 %), del más débil al más
 * fuerte, con el tipo de actividad que conviene. Si ya practicó el tema y no le fue bien, sugiere
 * repetir con ejercicios.
 */
export function recomendacionesAutoestudio(temas: Acierto[], propias: Autoactividad[], max = 4): Recomendacion[] {
  return [...temas]
    .filter((t) => t.acierto < 85)
    .sort((a, b) => a.acierto - b.acierto)
    .slice(0, max)
    .map((t) => {
      const hechas = autoactividadesDelTema(propias, t.nombre).filter((a) => a.estado === "completada");
      const notas = hechas.map((a) => a.calificacion).filter((x): x is number => typeof x === "number");
      const mejor = notas.length ? Math.max(...notas) : null;
      const base = tipoSugerido(t.acierto);
      const sugerencia = mejor !== null && mejor < APROBATORIA ? { tipo: "practica" as const, motivo: "repetir" as const } : base;
      return { tema: t.nombre, acierto: t.acierto, ...sugerencia, hechas: hechas.length, mejor };
    });
}

/** Hallazgos del curso, del más importante al menos (hasta `max`). */
export function hallazgosCurso(
  a: AnaliticasAlumnoCurso,
  frecuencia: FrecuenciaAcceso,
  propias: Autoactividad[],
  pendientes: number,
  max = 6,
): Hallazgo[] {
  const alertas: Hallazgo[] = [];
  const atencion: Hallazgo[] = [];
  const buenas: Hallazgo[] = [];
  const info: Hallazgo[] = [];
  const poner = (h: Hallazgo) => ({ alerta: alertas, atencion, bien: buenas, info })[h.tono].push(h);

  // Frente al grupo.
  if (a.promedio !== null && a.promedioGrupo !== null) {
    const d = r1(a.promedio - a.promedioGrupo);
    if (d >= 3) poner({ clave: "sobreGrupo", tono: "bien", icono: "🏅", valores: { d } });
    else if (d <= -3) poner({ clave: "bajoGrupo", tono: "atencion", icono: "📉", valores: { d: Math.abs(d) } });
    else poner({ clave: "parejoGrupo", tono: "info", icono: "⚖️", valores: {} });
  }

  // Tendencia: promedio de las tres últimas frente a las anteriores.
  if (a.evaluadas.length >= 3) {
    const ultimas = a.evaluadas.slice(-3).map((x) => x.sobre100);
    const antes = a.evaluadas.slice(0, -3).map((x) => x.sobre100);
    const base = antes.length ? antes.reduce((s, x) => s + x, 0) / antes.length : a.evaluadas[0].sobre100;
    const d = r1(ultimas.reduce((s, x) => s + x, 0) / ultimas.length - base);
    if (d >= 5) poner({ clave: "subiendo", tono: "bien", icono: "📈", valores: { d } });
    else if (d <= -5) poner({ clave: "bajando", tono: "alerta", icono: "⚠️", valores: { d: Math.abs(d) } });
    else poner({ clave: "estable", tono: "info", icono: "➡️", valores: {} });
  }

  // Temas.
  const { mejores, peores } = topTemas(a.temas, 1);
  if (mejores[0] && mejores[0].acierto >= 70) poner({ clave: "mejorTema", tono: "bien", icono: "⭐", valores: { tema: mejores[0].nombre, p: r1(mejores[0].acierto) } });
  if (peores[0] && peores[0].acierto < APROBATORIA) poner({ clave: "peorTema", tono: "alerta", icono: "🎯", valores: { tema: peores[0].nombre, p: r1(peores[0].acierto) } });

  // Entregas.
  if (a.esperadas > 0) {
    if (a.tasaEntrega === 100) poner({ clave: "entregaCompleta", tono: "bien", icono: "✅", valores: { n: a.esperadas } });
    else if (a.tasaEntrega < 80) poner({ clave: "entregaBaja", tono: "alerta", icono: "📭", valores: { p: a.tasaEntrega, f: a.esperadas - a.entregadas } });
  }
  if (pendientes > 0) poner({ clave: pendientes === 1 ? "pendientes1" : "pendientes", tono: "atencion", icono: "⏰", valores: { n: pendientes } });

  // Constancia (frecuencia de acceso).
  if (frecuencia.diasSinEntrar !== null && frecuencia.diasSinEntrar >= 7) poner({ clave: "sinEntrar", tono: "alerta", icono: "💤", valores: { n: frecuencia.diasSinEntrar } });
  else if (frecuencia.racha >= 3) poner({ clave: "racha", tono: "bien", icono: "🔥", valores: { n: frecuencia.racha } });
  const ahora = frecuencia.estaSemana.veces;
  const antes = frecuencia.semanaPasada.veces;
  if (antes > 0 && ahora > antes) poner({ clave: "masQueAntes", tono: "bien", icono: "🚀", valores: { a: ahora, b: antes } });
  else if (antes > 0 && ahora < antes) poner({ clave: "menosQueAntes", tono: "info", icono: "🗓️", valores: { a: ahora, b: antes } });

  // Autoestudio.
  const terminadas = propias.filter((x) => x.estado === "completada");
  const debiles = a.temas.filter((x) => x.acierto < APROBATORIA);
  if (terminadas.length === 0 && debiles.length > 0) poner({ clave: "sinAutoestudio", tono: "atencion", icono: "✨", valores: { n: debiles.length } });
  else if (terminadas.length > 0) {
    const notas = terminadas.map((x) => x.calificacion ?? 0);
    poner({ clave: "autoestudioBien", tono: "info", icono: "✨", valores: { n: terminadas.length, p: r1(notas.reduce((s, x) => s + x, 0) / notas.length) } });
  }

  return [...alertas, ...atencion, ...buenas, ...info].slice(0, max);
}

/** Orden para mostrar los insights: favorables (verde), recomendaciones (azul) y al final las áreas de mejora (ámbar y rojo). */
const ORDEN_TONO: Record<TonoHallazgo, number> = { bien: 0, info: 1, atencion: 2, alerta: 3 };

/** Los insights ya elegidos, en el orden en que se muestran (estable dentro de cada tono). */
export function ordenHallazgos(hallazgos: Hallazgo[]): Hallazgo[] {
  return [...hallazgos].sort((x, y) => ORDEN_TONO[x.tono] - ORDEN_TONO[y.tono]);
}

export interface DesempenoUnidad {
  indice: number;
  nombre: string;
  /** Promedio sobre 100 de sus actividades evaluadas; null si aún no tiene. */
  valor: number | null;
  cantidad: number;
}

/**
 * Desempeño del alumno en cada unidad del temario del curso (todas, en orden): promedio sobre 100 de
 * las actividades evaluadas de la unidad. Las unidades sin evaluadas quedan sin valor.
 */
export function desempenoPorUnidad(
  asignatura: { id: string; unidades: { nombre: string }[] },
  actividades: { id: string; temario?: { asignaturaId: string; unidad: string } }[],
  evaluadas: { id: string; sobre100: number }[],
): DesempenoUnidad[] {
  const nota = new Map(evaluadas.map((e) => [e.id, e.sobre100]));
  const grupos = agruparPorUnidad(
    asignatura,
    actividades.filter((a) => nota.has(a.id)),
  );
  return asignatura.unidades.map((u, indice) => {
    const notas = (grupos.find((g) => g.indice === indice)?.items ?? []).map((a) => nota.get(a.id)!);
    return {
      indice,
      nombre: u.nombre,
      valor: notas.length ? Math.round((notas.reduce((s, x) => s + x, 0) / notas.length) * 10) / 10 : null,
      cantidad: notas.length,
    };
  });
}
