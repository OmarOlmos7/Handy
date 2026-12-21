// "Juega con Pascal" (herramienta del profesor): concurso de preguntas que se proyecta en el salón
// y que los alumnos contestan desde su teléfono con un apodo. Aquí van los tipos, la validación y
// TODO el cálculo de puntos (base por acierto, bono de esfuerzo con curva normal y racha), el
// marcador, la carrera hacia la portería y las insignias del juego. El guardado está en
// juegos-servidor.ts.

export const MIN_OPCIONES_JUEGO = 2;
export const MAX_OPCIONES_JUEGO = 4;
export const MAX_PREGUNTAS_JUEGO = 40;
export const MAX_PREGUNTA_JUEGO = 250;
export const MAX_OPCION_JUEGO = 80;
export const MAX_TITULO_JUEGO = 120;
export const MAX_ALIAS = 18;
export const MAX_JUGADORES = 120;
/** Segundos que puede durar una pregunta (el profesor elige uno). */
export const TIEMPOS = [20, 30, 45, 60, 90, 120, 180] as const;
export const TIEMPO_OMISION = 45;

/** Puntos por contestar bien. */
export const PUNTOS_ACIERTO = 100;
/** Bono de esfuerzo: bolsa por pregunta (reparto "bolsa") o tope por alumno (reparto "campana"). */
export const PUNTOS_ESFUERZO = 100;
/** Percentil del tiempo de los que acertaron donde se centra la campana (pedido de Omar: 40 %). */
export const PERCENTIL_ESFUERZO = 0.4;
/** Bono de racha por acierto seguido: 2.º seguido +10, 3.º +20, 4.º en adelante +30. */
export const PASO_RACHA = 10;
export const TOPE_RACHA = 30;
/** Margen para respuestas que llegan justo al terminar el tiempo (red lenta del salón). */
export const GRACIA_MS = 1500;

/**
 * Cómo se reparte el bono de esfuerzo de cada pregunta:
 * - "bolsa": 100 puntos por pregunta repartidos entre quienes acertaron, según la campana (la
 *   propuesta original de Omar). Con grupos grandes el bono por alumno es pequeño.
 * - "campana": cada alumno que acierta gana hasta 100 según qué tan cerca quedó del centro de la
 *   campana (recomendado: el esfuerzo pesa igual que el acierto y no se diluye en grupos grandes).
 */
export type Reparto = "bolsa" | "campana";

export interface PreguntaJuego {
  id: string;
  pregunta: string;
  /** 2 a 4 opciones; cada una con su color y figura en pantalla y teléfono. */
  opciones: string[];
  /** Índice de la opción correcta. */
  correcta: number;
  segundos: number;
  /** Material para ilustrar la pregunta: imágenes, texto, ecuaciones (LaTeX) o un video corto. */
  anexos?: AnexoJuego[];
}

export const TIPOS_ANEXO = ["imagen", "texto", "ecuacion", "video"] as const;
export type TipoAnexo = (typeof TIPOS_ANEXO)[number];

export interface AnexoJuego {
  tipo: TipoAnexo;
  /** Imagen y video: nombre del archivo en la carpeta del juego. Texto: el texto. Ecuación: LaTeX. */
  valor: string;
}

export const MAX_ANEXOS = 4;
export const MAX_TEXTO_ANEXO = 600;
export const MAX_ECUACION = 400;
/** Video corto: hasta 40 MB (alrededor de un minuto grabado con el teléfono). */
export const MAX_VIDEO_MB = 40;
export const NOMBRE_ARCHIVO_JUEGO = /^[a-z0-9-]{6,40}\.(webp|mp4|webm)$/i;

/** Limpia los anexos de una pregunta: tipos válidos, largos, nombres de archivo y un solo video. */
export function limpiarAnexos(entrada: unknown): AnexoJuego[] {
  if (!Array.isArray(entrada)) return [];
  const salida: AnexoJuego[] = [];
  for (const crudo of entrada) {
    if (salida.length >= MAX_ANEXOS) break;
    if (!crudo || typeof crudo !== "object") continue;
    const a = crudo as Record<string, unknown>;
    const tipo = TIPOS_ANEXO.includes(a.tipo as TipoAnexo) ? (a.tipo as TipoAnexo) : undefined;
    if (!tipo || typeof a.valor !== "string") continue;
    if (tipo === "imagen" && !/\.webp$/i.test(a.valor)) continue;
    if (tipo === "video" && (!/\.(mp4|webm)$/i.test(a.valor) || salida.some((x) => x.tipo === "video"))) continue;
    if ((tipo === "imagen" || tipo === "video") && !NOMBRE_ARCHIVO_JUEGO.test(a.valor)) continue;
    const valor = tipo === "texto" ? a.valor.replace(/\r/g, "").slice(0, MAX_TEXTO_ANEXO) : tipo === "ecuacion" ? a.valor.replace(/\r/g, "").slice(0, MAX_ECUACION) : a.valor;
    salida.push({ tipo, valor });
  }
  return salida;
}

