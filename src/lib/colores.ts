// Colores para organizar cursos y actividades. Las clases van completas para que Tailwind las incluya.
export interface ColorTarjeta {
  clave: string;
  nombre: string;
  /** Círculo del selector y punto del encabezado de grupo. */
  punto: string;
  /** Franja superior de la tarjeta o lateral del renglón. */
  franja: string;
  /** Fondo suave para la etiqueta. */
  suave: string;
  /** Tarjeta completa en pastel claro (fondo y borde), p. ej. cada curso en Mis calificaciones. */
  pastel: string;
}

export const COLORES: ColorTarjeta[] = [
  { clave: "azul", nombre: "Azul", punto: "bg-blue-500", franja: "bg-blue-500", suave: "bg-blue-50 text-blue-700", pastel: "bg-blue-50 ring-blue-200" },
  { clave: "verde", nombre: "Verde", punto: "bg-emerald-500", franja: "bg-emerald-500", suave: "bg-emerald-50 text-emerald-700", pastel: "bg-emerald-50 ring-emerald-200" },
  { clave: "amarillo", nombre: "Amarillo", punto: "bg-amber-400", franja: "bg-amber-400", suave: "bg-amber-50 text-amber-700", pastel: "bg-amber-50 ring-amber-200" },
  { clave: "naranja", nombre: "Naranja", punto: "bg-orange-500", franja: "bg-orange-500", suave: "bg-orange-50 text-orange-700", pastel: "bg-orange-50 ring-orange-200" },
  { clave: "rojo", nombre: "Rojo", punto: "bg-red-500", franja: "bg-red-500", suave: "bg-red-50 text-red-700", pastel: "bg-red-50 ring-red-200" },
  { clave: "rosa", nombre: "Rosa", punto: "bg-pink-500", franja: "bg-pink-500", suave: "bg-pink-50 text-pink-700", pastel: "bg-pink-50 ring-pink-200" },
  { clave: "morado", nombre: "Morado", punto: "bg-violet-500", franja: "bg-violet-500", suave: "bg-violet-50 text-violet-700", pastel: "bg-violet-50 ring-violet-200" },
  { clave: "cian", nombre: "Cian", punto: "bg-cyan-500", franja: "bg-cyan-500", suave: "bg-cyan-50 text-cyan-700", pastel: "bg-cyan-50 ring-cyan-200" },
  { clave: "indigo", nombre: "Índigo", punto: "bg-indigo-500", franja: "bg-indigo-500", suave: "bg-indigo-50 text-indigo-700", pastel: "bg-indigo-50 ring-indigo-200" },
  { clave: "lima", nombre: "Lima", punto: "bg-lime-500", franja: "bg-lime-500", suave: "bg-lime-50 text-lime-700", pastel: "bg-lime-50 ring-lime-200" },
  { clave: "turquesa", nombre: "Turquesa", punto: "bg-teal-500", franja: "bg-teal-500", suave: "bg-teal-50 text-teal-700", pastel: "bg-teal-50 ring-teal-200" },
  { clave: "cafe", nombre: "Café", punto: "bg-amber-700", franja: "bg-amber-700", suave: "bg-amber-100 text-amber-900", pastel: "bg-amber-100 ring-amber-300" },
  { clave: "fucsia", nombre: "Fucsia", punto: "bg-fuchsia-500", franja: "bg-fuchsia-500", suave: "bg-fuchsia-50 text-fuchsia-700", pastel: "bg-fuchsia-50 ring-fuchsia-200" },
  { clave: "gris", nombre: "Gris", punto: "bg-slate-500", franja: "bg-slate-500", suave: "bg-slate-100 text-slate-700", pastel: "bg-slate-100 ring-slate-300" },
];

export function colorDe(clave: string | undefined): ColorTarjeta | undefined {
  return COLORES.find((c) => c.clave === clave);
}

