// Catálogo de tipos de actividad de la planeación académica (pedido de Omar, 2026-12-15): el
// profesor marca en la sección 4 de Nueva planeación qué tipos se ofrecen en la columna
// "Actividades IA" de la tabla, y cada tipo tiene sus propias opciones (reactivos, duración…).
// Aquí se validan las opciones y se arma el texto que recibe la IA; la IA solo redacta.

export const TIPOS_CATALOGO = [
  "tarea",
  "actividad",
  "quiz",
  "examen",
  "diagnostico",
  "lectura",
  "ejercicios",
  "contenido",
  "practica",
  "laboratorio",
  "repaso",
  "proyecto",
  "reto",
  "situacion",
  "secuencia",
  "ensayo",
  "otro",
] as const;

export type TipoCatalogo = (typeof TIPOS_CATALOGO)[number];

/** Lo que queda marcado al abrir Nueva planeación (y en planeaciones de antes del catálogo). */
export const CATALOGO_INICIAL: TipoCatalogo[] = ["tarea", "actividad", "examen", "lectura", "ejercicios", "practica"];

/** Actividades con IA que se piden como máximo de un tipo en un renglón (subtema). */
export const MAX_IA_POR_TIPO = 5;

export function esTipoCatalogo(v: unknown): v is TipoCatalogo {
  return typeof v === "string" && (TIPOS_CATALOGO as readonly string[]).includes(v);
}

/** Tipos válidos, sin repetir y en el orden del catálogo. */
export function leerCatalogo(v: unknown): TipoCatalogo[] {
  const lista = Array.isArray(v) ? v : typeof v === "string" ? v.split(",") : [];
  const elegidos = new Set(lista.map((x) => String(x).trim()));
  return TIPOS_CATALOGO.filter((t) => elegidos.has(t));
}

/** Catálogo de una planeación (las de antes del catálogo usan el inicial). */
export function catalogoDe(plan: { catalogo?: string[] }): TipoCatalogo[] {
  return plan.catalogo ? leerCatalogo(plan.catalogo) : CATALOGO_INICIAL;
}

// ---------- Opciones por tipo ----------

export const VALORES = {
  formato: ["manuscrita", "plataforma"],
  tiposReactivo: ["opcion_multiple", "verdadero_falso", "abierta", "numerica", "relacionar", "completar"],
  dificultad: ["basica", "media", "avanzada"],
  modalidad: ["individual", "parejas", "equipos"],
  extension: ["corta", "media", "larga"],
  momentos: ["inicio", "desarrollo", "cierre"],
  reporte: ["cuestionario", "reporte", "bitacora"],
  tipoEnsayo: ["argumentativo", "expositivo", "reflexivo", "critico"],
} as const;

export type ClaveValores = keyof typeof VALORES;
export type ValorOpcion = (typeof VALORES)[ClaveValores][number];

export type CampoOpcion =
  | { clave: "reactivos" | "duracion" | "preguntas" | "sesiones" | "palabras" | "ejemplos"; tipo: "numero"; min: number; max: number; inicial: number }
  | { clave: Exclude<ClaveValores, "tiposReactivo" | "momentos">; tipo: "opcion"; inicial: string }
  | { clave: "tiposReactivo" | "momentos"; tipo: "multiple"; inicial: string[] }
  | { clave: "producto" | "nombre" | "indicaciones"; tipo: "texto"; max: number };

export type ClaveCampo = CampoOpcion["clave"];
export type OpcionesIA = Partial<Record<ClaveCampo, number | string | string[]>>;

const n = (clave: Extract<CampoOpcion, { tipo: "numero" }>["clave"], inicial: number, min: number, max: number): CampoOpcion => ({ clave, tipo: "numero", min, max, inicial });
const op = (clave: Extract<CampoOpcion, { tipo: "opcion" }>["clave"], inicial: string): CampoOpcion => ({ clave, tipo: "opcion", inicial });
const mul = (clave: Extract<CampoOpcion, { tipo: "multiple" }>["clave"], inicial: string[]): CampoOpcion => ({ clave, tipo: "multiple", inicial });
const indicaciones: CampoOpcion = { clave: "indicaciones", tipo: "texto", max: 400 };
const producto: CampoOpcion = { clave: "producto", tipo: "texto", max: 200 };

