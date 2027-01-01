// Consultas en vivo (herramienta del profesor): encuestas que se proyectan en el salón y que los
// alumnos contestan desde su teléfono al escanear un código QR, sin cuenta y sin dar su nombre.
// Aquí van los tipos, la validación de respuestas y el cálculo de resultados; el guardado en disco
// está en consultas-servidor.ts.

export const TIPOS_PREGUNTA = ["unica", "multiple", "vf", "sino", "texto", "palabra", "ranking"] as const;
export type TipoPregunta = (typeof TIPOS_PREGUNTA)[number];

/** Una pregunta de la consulta, que se presenta como diapositiva. */
export interface Diapositiva {
  id: string;
  tipo: TipoPregunta;
  pregunta: string;
  /** Nombre del archivo de imagen dentro de la carpeta de la consulta (opcional). */
  imagen?: string;
  /** Opciones de respuesta (opción única, múltiple y ranking). V/F y sí/no usan las del idioma. */
  opciones: string[];
  /**
   * Imagen de cada opción (opción única y múltiple), en el mismo orden que `opciones`; "" = sin
   * imagen. Se muestra arriba de la opción en la pantalla del salón y en el teléfono.
   */
  imagenesOpciones?: string[];
}

/** Lo que se está proyectando cuando la consulta está en vivo. */
export interface EstadoEnVivo {
  /** Diapositiva actual. */
  indice: number;
  /** Recibe respuestas de los alumnos. */
  abierta: boolean;
  /** Muestra los resultados en la pantalla del salón. */
  resultados: boolean;
  iniciada: string;
}

export interface Consulta {
  /** Código de 6 dígitos con el que entran los alumnos; también identifica la consulta. */
  id: string;
  profesorId: string;
  titulo: string;
  creada: string;
  actualizada: string;
  diapositivas: Diapositiva[];
  enVivo?: EstadoEnVivo;
}

/** Valor de una respuesta según el tipo: índice, índices, texto, palabras u orden de opciones. */
export type ValorRespuesta = number | number[] | string | string[];

export interface RespuestaConsulta {
  diapositivaId: string;
  /** Identificador al azar que guarda el teléfono del alumno; no contiene datos personales. */
  participante: string;
  valor: ValorRespuesta;
  en: string;
}

export const MAX_DIAPOSITIVAS = 40;
export const MIN_OPCIONES = 2;
export const MAX_OPCIONES = 8;
export const MAX_PREGUNTA = 300;
export const MAX_OPCION = 80;
export const MAX_TEXTO = 200;
export const MAX_PALABRA = 25;
export const MAX_PALABRAS = 3;
export const MAX_TITULO = 120;

/** Tipos que el alumno contesta eligiendo entre opciones fijas o escritas por el profesor. */
export const conOpciones = (tipo: TipoPregunta) => tipo === "unica" || tipo === "multiple" || tipo === "ranking";
/** Tipos cuyas opciones pueden llevar imagen. */
export const conImagenEnOpciones = (tipo: TipoPregunta) => tipo === "unica" || tipo === "multiple";

/** Imagen de la opción i ("" si no tiene o el tipo no las usa). */
export function imagenDeOpcion(d: Pick<Diapositiva, "tipo" | "imagenesOpciones">, i: number): string {
  return conImagenEnOpciones(d.tipo) ? (d.imagenesOpciones?.[i] ?? "") : "";
}

/** Ajusta las imágenes de las opciones al número de opciones (y las quita si todas están vacías). */
export function ajustarImagenesOpciones(d: Diapositiva): Diapositiva {
  const { imagenesOpciones, ...resto } = d;
  if (!conImagenEnOpciones(d.tipo) || !imagenesOpciones?.some(Boolean)) return resto;
  const lista = d.opciones.map((_, i) => imagenesOpciones[i] ?? "");
  return lista.some(Boolean) ? { ...resto, imagenesOpciones: lista } : resto;
}

/** Nombres de archivo de imagen que usa una pregunta (la suya y las de sus opciones). */
export function imagenesDe(d: Diapositiva): string[] {
  return [d.imagen ?? "", ...(d.imagenesOpciones ?? [])].filter(Boolean);
}

