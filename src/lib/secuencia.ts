// "Secuencia didáctica": la IA redacta la secuencia de una actividad (para empezar a pensar,
// objetivo, lo que podrá hacer el alumno, cómo trabajar, recursos, caja de herramientas, fases con
// predicción, pasos y preguntas, y cierre) y el código la vuelve secciones del editor de "Creación
// manual": recuadros, tablas, ligas y reactivos. Los puntos los reparte el código, no la IA.
import { z } from "zod";
import type { BloqueManual, EnfoqueSecuencia, FormatoActividad, ReactivoManual, SeccionManual, TipoReactivo } from "./tipos";

export const ENFOQUES: EnfoqueSecuencia[] = ["simulador", "indagacion", "problemas", "lectura"];
export const MIN_FASES = 2;
export const MAX_FASES = 6;
export const MAX_PASOS = 7;
export const MINUTOS = [50, 90, 120] as const;

export function leerEnfoque(v: unknown): EnfoqueSecuencia {
  return ENFOQUES.includes(v as EnfoqueSecuencia) ? (v as EnfoqueSecuencia) : "simulador";
}

export function leerFases(v: unknown): number {
  const n = Math.round(Number(v));
  return Number.isFinite(n) ? Math.max(MIN_FASES, Math.min(MAX_FASES, n)) : 4;
}

export function leerMinutos(v: unknown): number {
  const n = Math.round(Number(v));
  return Number.isFinite(n) && n >= 15 && n <= 300 ? n : 90;
}

/** Tipos de pregunta que puede proponer la IA (los demás se arman a mano en el editor). */
const TIPOS_PREGUNTA = ["abierto", "desarrollo", "opcion_multiple", "verdadero_falso", "completar", "numerica"] as const;

const EsquemaPregunta = z.object({
  tipo: z.enum(TIPOS_PREGUNTA),
  enunciado: z.string(),
  opciones: z.array(z.string()),
  correcta: z.number().int(),
  respuesta: z.string(),
  puntos: z.number(),
  lineas: z.number().int(),
});

export const EsquemaSecuencia = z.object({
  preguntaGuia: z.string(),
  paraEmpezar: z.string(),
  objetivo: z.string(),
  aprendizajes: z.array(z.string()),
  comoTrabajar: z.string(),
  recursos: z.array(z.object({ nombre: z.string(), uso: z.string(), url: z.string() })),
  herramientas: z.array(z.object({ concepto: z.string(), formula: z.string(), nota: z.string() })),
  fases: z.array(
    z.object({
      titulo: z.string(),
      subtitulo: z.string(),
      prediccion: z.string(),
      pasos: z.array(
        z.object({
          accion: z.string(),
          detalle: z.string(),
          tabla: z.array(z.array(z.string())),
          preguntas: z.array(EsquemaPregunta),
        }),
      ),
    }),
  ),
  regresa: z.string(),
  revision: z.string(),
  creditos: z.string(),
});

export type SecuenciaIA = z.infer<typeof EsquemaSecuencia>;
type PreguntaIA = z.infer<typeof EsquemaPregunta>;

/** Rótulos de la hoja en el idioma de la actividad (diccionario `secuencia.rotulos`). */
export interface RotulosSecuencia {
  paraEmpezar: string;
  objetivo: string;
  alTerminar: string;
  comoTrabajar: string;
  recursos: string;
  herramientas: string;
  concepto: string;
  formula: string;
  nota: string;
  fase: string;
  predice: string;
  tuPrediccion: string;
  criterioPrediccion: string;
  cierre: string;
  regresa: string;
  responde: string;
  mision: string;
  momentos: Record<EnfoqueSecuencia, string[]>;
}

const limpio = (x: string, max = 2000) => x.replace(/\s+\n/g, "\n").trim().slice(0, max);