/** Opciones que ofrece cada tipo de actividad en su ventana (todas con valor inicial sensato). */
export const OPCIONES_TIPO: Record<TipoCatalogo, CampoOpcion[]> = {
  tarea: [op("formato", "manuscrita"), n("reactivos", 5, 1, 30), op("dificultad", "media"), indicaciones],
  actividad: [op("formato", "manuscrita"), n("reactivos", 5, 1, 30), op("modalidad", "individual"), n("duracion", 50, 10, 240), indicaciones],
  quiz: [op("formato", "plataforma"), n("reactivos", 5, 1, 20), mul("tiposReactivo", ["opcion_multiple", "verdadero_falso"]), n("duracion", 15, 5, 60), indicaciones],
  examen: [op("formato", "plataforma"), n("reactivos", 10, 1, 50), mul("tiposReactivo", ["opcion_multiple", "verdadero_falso", "abierta"]), op("dificultad", "media"), n("duracion", 50, 10, 240), indicaciones],
  diagnostico: [op("formato", "plataforma"), n("reactivos", 10, 1, 40), mul("tiposReactivo", ["opcion_multiple"]), op("dificultad", "basica"), indicaciones],
  lectura: [op("extension", "media"), n("preguntas", 5, 1, 15), mul("tiposReactivo", ["opcion_multiple", "abierta"]), indicaciones],
  ejercicios: [op("formato", "manuscrita"), n("reactivos", 10, 1, 40), op("dificultad", "media"), n("ejemplos", 1, 0, 3), indicaciones],
  contenido: [op("extension", "media"), n("preguntas", 3, 1, 15), indicaciones],
  practica: [op("formato", "manuscrita"), n("duracion", 50, 10, 240), op("modalidad", "equipos"), n("reactivos", 5, 1, 20), indicaciones],
  laboratorio: [n("duracion", 100, 20, 300), op("modalidad", "equipos"), op("reporte", "reporte"), indicaciones],
  repaso: [op("formato", "plataforma"), n("reactivos", 10, 1, 40), mul("tiposReactivo", ["opcion_multiple", "abierta", "numerica"]), op("dificultad", "media"), indicaciones],
  proyecto: [op("modalidad", "equipos"), n("sesiones", 6, 1, 30), producto, indicaciones],
  reto: [op("modalidad", "equipos"), n("sesiones", 2, 1, 10), op("dificultad", "avanzada"), producto, indicaciones],
  situacion: [op("modalidad", "equipos"), n("sesiones", 3, 1, 10), op("dificultad", "media"), indicaciones],
  secuencia: [n("sesiones", 3, 1, 15), mul("momentos", ["inicio", "desarrollo", "cierre"]), op("formato", "manuscrita"), indicaciones],
  ensayo: [op("tipoEnsayo", "argumentativo"), n("palabras", 600, 150, 3000), indicaciones],
  otro: [{ clave: "nombre", tipo: "texto", max: 60 }, op("formato", "manuscrita"), n("reactivos", 5, 1, 30), indicaciones],
};

/** Opciones con su valor inicial. */
export function opcionesIniciales(tipo: TipoCatalogo): OpcionesIA {
  const o: OpcionesIA = {};
  for (const c of OPCIONES_TIPO[tipo]) {
    if (c.tipo === "numero") o[c.clave] = c.inicial;
    else if (c.tipo === "opcion") o[c.clave] = c.inicial;
    else if (c.tipo === "multiple") o[c.clave] = [...c.inicial];
    else o[c.clave] = "";
  }
  return o;
}

/** Valida lo que llega del navegador: solo los campos del tipo, números en su rango, valores conocidos. */
export function leerOpciones(tipo: TipoCatalogo, crudo: unknown): OpcionesIA {
  const o = opcionesIniciales(tipo);
  const r = crudo && typeof crudo === "object" ? (crudo as Record<string, unknown>) : {};
  for (const c of OPCIONES_TIPO[tipo]) {
    const v = r[c.clave];
    if (v === undefined) continue;
    if (c.tipo === "numero") {
      const x = Math.round(Number(v));
      if (Number.isFinite(x)) o[c.clave] = Math.max(c.min, Math.min(c.max, x));
    } else if (c.tipo === "opcion") {
      if ((VALORES[c.clave] as readonly string[]).includes(String(v))) o[c.clave] = String(v);
    } else if (c.tipo === "multiple") {
      if (Array.isArray(v)) {
        const validos = VALORES[c.clave] as readonly string[];
        const elegidos = validos.filter((x) => v.map(String).includes(x));
        if (elegidos.length) o[c.clave] = elegidos;
      }
    } else {
      o[c.clave] = String(v).replace(/\s+/g, " ").trim().slice(0, c.max);
    }
  }
  return o;
}