/** Tipos con dos opciones fijas (las pone el idioma del profesor). */
export const deDosOpciones = (tipo: TipoPregunta) => tipo === "vf" || tipo === "sino";

/** Las opciones que ve el alumno: las fijas de V/F y sí/no o las que escribió el profesor. */
export function opcionesDe(d: Pick<Diapositiva, "tipo" | "opciones">, fijas: { vf: [string, string]; sino: [string, string] }): string[] {
  if (d.tipo === "vf") return fijas.vf;
  if (d.tipo === "sino") return fijas.sino;
  if (conOpciones(d.tipo)) return d.opciones;
  return [];
}

export function nuevaDiapositiva(id: string, tipo: TipoPregunta = "unica"): Diapositiva {
  return { id, tipo, pregunta: "", opciones: conOpciones(tipo) ? ["", ""] : [] };
}

/** Cambia el tipo de una pregunta conservando lo que se pueda (pregunta, imagen y opciones). */
export function cambiarTipo(d: Diapositiva, tipo: TipoPregunta): Diapositiva {
  if (!conOpciones(tipo)) return { ...d, tipo };
  const opciones = d.opciones.length >= MIN_OPCIONES ? d.opciones : [...d.opciones, "", ""].slice(0, Math.max(MIN_OPCIONES, d.opciones.length));
  return { ...d, tipo, opciones };
}

const recortar = (s: unknown, max: number) => (typeof s === "string" ? s.replace(/\s+/g, " ").trim().slice(0, max) : "");

/** Limpia lo que manda el editor antes de guardarlo (tipos válidos, largos y número de opciones). */
export function limpiarDiapositivas(entrada: unknown): Diapositiva[] {
  if (!Array.isArray(entrada)) return [];
  const vistos = new Set<string>();
  const salida: Diapositiva[] = [];
  for (const crudo of entrada.slice(0, MAX_DIAPOSITIVAS)) {
    if (!crudo || typeof crudo !== "object") continue;
    const d = crudo as Record<string, unknown>;
    const id = typeof d.id === "string" && /^[a-z0-9-]{4,40}$/i.test(d.id) ? d.id : "";
    if (!id || vistos.has(id)) continue;
    vistos.add(id);
    const tipo = TIPOS_PREGUNTA.includes(d.tipo as TipoPregunta) ? (d.tipo as TipoPregunta) : "unica";
    const opciones = conOpciones(tipo) && Array.isArray(d.opciones) ? d.opciones.slice(0, MAX_OPCIONES).map((o) => recortar(o, MAX_OPCION)) : [];
    while (conOpciones(tipo) && opciones.length < MIN_OPCIONES) opciones.push("");
    const nombreImagen = (v: unknown) => (typeof v === "string" && /^[a-z0-9-]+\.webp$/i.test(v) ? v : "");
    const imagen = nombreImagen(d.imagen) || undefined;
    const imagenesOpciones = conImagenEnOpciones(tipo) && Array.isArray(d.imagenesOpciones) ? opciones.map((_, i) => nombreImagen((d.imagenesOpciones as unknown[])[i])) : [];
    // El texto de la pregunta conserva los saltos de renglón (solo se recortan espacios al final).
    const pregunta = typeof d.pregunta === "string" ? d.pregunta.replace(/\r/g, "").slice(0, MAX_PREGUNTA) : "";
    salida.push({ id, tipo, pregunta, opciones, ...(imagen ? { imagen } : {}), ...(imagenesOpciones.some(Boolean) ? { imagenesOpciones } : {}) });
  }
  return salida;
}

/**
 * Revisa y normaliza la respuesta de un alumno. Devuelve undefined si no es válida para la
 * pregunta (índices fuera de rango, texto vacío, orden incompleto…).
 */
