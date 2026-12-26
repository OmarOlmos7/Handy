// Puntos por elemento de la rúbrica de un reactivo: los pasos de un desarrollo o los criterios
// de evaluación de un reactivo abierto. Los calcula el código con lo que marcó la IA.
import { esCerrado, incisosCerrado } from "./calificar";
import type { Actividad, CriterioEvaluacion, Reactivo, ResultadoReactivo, Subrayado, UbicacionElemento } from "./tipos";

export interface PuntosElemento {
  nombre: string;
  obtenidos: number;
  total: number;
}

const redondear = (n: number) => Math.round(n * 100) / 100;

/** Número corto para mostrar puntos: 1, 0.5, 1.25. */
export function puntosTexto(n: number) {
  return String(redondear(n));
}

// "Ejercicio 2", "Exercice 2", "Pregunta 2", "Question 2", "Reactivo 2", "Problema 2", "Aufgabe 2"...
const NUMERO_EN_NOMBRE =
  /\b(?:ejercicio|exercice|exercise|exerc[ií]cio|pregunta|question|quest[aã]o|frage|aufgabe|reactivo|problema|probl[eè]me|problem|item|[ií]tem|inciso)\s*(?:n[°ºo.]?\s*)?(\d{1,3})\b/i;

/**
 * Reactivos a los que aplica un criterio. Si la IA o el profesor los indicaron, esos; si no, el
 * número que diga su nombre ("Exercice 2 : Associer l'heure" → reactivo 2); si no dice ninguno,
 * aplica a todos (undefined).
 */
export function reactivosDelCriterio(c: Pick<CriterioEvaluacion, "nombre" | "reactivos">): number[] | undefined {
  if (c.reactivos?.length) return c.reactivos;
  const m = NUMERO_EN_NOMBRE.exec(c.nombre);
  return m ? [Number(m[1])] : undefined;
}

// Enunciados que piden redactar un texto: extensión en palabras o un género de escritura.
const PIDE_REDACCION =
  /\b\d+\s*(?:a|à|to|bis|-|–)?\s*\d*\s*(?:palabras|mots|words|w[öo]rter|palavras)\b|\b(?:redacci[oó]n|redacta|ensayo|composici[oó]n|r[ée]daction|r[ée]dige[sz]?|essay|aufsatz|reda[çc][aã]o|redija)\b|\b(?:escrib[ea]|[ée]cri[sv]e?z?|write|schreib[et]?|escreva)\s+(?:una?|un|une|a|an|einen?|um|uma)\s+(?:texto|texte|text|carta|lettre|letter|brief|correo|courriel|mail|e-mail|email|art[ií]culo|article|historia|histoire|story|cuento|r[ée]cit|narraci[oó]n|descripci[oó]n|description|opini[oó]n|avis|resumen|r[ée]sum[ée])/i;

/**
 * Reactivos abiertos que son producciones escritas (redacciones, ensayos, cartas): los que tienen
 * criterios asignados a ellos o cuyo enunciado pide redactar un texto. Si ninguno lo indica, los
 * abiertos con espacio de texto largo (6 renglones o más), como antes.
 */
export function produccionesEscritas(actividad: Pick<Actividad, "criterios" | "reactivos">): Set<number> {
  const abiertos = actividad.reactivos.filter((r) => r.tipo === "abierto");
  const asignados = new Set((actividad.criterios ?? []).flatMap((c) => reactivosDelCriterio(c) ?? []));
  const porSenal = abiertos.filter((r) => asignados.has(r.numero) || PIDE_REDACCION.test(r.enunciado));
  return new Set((porSenal.length ? porSenal : abiertos.filter((r) => (r.lineas ?? 0) >= 6)).map((r) => r.numero));
}

/**
 * Criterios que califican un reactivo, con su posición en la lista de la actividad. Un criterio
 * de otro ejercicio no cuenta para este reactivo. Si la actividad tiene producciones escritas,
 * los criterios generales (sin reactivos) no califican a los demás abiertos: esos (por ejemplo,
 * preguntas de comprensión de lectura) se califican con la solución propuesta, no con criterios
 * de redacción.
 */
export function criteriosDelReactivo(actividad: Pick<Actividad, "criterios"> & { reactivos?: Actividad["reactivos"] }, numero: number) {
  const r = actividad.reactivos?.find((x) => x.numero === numero);
  const producciones = r?.tipo === "abierto" && actividad.reactivos ? produccionesEscritas({ criterios: actividad.criterios, reactivos: actividad.reactivos }) : undefined;
  const sinGenerales = Boolean(producciones?.size && !producciones.has(numero));
  return (actividad.criterios ?? [])
    .map((criterio, indice) => ({ criterio, indice }))
    .filter(({ criterio }) => {
      const aplica = reactivosDelCriterio(criterio);
      return aplica ? aplica.includes(numero) : !sinGenerales;
    });
}