/** Anexos que sí se muestran (sin textos ni ecuaciones vacíos). */
export const anexosVisibles = (anexos: AnexoJuego[] | undefined) => (anexos ?? []).filter((a) => a.valor.trim());

/** Archivos (imágenes y video) que usa un juego. */
export const archivosDeJuego = (preguntas: PreguntaJuego[]) => preguntas.flatMap((p) => (p.anexos ?? []).filter((a) => a.tipo === "imagen" || a.tipo === "video").map((a) => a.valor));

/** Dirección pública de un archivo del juego. */
export const urlArchivoJuego = (codigo: string, nombre: string) => `/api/juegos/${codigo}/archivo/${nombre}`;

export type Fase = "sala" | "pregunta" | "respuesta" | "carrera" | "final";

export interface EnVivoJuego {
  fase: Fase;
  /** Pregunta actual (en "sala" es 0 y aún no se muestra). */
  indice: number;
  /** Cuándo se abrió la pregunta actual (los tiempos se miden en el servidor desde aquí). */
  abiertaEn?: string;
  iniciado: string;
}

export interface Juego {
  /** Código de 6 dígitos con el que entran los alumnos; también identifica el juego. */
  id: string;
  profesorId: string;
  titulo: string;
  creado: string;
  actualizado: string;
  preguntas: PreguntaJuego[];
  reparto: Reparto;
  /** Bono por respuestas correctas seguidas. */
  racha: boolean;
  enVivo?: EnVivoJuego;
}

export interface Jugador {
  /** Identificador al azar que guarda el teléfono; no contiene datos personales. */
  id: string;
  alias: string;
  unido: string;
}

export interface RespuestaJuego {
  preguntaId: string;
  jugador: string;
  opcion: number;
  /** Milisegundos desde que se abrió la pregunta (medidos en el servidor). */
  ms: number;
  en: string;
}

// ───────────────────────────── Validación ─────────────────────────────

const recortar = (s: unknown, max: number) => (typeof s === "string" ? s.replace(/\s+/g, " ").trim().slice(0, max) : "");

export function nuevaPreguntaJuego(id: string): PreguntaJuego {
  return { id, pregunta: "", opciones: ["", "", "", ""], correcta: 0, segundos: TIEMPO_OMISION };
}

/** Limpia lo que manda el editor antes de guardarlo. */
export function limpiarPreguntas(entrada: unknown): PreguntaJuego[] {
  if (!Array.isArray(entrada)) return [];
  const vistos = new Set<string>();
  const salida: PreguntaJuego[] = [];
  for (const crudo of entrada.slice(0, MAX_PREGUNTAS_JUEGO)) {
    if (!crudo || typeof crudo !== "object") continue;
    const p = crudo as Record<string, unknown>;
    const id = typeof p.id === "string" && /^[a-z0-9-]{4,40}$/i.test(p.id) ? p.id : "";
    if (!id || vistos.has(id)) continue;
    vistos.add(id);
    const opciones = Array.isArray(p.opciones) ? p.opciones.slice(0, MAX_OPCIONES_JUEGO).map((o) => recortar(o, MAX_OPCION_JUEGO)) : [];
    while (opciones.length < MIN_OPCIONES_JUEGO) opciones.push("");
    const correcta = typeof p.correcta === "number" && Number.isInteger(p.correcta) && p.correcta >= 0 && p.correcta < opciones.length ? p.correcta : 0;
    const segundos = TIEMPOS.includes(p.segundos as (typeof TIEMPOS)[number]) ? (p.segundos as number) : TIEMPO_OMISION;
    const pregunta = typeof p.pregunta === "string" ? p.pregunta.replace(/\r/g, "").slice(0, MAX_PREGUNTA_JUEGO) : "";
    const anexos = limpiarAnexos(p.anexos);
    salida.push({ id, pregunta, opciones, correcta, segundos, ...(anexos.length ? { anexos } : {}) });
  }
  return salida;
}