export function validarRespuesta(d: Diapositiva, valor: unknown): ValorRespuesta | undefined {
  const n = d.tipo === "vf" || d.tipo === "sino" ? 2 : d.opciones.length;
  const indice = (v: unknown) => typeof v === "number" && Number.isInteger(v) && v >= 0 && v < n;
  switch (d.tipo) {
    case "unica":
    case "vf":
    case "sino":
      return indice(valor) ? (valor as number) : undefined;
    case "multiple": {
      if (!Array.isArray(valor) || !valor.every(indice)) return undefined;
      const unicos = [...new Set(valor as number[])].sort((a, b) => a - b);
      return unicos.length ? unicos : undefined;
    }
    case "ranking": {
      if (!Array.isArray(valor) || valor.length !== n || !valor.every(indice)) return undefined;
      return new Set(valor).size === n ? (valor as number[]) : undefined;
    }
    case "texto": {
      const texto = recortar(valor, MAX_TEXTO);
      return texto || undefined;
    }
    case "palabra": {
      const lista = (Array.isArray(valor) ? valor : [valor])
        .map((p) => recortar(p, 200).split(" ")[0].slice(0, MAX_PALABRA))
        .filter(Boolean)
        .slice(0, MAX_PALABRAS);
      return lista.length ? lista : undefined;
    }
  }
}

/** Guarda (o reemplaza) la respuesta de un participante a una pregunta. */
export function registrarRespuesta(lista: RespuestaConsulta[], r: RespuestaConsulta): RespuestaConsulta[] {
  return [...lista.filter((x) => !(x.diapositivaId === r.diapositivaId && x.participante === r.participante)), r];
}

/** Resultados de una pregunta, listos para dibujar. */
export type Resultados =
  | { tipo: "opciones"; total: number; conteos: number[] }
  | { tipo: "texto"; total: number; textos: string[] }
  | { tipo: "palabra"; total: number; palabras: { palabra: string; veces: number; peso: number }[] }
  | { tipo: "ranking"; total: number; orden: { opcion: number; puntos: number; lugarPromedio: number }[] };

/** Clave para contar palabras iguales aunque cambien mayúsculas o acentos. */
export function clavePalabra(p: string) {
  return p
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLocaleLowerCase("es")
    .replace(/[^\p{L}\p{N}]/gu, "");
}

export const MAX_TEXTOS_VISIBLES = 60;
export const MAX_PALABRAS_NUBE = 50;

export function resultadosDe(d: Diapositiva, respuestas: RespuestaConsulta[]): Resultados {
  const propias = respuestas.filter((r) => r.diapositivaId === d.id);
  const total = propias.length;
  if (d.tipo === "texto") {
    const textos = propias
      .slice()
      .sort((a, b) => b.en.localeCompare(a.en))
      .map((r) => String(r.valor))
      .slice(0, MAX_TEXTOS_VISIBLES);
    return { tipo: "texto", total, textos };
  }
  if (d.tipo === "palabra") {
    // Cada clave cuenta sus repeticiones y se muestra con la forma más escrita.
    const grupos = new Map<string, { veces: number; formas: Map<string, number> }>();
    for (const r of propias) {
      for (const p of Array.isArray(r.valor) ? r.valor : [r.valor]) {
        const palabra = String(p);
        const clave = clavePalabra(palabra);
        if (!clave) continue;
        const g = grupos.get(clave) ?? { veces: 0, formas: new Map() };
        g.veces++;
        const forma = palabra.toLocaleLowerCase("es");
        g.formas.set(forma, (g.formas.get(forma) ?? 0) + 1);
        grupos.set(clave, g);
      }
    }
    const lista = [...grupos.values()]
      .map((g) => ({ palabra: [...g.formas.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0][0], veces: g.veces }))
      .sort((a, b) => b.veces - a.veces || a.palabra.localeCompare(b.palabra))
      .slice(0, MAX_PALABRAS_NUBE);
    const max = lista[0]?.veces ?? 1;
    const min = lista.at(-1)?.veces ?? 1;
    const palabras = lista.map((x) => ({ ...x, peso: max === min ? 1 : (x.veces - min) / (max - min) }));
    return { tipo: "palabra", total, palabras };
  }
  const n = d.tipo === "vf" || d.tipo === "sino" ? 2 : d.opciones.length;
  if (d.tipo === "ranking") {
    // Conteo de Borda: el primer lugar vale n-1 puntos, el último 0.
    const puntos = Array.from({ length: n }, () => 0);
    const lugares = Array.from({ length: n }, () => 0);
    for (const r of propias) {
      if (!Array.isArray(r.valor)) continue;
      (r.valor as number[]).forEach((op, lugar) => {
        if (op >= 0 && op < n) {
          puntos[op] += n - 1 - lugar;
          lugares[op] += lugar + 1;
        }
      });
    }
    const orden = puntos
      .map((p, opcion) => ({ opcion, puntos: p, lugarPromedio: total ? Math.round((lugares[opcion] / total) * 10) / 10 : 0 }))
      .sort((a, b) => b.puntos - a.puntos || a.opcion - b.opcion);
    return { tipo: "ranking", total, orden };
  }
  const conteos = Array.from({ length: n }, () => 0);
  for (const r of propias) {
    for (const i of Array.isArray(r.valor) ? r.valor : [r.valor]) if (typeof i === "number" && i >= 0 && i < n) conteos[i]++;
  }
  return { tipo: "opciones", total, conteos };
}

