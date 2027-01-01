// Herramientas del profesor que acompañan al Curso Demo 01 y se guardan fuera de db.json:
// una consulta en vivo y un juego de "Juega con Pascal" de ejemplo.
import "server-only";
import { NOMBRE_CURSO_DEMO } from "./curso-demo";
import { borrarConsulta, consultasDe, crearConsulta } from "./consultas-servidor";
import { borrarJuego, crearJuego, juegosDe } from "./juegos-servidor";

const TITULO_CONSULTA = `${NOMBRE_CURSO_DEMO} · ¿Cómo vamos con la física?`;
const TITULO_JUEGO = `${NOMBRE_CURSO_DEMO} · Repaso de cinemática`;

/** Crea la consulta y el juego de ejemplo si el profesor aún no los tiene. */
export function crearHerramientasDemo(profesorId: string) {
  if (!consultasDe(profesorId).some((c) => c.titulo === TITULO_CONSULTA)) {
    crearConsulta(profesorId, TITULO_CONSULTA, [
      { id: "d1", tipo: "unica", pregunta: "¿Qué tema te ha costado más en la unidad?", opciones: ["Vectores", "MRU", "MRUA", "Conversión de unidades"] },
      { id: "d2", tipo: "vf", pregunta: "Un objeto con velocidad constante no tiene aceleración.", opciones: [] },
      { id: "d3", tipo: "palabra", pregunta: "Escribe una palabra que asocies con «fuerza».", opciones: [] },
      { id: "d4", tipo: "ranking", pregunta: "Ordena las actividades que más te ayudan a aprender.", opciones: ["Problemas en clase", "Quizzes en la app", "Asesorías", "Videos"] },
    ]);
  }
  if (!juegosDe(profesorId).some((j) => j.titulo === TITULO_JUEGO)) {
    crearJuego(profesorId, TITULO_JUEGO, [
      { id: "p1", pregunta: "Unidad de la aceleración en el SI", opciones: ["m/s", "m/s²", "N", "km/h"], correcta: 1, segundos: 20 },
      { id: "p2", pregunta: "Un auto recorre 100 m en 5 s. ¿Su velocidad?", opciones: ["20 m/s", "500 m/s", "0.05 m/s", "5 m/s"], correcta: 0, segundos: 30 },
      { id: "p3", pregunta: "En caída libre (sin aire) la aceleración es…", opciones: ["Cero", "Variable", "Constante", "Negativa siempre"], correcta: 2, segundos: 20 },
      { id: "p4", pregunta: "¿Qué ley explica el retroceso de un globo al soltarlo?", opciones: ["Primera", "Segunda", "Tercera"], correcta: 2, segundos: 20 },
    ]);
  }
}

/** Borra la consulta y el juego de ejemplo del profesor. */
export function quitarHerramientasDemo(profesorId: string) {
  for (const c of consultasDe(profesorId)) if (c.titulo === TITULO_CONSULTA) borrarConsulta(c.id);
  for (const j of juegosDe(profesorId)) if (j.titulo === TITULO_JUEGO) borrarJuego(j.id);
}
