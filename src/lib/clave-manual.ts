// Respuestas correctas que el profesor marca a mano en el paso Solución de una actividad en
// plataforma: solo reactivos de respuesta cerrada. La clave queda en el mismo formato con que
// calificar.ts compara lo que marcó el alumno.
import { letras, opcion, pares, primerNumero, siNo } from "./calificar";
import { letra, letraDeOpcion } from "./plataforma";
import type { Reactivo, TipoReactivo } from "./tipos";

/** Tipos de reactivo cerrado cuya clave se puede marcar a mano en plataforma. */
export const TIPOS_CLAVE_MANUAL: TipoReactivo[] = [
  "opcion_multiple",
  "seleccion_multiple",
  "seleccion_imagenes",
  "verdadero_falso",
  "si_no",
  "relacion_columnas",
  "relacion_imagenes",
  "orden",
  "numerica",
];

type ReactivoClave = Pick<Reactivo, "tipo" | "respuesta" | "opciones" | "columnaA" | "columnaB" | "imagenes">;

export function admiteClaveManual(r: Pick<Reactivo, "tipo">): boolean {
  return TIPOS_CLAVE_MANUAL.includes(r.tipo);
}

/** Letras que se pueden elegir: opciones, columna B o imágenes, según el tipo. */
export function letrasDisponibles(r: ReactivoClave): string[] {
  switch (r.tipo) {
    case "opcion_multiple":
    case "seleccion_multiple":
    case "orden":
      return (r.opciones ?? []).map((o, i) => letraDeOpcion(o, i));
    case "relacion_columnas":
      return (r.columnaB ?? []).map((o, i) => letraDeOpcion(o, i));
    case "seleccion_imagenes":
    case "relacion_imagenes":
      return (r.imagenes ?? []).map((_, i) => letra(i));
    default:
      return [];
  }
}

export interface SeleccionClave {
  seleccion: string[];
  texto?: string;
}

/** La clave guardada como selección (para mostrarla ya marcada en los controles). */
export function seleccionDeClave(r: ReactivoClave): SeleccionClave {
  const t = r.respuesta.trim();
  const disponibles = letrasDisponibles(r);
  if (!t) return { seleccion: [], texto: "" };
  switch (r.tipo) {
    case "opcion_multiple": {
      const l = opcion(t);
      return { seleccion: disponibles.includes(l) ? [l] : [] };
    }
    case "verdadero_falso": {
      const l = opcion(t);
      return { seleccion: l === "v" ? ["V"] : l === "f" ? ["F"] : [] };
    }
    case "si_no": {
      const s = siNo(t);
      return { seleccion: s === "si" ? ["Sí"] : s === "no" ? ["No"] : [] };
    }
    case "seleccion_multiple":
    case "seleccion_imagenes":
      return { seleccion: [...new Set(letras(t).filter((l) => disponibles.includes(l)))].sort() };
    case "orden": {
      const ls = letras(t);
      const completa = ls.length === disponibles.length && disponibles.every((l) => ls.includes(l));
      return { seleccion: completa ? ls : [] };
    }
    case "relacion_columnas":
    case "relacion_imagenes": {
      const seleccion = (r.columnaA ?? []).map(() => "");
      for (const p of pares(t)) {
        const m = p.match(/^(\d+)([a-z])$/);
        if (!m) continue;
        const i = Number(m[1]) - 1;
        if (i >= 0 && i < seleccion.length && disponibles.includes(m[2])) seleccion[i] = m[2];
      }
      return { seleccion };
    }
    case "numerica":
      return { seleccion: [], texto: t };
    default:
      return { seleccion: [] };
  }
}

/**
 * Clave en el formato de calificación a partir de lo que marcó el profesor. null si falta algo
 * o no corresponde al reactivo (letra fuera de las opciones, orden incompleto, número inválido).
 */
export function claveDeSeleccion(r: ReactivoClave, marcado: SeleccionClave): string | null {
  const sel = (marcado.seleccion ?? []).map((x) => String(x).trim()).filter(Boolean);
  const disponibles = letrasDisponibles(r);
  switch (r.tipo) {
    case "opcion_multiple":
      return sel.length === 1 && disponibles.includes(sel[0].toLowerCase()) ? sel[0].toLowerCase() : null;
    case "verdadero_falso": {
      const l = sel.length === 1 ? opcion(sel[0]) : "";
      return l === "v" ? "V" : l === "f" ? "F" : null;
    }
    case "si_no": {
      const s = sel.length === 1 ? siNo(sel[0]) : "";
      return s === "si" ? "Sí" : s === "no" ? "No" : null;
    }
    case "seleccion_multiple":
    case "seleccion_imagenes": {
      const ls = [...new Set(sel.map((x) => x.toLowerCase()))].sort();
      return ls.length && ls.every((l) => disponibles.includes(l)) ? ls.join(", ") : null;
    }
    case "orden": {
      const ls = sel.map((x) => x.toLowerCase());
      const completa = ls.length === disponibles.length && new Set(ls).size === ls.length && ls.every((l) => disponibles.includes(l));
      return completa ? ls.join(", ") : null;
    }
    case "relacion_columnas":
    case "relacion_imagenes": {
      const n = (r.columnaA ?? []).length;
      // Todos los renglones de la columna A llevan su letra (puede repetirse si el examen lo permite).
      const crudo = (marcado.seleccion ?? []).slice(0, n).map((x) => String(x ?? "").trim().toLowerCase());
      if (!n || crudo.length !== n || crudo.some((l) => !disponibles.includes(l))) return null;
      return crudo.map((l, i) => `${i + 1}-${l}`).join(", ");
    }
    case "numerica": {
      const t = (marcado.texto ?? "").trim().slice(0, 200);
      return t && primerNumero(t) !== null ? t : null;
    }
    default:
      return null;
  }
}
