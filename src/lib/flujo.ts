// Reglas de la ruta de pasos de una actividad (Alta · Solución · Rúbrica · Entregas · Evaluación).
import { esSoloMaterial } from "./contenido";
import type { Actividad } from "./tipos";

/**
 * El alta está terminada cuando la actividad ya tiene contenido. En "Creación manual" la actividad
 * existe desde que se escribe la estructura, pero el alta sigue en curso hasta guardar al menos un
 * reactivo (o, si es solo material de consulta, al menos un bloque). Antes, el paso 1 salía hecho y
 * "Solución" destellaba mientras el profesor seguía armando la actividad.
 */
export function altaLista(actividad: Actividad) {
  if (!actividad.manual) return true;
  if (esSoloMaterial(actividad)) return actividad.manual.secciones.some((s) => s.bloques.length > 0);
  return actividad.reactivos.length > 0;
}

/**
 * Pasos que acaban de terminarse. Sin registro previo (primera vez que se ve la ruta en este
 * navegador) solo se anima el último paso terminado.
 */
export function pasosNuevos(antes: number[] | null, ahora: number[]): number[] {
  if (!antes) return ahora.length ? [ahora[ahora.length - 1]] : [];
  return ahora.filter((n) => !antes.includes(n));
}