/**
 * Color de cada curso para distinguirlos en una lista (p. ej. la bitácora de asesorías): el que
 * el profesor eligió en la tarjeta; los demás reciben, por materia en orden alfabético, un color de
 * la paleta que nadie use aún (misma materia, mismo color). Devuelve id del grupo → clave.
 */
export function coloresPorMateria(cursos: { grupoId: string; materia: string; color?: string }[]): Map<string, string> {
  const res = new Map<string, string>();
  const usados = new Set<string>();
  for (const c of cursos) {
    const propio = colorDe(c.color)?.clave;
    if (propio && !res.has(c.grupoId)) {
      res.set(c.grupoId, propio);
      usados.add(propio);
    }
  }
  const paleta = COLORES.filter((c) => c.clave !== "gris").map((c) => c.clave);
  const libres = [...paleta.filter((c) => !usados.has(c)), ...paleta.filter((c) => usados.has(c))];
  const clave = (m: string) => m.trim().toLocaleLowerCase("es");
  const materias = [...new Set(cursos.filter((c) => !res.has(c.grupoId)).map((c) => clave(c.materia)))].sort((x, y) => x.localeCompare(y, "es"));
  const deMateria = new Map(materias.map((m, i) => [m, libres[i % libres.length]]));
  for (const c of cursos) if (!res.has(c.grupoId)) res.set(c.grupoId, deMateria.get(clave(c.materia))!);
  return res;
}

/**
 * Color de cada curso de una lista en la que cada tarjeta debe verse distinta (p. ej. Mis
 * calificaciones del alumno): se respeta el que ya tiene (el mismo de su tarjeta en el panel);
 * los demás reciben, en orden, un color de la paleta que aún no se use (sin gris), y al agotarse
 * la paleta se repite. Devuelve id del grupo → clave.
 */
export function coloresPorCurso(cursos: { grupoId: string; color?: string }[]): Map<string, string> {
  const res = new Map<string, string>();
  const usados = new Set<string>();
  for (const c of cursos) {
    const propio = colorDe(c.color)?.clave;
    if (propio) {
      res.set(c.grupoId, propio);
      usados.add(propio);
    }
  }
  const paleta = COLORES.filter((c) => c.clave !== "gris").map((c) => c.clave);
  const orden = [...paleta.filter((c) => !usados.has(c)), ...paleta.filter((c) => usados.has(c))];
  let i = 0;
  for (const c of cursos) if (!res.has(c.grupoId)) res.set(c.grupoId, orden[i++ % orden.length]);
  return res;
}

/** Etiquetas sugeridas para agrupar actividades; el profesor puede escribir otra. */
export const ETIQUETAS = ["Tarea", "Actividad", "Quiz", "Examen", "Ensayo"];

/** Agrupa por color en el orden de la paleta; los que no tienen color van al final. */
export function agruparPorColor<T extends { color?: string }>(items: T[]) {
  const grupos = COLORES.map((c) => ({ color: c as ColorTarjeta | undefined, items: items.filter((i) => i.color === c.clave) }));
  grupos.push({ color: undefined, items: items.filter((i) => !colorDe(i.color)) });
  return grupos.filter((g) => g.items.length > 0);
}

/** Agrupa por etiqueta en orden alfabético; las que no tienen etiqueta van al final. */
export function agruparPorEtiqueta<T extends { etiqueta?: string }>(items: T[]) {
  const nombres = [...new Set(items.map((i) => i.etiqueta?.trim()).filter((e): e is string => !!e))].sort((a, b) =>
    a.localeCompare(b, "es", { sensitivity: "base" }),
  );
  const grupos = nombres.map((n) => ({ etiqueta: n as string | undefined, items: items.filter((i) => i.etiqueta?.trim() === n) }));
  grupos.push({ etiqueta: undefined, items: items.filter((i) => !i.etiqueta?.trim()) });
  return grupos.filter((g) => g.items.length > 0);
}
