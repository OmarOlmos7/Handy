// Evaluación con IA de la entrega de un alumno. Se dispara sola al recibir las fotos
// (y al confirmar la rúbrica); el profesor también puede reintentarla a mano.
// Cobra al profesor dueño del curso los créditos por página del nivel de precisión de la actividad.
import "server-only";
import { matriculaPrincipal } from "./equipos-actividad";
import { conResultadosFijos } from "./intentos";
import { actividadDe, grupoDe, leerAhora, modificar } from "./almacen";
import { creditosPorPagina, precisionInicialEvaluacion, sumarCreditos } from "./configuracion";
import { SinSaldoRespaldo } from "./respaldo-ia";
import { evaluarConPlan, ordenParaMuestra, planParaEntrega, precisionACobrar, type EvaluacionUsada } from "./evaluar-adaptativo";
import { actividadDeVersion } from "./versiones";
import { saldoDe } from "./cuentas";
import { ErrorIA, buscarRecursos, evaluarEntrega, type ArchivoReactivoIA, evaluarRespuestasPlataforma, recomendarEstudio, temasDe } from "./ia";
import { imagenesParaIA } from "./imagenes";
import { diccionarioDe } from "./i18n/diccionario";
import { idiomaDeActividad } from "./i18n/detectar";
import { calificarSinIA, creditosPlataforma, esPlataforma, loCalificaProfesor } from "./plataforma";
import type { Actividad, Entrega, Grupo, PrecisionIA, Reactivo, ResultadoReactivo } from "./tipos";
import { esCuestionarioContenido, seRespondeEnApp } from "./contenido";
import { perfilActivo } from "./banderas";
import { registrarIntentoEntrega } from "./perfil/intentos";
import { hayQueLeer, materialParaIA, type MaterialParaIA } from "./material-ia";

export type ResultadoEvaluacion = { ok: true } | { ok: false; error: string; status: number };

/** Una evaluación en vuelo por servidor: así el saldo no se cobra dos veces ni se satura la API. */
let cola: Promise<unknown> = Promise.resolve();

import { MINUTOS_ABANDONO } from "./espera-creditos";

export function evaluandoAhora(evaluandoDesde: string | undefined): boolean {
  return Boolean(evaluandoDesde && Date.now() - Date.parse(evaluandoDesde) < MINUTOS_ABANDONO * 60_000);
}

function marcar(actividadId: string, matricula: string, cambios: { evaluandoDesde?: string; error?: string; esperaCreditos?: string }) {
  modificar((d) => {
    const e = d.entregas.find((x) => x.actividadId === actividadId && x.matricula === matricula);
    if (e) Object.assign(e, cambios);
  });
}

// La entrega queda en espera (esperaCreditos) y se evalúa sola cuando el profesor vuelve a tener saldo.
const SIN_SALDO = "No hay créditos suficientes para evaluar. Queda en espera y se evaluará sola en cuanto haya saldo.";
const SIN_SALDO_RESPALDO = "Haiku no dio respuesta y no hay créditos suficientes para evaluar con Sonnet 5.5 bajo. Queda en espera y se evaluará sola en cuanto haya saldo.";

/** Marca la entrega en espera de créditos. */
function enEspera(actividadId: string, matricula: string, error: string) {
  marcar(actividadId, matricula, { evaluandoDesde: undefined, error, esperaCreditos: new Date().toISOString() });
}

/**
 * Evalúa una entrega. Con `reevaluar`, vuelve a evaluar una ya calificada (con la rúbrica, las
 * condiciones y el nivel actuales de la actividad) y reemplaza su resultado. Empieza con el modelo
 * de la actividad o de Configuración (Haiku 5.5 por omisión) y, si no da respuesta, pasa a Sonnet
 * 5.5 bajo. Con `precision` (re-evaluar esta entrega con un modelo superior) usa ese modelo solo
 * para esta entrega, sin cambiar la actividad ni la Configuración.
 */