/** Pesos (suman 1) de los criterios que califican el reactivo, según sus porcentajes. */
function pesos(lista: { criterio: CriterioEvaluacion }[]) {
  const suma = lista.reduce((s, { criterio }) => s + (criterio.porcentaje || 0), 0);
  return lista.map(({ criterio }) => (suma > 0 ? (criterio.porcentaje || 0) / suma : 1 / lista.length));
}

/** Elementos de la rúbrica del reactivo con sus puntos; lista vacía si no tiene. */
export function puntosPorElemento(
  actividad: Pick<Actividad, "criterios">,
  r: Pick<Reactivo, "numero" | "puntos" | "pasos">,
  res: Pick<ResultadoReactivo, "pasos" | "criterios"> | undefined,
): PuntosElemento[] {
  if (!res) return [];
  if (r.pasos?.length && res.pasos?.length) {
    return r.pasos.map((p, i) => {
      const total = redondear(p.peso * r.puntos);
      return { nombre: p.nombre, total, obtenidos: redondear(total * (res.pasos?.[i] ?? 0)) };
    });
  }
  const lista = criteriosDelReactivo(actividad, r.numero);
  if (lista.length && res.criterios?.length) {
    const w = pesos(lista);
    return lista.map(({ criterio, indice }, j) => {
      const total = redondear(w[j] * r.puntos);
      return { nombre: criterio.nombre, total, obtenidos: redondear(total * (res.criterios?.[indice] ?? 0)) };
    });
  }
  return [];
}

/**
 * Fracción lograda del reactivo con sus criterios, ponderada por sus porcentajes. `valores` va
 * alineado con la lista completa de criterios de la actividad; solo cuentan los del reactivo.
 */
export function fraccionCriterios(actividad: Pick<Actividad, "criterios">, valores: number[], numero: number) {
  const lista = criteriosDelReactivo(actividad, numero);
  if (!lista.length || !valores.length) return undefined;
  const w = pesos(lista);
  return lista.reduce((s, { indice }, j) => s + w[j] * (valores[indice] ?? 0), 0);
}

const cuartos = (n: number) => Math.round(n * 4) / 4;

/**
 * Antes, un reactivo abierto se calificaba con todos los criterios de la actividad (también los
 * de otros ejercicios, que valían 0 y le bajaban los puntos). Si los puntos guardados son justo
 * los de esa fórmula vieja (no los cambió el profesor), se recalculan solo con los criterios del
 * reactivo, con los mismos valores que ya dio la evaluación: no hace falta volver a evaluar.
 * Devuelve true si cambió algo.
 */
export function corregirPuntosCriterios(actividad: Pick<Actividad, "criterios" | "reactivos">, res: ResultadoReactivo) {
  const criterios = actividad.criterios ?? [];
  const r = actividad.reactivos.find((x) => x.numero === res.numero);
  if (!r || r.tipo !== "abierto" || !res.criterios?.length || !criterios.length) return false;
  const propios = criteriosDelReactivo(actividad, r.numero);
  if (!propios.length || propios.length === criterios.length) return false;
  const suma = criterios.reduce((s, c) => s + (c.porcentaje || 0), 0);
  const vieja = criterios.reduce((s, c, i) => s + (suma > 0 ? (c.porcentaje || 0) / suma : 1 / criterios.length) * (res.criterios?.[i] ?? 0), 0);
  if (res.puntosObtenidos !== cuartos(vieja * r.puntos)) return false;
  const nuevos = cuartos((fraccionCriterios(actividad, res.criterios, r.numero) ?? 0) * r.puntos);
  if (nuevos === res.puntosObtenidos) return false;
  res.puntosObtenidos = nuevos;
  return true;
}

/**
 * Elementos del reactivo con su numeral (1.1, 1.2…). Si la evaluación dio dónde está cada uno en
 * la hoja, se numeran en orden de lectura: página, de arriba hacia abajo y de izquierda a derecha,
 * para que el numeral crezca conforme baja la revisión. Si no, en el orden de la rúbrica.
 */
export function elementosNumerados(
  actividad: Pick<Actividad, "criterios">,
  r: Pick<Reactivo, "numero" | "puntos" | "pasos">,
  res: Pick<ResultadoReactivo, "pasos" | "criterios" | "ubicacionesElementos">,
) {
  const lista = puntosPorElemento(actividad, r, res).map((el, j) => ({ ...el, ubicacion: res.ubicacionesElementos?.[j] }));
  if (lista.length && lista.every((e) => e.ubicacion)) {
    lista.sort(
      (a, b) =>
        a.ubicacion!.pagina - b.ubicacion!.pagina ||
        // Mismo renglón (diferencia menor a 1.5 % de la altura): de izquierda a derecha.
        (Math.abs(a.ubicacion!.y - b.ubicacion!.y) < 0.015 ? 0 : a.ubicacion!.y - b.ubicacion!.y) ||
        a.ubicacion!.x - b.ubicacion!.x,
    );
  }
  return lista.map((e, k) => ({ ...e, numeral: `${r.numero}.${k + 1}` }));
}