/** Porcentaje entero de una opción respecto a quienes contestaron. */
export const porcentaje = (veces: number, total: number) => (total ? Math.round((veces / total) * 100) : 0);

/** Personas distintas que han contestado algo en la consulta. */
export function participantes(respuestas: RespuestaConsulta[]) {
  return new Set(respuestas.map((r) => r.participante)).size;
}

/** Orden de dibujo de la nube: las palabras más repetidas quedan al centro. */
export function ordenNube<T>(lista: T[]): T[] {
  const salida: T[] = [];
  lista.forEach((x, i) => (i % 2 === 0 ? salida.push(x) : salida.unshift(x)));
  return salida;
}

/** Código de 6 dígitos que no esté en uso. */
export function nuevoCodigo(enUso: Set<string>, azar: () => number = Math.random): string {
  for (let i = 0; i < 1000; i++) {
    const codigo = String(100000 + Math.floor(azar() * 900000));
    if (!enUso.has(codigo)) return codigo;
  }
  throw new Error("Sin códigos libres");
}

/** "123 456" para leerlo en voz alta o escribirlo. */
export const codigoLegible = (codigo: string) => codigo.replace(/^(\d{3})(\d{3})$/, "$1 $2");

/** Lo que ve el teléfono del alumno de la diapositiva actual (sin resultados de los demás). */
export interface VistaAlumno {
  activa: boolean;
  titulo: string;
  indice: number;
  total: number;
  abierta: boolean;
  diapositiva?: { id: string; tipo: TipoPregunta; pregunta: string; imagen?: string; opciones: string[]; imagenesOpciones?: string[] };
}

/** Arma lo que ve el alumno a partir de la consulta (sin respuestas de nadie). */
export function vistaAlumno(c: Consulta, fijas: { vf: [string, string]; sino: [string, string] }): VistaAlumno {
  const d = c.enVivo ? c.diapositivas[c.enVivo.indice] : undefined;
  return {
    activa: Boolean(c.enVivo && d),
    titulo: c.titulo,
    indice: c.enVivo?.indice ?? 0,
    total: c.diapositivas.length,
    abierta: Boolean(c.enVivo?.abierta),
    ...(c.enVivo && d
      ? {
          diapositiva: {
            id: d.id,
            tipo: d.tipo,
            pregunta: d.pregunta,
            opciones: opcionesDe(d, fijas),
            ...(d.imagen ? { imagen: urlImagen(c.id, d.imagen) } : {}),
            ...(conImagenEnOpciones(d.tipo) && d.imagenesOpciones?.some(Boolean) ? { imagenesOpciones: d.opciones.map((_, i) => (imagenDeOpcion(d, i) ? urlImagen(c.id, imagenDeOpcion(d, i)) : "")) } : {}),
          },
        }
      : {}),
  };
}

/** Dirección pública de una imagen de la consulta. */
export const urlImagen = (codigo: string, nombre: string) => `/api/consultas/${codigo}/imagen/${nombre}`;
