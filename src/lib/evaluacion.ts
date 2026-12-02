// Evaluación con IA de la entrega de un alumno. Se dispara sola al recibir las fotos
// (y al confirmar la rúbrica); el profesor también puede reintentarla a mano.
// Cobra al profesor dueño del curso los créditos por página del nivel de precisión de la actividad.
import "server-only";
import { conResultadosFijos } from "./intentos";
import { actividadDe, grupoDe, leerAhora, modificar } from "./almacen";
import { creditosPorPagina, sumarCreditos } from "./configuracion";
import { actividadDeVersion } from "./versiones";
import { saldoDe } from "./cuentas";
import { ErrorIA, buscarRecursos, evaluarEntrega, evaluarRespuestasPlataforma, recomendarEstudio, temasDe } from "./ia";
import { imagenesParaIA } from "./imagenes";
import { diccionarioDe } from "./i18n/diccionario";
import { idiomaDeActividad } from "./i18n/detectar";
import { calificarSinIA, creditosPlataforma, esPlataforma } from "./plataforma";
import type { Actividad, Entrega, Grupo, Reactivo } from "./tipos";
import { esEvidenciaDigital } from "./contenido";
import { perfilActivo } from "./banderas";
import { registrarIntentoEntrega } from "./perfil/intentos";
import { hayQueLeer, materialParaIA, type MaterialParaIA } from "./material-ia";

export type ResultadoEvaluacion = { ok: true } | { ok: false; error: string; status: number };

/** Una evaluación en vuelo por servidor: así el saldo no se cobra dos veces ni se satura la API. */
let cola: Promise<unknown> = Promise.resolve();

/** Minutos tras los que una evaluación "en curso" se considera abandonada (por ejemplo, si se reinició el servidor). */
const MINUTOS_ABANDONO = 10;

export function evaluandoAhora(evaluandoDesde: string | undefined): boolean {
  return Boolean(evaluandoDesde && Date.now() - Date.parse(evaluandoDesde) < MINUTOS_ABANDONO * 60_000);
}

function marcar(actividadId: string, matricula: string, cambios: { evaluandoDesde?: string; error?: string }) {
  modificar((d) => {
    const e = d.entregas.find((x) => x.actividadId === actividadId && x.matricula === matricula);
    if (e) Object.assign(e, cambios);
  });
}

/**
 * Evalúa una entrega. Con `reevaluar`, vuelve a evaluar una ya calificada (con la rúbrica, las
 * condiciones y el nivel actuales de la actividad) y reemplaza su resultado.
 */