/** Reactivo del editor a partir de una pregunta de la IA (los puntos se ajustan después). */
function reactivoDePregunta(p: PreguntaIA, formato: FormatoActividad): ReactivoManual | undefined {
  const enunciado = limpio(p.enunciado, 3000);
  if (!enunciado) return undefined;
  const puntos = Math.max(0.5, Math.min(100, Number(p.puntos) || 1));
  const lineas = (n: number) => Math.max(1, Math.min(45, Math.round(Number(p.lineas)) || n));
  let tipo: TipoReactivo = p.tipo;
  // En la hoja impresa no hay reactivo numérico: el alumno escribe su desarrollo.
  if (tipo === "numerica" && formato !== "plataforma") tipo = "desarrollo";
  switch (tipo) {
    case "opcion_multiple": {
      const opciones = p.opciones.map((o) => limpio(o, 500)).filter(Boolean).slice(0, 8);
      if (opciones.length < 2) return { tipo: "abierto", enunciado, puntos, respuesta: limpio(p.respuesta), lineas: lineas(3) };
      const correcta = Number.isInteger(p.correcta) && p.correcta >= 0 && p.correcta < opciones.length ? p.correcta : 0;
      return { tipo, enunciado, puntos, opciones, correctas: [correcta] };
    }
    case "verdadero_falso": {
      const r = p.respuesta.trim().toUpperCase();
      return { tipo, enunciado, puntos, respuesta: r.startsWith("F") ? "F" : "V" };
    }
    case "completar":
      // Sin corchetes no hay espacios que llenar: queda como respuesta abierta.
      return /\[[^\]]+\]/.test(enunciado) ? { tipo, enunciado, puntos } : { tipo: "abierto", enunciado, puntos, respuesta: limpio(p.respuesta), lineas: lineas(3) };
    case "numerica": {
      const numero = p.respuesta.replace(",", ".").match(/-?\d+(\.\d+)?/)?.[0];
      return numero ? { tipo, enunciado, puntos, respuesta: numero, tolerancia: Math.abs(Number(numero)) * 0.02 || 0.01 } : { tipo: "desarrollo", enunciado, puntos, respuesta: limpio(p.respuesta), lineas: lineas(8) };
    }
    case "desarrollo":
      return { tipo, enunciado, puntos, respuesta: limpio(p.respuesta), lineas: lineas(8) };
    default:
      return { tipo: "abierto", enunciado, puntos, respuesta: limpio(p.respuesta), lineas: lineas(4) };
  }
}

/**
 * Reparte `total` puntos entre los reactivos en proporción a su peso (el que propuso la IA). Sobre
 * 100, puntos enteros; sobre 10, medios puntos. La suma queda exacta (el ajuste va al más pesado).
 */
export function repartirPuntos(pesos: number[], total: number): number[] {
  if (!pesos.length) return [];
  const paso = total >= 50 ? 1 : 0.5;
  const positivos = pesos.map((p) => (Number.isFinite(p) && p > 0 ? p : 0));
  const w = positivos.some((p) => p > 0) ? positivos : pesos.map(() => 1);
  const suma = w.reduce((s, p) => s + p, 0);
  const crudos = w.map((p) => (p / suma) * total);
  const r = crudos.map((x) => Math.max(paso, Math.round(x / paso) * paso));
  const dif = Math.round((total - r.reduce((s, x) => s + x, 0)) / paso);
  // Se corrige de paso en paso, empezando por los de mayor peso, sin dejar ninguno en cero.
  const orden = crudos.map((x, i) => ({ x, i })).sort((a, b) => b.x - a.x);
  for (let k = 0, quedan = Math.abs(dif); quedan > 0 && k < orden.length * 50; k++) {
    const i = orden[k % orden.length].i;
    if (dif > 0) r[i] += paso;
    else if (r[i] - paso >= paso) r[i] -= paso;
    else continue;
    quedan--;
  }
  return r.map((x) => Math.round(x * 100) / 100);
}

/**
 * Secciones del editor a partir de la secuencia: Inicio (para empezar a pensar, objetivo, al
 * terminar podrás, cómo trabajar, recursos y caja de herramientas), una sección por fase y el cierre.
 */