/** Una anotación numerada del margen: un error subrayado o un elemento de la rúbrica con sus puntos. */
export interface AnotacionNumerada {
  numeral: string;
  nombre: string;
  ok: boolean;
  /** Puntos del elemento de la rúbrica (los subrayados no llevan). */
  puntos?: { obtenidos: number; total: number };
  /** Dónde va el numeral de un elemento sobre la hoja. */
  ubicacion?: UbicacionElemento;
  /** Error subrayado sobre la hoja: el numeral va a su izquierda. */
  subrayado?: Subrayado;
}

/**
 * Anotaciones del reactivo numeradas en forma consecutiva (1.1, 1.2…). Primero los errores
 * subrayados, en orden de lectura sobre la hoja; después los elementos de la rúbrica con sus
 * puntos. Si hay subrayados, los elementos son generales: van solo en el margen (sin numeral
 * sobre la hoja), en verde los que se cumplen.
 */
export function anotacionesNumeradas(
  actividad: Pick<Actividad, "criterios">,
  r: Pick<Reactivo, "numero" | "puntos" | "pasos">,
  res: Pick<ResultadoReactivo, "pasos" | "criterios" | "ubicacionesElementos" | "subrayados">,
): AnotacionNumerada[] {
  const subrayados = (res.subrayados ?? [])
    .filter((s) => s.comentario.trim())
    .slice()
    .sort((a, b) => a.pagina - b.pagina || (Math.abs(a.y - b.y) < 0.015 ? 0 : a.y - b.y) || a.x0 - b.x0);
  const lista: Omit<AnotacionNumerada, "numeral">[] = [
    ...subrayados.map((s) => ({ nombre: s.comentario.trim(), ok: false, subrayado: s })),
    ...elementosNumerados(actividad, r, res).map((el) => ({
      nombre: el.nombre,
      ok: el.obtenidos >= el.total,
      puntos: { obtenidos: el.obtenidos, total: el.total },
      ubicacion: subrayados.length ? undefined : el.ubicacion,
    })),
  ];
  return lista.map((a, k) => ({ ...a, numeral: `${r.numero}.${k + 1}` }));
}

/**
 * Parte correcta (0 a 1) de un ejercicio con varios reactivos, para el mini pastel del número:
 * cerrados con varios renglones, por renglones correctos; con anotaciones numeradas, por puntos.
 * Sin varios reactivos devuelve undefined y el número va en un círculo de un solo color.
 */
export function fraccionEjercicio(
  actividad: Pick<Actividad, "criterios">,
  r: Pick<Reactivo, "numero" | "puntos" | "pasos" | "tipo" | "respuesta">,
  res: Pick<ResultadoReactivo, "pasos" | "criterios" | "ubicacionesElementos" | "subrayados" | "respuestaLeida" | "puntosObtenidos">,
): number | undefined {
  if (esCerrado(r)) {
    const incisos = incisosCerrado(r, res.respuestaLeida);
    if (incisos.length < 2) return undefined;
    return incisos.filter((i) => i.correcto).length / incisos.length;
  }
  const anotaciones = anotacionesNumeradas(actividad, r, res);
  if (!anotaciones.length) return undefined;
  if (r.puntos > 0) return Math.min(1, Math.max(0, res.puntosObtenidos / r.puntos));
  return anotaciones.filter((a) => a.ok).length / anotaciones.length;
}

/**
 * Altura (0 arriba, 1 abajo) del punto medio de la sección que ocupa el ejercicio en su página:
 * entre el primero y el último de sus incisos o anotaciones. Ahí va su pastel en el costado.
 */
export function mitadSeccion(
  actividad: Pick<Actividad, "criterios">,
  r: Pick<Reactivo, "numero" | "puntos" | "pasos">,
  res: Pick<ResultadoReactivo, "pasos" | "criterios" | "ubicacion" | "ubicacionesElementos" | "ubicacionesIncisos" | "subrayados">,
): number | undefined {
  const pagina = res.ubicacion?.pagina ?? 1;
  const ys: number[] = [];
  for (const u of res.ubicacionesIncisos ?? []) {
    if (u.pagina !== pagina) continue;
    ys.push(u.y);
    if (u.yCorrecta !== undefined) ys.push(u.yCorrecta);
  }
  for (const a of anotacionesNumeradas(actividad, r, res)) {
    if (a.subrayado?.pagina === pagina) ys.push(a.subrayado.y);
    else if (a.ubicacion?.pagina === pagina) ys.push(a.ubicacion.y);
  }
  if (res.ubicacion?.y !== undefined) ys.push(res.ubicacion.y);
  if (!ys.length) return undefined;
  return Math.min(0.98, Math.max(0.02, (Math.min(...ys) + Math.max(...ys)) / 2));
}