async function evaluarAhora(actividadId: string, matricula: string, reevaluar = false, precision?: PrecisionIA): Promise<ResultadoEvaluacion> {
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
    return evaluarPlataforma(actividad, grupo, entrega, reevaluar, precision);
  }
  // Manuscrita: fotos de las hojas y, en los reactivos de carga de archivo, los archivos anexos.
  const conArchivos = (entrega?.respuestas ?? []).filter((x) => x.archivos?.length);
  if (!entrega || (!entrega.imagenes?.length && !conArchivos.length)) return { ok: false, error: "Esta entrega no tiene fotos", status: 400 };
  if (reevaluar ? entrega.estado === "sin_entregar" : entrega.estado !== "entregada") return { ok: true };
  const version = actividadDeVersion(actividad, entrega.version);
  const tc = diccionarioDe(idiomaDeActividad(actividad) ?? "es").contenido;
  // Carga de archivo que califica el profesor: no va a la IA y la entrega espera su revisión.
  const manuales: ResultadoReactivo[] = version.reactivos
    .filter((r) => loCalificaProfesor(actividad, r))
    .map((r) => ({ numero: r.numero, puntosObtenidos: 0, respuestaLeida: tc.evidenciaArchivo, confianza: "baja", comentario: tc.revisionArchivo }));
  const paraIA = { ...version, reactivos: version.reactivos.filter((r) => !loCalificaProfesor(actividad, r)) };
  const archivos: ArchivoReactivoIA[] = [];
  for (const x of conArchivos) {
    const r = paraIA.reactivos.find((y) => y.numero === x.numero && y.tipo === "carga_archivo");
    if (!r) continue;
    const material = await materialParaIA(x.archivos!.map((ruta) => ({ ruta })));
    if (hayQueLeer(material)) archivos.push({ numero: r.numero, material });
  }
  const paginas = (entrega.imagenes?.length ?? 0) + archivos.reduce((s, x) => s + (conArchivos.find((y) => y.numero === x.numero)?.paginas ?? 1), 0);
  const config = db.profesores.find((p) => p.id === grupo.profesorId)?.config;
  const conIA = paraIA.reactivos.length > 0;
  // Modelo de la entrega: el pedido a mano, el de la selección adaptativa o el de Configuración.
  const plan = conIA ? planParaEntrega(actividadId, reevaluar, precisionInicialEvaluacion(actividad, config), precision) : undefined;
  const inicial = plan ? precisionACobrar(plan) : precisionInicialEvaluacion(actividad, config);
  const costoDe = (p: PrecisionIA) => sumarCreditos(paginas * creditosPorPagina(p));
  if (conIA && (!grupo.profesorId || saldoDe(db, grupo.profesorId) < costoDe(inicial))) {
    enEspera(actividadId, matricula, SIN_SALDO);
    return { ok: false, error: SIN_SALDO, status: 402 };
  }
  const nombre = grupo.alumnos.find((a) => a.matricula === matricula)?.nombre ?? matricula;
  const imagenes = entrega.imagenes ?? [];
  marcar(actividadId, matricula, { evaluandoDesde: new Date().toISOString(), error: undefined, esperaCreditos: undefined });

  try {
    // A la IA solo van las fotos y la rúbrica: nunca el nombre ni la matrícula.
    // Cada alumno se evalúa con el texto y la solución de su versión; la rúbrica es la misma.
    const profesorId = grupo.profesorId;
    const usada = plan
      ? await evaluarConPlan(
          plan,
          { actividadId, matricula, reevaluar, maximos: maximosDe(paraIA.reactivos) },
          (p) => evaluarEntrega(paraIA, imagenesParaIA(imagenes), { profesorId: profesorId!, actividadId, precision: p }, archivos),
          (p) => saldoDe(leerAhora(), profesorId!) >= costoDe(p),
        )
      : undefined;
    const evaluacion = usada
      ? { ...usada.resultado, resultados: [...usada.resultado.resultados, ...manuales].sort((a, b) => a.numero - b.numero) }
      : { resultados: manuales, positivos: [], mejoras: [] };
    const costo = usada ? costoDe(usada.precision) : 0;
    modificar((d) => {
      const e = d.entregas.find((x) => x.actividadId === actividadId && x.matricula === matricula);
      // Si el alumno volvió a entregar mientras se evaluaba, no se pisa su entrega nueva.
      if (!e || (!reevaluar && e.estado !== "entregada") || e.imagenes?.join() !== imagenes.join()) return;
      // Se libera al alumno en cuanto se evalúa (respetando la fecha de visualización de la actividad);
      // el profesor puede corregirla después y el reporte del alumno se actualiza.
      // Con archivos que califica el profesor, la entrega espera su revisión antes de liberarse.
      Object.assign(e, evaluacion, {
        estado: manuales.length ? "evaluada" : "aprobada",
        evaluadaEn: new Date().toISOString(),
        error: undefined,
        evaluandoDesde: undefined,
        esperaCreditos: undefined,
        modeloEvaluacion: usada ? modeloUsado(usada) : undefined,
      });
      // Al re-evaluar, la calificación escrita a mano deja paso a la nueva evaluación.
      if (reevaluar) e.calificacionManual = undefined;
      // Una entrega nueva es el intento más reciente: deja de contar el caso equivalente anterior.
      else e.calificacionCaso = undefined;
      // Perfil CREAR: cada evaluación queda como intento (con su logro por etapa, tiempo y hora).
      const actual = d.actividades.find((x) => x.id === actividadId);
      if (perfilActivo() && actual) registrarIntentoEntrega(d, actual, e);
      if (costo > 0) {
        d.movimientos.unshift({
          profesorId: grupo.profesorId,
          fecha: new Date().toISOString().slice(0, 10),
          concepto: `${reevaluar ? "Re-evaluación" : "Evaluación"} · ${actividad.titulo} · ${nombre}`,
          cantidad: -costo,
        });
      }
    });
    if (conIA) await generarEstudio(actividadId, matricula);
    return { ok: true };
  } catch (e) {
    if (e instanceof SinSaldoRespaldo) {
      enEspera(actividadId, matricula, SIN_SALDO_RESPALDO);
      return { ok: false, error: SIN_SALDO_RESPALDO, status: 402 };
    }
    const error = e instanceof ErrorIA ? e.message : "No se pudo evaluar la entrega.";
    console.error(e);
    marcar(actividadId, matricula, { evaluandoDesde: undefined, error, esperaCreditos: undefined });
    return { ok: false, error, status: 502 };
  }
}