async function evaluarAhora(actividadId: string, matricula: string, reevaluar = false): Promise<ResultadoEvaluacion> {
  const db = leerAhora();
  const actividad = actividadDe(db, actividadId);
  const grupo = actividad && grupoDe(db, actividad.grupoId);
  if (!actividad || !grupo) return { ok: false, error: "Actividad no encontrada", status: 404 };
  if (!actividad.rubricaConfirmada || actividad.reactivos.length === 0) {
    return { ok: false, error: "Primero confirma la rúbrica", status: 409 };
  }
  const entrega = db.entregas.find((e) => e.actividadId === actividadId && e.matricula === matricula);
  if (esPlataforma(actividad)) {
    if (!entrega?.respuestas) return { ok: false, error: "Esta entrega no tiene respuestas", status: 400 };
    if (reevaluar ? entrega.estado === "sin_entregar" : entrega.estado !== "entregada") return { ok: true };
    return evaluarPlataforma(actividad, grupo, entrega, reevaluar);
  }
  if (!entrega?.imagenes?.length) return { ok: false, error: "Esta entrega no tiene fotos", status: 400 };
  if (reevaluar ? entrega.estado === "sin_entregar" : entrega.estado !== "entregada") return { ok: true };
  const paginas = entrega.imagenes.length;
  const costo = sumarCreditos(paginas * creditosPorPagina(actividad.precision));
  if (!grupo.profesorId || saldoDe(db, grupo.profesorId) < costo) {
    const error = "No hay créditos suficientes para evaluar. Compra créditos y vuelve a intentar.";
    marcar(actividadId, matricula, { evaluandoDesde: undefined, error });
    return { ok: false, error, status: 402 };
  }
  const nombre = grupo.alumnos.find((a) => a.matricula === matricula)?.nombre ?? matricula;
  const imagenes = entrega.imagenes;
  marcar(actividadId, matricula, { evaluandoDesde: new Date().toISOString(), error: undefined });

  try {
    // A la IA solo van las fotos y la rúbrica: nunca el nombre ni la matrícula.
    // Cada alumno se evalúa con el texto y la solución de su versión; la rúbrica es la misma.
    const evaluacion = await evaluarEntrega(actividadDeVersion(actividad, entrega.version), imagenesParaIA(imagenes), { profesorId: grupo.profesorId, actividadId });
    modificar((d) => {
      const e = d.entregas.find((x) => x.actividadId === actividadId && x.matricula === matricula);
      // Si el alumno volvió a entregar mientras se evaluaba, no se pisa su entrega nueva.
      if (!e || (!reevaluar && e.estado !== "entregada") || e.imagenes?.join() !== imagenes.join()) return;
      // Se libera al alumno en cuanto se evalúa (respetando la fecha de visualización de la actividad);
      // el profesor puede corregirla después y el reporte del alumno se actualiza.
      Object.assign(e, evaluacion, { estado: "aprobada", evaluadaEn: new Date().toISOString(), error: undefined, evaluandoDesde: undefined });
      // Al re-evaluar, la calificación escrita a mano deja paso a la nueva evaluación.
      if (reevaluar) e.calificacionManual = undefined;
      // Una entrega nueva es el intento más reciente: deja de contar el caso equivalente anterior.
      else e.calificacionCaso = undefined;
      // Perfil CREAR: cada evaluación queda como intento (con su logro por etapa, tiempo y hora).
      const actual = d.actividades.find((x) => x.id === actividadId);
      if (perfilActivo() && actual) registrarIntentoEntrega(d, actual, e);
      d.movimientos.unshift({
        profesorId: grupo.profesorId,
        fecha: new Date().toISOString().slice(0, 10),
        concepto: `${reevaluar ? "Re-evaluación" : "Evaluación"} · ${actividad.titulo} · ${nombre}`,
        cantidad: -costo,
      });
    });
    await generarEstudio(actividadId, matricula);
    return { ok: true };
  } catch (e) {
    const error = e instanceof ErrorIA ? e.message : "No se pudo evaluar la entrega.";
    console.error(e);
    marcar(actividadId, matricula, { evaluandoDesde: undefined, error });
    return { ok: false, error, status: 502 };
  }
}

/**
 * Entrega en plataforma: los reactivos cerrados se califican por código, sin créditos; solo las
 * respuestas escritas y los desarrollos con archivo van a la IA y cuestan créditos.
 */
