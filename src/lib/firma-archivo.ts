// Revisa qué es de verdad un archivo subido, por sus primeros bytes ("firma" o número mágico),
// sin fiarse del nombre ni del tipo que manda el navegador: un programa o una página web con
// el nombre "tarea.jpg" se rechaza. No usa nada del servidor, así que se prueba sin red ni disco.
import type { ClaseArchivo } from "./tipos";

export type TipoReal =
  | "pdf"
  | "jpeg"
  | "png"
  | "webp"
  | "gif"
  | "zip"
  | "mp3"
  | "aac"
  | "wav"
  | "ogg"
  | "webm"
  | "mp4";

function empiezaCon(d: Uint8Array, bytes: number[], desde = 0): boolean {
  if (d.length < desde + bytes.length) return false;
  return bytes.every((b, i) => d[desde + i] === b);
}

function ascii(d: Uint8Array, desde: number, largo: number): string {
  return String.fromCharCode(...d.subarray(desde, desde + largo));
}

/** Busca un texto ASCII en los bytes (los nombres de las partes de un ZIP van sin comprimir). */
function contieneTexto(d: Uint8Array, texto: string, hasta = d.length): boolean {
  const aguja = Array.from(texto, (c) => c.charCodeAt(0));
  const fin = Math.min(hasta, d.length) - aguja.length;
  for (let i = 0; i <= fin; i++) {
    if (d[i] !== aguja[0]) continue;
    let j = 1;
    while (j < aguja.length && d[i + j] === aguja[j]) j++;
    if (j === aguja.length) return true;
  }
  return false;
}

/** Tipo real del archivo según su contenido; undefined si no es ninguno de los que se aceptan. */
export function tipoReal(d: Uint8Array): TipoReal | undefined {
  if (d.length < 4) return undefined;
  // PDF: "%PDF-" al principio (se toleran unos bytes de basura antes, como hacen los lectores).
  if (contieneTexto(d, "%PDF-", 1024)) return "pdf";
  if (empiezaCon(d, [0xff, 0xd8, 0xff])) return "jpeg";
  if (empiezaCon(d, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return "png";
  if (ascii(d, 0, 4) === "RIFF" && ascii(d, 8, 4) === "WEBP") return "webp";
  if (ascii(d, 0, 4) === "RIFF" && ascii(d, 8, 4) === "WAVE") return "wav";
  if (ascii(d, 0, 6) === "GIF87a" || ascii(d, 0, 6) === "GIF89a") return "gif";
  if (empiezaCon(d, [0x50, 0x4b, 0x03, 0x04])) return "zip";
  if (ascii(d, 0, 4) === "OggS") return "ogg";
  if (empiezaCon(d, [0x1a, 0x45, 0xdf, 0xa3])) return "webm";
  // MP4, M4A, M4V y MOV: la caja "ftyp" (o, en MOV antiguos, otra caja conocida) en el byte 4.
  if (["ftyp", "moov", "mdat", "wide", "free", "skip"].includes(ascii(d, 4, 4))) return "mp4";
  if (ascii(d, 0, 3) === "ID3") return "mp3";
  // Cuadro de audio MPEG (MP3) o ADTS (AAC): 11 o 12 bits en 1 al inicio.
  if (d[0] === 0xff && (d[1] & 0xf6) === 0xf0) return "aac";
  if (d[0] === 0xff && (d[1] & 0xe0) === 0xe0) return "mp3";
  return undefined;
}

/** Tipos reales que puede tener cada clase de archivo. */
const TIPOS_DE_CLASE: Record<ClaseArchivo, TipoReal[]> = {
  pdf: ["pdf"],
  word: ["zip"],
  excel: ["zip"],
  ppt: ["zip"],
  imagen: ["jpeg", "png", "webp", "gif"],
  audio: ["mp3", "aac", "wav", "ogg", "webm", "mp4"],
  video: ["mp4", "webm", "ogg"],
};

/** Carpeta interna que distingue a un Word, un Excel y un PowerPoint (todos son ZIP). */
const CARPETA_OFFICE: Partial<Record<ClaseArchivo, string>> = { word: "word/", excel: "xl/", ppt: "ppt/" };

/** true si el contenido corresponde de verdad a la clase que indican su nombre o su tipo. */
export function contenidoDeClase(d: Uint8Array, clase: ClaseArchivo): boolean {
  const tipo = tipoReal(d);
  if (!tipo || !TIPOS_DE_CLASE[clase].includes(tipo)) return false;
  const carpeta = CARPETA_OFFICE[clase];
  if (carpeta) return contieneTexto(d, "[Content_Types].xml") && contieneTexto(d, carpeta);
  return true;
}

/** true si son fotos que se pueden leer (JPG, PNG, WebP o GIF); SVG, HTML y lo demás no. */
export function esImagen(d: Uint8Array): boolean {
  return contenidoDeClase(d, "imagen");
}

/** true si es un PDF de verdad. */
export function esPdf(d: Uint8Array): boolean {
  return tipoReal(d) === "pdf";
}

/** true si parece texto plano (para .txt y .md): sin bytes nulos en el primer tramo. */
export function esTextoPlano(d: Uint8Array): boolean {
  const tramo = d.subarray(0, 8192);
  return tramo.length > 0 && !tramo.includes(0) && tipoReal(d) === undefined;
}

/**
 * Revisa una lista de tokens del atributo accept (".pdf", "image/*", "application/pdf")
 * contra un archivo elegido. Es lo mismo que el navegador debería hacer y no siempre hace:
 * en computadora el usuario puede cambiar el filtro a "Todos los archivos".
 */
export function aceptaArchivo(accept: string, archivo: { name: string; type?: string }): boolean {
  const tokens = accept
    .split(",")
    .map((t) => t.trim().toLowerCase())
    .filter(Boolean);
  if (tokens.length === 0) return true;
  const nombre = archivo.name.toLowerCase();
  const tipo = (archivo.type ?? "").toLowerCase();
  return tokens.some((t) => {
    if (t.startsWith(".")) return nombre.endsWith(t);
    if (t.endsWith("/*")) return tipo.startsWith(t.slice(0, -1));
    return tipo === t;
  });
}

export type ClaseAviso = "fotos" | "camara" | "pdf" | "word" | "excel" | "ppt" | "audio" | "video" | "texto";

/** Qué clases de archivo deja pasar un campo, para decirlo en palabras en el aviso de permiso. */
export function clasesDeAccept(accept: string, conCamara = false): ClaseAviso[] {
  if (conCamara) return ["camara"];
  const tokens = accept
    .split(",")
    .map((t) => t.trim().toLowerCase())
    .filter(Boolean);
  const reglas: [ClaseAviso, RegExp][] = [
    ["fotos", /^(image\/|\.(jpe?g|png|webp|gif)$)/],
    ["pdf", /^(application\/pdf|\.pdf)$/],
    ["word", /(wordprocessingml|^\.docx$)/],
    ["excel", /(spreadsheetml|^\.xlsx$)/],
    ["ppt", /(presentationml|^\.pptx$)/],
    ["audio", /^(audio\/|\.(mp3|m4a|wav|ogg|oga|aac|weba)$)/],
    ["video", /^(video\/|\.(mp4|m4v|webm|mov|ogv)$)/],
    ["texto", /^(text\/|\.(txt|md)$)/],
  ];
  return reglas.filter(([, r]) => tokens.some((t) => r.test(t))).map(([c]) => c);
}