export function secuenciaASecciones(
  s: SecuenciaIA,
  opciones: { formato: FormatoActividad; total: number; enfoque: EnfoqueSecuencia; rotulos: RotulosSecuencia },
): SeccionManual[] {
  const { formato, rotulos } = opciones;
  let n = 0;
  const id = (p: string) => `${p}${++n}`;
  const recuadro = (etiqueta: string, texto: string, color: BloqueManual["color"]): BloqueManual => ({ id: id("b"), tipo: "recuadro", etiqueta, texto: limpio(texto, 4000), color });
  const reactivos: ReactivoManual[] = [];
  const bloqueReactivo = (r: ReactivoManual): BloqueManual => {
    reactivos.push(r);
    return { id: id("q"), tipo: "reactivo", reactivo: r };
  };
  const prediccion = (): ReactivoManual => ({ tipo: "abierto", enunciado: rotulos.tuPrediccion, puntos: 1, respuesta: rotulos.criterioPrediccion, lineas: 3 });

  // Inicio
  const inicio: BloqueManual[] = [];
  if (s.paraEmpezar.trim()) inicio.push(recuadro(rotulos.paraEmpezar, s.paraEmpezar, "ambar"));
  if (s.objetivo.trim()) inicio.push(recuadro(rotulos.objetivo, s.objetivo, "azul"));
  const logros = s.aprendizajes.map((x) => limpio(x, 300)).filter(Boolean).slice(0, 8);
  if (logros.length) inicio.push(recuadro(rotulos.alTerminar, logros.map((x) => `• ${x}`).join("\n"), "verde"));
  const momentos = rotulos.momentos[opciones.enfoque] ?? [];
  const como = [limpio(s.comoTrabajar, 800), momentos.map((m, i) => `**${i + 1} ${m.toUpperCase()}**`).join("   ·   ")].filter(Boolean).join("\n");
  if (como) inicio.push(recuadro(rotulos.comoTrabajar, como, "gris"));
  const recursos = s.recursos.filter((r) => r.nombre.trim() || r.url.trim()).slice(0, 8);
  if (recursos.length) {
    inicio.push({ id: id("b"), tipo: "titulo", texto: rotulos.recursos });
    for (const r of recursos) {
      const texto = [limpio(r.nombre, 120), limpio(r.uso, 300)].filter(Boolean).join(" · ");
      inicio.push(/^https?:\/\/|^[\w-]+\.[\w.-]+\//i.test(r.url.trim()) ? { id: id("b"), tipo: "liga", url: r.url.trim().slice(0, 1000), texto } : { id: id("b"), tipo: "texto", texto: `• ${texto}` });
    }
  }
  const herramientas = s.herramientas.filter((h) => h.concepto.trim() || h.formula.trim()).slice(0, 12);
  if (herramientas.length) {
    inicio.push({ id: id("b"), tipo: "titulo", texto: rotulos.herramientas });
    inicio.push({
      id: id("b"),
      tipo: "tabla",
      tabla: [
        [rotulos.concepto, rotulos.formula, rotulos.nota],
        ...herramientas.map((h) => {
          const f = h.formula.trim().replace(/^\$+|\$+$/g, "");
          return [limpio(h.concepto, 200), f ? `$${f}$` : "", limpio(h.nota, 400)];
        }),
      ],
    });
  }
  const secciones: SeccionManual[] = [{ id: "s1", titulo: limpio(s.preguntaGuia, 120), bloques: inicio }];

  // Fases
  for (const [i, f] of s.fases.slice(0, MAX_FASES).entries()) {
    const bloques: BloqueManual[] = [];
    if (f.subtitulo.trim()) bloques.push({ id: id("b"), tipo: "texto", texto: limpio(f.subtitulo, 400) });
    if (f.prediccion.trim()) {
      bloques.push(recuadro(rotulos.predice, f.prediccion, "morado"));
      bloques.push(bloqueReactivo(prediccion()));
    }
    // Los pasos seguidos sin pregunta van juntos en un solo texto.
    let textos: string[] = [];
    const soltar = () => {
      if (textos.length) bloques.push({ id: id("b"), tipo: "texto", texto: textos.join("\n") });
      textos = [];
    };
    for (const [k, p] of f.pasos.slice(0, MAX_PASOS).entries()) {
      const accion = limpio(p.accion, 120).replace(/[.:]\s*$/, "");
      textos.push(`**${k + 1}. ${accion}.** ${limpio(p.detalle, 1500)}`.trim());
      const tabla = p.tabla.filter((x) => x.some((c) => c.trim())).slice(0, 15);
      if (tabla.length) {
        soltar();
        const columnas = Math.min(6, Math.max(...tabla.map((x) => x.length)));
        bloques.push({ id: id("b"), tipo: "tabla", tabla: tabla.map((x) => Array.from({ length: columnas }, (_, c) => limpio(x[c] ?? "", 300))) });
      }
      for (const q of p.preguntas.slice(0, 3)) {
        const r = reactivoDePregunta(q, formato);
        if (!r) continue;
        soltar();
        bloques.push(bloqueReactivo(r));
      }
    }
    soltar();
    secciones.push({ id: `s${i + 2}`, titulo: `${rotulos.fase} ${i + 1} · ${limpio(f.titulo, 90)}`.slice(0, 120), bloques });
  }

  // Cierre
  const cierre: BloqueManual[] = [];
  if (s.regresa.trim()) {
    cierre.push(recuadro(rotulos.regresa, s.regresa, "ambar"));
    cierre.push(bloqueReactivo({ tipo: "abierto", enunciado: rotulos.responde, puntos: 2, respuesta: "", lineas: 5 }));
  }
  if (s.revision.trim()) cierre.push(recuadro(rotulos.mision, s.revision, "verde"));
  if (s.creditos.trim()) cierre.push({ id: id("b"), tipo: "texto", texto: limpio(s.creditos, 300) });
  if (cierre.length) secciones.push({ id: `s${secciones.length + 1}`, titulo: rotulos.cierre, bloques: cierre });

  // Puntos: proporcionales al peso que propuso la IA, con la suma igual a la escala.
  const puntos = repartirPuntos(
    reactivos.map((r) => r.puntos),
    opciones.total,
  );
  reactivos.forEach((r, i) => (r.puntos = puntos[i]));
  return secciones;
}

/** Estructura (un renglón por sección) para la guía del editor. */
export function estructuraDeSecciones(secciones: SeccionManual[]): string {
  return secciones.map((s) => s.titulo).filter(Boolean).join("\n");
}

/** Indicaciones del sistema para redactar la secuencia (en español; el idioma lo agrega `pedir`). */
export const SISTEMA_SECUENCIA = `Eres un diseñador instruccional experto que ayuda a profesores de secundaria, bachillerato y universidad en México a escribir secuencias didácticas de aprendizaje activo. Redactas la hoja de trabajo que el alumno resuelve en clase, guiada paso a paso.

La secuencia sigue este formato (inspirado en una actividad de aprendizaje activo con simuladores):
- preguntaGuia: una pregunta corta y provocadora que resume el reto de la actividad (por ejemplo "Si gira con rapidez constante… ¿está acelerando?"). Sin comillas.
- paraEmpezar: una situación cotidiana, sorprendente o paradójica (2 a 4 oraciones) que despierte la curiosidad y termine con la pregunta que se resolverá. Puedes cerrar con una línea que anuncie cómo se descubrirá ("Hoy lo descubrirás con…").
- objetivo: el objetivo de aprendizaje en una oración que empiece con un verbo en infinitivo.
- aprendizajes: de 3 a 5 cosas concretas y observables que el alumno podrá hacer al terminar (empiezan con verbo en infinitivo: "Distinguir…", "Calcular…").
- comoTrabajar: una o dos oraciones de cómo trabajar (anotar datos, bosquejos y desarrollos en los espacios; el procedimiento cuenta tanto como el resultado). No enumeres los momentos: el código los agrega.
- recursos: los simuladores, materiales, lecturas o ligas que se usan, con su nombre, para qué fases se usan (uso, por ejemplo "Fase 1") y su url. Usa SOLO las direcciones que dio el profesor o direcciones oficiales que conozcas con certeza (por ejemplo los simuladores de phet.colorado.edu); si no estás seguro, url vacía. Lista vacía si la actividad no necesita recursos.
- herramientas: la "caja de herramientas": de 2 a 6 conceptos, equivalencias o fórmulas clave que el alumno necesitará, cada uno con su fórmula en LaTeX SIN signos $ (por ejemplo "v = \\omega r") y una nota breve de cuándo aplica o qué cuidar. Si la materia no usa fórmulas, pon definiciones o reglas clave con fórmula vacía.
- fases: exactamente el número de fases que pide el profesor, de menor a mayor dificultad, de lo concreto a lo abstracto; la última integra lo aprendido. Cada fase:
  - titulo: corto y atractivo, en forma de pregunta o reto ("¿Qué vector es cuál?").
  - subtitulo: el concepto que se trabaja y el recurso o la parte del recurso que se usa ("Velocidad tangencial y aceleración radial · Ladybug Revolution, pestaña Intro").
  - prediccion: una pregunta para que el alumno prediga ANTES de observar o calcular (cadena vacía si en esa fase no tiene sentido predecir; incluye al menos dos fases con predicción).
  - pasos: de 2 a 6 pasos en orden. accion: verbo en imperativo de una a tres palabras ("Abre el simulador", "Configura", "Observa", "Mide", "Calcula", "Compara", "Bosqueja", "Razona", "Explica"). detalle: la instrucción precisa y verificable (qué botón presionar, qué valor ajustar, qué medir, con unidades). tabla: si el alumno debe registrar datos o clasificar, la tabla con el encabezado en el primer renglón y celdas vacías para llenar; lista vacía si no lleva. preguntas: las preguntas que contesta el alumno en ese paso (0 a 2); no todo paso lleva pregunta.
- regresa: la pregunta para regresar a la situación inicial y responderla con lo aprendido.
- revision: una lista breve de lo que el alumno debe revisar antes de entregar (bosquejos, cálculos con unidades, respuestas completas), en una o dos oraciones.
- creditos: si la actividad se adapta de una fuente que dio el profesor, la atribución breve; si no, cadena vacía.

Preguntas (los tipos que acepta la hoja):
- abierto: explicación, justificación, bosquejo o comparación. respuesta: lo que debe contener una respuesta correcta (criterios). lineas: renglones de espacio (2 a 8; para bosquejos 8 a 12).
- desarrollo: un cálculo con procedimiento. Pide primero convertir unidades si hace falta. respuesta: el resultado final con unidades, en LaTeX entre $…$. lineas: 6 a 14.
- opcion_multiple: opciones sin letra (de 3 a 5) y correcta: el índice desde 0 de la opción correcta.
- verdadero_falso: una afirmación; respuesta "V" o "F".
- completar: el enunciado con la respuesta de cada espacio entre corchetes, por ejemplo "La rapidez tangencial es $v = $ [12] cm/s". Sin corchetes no se puede calificar.
- numerica: un número que se califica solo (solo si se indicó que la actividad es en plataforma); respuesta: solo el número.
- En los tipos que no usan opciones, opciones lista vacía y correcta 0; en los que no usan lineas, lineas 0.
- puntos: el peso relativo de la pregunta (1 a 10): más peso a cálculos y explicaciones que integran conceptos. El código los ajusta a la escala de la actividad.
- Expresiones matemáticas en LaTeX entre $…$ en los textos (no en herramientas.formula).

Reglas:
- Escribe para el alumno, en segunda persona del singular, claro y motivador, sin relleno.
- Todo debe poder hacerse en el tiempo indicado por el profesor.
- No pidas datos personales del alumno (nombre, matrícula) ni incluyas espacios para ellos: la hoja ya los trae.
- Respeta los recursos, el enfoque, el número de fases y los temas que indique el profesor. No inventes ligas.`;

/** Mensaje para la IA con lo que pidió el profesor. */
export function peticionSecuencia(d: {
  titulo: string;
  materia: string;
  peticion: string;
  recursos: string;
  enfoque: EnfoqueSecuencia;
  momentos: string[];
  fases: number;
  minutos: number;
  formato: FormatoActividad;
  temario?: string;
}): string {
  return [
    `Materia: ${d.materia}`,
    `Título de la actividad: ${d.titulo}`,
    `Lo que quiere el profesor: ${d.peticion.trim() || "(solo el título)"}`,
    `Recursos que indicó el profesor (simuladores, ligas o materiales): ${d.recursos.trim() || "ninguno; propón los adecuados solo si conoces su dirección oficial"}`,
    `Enfoque: ${d.enfoque}. Momentos de trabajo de cada fase: ${d.momentos.join(" → ")}.`,
    `Número de fases: ${d.fases}`,
    `Duración de la clase: ${d.minutos} minutos`,
    d.formato === "plataforma" ? "La actividad se contesta en la plataforma (computadora o celular); puedes usar preguntas numéricas." : "La actividad se imprime y el alumno la contesta a mano (no uses preguntas numéricas).",
    d.temario ?? "",
    "Redacta la secuencia didáctica.",
  ]
    .filter(Boolean)
    .join("\n");
}