async function evaluarPlataforma(actividad: Actividad, grupo: Grupo, entrega: Entrega, reevaluar: boolean): Promise<ResultadoEvaluacion> {
  const { actividadId, matricula } = entrega;
  const respuestas = entrega.respuestas ?? [];
  const version = actividadDeVersion(actividad, entrega.version);
  const fijos = diccionarioDe(idiomaDeActividad(actividad) ?? "es").alumno.correccion;
  const { resultados, paraIA: pendientes } = calificarSinIA(version, respuestas, fijos);
  const costo = creditosPlataforma(version, respuestas);
  // Evidencia digital (actividad de contenido): la IA lee PDF, imágenes, Word, Excel y PowerPoint.
  // Si el alumno solo entregó audio o video, ese reactivo lo califica el profesor en la revisión.
  const materiales = new Map<number, MaterialParaIA>();
  let paraIA: Reactivo[] = pendientes;
  let manuales = 0;
  if (esEvidenciaDigital(actividad)) {
    const tc = diccionarioDe(idiomaDeActividad(actividad) ?? "es").contenido;
    paraIA = [];
    for (const r of pendientes) {
      const resp = respuestas.find((x) => x.numero === r.numero);
      if (!resp?.archivos?.length) {
        paraIA.push(r);
        continue;
      }
      const material = await materialParaIA(resp.archivos.map((ruta) => ({ ruta })));
      if (hayQueLeer(material)) {
        materiales.set(r.numero, material);
        paraIA.push(r);
        // Si además entregó audio o video, el profesor lo revisa antes de liberar la calificación.
        if (material.sinLeer.length) manuales++;
      } else {
        manuales++;
        resultados.push({ numero: r.numero, puntosObtenidos: 0, respuestaLeida: tc.evidenciaAudioVideo, confianza: "baja", comentario: tc.revisionManual });
      }
    }
  }
  const db = leerAhora();
  if (paraIA.length && (!grupo.profesorId || saldoDe(db, grupo.profesorId) < costo)) {
    const error = "No hay créditos suficientes para evaluar. Compra créditos y vuelve a intentar.";
    marcar(actividadId, matricula, { evaluandoDesde: undefined, error });
    return { ok: false, error, status: 402 };
  }
  const nombre = grupo.alumnos.find((a) => a.matricula === matricula)?.nombre ?? matricula;
  const enviadas = entrega.entregadaEn;
  let positivos: string[] = [];
  let mejoras: string[] = [];
  if (paraIA.length) {
    marcar(actividadId, matricula, { evaluandoDesde: new Date().toISOString(), error: undefined });
    try {
      // A la IA solo van la rúbrica, los textos y las fotos: nunca el nombre ni la matrícula.
      const ia = await evaluarRespuestasPlataforma(
        version,
        paraIA.map((r) => {
          const resp = respuestas.find((x) => x.numero === r.numero);
          const material = materiales.get(r.numero);
          if (material) return { numero: r.numero, material };
          return r.tipo === "desarrollo" ? { numero: r.numero, imagenes: imagenesParaIA(resp?.archivos ?? []) } : { numero: r.numero, texto: resp?.texto ?? "" };
        }),
        { profesorId: grupo.profesorId, actividadId },
      );
      resultados.push(...ia.resultados);
      positivos = ia.positivos;
      mejoras = ia.mejoras;
    } catch (e) {
      const error = e instanceof ErrorIA ? e.message : "No se pudo evaluar la entrega.";
      console.error(e);
      marcar(actividadId, matricula, { evaluandoDesde: undefined, error });
      return { ok: false, error, status: 502 };
    }
  }
  // En un intento nuevo, falso/verdadero y sí/no conservan la calificación del primer intento.
  const calificados = conResultadosFijos(actividad, resultados, entrega);
  modificar((d) => {
    const e = d.entregas.find((x) => x.actividadId === actividadId && x.matricula === matricula);
    // Si el alumno volvió a entregar mientras se evaluaba, no se pisa su entrega nueva.
    if (!e || (!reevaluar && e.estado !== "entregada") || e.entregadaEn !== enviadas) return;
    // Con audio o video por calificar, la entrega espera la revisión del profesor antes de liberarse.
    Object.assign(e, { resultados: calificados, positivos, mejoras, estado: manuales ? "evaluada" : "aprobada", evaluadaEn: new Date().toISOString(), error: undefined, evaluandoDesde: undefined });
    if (reevaluar) e.calificacionManual = undefined;
    else e.calificacionCaso = undefined;
    const actual = d.actividades.find((x) => x.id === actividadId);
    if (perfilActivo() && actual) registrarIntentoEntrega(d, actual, e);
    if (paraIA.length && costo > 0) {
      d.movimientos.unshift({
        profesorId: grupo.profesorId,
        fecha: new Date().toISOString().slice(0, 10),
        concepto: `${reevaluar ? "Re-evaluación" : "Evaluación"} · ${actividad.titulo} · ${nombre}`,
        cantidad: -costo,
      });
    }
  });
  // Las recomendaciones de estudio usan la IA: solo se piden si la entrega ya pasó por ella.
  if (paraIA.length) await generarEstudio(actividadId, matricula);
  return { ok: true };
}

/**
 * Videos sugeridos y ejercicios de repaso para el alumno. Si falla, la evaluación ya quedó
 * guardada y el profesor puede volver a pedirlas desde el formato de retroalimentación.
 */
const intentosRecursos = new Map<string, number>();

/**
 * Busca una sola vez por actividad los videos (Khan Academy, YouTube) y las lecturas de OpenStax
 * de sus temas; todo el grupo los comparte. Si falla, no se reintenta en una hora.
 */