/** Formato de la actividad que se da de alta: en plataforma o a mano (hoja impresa). */
export function formatoDeOpciones(o: OpcionesIA): "plataforma" | "manuscrita" {
  return o.formato === "plataforma" ? "plataforma" : "manuscrita";
}

// Nombres para la IA (las instrucciones a la IA van en español; la actividad sale en el idioma del profesor).
const NOMBRE_TIPO: Record<TipoCatalogo, string> = {
  tarea: "tarea para casa",
  actividad: "actividad de clase",
  quiz: "examen rápido",
  examen: "examen",
  diagnostico: "examen diagnóstico",
  lectura: "lectura con preguntas de comprensión",
  ejercicios: "serie de ejercicios",
  contenido: "material de contenido (texto explicativo)",
  practica: "práctica",
  laboratorio: "práctica de laboratorio",
  repaso: "repaso",
  proyecto: "proyecto",
  reto: "reto",
  situacion: "situación problema",
  secuencia: "secuencia didáctica",
  ensayo: "ensayo",
  otro: "actividad",
};

const NOMBRE_VALOR: Record<string, string> = {
  manuscrita: "a mano en hoja impresa",
  plataforma: "en la plataforma",
  opcion_multiple: "opción múltiple",
  verdadero_falso: "verdadero o falso",
  abierta: "respuesta abierta",
  numerica: "respuesta numérica",
  relacionar: "relacionar columnas",
  completar: "completar espacios",
  basica: "básica",
  media: "media",
  avanzada: "avanzada",
  individual: "individual",
  parejas: "en parejas",
  equipos: "en equipos",
  corta: "corta (unas 300 palabras)",
  larga: "larga (unas 1200 palabras)",
  inicio: "inicio",
  desarrollo: "desarrollo",
  cierre: "cierre",
  cuestionario: "cuestionario de resultados",
  reporte: "reporte formal (objetivo, material, procedimiento, resultados y conclusiones)",
  bitacora: "bitácora de observaciones",
  argumentativo: "argumentativo",
  expositivo: "expositivo",
  reflexivo: "reflexivo",
  critico: "crítico",
};
const valor = (v: string, clave?: ClaveCampo) => (clave === "extension" && v === "media" ? "media (unas 600 palabras)" : (NOMBRE_VALOR[v] ?? v));

/** Texto con lo que eligió el profesor, para el prompt de la IA. */
export function promptOpciones(tipo: TipoCatalogo, o: OpcionesIA): string {
  const partes: string[] = [];
  const nombre = tipo === "otro" && typeof o.nombre === "string" && o.nombre ? o.nombre : NOMBRE_TIPO[tipo];
  partes.push(`Diseña un(a) ${nombre} para este tema.`);
  for (const c of OPCIONES_TIPO[tipo]) {
    const v = o[c.clave];
    if (v === undefined || v === "" || (Array.isArray(v) && v.length === 0)) continue;
    const lista = Array.isArray(v) ? v.map((x) => valor(x)).join(", ") : typeof v === "number" ? String(v) : valor(v, c.clave);
    switch (c.clave) {
      case "formato":
        partes.push(`Se contesta ${lista}.`);
        break;
      case "reactivos":
        partes.push(`Número de reactivos o ejercicios: ${lista}.`);
        break;
      case "tiposReactivo":
        partes.push(`Tipos de reactivo: ${lista}.`);
        break;
      case "dificultad":
        partes.push(`Dificultad: ${lista}.`);
        break;
      case "duracion":
        partes.push(`Duración aproximada: ${lista} minutos.`);
        break;
      case "modalidad":
        partes.push(`Modalidad de trabajo: ${lista}.`);
        break;
      case "extension":
        partes.push(`Extensión del texto: ${lista}. Escribe el texto completo en las instrucciones.`);
        break;
      case "preguntas":
        partes.push(`Preguntas de comprensión sobre el texto: ${lista}.`);
        break;
      case "sesiones":
        partes.push(`Número de sesiones: ${lista}.`);
        break;
      case "momentos":
        partes.push(`Incluye los momentos: ${lista}.`);
        break;
      case "reporte":
        partes.push(`Entrega: ${lista}.`);
        break;
      case "tipoEnsayo":
        partes.push(`Tipo de ensayo: ${lista}.`);
        break;
      case "palabras":
        partes.push(`Extensión pedida al alumno: unas ${lista} palabras.`);
        break;
      case "ejemplos":
        partes.push(v === 0 ? "Sin ejemplos resueltos." : `Incluye ${lista} ejemplo(s) resuelto(s) al inicio.`);
        break;
      case "producto":
        partes.push(`Producto final: ${lista}.`);
        break;
      case "indicaciones":
        partes.push(`Indicaciones del profesor: ${lista}`);
        break;
    }
  }
  return partes.join(" ");
}