/** Preguntas que ya se pueden jugar: con texto, al menos dos opciones escritas y la correcta escrita. */
export function preguntasJugables(preguntas: PreguntaJuego[]): PreguntaJuego[] {
  return preguntas.filter((p) => p.pregunta.trim() && p.opciones.filter((o) => o.trim()).length >= MIN_OPCIONES_JUEGO && p.opciones[p.correcta]?.trim());
}

/** Problemas de una pregunta para avisar en el editor ("" si está lista). */
export function faltaEnPregunta(p: PreguntaJuego): string {
  if (!p.pregunta.trim()) return "Falta escribir la pregunta.";
  if (p.opciones.filter((o) => o.trim()).length < MIN_OPCIONES_JUEGO) return "Escribe al menos dos opciones.";
  if (!p.opciones[p.correcta]?.trim()) return "Marca como correcta una opción escrita.";
  return "";
}

// Palabras que no se aceptan como apodo (lista corta; el profesor puede sacar a quien sea).
const GROSERIAS = ["puto", "puta", "pendej", "verga", "chinga", "culero", "cabron", "mierda", "joto", "naco", "idiota", "estupid", "pito", "culo", "fuck", "shit", "bitch"];

/** Limpia el apodo que escribe el alumno. Devuelve "" si no se acepta. */
export function limpiarAlias(entrada: unknown): string {
  const alias = recortar(entrada, 40)
    .replace(/[^\p{L}\p{N} ._-]/gu, "")
    .trim()
    .slice(0, MAX_ALIAS);
  if (alias.length < 2) return "";
  const llano = alias
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z]/g, "");
  return GROSERIAS.some((g) => llano.includes(g)) ? "" : alias;
}

/** Apodo sin repetir en el juego: si ya existe agrega 2, 3… */
export function aliasLibre(alias: string, jugadores: Jugador[], propio?: string): string {
  const usados = new Set(jugadores.filter((j) => j.id !== propio).map((j) => j.alias.toLocaleLowerCase("es")));
  if (!usados.has(alias.toLocaleLowerCase("es"))) return alias;
  for (let n = 2; n < 1000; n++) {
    const otro = `${alias.slice(0, MAX_ALIAS - String(n).length - 1)} ${n}`;
    if (!usados.has(otro.toLocaleLowerCase("es"))) return otro;
  }
  return alias;
}

/** Registra o actualiza la respuesta de un jugador (la primera respuesta es la que cuenta). */
export function registrarRespuestaJuego(lista: RespuestaJuego[], r: RespuestaJuego): RespuestaJuego[] {
  if (lista.some((x) => x.preguntaId === r.preguntaId && x.jugador === r.jugador)) return lista;
  return [...lista, r];
}

/** Milisegundos que quedan de la pregunta abierta (0 si ya terminó). */
export function msRestantes(p: Pick<PreguntaJuego, "segundos">, abiertaEn: string | undefined, ahora = Date.now()): number {
  if (!abiertaEn) return 0;
  return Math.max(0, Date.parse(abiertaEn) + p.segundos * 1000 - ahora);
}

// ───────────────────────────── Puntos ─────────────────────────────

/** Percentil p (0-1) con interpolación lineal. */
export function percentil(valores: number[], p: number): number {
  if (!valores.length) return 0;
  const v = [...valores].sort((a, b) => a - b);
  const pos = (v.length - 1) * Math.min(Math.max(p, 0), 1);
  const abajo = Math.floor(pos);
  const arriba = Math.ceil(pos);
  return v[abajo] + (v[arriba] - v[abajo]) * (pos - abajo);
}

/**
 * Centro (μ) y anchura (σ) de la campana de esfuerzo, en segundos, a partir de los tiempos de
 * quienes acertaron. μ es el percentil 40. σ es la dispersión robusta (rango intercuartil / 1.349,
 * que equivale a la desviación estándar en una normal), con un piso de 8 % del tiempo de la
 * pregunta (mínimo 2 s) para que grupos que contestan casi igual no queden castigados.
 */
export function campana(tiempos: number[], segundos: number): { mu: number; sigma: number } {
  const mu = percentil(tiempos, PERCENTIL_ESFUERZO);
  const piso = Math.max(2, segundos * 0.08);
  const iqr = percentil(tiempos, 0.75) - percentil(tiempos, 0.25);
  return { mu, sigma: Math.max(piso, iqr / 1.349) };
}