export async function asegurarRecursos(actividadId: string, forzar = false): Promise<void> {
  const db = leerAhora();
  const actividad = actividadDe(db, actividadId);
  const grupo = actividad && grupoDe(db, actividad.grupoId);
  if (!actividad || !grupo || (actividad.recursos && !forzar)) return;
  const ultimo = intentosRecursos.get(actividadId) ?? 0;
  if (!forzar && Date.now() - ultimo < 3_600_000) return;
  intentosRecursos.set(actividadId, Date.now());
  const temas = temasDe(actividad);
  if (temas.length === 0) return;
  try {
    const porTema = await buscarRecursos({ titulo: actividad.titulo, materia: grupo.materia, temas: temas.slice(0, 8) }, { profesorId: grupo.profesorId, actividadId });
    modificar((d) => {
      const a = d.actividades.find((x) => x.id === actividadId);
      if (a) a.recursos = { generadoEn: new Date().toISOString(), temas: porTema };
    });
  } catch (e) {
    console.error("No se pudieron buscar videos y lecturas", e);
  }
}

export async function generarEstudio(actividadId: string, matricula: string): Promise<boolean> {
  await asegurarRecursos(actividadId);
  const db = leerAhora();
  const actividad = actividadDe(db, actividadId);
  const grupo = actividad && grupoDe(db, actividad.grupoId);
  const entrega = db.entregas.find((e) => e.actividadId === actividadId && e.matricula === matricula);
  if (!actividad || !grupo || !entrega || entrega.resultados.length === 0) return false;
  try {
    // Solo temas, puntos y comentarios: nunca el nombre ni la matrícula.
    const estudio = await recomendarEstudio(actividadDeVersion(actividad, entrega.version), entrega.resultados, entrega.mejoras, { profesorId: grupo.profesorId, actividadId });
    modificar((d) => {
      const e = d.entregas.find((x) => x.actividadId === actividadId && x.matricula === matricula);
      if (e) e.estudio = { ...estudio, generadoEn: new Date().toISOString() };
    });
    return true;
  } catch (e) {
    console.error("No se pudieron generar las recomendaciones de estudio", e);
    return false;
  }
}

/** Evalúa una entrega. Las evaluaciones se forman en fila y corren una a la vez. */
export function evaluarYGuardar(actividadId: string, matricula: string, reevaluar = false): Promise<ResultadoEvaluacion> {
  const turno = cola.then(() => evaluarAhora(actividadId, matricula, reevaluar));
  cola = turno.catch(() => undefined);
  return turno;
}

/** Marca entregas como "en fila" para que el profesor vea el avance, o las desmarca. */
export function marcarEnFila(actividadId: string, matriculas: string[], enFila = true) {
  const ahora = new Date().toISOString();
  modificar((d) => {
    for (const e of d.entregas) {
      if (e.actividadId === actividadId && matriculas.includes(e.matricula) && e.estado === "entregada") {
        e.evaluandoDesde = enFila ? ahora : undefined;
        if (enFila) e.error = undefined;
      }
    }
  });
}

/** Entregas con fotos que esperan evaluación y no están ya en curso. */
export function entregasPorEvaluar(actividadId: string): string[] {
  return leerAhora()
    .entregas.filter((e) => e.actividadId === actividadId && e.estado === "entregada" && (e.imagenes?.length || e.respuestas) && !evaluandoAhora(e.evaluandoDesde))
    .map((e) => e.matricula);
}

/** Evalúa en orden las entregas indicadas (por ejemplo, todas las pendientes al confirmar la rúbrica). */
export async function evaluarVarias(actividadId: string, matriculas: string[]) {
  for (const [i, m] of matriculas.entries()) {
    const r = await evaluarYGuardar(actividadId, m);
    if (!r.ok && (r.status === 402 || r.status === 409)) {
      const resto = matriculas.slice(i + 1);
      modificar((d) => {
        for (const e of d.entregas) {
          if (e.actividadId === actividadId && resto.includes(e.matricula) && e.estado === "entregada") {
            e.evaluandoDesde = undefined;
            e.error = r.error;
          }
        }
      });
      break;
    }
  }
}