/** Lo que se guarda en la entrega del modelo que la evaluó. */
function modeloUsado(u: Pick<EvaluacionUsada<unknown>, "precision" | "respaldo" | "adaptativo" | "reforzada">): Entrega["modeloEvaluacion"] {
  return {
    motor: u.precision.motor,
    esfuerzo: u.precision.esfuerzo,
    ...(u.respaldo ? { respaldo: true } : {}),
    ...(u.adaptativo ? { adaptativo: u.adaptativo } : {}),
    ...(u.reforzada ? { reforzada: true } : {}),
  };
}

/** Puntos posibles de cada reactivo que evalúa la IA (para comparar modelos en la muestra). */
function maximosDe(reactivos: Pick<Reactivo, "numero" | "puntos">[]): Record<number, number> {
  return Object.fromEntries(reactivos.map((r) => [r.numero, r.puntos]));
}

/**
 * Entrega en plataforma: los reactivos cerrados se califican por código, sin créditos; solo las
 * respuestas escritas y los desarrollos con archivo van a la IA y cuestan créditos.
 */
async function evaluarPlataforma(actividad: Actividad, grupo: Grupo, entrega: Entrega, reevaluar: boolean, precision?: PrecisionIA): Promise<ResultadoEvaluacion> {
  const { actividadId, matricula } = entrega;
  const respuestas = entrega.respuestas ?? [];
  const version = actividadDeVersion(actividad, entrega.version);
  const fijos = diccionarioDe(idiomaDeActividad(actividad) ?? "es").alumno.correccion;
  const { resultados, paraIA: pendientes } = calificarSinIA(version, respuestas, fijos);
  const config = leerAhora().profesores.find((p) => p.id === grupo.profesorId)?.config;
  const fija = precisionInicialEvaluacion(actividad, config);
  const costoDe = (p: PrecisionIA) => creditosPlataforma(version, respuestas, p);
  // El plan (y la muestra) solo se arma si algo va a la IA: lo cerrado se califica por código.
  let plan: ReturnType<typeof planParaEntrega> | undefined;
  const planDeEntrega = () => (plan ??= planParaEntrega(actividadId, reevaluar, fija, precision));
  let costo = costoDe(pendientes.length ? precisionACobrar(planDeEntrega()) : fija);
  // Evidencia digital (actividad de contenido): la IA lee PDF, imágenes, Word, Excel y PowerPoint.
  // Si el alumno solo entregó audio o video, ese reactivo lo califica el profesor en la revisión.
  const materiales = new Map<number, MaterialParaIA>();
  let paraIA: Reactivo[] = pendientes;
  let manuales = 0;
  const digital = seRespondeEnApp(actividad) && !esCuestionarioContenido(actividad);
  if (digital || pendientes.some((r) => r.tipo === "carga_archivo")) {
    const tc = diccionarioDe(idiomaDeActividad(actividad) ?? "es").contenido;
    paraIA = [];
    for (const r of pendientes) {
      const resp = respuestas.find((x) => x.numero === r.numero);
      // Carga de archivo que califica el profesor: espera su revisión, sin pasar por la IA.
      if (loCalificaProfesor(actividad, r)) {
        manuales++;
        resultados.push({ numero: r.numero, puntosObtenidos: 0, respuestaLeida: tc.evidenciaArchivo, confianza: "baja", comentario: tc.revisionArchivo });
        continue;
      }
      if (!resp?.archivos?.length || (!digital && r.tipo !== "carga_archivo")) {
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
  if (paraIA.length) costo = costoDe(precisionACobrar(planDeEntrega()));
  if (paraIA.length && (!grupo.profesorId || saldoDe(db, grupo.profesorId) < costo)) {
    enEspera(actividadId, matricula, SIN_SALDO);
    return { ok: false, error: SIN_SALDO, status: 402 };
  }
  const nombre = grupo.alumnos.find((a) => a.matricula === matricula)?.nombre ?? matricula;
  const enviadas = entrega.entregadaEn;
  let positivos: string[] = [];
  let mejoras: string[] = [];
  let modeloEvaluacion: Entrega["modeloEvaluacion"];
  if (paraIA.length) {
    marcar(actividadId, matricula, { evaluandoDesde: new Date().toISOString(), error: undefined, esperaCreditos: undefined });
    try {
      // A la IA solo van la rúbrica, los textos y las fotos: nunca el nombre ni la matrícula.
      const enviar = paraIA.map((r) => {
        const resp = respuestas.find((x) => x.numero === r.numero);
        const material = materiales.get(r.numero);
        if (material) return { numero: r.numero, material };
        return r.tipo === "desarrollo" ? { numero: r.numero, imagenes: imagenesParaIA(resp?.archivos ?? []) } : { numero: r.numero, texto: resp?.texto ?? "" };
      });
      const profesorId = grupo.profesorId;
      const usada = await evaluarConPlan(
        planDeEntrega(),
        { actividadId, matricula, reevaluar, maximos: maximosDe(paraIA) },
        (p) => evaluarRespuestasPlataforma(version, enviar, { profesorId, actividadId, precision: p }),
        (p) => Boolean(profesorId) && saldoDe(leerAhora(), profesorId!) >= costoDe(p),
      );
      const ia = usada.resultado;
      costo = costoDe(usada.precision);
      modeloEvaluacion = modeloUsado(usada);
      resultados.push(...ia.resultados);
      positivos = ia.positivos;
      mejoras = ia.mejoras;
    } catch (e) {
      if (e instanceof SinSaldoRespaldo) {
        enEspera(actividadId, matricula, SIN_SALDO_RESPALDO);
        return { ok: false, error: SIN_SALDO_RESPALDO, status: 402 };
      }
      const error = e instanceof ErrorIA ? e.message : "No se pudo evaluar la entrega.";
      console.error(e);
      marcar(actividadId, matricula, { evaluandoDesde: undefined, error, esperaCreditos: undefined });
      return { ok: false, error, status: 502 };
    }
  }
  // En un intento nuevo en plataforma, falso/verdadero y sí/no conservan la calificación del primer
  // intento. En manuscrita cada intento es otra hoja completa: todo se califica de nuevo.
  const calificados = esPlataforma(actividad) ? conResultadosFijos(actividad, resultados, entrega) : resultados;
  modificar((d) => {
    const e = d.entregas.find((x) => x.actividadId === actividadId && x.matricula === matricula);
    // Si el alumno volvió a entregar mientras se evaluaba, no se pisa su entrega nueva.
    if (!e || (!reevaluar && e.estado !== "entregada") || e.entregadaEn !== enviadas) return;
    // Con audio o video por calificar, la entrega espera la revisión del profesor antes de liberarse.
    Object.assign(e, { resultados: calificados, positivos, mejoras, estado: manuales ? "evaluada" : "aprobada", evaluadaEn: new Date().toISOString(), error: undefined, evaluandoDesde: undefined, esperaCreditos: undefined, modeloEvaluacion });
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
export function evaluarYGuardar(actividadId: string, matricula: string, reevaluar = false, precision?: PrecisionIA): Promise<ResultadoEvaluacion> {
  // Actividad en equipo: la copia de un compañero no se evalúa aparte; se evalúa la principal.
  const turno = cola.then(() => evaluarAhora(actividadId, matriculaPrincipal(leerAhora().entregas, actividadId, matricula), reevaluar, precision));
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
        if (enFila) {
          e.error = undefined;
          e.esperaCreditos = undefined;
        }
      }
    }
  });
}

/** Entregas con fotos que esperan evaluación y no están ya en curso. */
export function entregasPorEvaluar(actividadId: string): string[] {
  return leerAhora()
    .entregas.filter((e) => e.actividadId === actividadId && !e.equipoDe && e.estado === "entregada" && (e.imagenes?.length || e.respuestas) && !evaluandoAhora(e.evaluandoDesde))
    .map((e) => e.matricula);
}

/**
 * Evalúa en orden las entregas indicadas (por ejemplo, todas las pendientes al confirmar la rúbrica).
 * Si se acaban los créditos, las que faltan quedan en espera y se reanudan solas al recargar saldo
 * (ver reanudar-evaluaciones.ts). Las ya evaluadas no se vuelven a cobrar.
 */
export async function evaluarVarias(actividadId: string, matriculas: string[]): Promise<{ evaluadas: number; sinSaldo: boolean }> {
  let evaluadas = 0;
  // Mientras se arma la muestra del modelo adaptativo, las primeras se eligen al azar.
  matriculas = ordenParaMuestra(actividadId, matriculas);
  for (const [i, m] of matriculas.entries()) {
    const r = await evaluarYGuardar(actividadId, m);
    if (r.ok) evaluadas++;
    if (!r.ok && (r.status === 402 || r.status === 409)) {
      const resto = matriculas.slice(i + 1);
      const ahora = new Date().toISOString();
      modificar((d) => {
        for (const e of d.entregas) {
          if (e.actividadId === actividadId && resto.includes(e.matricula) && e.estado === "entregada") {
            e.evaluandoDesde = undefined;
            e.error = r.error;
            e.esperaCreditos = r.status === 402 ? ahora : undefined;
          }
        }
      });
      return { evaluadas, sinSaldo: r.status === 402 };
    }
  }
  return { evaluadas, sinSaldo: false };
}