/** Altura de la campana (0-1) para un tiempo t. */
export const pesoCampana = (t: number, mu: number, sigma: number) => Math.exp(-((t - mu) ** 2) / (2 * sigma ** 2));

/** Reparte `total` entero según pesos, con residuo mayor (la suma da exactamente `total`). */
export function repartirEntero(pesos: number[], total: number): number[] {
  const suma = pesos.reduce((a, b) => a + b, 0);
  if (!pesos.length || suma <= 0) return pesos.map(() => 0);
  const exactos = pesos.map((w) => (w / suma) * total);
  const base = exactos.map(Math.floor);
  let faltan = total - base.reduce((a, b) => a + b, 0);
  const orden = exactos.map((x, i) => ({ i, resto: x - Math.floor(x) })).sort((a, b) => b.resto - a.resto || a.i - b.i);
  for (const { i } of orden) {
    if (faltan <= 0) break;
    base[i]++;
    faltan--;
  }
  return base;
}

export interface PuntosRespuesta {
  jugador: string;
  opcion: number;
  correcta: boolean;
  segundos: number;
  acierto: number;
  esfuerzo: number;
  racha: number;
  total: number;
}

export interface ResultadoPregunta {
  preguntaId: string;
  respuestas: PuntosRespuesta[];
  conteos: number[];
  mu: number;
  sigma: number;
}

/**
 * Puntos de una pregunta (sin racha; la racha depende de las preguntas anteriores y la suma
 * `marcador`). Acierto = 100. Esfuerzo según la curva normal centrada en el percentil 40 del
 * tiempo de los que acertaron: no gana más quien contesta más rápido, sino quien se toma el tiempo
 * que se tomó la mayoría para pensar; las respuestas al aventón (muy rápidas) ganan poco bono.
 */
export function puntuarPregunta(p: PreguntaJuego, respuestas: RespuestaJuego[], reparto: Reparto): ResultadoPregunta {
  const propias = respuestas.filter((r) => r.preguntaId === p.id && r.ms <= p.segundos * 1000 + GRACIA_MS);
  const conteos = p.opciones.map((_, i) => propias.filter((r) => r.opcion === i).length);
  const buenas = propias.filter((r) => r.opcion === p.correcta);
  const tiempos = buenas.map((r) => Math.min(r.ms, p.segundos * 1000) / 1000);
  const { mu, sigma } = campana(tiempos, p.segundos);
  const pesos = tiempos.map((t) => pesoCampana(t, mu, sigma));
  const bonos = reparto === "bolsa" ? repartirEntero(pesos, PUNTOS_ESFUERZO) : pesos.map((w) => Math.round(PUNTOS_ESFUERZO * w));
  const bonoDe = new Map(buenas.map((r, i) => [r.jugador, bonos[i]]));
  return {
    preguntaId: p.id,
    conteos,
    mu,
    sigma,
    respuestas: propias.map((r) => {
      const correcta = r.opcion === p.correcta;
      const acierto = correcta ? PUNTOS_ACIERTO : 0;
      const esfuerzo = correcta ? (bonoDe.get(r.jugador) ?? 0) : 0;
      return { jugador: r.jugador, opcion: r.opcion, correcta, segundos: Math.round(r.ms / 100) / 10, acierto, esfuerzo, racha: 0, total: acierto + esfuerzo };
    }),
  };
}

/** Bono por la n-ésima respuesta correcta seguida (1.ª = 0). */
export const bonoRacha = (seguidas: number) => Math.min(Math.max(seguidas - 1, 0) * PASO_RACHA, TOPE_RACHA);

export interface FilaMarcador {
  jugador: string;
  alias: string;
  puntos: number;
  aciertos: number;
  esfuerzo: number;
  rachaActual: number;
  mejorRacha: number;
  /** Lo que ganó en la última pregunta puntuada. */
  ultima?: PuntosRespuesta;
  lugar: number;
  /** Lugar antes de la última pregunta (para las flechas ▲▼). */
  lugarAnterior: number;
  /** 0 a 1: avance en la cancha (1 = gol). */
  avance: number;
  avanceAnterior: number;
}

function ordenar<T extends { jugador: string; alias: string; puntos: number; aciertos: number }>(filas: T[]): T[] {
  return [...filas].sort((a, b) => b.puntos - a.puntos || b.aciertos - a.aciertos || a.alias.localeCompare(b.alias, "es"));
}