// ---------- Instrucciones por tipo de actividad (sección 5 del alta) ----------

/** Lo que entendió la IA de las instrucciones del profesor (sin validar). */
export interface PedidoInstruccionIA {
  /** Números de la tabla ("1.1", "2.3"). */
  puntos: string[];
  tipo: string;
  cantidad: number;
  /** "manuscrita", "plataforma" o "" si no lo dijo. */
  formato: string;
  /** Reactivos, problemas o preguntas de cada actividad; 0 si no lo dijo. */
  reactivos: number;
  tiposReactivo: string[];
  indicaciones: string;
}

/** Actividades con IA que pidió el profesor en sus instrucciones, ya en su renglón de la tabla. */
export interface PedidoInstruccion {
  unidad: number;
  tema: number;
  /** -1 = el tema completo. */
  subtema: number;
  tipo: TipoCatalogo;
  cantidad: number;
  opciones: OpcionesIA;
}

/**
 * Valida lo que entendió la IA y lo pone en los renglones de la tabla: solo números de la tabla y
 * tipos del catálogo; la cantidad entre 1 y el máximo; las opciones con las reglas de cada tipo.
 * El mismo tipo pedido dos veces para el mismo renglón se suma.
 */
export function pedidosDeInstrucciones(crudos: PedidoInstruccionIA[], puntos: { unidad: number; tema: number; subtema: number; numero: string }[]): PedidoInstruccion[] {
  const porNumero = new Map(puntos.map((p) => [p.numero.trim(), p]));
  const salida = new Map<string, PedidoInstruccion>();
  for (const c of crudos ?? []) {
    if (!esTipoCatalogo(c.tipo)) continue;
    const cantidad = Math.max(1, Math.min(MAX_IA_POR_TIPO, Math.round(Number(c.cantidad)) || 1));
    const n = Math.round(Number(c.reactivos)) || 0;
    const opciones = leerOpciones(c.tipo, {
      ...(c.formato === "manuscrita" || c.formato === "plataforma" ? { formato: c.formato } : {}),
      ...(n > 0 ? { reactivos: n, preguntas: n } : {}),
      ...(Array.isArray(c.tiposReactivo) && c.tiposReactivo.length ? { tiposReactivo: c.tiposReactivo } : {}),
      ...(c.indicaciones ? { indicaciones: c.indicaciones } : {}),
    });
    for (const numero of new Set((c.puntos ?? []).map((x) => String(x).trim()))) {
      const p = porNumero.get(numero);
      if (!p) continue;
      const clave = `${p.unidad}|${p.tema}|${p.subtema}|${c.tipo}`;
      const previo = salida.get(clave);
      salida.set(clave, { unidad: p.unidad, tema: p.tema, subtema: p.subtema, tipo: c.tipo, cantidad: Math.min(MAX_IA_POR_TIPO, (previo?.cantidad ?? 0) + cantidad), opciones });
    }
  }
  return [...salida.values()];
}