/** Lugares con empates (1, 2, 2, 4…). */
function lugares<T extends { puntos: number; aciertos: number; jugador: string }>(orden: T[]): Map<string, number> {
  const m = new Map<string, number>();
  orden.forEach((f, i) => {
    const prev = orden[i - 1];
    m.set(f.jugador, prev && prev.puntos === f.puntos && prev.aciertos === f.aciertos ? m.get(prev.jugador)! : i + 1);
  });
  return m;
}

/**
 * Marcador después de puntuar las primeras `hechas` preguntas. El avance en la cancha es
 * (preguntas jugadas / total) × (puntos / puntos del líder): el líder avanza parejo y anota gol
 * en la última pregunta; los demás quedan atrás en proporción a sus puntos.
 */
export function marcador(juego: Pick<Juego, "preguntas" | "reparto" | "racha">, jugadores: Jugador[], respuestas: RespuestaJuego[], hechas: number): FilaMarcador[] {
  const preguntas = juego.preguntas.slice(0, Math.max(0, hechas));
  const total = Math.max(1, juego.preguntas.length);
  const estado = new Map(jugadores.map((j) => [j.id, { jugador: j.id, alias: j.alias, puntos: 0, aciertos: 0, esfuerzo: 0, rachaActual: 0, mejorRacha: 0, ultima: undefined as PuntosRespuesta | undefined }]));
  let antes = new Map<string, number>();
  let antesAvance = new Map<string, number>();
  const avanceDe = (k: number) => {
    const lider = Math.max(0, ...[...estado.values()].map((e) => e.puntos));
    return new Map([...estado.values()].map((e) => [e.jugador, lider > 0 ? (k / total) * (e.puntos / lider) : 0]));
  };
  preguntas.forEach((p, k) => {
    if (k === preguntas.length - 1) {
      antes = lugares(ordenar([...estado.values()]));
      antesAvance = avanceDe(k);
    }
    const r = puntuarPregunta(p, respuestas, juego.reparto);
    const porJugador = new Map(r.respuestas.map((x) => [x.jugador, x]));
    for (const e of estado.values()) {
      const x = porJugador.get(e.jugador);
      if (x?.correcta) {
        e.rachaActual++;
        e.mejorRacha = Math.max(e.mejorRacha, e.rachaActual);
        const racha = juego.racha ? bonoRacha(e.rachaActual) : 0;
        e.ultima = { ...x, racha, total: x.total + racha };
        e.puntos += e.ultima.total;
        e.aciertos++;
        e.esfuerzo += x.esfuerzo;
      } else {
        e.rachaActual = 0;
        e.ultima = x;
      }
    }
  });
  const orden = ordenar([...estado.values()]);
  const ahora = lugares(orden);
  const avance = avanceDe(preguntas.length);
  return orden.map((e) => {
    const lugar = ahora.get(e.jugador)!;
    return { ...e, lugar, lugarAnterior: antes.get(e.jugador) ?? lugar, avance: avance.get(e.jugador) ?? 0, avanceAnterior: antesAvance.get(e.jugador) ?? 0 };
  });
}

/** Puntos máximos posibles por pregunta con la configuración del juego (para explicarlo). */
export function maximoPorPregunta(juego: Pick<Juego, "racha">): number {
  return PUNTOS_ACIERTO + PUNTOS_ESFUERZO + (juego.racha ? TOPE_RACHA : 0);
}

// ───────────────────────────── Insignias del juego ─────────────────────────────

export interface InsigniaJuego {
  clave: "oro" | "plata" | "bronce" | "pensador" | "racha" | "perfecto" | "constancia";
  nombre: string;
  detalle: string;
  /** Glifo de iconos-logros y color de COLORES_INSIGNIA. */
  icono: string;
  color: string;
  jugadores: string[];
}

/** Insignias al terminar: podio, más bono de esfuerzo, racha más larga, todo correcto y constancia. */
export function insigniasJuego(filas: FilaMarcador[], totalPreguntas: number): InsigniaJuego[] {
  const salida: InsigniaJuego[] = [];
  const conLugar = (n: number) => filas.filter((f) => f.lugar === n && f.puntos > 0).map((f) => f.jugador);
  const podio: [InsigniaJuego["clave"], string, string, string][] = [
    ["oro", "Campeón del partido", "1.er lugar", "dorado"],
    ["plata", "Subcampeón", "2.º lugar", "azul"],
    ["bronce", "Tercer lugar", "3.er lugar", "naranja"],
  ];
  podio.forEach(([clave, nombre, detalle, color], i) => {
    const js = conLugar(i + 1);
    if (js.length) salida.push({ clave, nombre, detalle, icono: i === 0 ? "trofeo" : "medalla", color, jugadores: js });
  });
  const maxEsfuerzo = Math.max(0, ...filas.map((f) => f.esfuerzo));
  if (maxEsfuerzo > 0)
    salida.push({ clave: "pensador", nombre: "Mente de campeón", detalle: `Más puntos de esfuerzo (${maxEsfuerzo})`, icono: "foco", color: "morado", jugadores: filas.filter((f) => f.esfuerzo === maxEsfuerzo).map((f) => f.jugador) });
  const maxRacha = Math.max(0, ...filas.map((f) => f.mejorRacha));
  if (maxRacha >= 3)
    salida.push({ clave: "racha", nombre: "Racha imparable", detalle: `${maxRacha} aciertos seguidos`, icono: "fenix", color: "rojo", jugadores: filas.filter((f) => f.mejorRacha === maxRacha).map((f) => f.jugador) });
  if (totalPreguntas >= 3) {
    const perfectos = filas.filter((f) => f.aciertos === totalPreguntas).map((f) => f.jugador);
    if (perfectos.length) salida.push({ clave: "perfecto", nombre: "Puntería perfecta", detalle: "Todas correctas", icono: "diana", color: "verde", jugadores: perfectos });
  }
  return salida;
}

// ───────────────────────────── Vistas ─────────────────────────────

/** Código de 6 dígitos que no esté en uso. */
export function nuevoCodigoJuego(enUso: Set<string>, azar: () => number = Math.random): string {
  for (let i = 0; i < 1000; i++) {
    const codigo = String(100000 + Math.floor(azar() * 900000));
    if (!enUso.has(codigo)) return codigo;
  }
  throw new Error("Sin códigos libres");
}

export const codigoLegibleJuego = (codigo: string) => codigo.replace(/^(\d{3})(\d{3})$/, "$1 $2");

/** Lo que ve el teléfono del alumno (sin la respuesta correcta mientras la pregunta está abierta). */
export interface VistaJugador {
  titulo: string;
  fase: Fase | "espera";
  indice: number;
  total: number;
  unido: boolean;
  alias?: string;
  pregunta?: { id: string; texto: string; opciones: string[]; msRestantes: number; segundos: number; anexos?: AnexoJuego[] };
  /** Su respuesta a la pregunta actual (si ya contestó). */
  contesto?: number;
  /** Desde "respuesta": la correcta y lo que ganó. */
  correcta?: number;
  ganado?: PuntosRespuesta;
  lugar?: number;
  puntos?: number;
  jugadores?: number;
}

export function vistaJugador(j: Juego, jugadores: Jugador[], respuestas: RespuestaJuego[], jugadorId: string, ahora = Date.now()): VistaJugador {
  const yo = jugadores.find((x) => x.id === jugadorId);
  const base: VistaJugador = { titulo: j.titulo, fase: j.enVivo?.fase ?? "espera", indice: j.enVivo?.indice ?? 0, total: j.preguntas.length, unido: Boolean(yo), alias: yo?.alias, jugadores: jugadores.length };
  const ev = j.enVivo;
  if (!ev || !yo) return base;
  const p = j.preguntas[ev.indice];
  if (ev.fase === "pregunta" && p) {
    const mia = respuestas.find((r) => r.preguntaId === p.id && r.jugador === yo.id);
    return { ...base, pregunta: { id: p.id, texto: p.pregunta, opciones: p.opciones, msRestantes: msRestantes(p, ev.abiertaEn, ahora), segundos: p.segundos, anexos: anexosVisibles(p.anexos) }, contesto: mia?.opcion };
  }
  if (ev.fase === "sala") return base;
  const hechas = ev.fase === "final" ? j.preguntas.length : ev.indice + 1;
  const filas = marcador(j, jugadores, respuestas, hechas);
  const fila = filas.find((f) => f.jugador === yo.id);
  const mia = p ? respuestas.find((r) => r.preguntaId === p.id && r.jugador === yo.id) : undefined;
  return {
    ...base,
    ...(p && ev.fase !== "final" ? { pregunta: { id: p.id, texto: p.pregunta, opciones: p.opciones, msRestantes: 0, segundos: p.segundos }, correcta: p.correcta, contesto: mia?.opcion, ganado: fila?.ultima && mia ? fila.ultima : undefined } : {}),
    lugar: fila?.lugar,
    puntos: fila?.puntos,
  };
}