/** Palabras con que el profesor nombra cada tipo (para leer instrucciones sin IA). */
const PALABRAS_TIPO: [TipoCatalogo, string][] = [
  ["quiz", "quiz(?:z?es)?|quices|ex(?:[aá]men(?:es)?)?\\.? r[aá]pidos?"],
  ["diagnostico", "(?:ex(?:[aá]men(?:es)?)?\\.? )?diagn[oó]stic(?:o|os|a|as)"],
  ["examen", "ex[aá]men(?:es)?"],
  ["tarea", "tareas?"],
  ["lectura", "lecturas?"],
  ["laboratorio", "laboratorios?|pr[aá]cticas? de laboratorio"],
  ["practica", "pr[aá]cticas?"],
  ["repaso", "repasos?"],
  ["proyecto", "proyectos?"],
  ["reto", "retos?"],
  ["ensayo", "ensayos?"],
  ["secuencia", "secuencias?(?: did[aá]cticas?)?"],
  ["situacion", "situaci[oó]n(?:es)? did[aá]cticas?"],
  ["ejercicios", "(?:hojas? de |series? de )?ejercicios"],
  ["actividad", "actividad(?:es)?"],
];
const NUMEROS_ESCRITOS: Record<string, number> = { un: 1, una: 1, uno: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9, diez: 10 };
const NUMERO = "\\d+|un|una|uno|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez";
const leerNumero = (v: string) => NUMEROS_ESCRITOS[v.toLowerCase()] ?? (Number(v) || 0);

/**
 * Respaldo sin IA (si la IA no está disponible o no entendió): lee frases como
 * "En 1.1: 1 tarea con 3 problemas y 1 quiz con 3 ejercicios de desarrollo a mano".
 * Solo reconoce números de la tabla escritos tal cual; lo demás lo deja a la IA.
 */
export function pedidosSinIA(texto: string): PedidoInstruccionIA[] {
  const salida: PedidoInstruccionIA[] = [];
  let puntos: string[] = [];
  const tipos = PALABRAS_TIPO.map(([, p]) => `(?:${p})`).join("|");
  const patron = new RegExp(`(?:^|[^\\p{L}\\d])(${NUMERO})\\s+(${tipos})(?![\\p{L}])`, "giu");
  // Por renglón; dentro del renglón, frases separadas por punto y coma o punto final (no el de "1.1").
  // La sección escrita vale para las frases siguientes del mismo renglón.
  const frases = String(texto ?? "")
    .split("\n")
    .flatMap((renglon) => ["\n", ...renglon.split(/;|\.(?!\d)/)]);
  for (const frase of frases) {
    if (frase === "\n") {
      puntos = [];
      continue;
    }
    const nuevos = [...frase.matchAll(/(?<![\d.])(\d{1,2}\.\d{1,2})(?![\d.]?\d)/g)].map((m) => m[1]);
    if (nuevos.length) puntos = nuevos;
    if (!puntos.length) continue;
    const hallados = [...frase.matchAll(patron)].filter((m) => !/con\s*$/i.test(frase.slice(0, m.index + m[0].indexOf(m[1]))));
    hallados.forEach((m, k) => {
      const palabra = m[2].toLowerCase();
      const tipo = PALABRAS_TIPO.find(([, p]) => new RegExp(`^(?:${p})$`, "iu").test(palabra))?.[0];
      if (!tipo) return;
      const inicio = m.index + m[0].length;
      const resto = frase.slice(inicio, hallados[k + 1]?.index ?? frase.length);
      const items = resto.match(new RegExp(`con\\s+(${NUMERO})\\s+(?:problemas?|ejercicios?|preguntas?|reactivos?|items?|ítems?)`, "iu"));
      const formato = /a mano|manual|manuscrit|en papel|cuaderno|impres/iu.test(resto) ? "manuscrita" : /plataforma|en l[ií]nea|digital/iu.test(resto) ? "plataforma" : "";
      const tiposReactivo = [
        ...(/opci[oó]n m[uú]ltiple/iu.test(resto) ? ["opcion_multiple"] : []),
        ...(/verdadero|falso/iu.test(resto) ? ["verdadero_falso"] : []),
        ...(/desarrollo|problemas?/iu.test(resto) ? ["abierta", "numerica"] : []),
      ];
      salida.push({ puntos, tipo, cantidad: leerNumero(m[1]), formato, reactivos: items ? leerNumero(items[1]) : 0, tiposReactivo, indicaciones: "" });
    });
  }
  return salida;
}
