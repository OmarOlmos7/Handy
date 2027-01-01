"use client";

// Imagen de una producción escrita corregida (respuesta de texto largo en plataforma), como una
// hoja revisada a mano: el texto del alumno en una hoja rayada, los errores subrayados con su
// numeral (25.1, 25.2…), los elementos de la rúbrica numerados donde se ven, y en el margen las
// notas con sus puntos; abajo la retroalimentación. Se dibuja en un canvas y se muestra como imagen
// (se puede abrir o descargar).
import { useEffect, useState } from "react";
import { anotacionesTexto, type AnotacionTexto } from "@/lib/texto-marcado";
import { puntosTexto } from "@/lib/elementos";
import type { Actividad, Reactivo, ResultadoReactivo } from "@/lib/tipos";

/** Rojo para el primer error del renglón; los siguientes del mismo renglón, en otros colores (como en las hojas). */
const COLORES_ERROR = ["#dc2626", "#ea580c", "#7c3aed", "#db2777", "#0369a1", "#0f766e"];
const VERDE = "#15803d";
const ROJO = "#dc2626";
const AMBAR = "#b45309";
const TINTA = "#0f172a";
const GRIS = "#64748b";
const RAYA = "#dbe6fe";

const ANCHO = 960;
const ESCALA = 2;
const MARGEN_X = 28;
const TEXTO_X = 70;
const TEXTO_FIN = 630;
const NOTAS_X = 664;
const NOTAS_FIN = ANCHO - MARGEN_X;
const ENCABEZADO = 64;
const RENGLON = 36;
const TAM_TEXTO = 19;
const TAM_NOTA = 21;
const RENGLON_NOTA = 22;

export interface TextosTextoCorregido {
  titulo: string;
  subtitulo: string;
  retroalimentacion: string;
  rubrica: string;
  alt: string;
  abrir: string;
  descargar: string;
}

interface Palabra {
  inicio: number;
  fin: number;
  texto: string;
  x: number;
  renglon: number;
}

interface Chip {
  anot: AnotacionTexto;
  x: number;
  renglon: number;
  ancho: number;
  color: string;
}

function familia(variable: string, respaldo: string) {
  if (typeof document === "undefined") return respaldo;
  const v = getComputedStyle(document.body).getPropertyValue(variable).trim();
  return v ? `${v}, ${respaldo}` : respaldo;
}

/** Corta un texto en renglones que caben en `ancho`. */
function envolver(ctx: CanvasRenderingContext2D, texto: string, ancho: number): string[] {
  const salida: string[] = [];
  for (const parrafo of texto.split("\n")) {
    let linea = "";
    for (const p of parrafo.split(/\s+/).filter(Boolean)) {
      const prueba = linea ? `${linea} ${p}` : p;
      if (linea && ctx.measureText(prueba).width > ancho) {
        salida.push(linea);
        linea = p;
      } else linea = prueba;
    }
    salida.push(linea);
  }
  return salida;
}

function circulo(ctx: CanvasRenderingContext2D, x: number, y: number, radio: number, color: string) {
  ctx.beginPath();
  ctx.arc(x, y, radio, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
}

function chip(ctx: CanvasRenderingContext2D, texto: string, x: number, centro: number, color: string, fuente: string) {
  ctx.font = `bold 12px ${fuente}`;
  const ancho = ctx.measureText(texto).width + 12;
  const alto = 18;
  ctx.beginPath();
  ctx.roundRect(x, centro - alto / 2, ancho, alto, alto / 2);
  ctx.fillStyle = color;
  ctx.fill();
  ctx.fillStyle = "#ffffff";
  ctx.textBaseline = "middle";
  ctx.fillText(texto, x + 6, centro + 0.5);
  ctx.textBaseline = "alphabetic";
  return ancho;
}

function dibujar(
  canvas: HTMLCanvasElement,
  datos: { texto: string; anotaciones: AnotacionTexto[]; numero: number; obtenidos: number; total: number; comentario: string; puntaje: boolean },
  tx: TextosTextoCorregido,
) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const letra = familia("--font-inter", "system-ui, sans-serif");
  const mano = familia("--font-caveat", "cursive");
  const completo = datos.obtenidos >= datos.total;

  // ---- 1. Acomodo del texto en renglones, con los numerales justo después de su fragmento ----
  ctx.font = `${TAM_TEXTO}px ${letra}`;
  const espacio = ctx.measureText(" ").width;
  const conTramo = datos.anotaciones.filter((a) => a.tramo).sort((a, b) => a.tramo!.fin - b.tramo!.fin);
  const palabras: Palabra[] = [];
  const chips: Chip[] = [];
  let x = TEXTO_X;
  let renglon = 0;
  let siguiente = 0;
  // Elementos de la rúbrica: verde si se cumplen, ámbar a medias, rojo si no.
  const colorDe = (a: AnotacionTexto) => (a.ok ? VERDE : !a.error && (a.puntos?.obtenidos ?? 0) > 0 ? AMBAR : ROJO);
  const ponerChips = (hasta: number) => {
    while (siguiente < conTramo.length && conTramo[siguiente].tramo!.fin <= hasta) {
      const a = conTramo[siguiente++];
      ctx.font = `bold 12px ${letra}`;
      const ancho = ctx.measureText(a.numeral).width + 12;
      if (x + ancho > TEXTO_FIN + 24 && x > TEXTO_X) {
        renglon++;
        x = TEXTO_X;
      }
      chips.push({ anot: a, x: x + 3, renglon, ancho, color: colorDe(a) });
      x += ancho + 6;
    }
    ctx.font = `${TAM_TEXTO}px ${letra}`;
  };
  for (const m of datos.texto.matchAll(/\n|[^\S\n]+|\S+/g)) {
    const t = m[0];
    const inicio = m.index ?? 0;
    if (t === "\n") {
      ponerChips(inicio);
      renglon++;
      x = TEXTO_X;
      continue;
    }
    if (/^\s+$/.test(t)) {
      if (x > TEXTO_X) x += espacio;
      continue;
    }
    // Una palabra más larga que el renglón se parte en pedazos.
    let resto = t;
    let desde = inicio;
    while (resto) {
      let pedazo = resto;
      while (pedazo.length > 1 && ctx.measureText(pedazo).width > TEXTO_FIN - TEXTO_X) pedazo = pedazo.slice(0, -1);
      const ancho = ctx.measureText(pedazo).width;
      if (x + ancho > TEXTO_FIN && x > TEXTO_X) {
        renglon++;
        x = TEXTO_X;
      }
      palabras.push({ inicio: desde, fin: desde + pedazo.length, texto: pedazo, x, renglon });
      x += ancho;
      desde += pedazo.length;
      resto = resto.slice(pedazo.length);
    }
    ponerChips(inicio + t.length);
  }
  ponerChips(Number.MAX_SAFE_INTEGER);
  const renglones = renglon + 1;
  const arriba = ENCABEZADO + 24;
  const base = (n: number) => arriba + n * RENGLON + RENGLON * 0.68;
  const centro = (n: number) => base(n) - TAM_TEXTO * 0.36;

  // ---- 2. Notas del margen a la altura de su numeral, sin encimarse ----
  ctx.font = `${TAM_NOTA}px ${mano}`;
  const notas = chips.map((c) => {
    const texto = `${c.anot.ok ? "✓" : "✗"} ${c.anot.nombre}${datos.puntaje && c.anot.puntos ? `  ${puntosTexto(c.anot.puntos.obtenidos)}/${puntosTexto(c.anot.puntos.total)}` : ""}`;
    return { c, lineas: envolver(ctx, texto, NOTAS_FIN - NOTAS_X - 56) };
  });
  let limite = arriba;
  const posNotas = notas.map((n) => {
    const y = Math.max(limite, centro(n.c.renglon) - 10);
    limite = y + n.lineas.length * RENGLON_NOTA + 10;
    return y;
  });
  const finTexto = arriba + renglones * RENGLON + 16;
  const finHoja = Math.max(finTexto, limite + 8);

  // ---- 3. Pie: retroalimentación y elementos de la rúbrica que no se ubicaron en el texto ----
  const sueltos = datos.anotaciones.filter((a) => !a.tramo);
  ctx.font = `${TAM_NOTA}px ${mano}`;
  const lineasComentario = datos.comentario ? envolver(ctx, datos.comentario, ANCHO - 2 * MARGEN_X - 16) : [];
  const lineasSueltos = sueltos.map((a) => envolver(ctx, `${a.ok ? "✓" : "✗"} ${a.nombre}${datos.puntaje && a.puntos ? `  ${puntosTexto(a.puntos.obtenidos)}/${puntosTexto(a.puntos.total)}` : ""}`, ANCHO - 2 * MARGEN_X - 70));
  let alto = finHoja + 20;
  if (lineasComentario.length) alto += 26 + lineasComentario.length * RENGLON_NOTA + 8;
  if (sueltos.length) alto += 26 + lineasSueltos.reduce((s, l) => s + l.length * RENGLON_NOTA + 4, 0);
  alto += 20;

  // ---- 4. Dibujo ----
  canvas.width = ANCHO * ESCALA;
  canvas.height = Math.ceil(alto * ESCALA);
  ctx.setTransform(ESCALA, 0, 0, ESCALA, 0, 0);
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, ANCHO, alto);

  // Encabezado: reactivo, número con paloma o tache, y puntos.
  ctx.fillStyle = GRIS;
  ctx.font = `600 13px ${letra}`;
  ctx.fillText(tx.titulo.toLocaleUpperCase(), MARGEN_X, 28);
  ctx.fillStyle = TINTA;
  ctx.font = `bold 20px ${letra}`;
  ctx.fillText(tx.subtitulo, MARGEN_X, 52);
  const colorRes = completo ? VERDE : ROJO;
  circulo(ctx, ANCHO - MARGEN_X - 150, 38, 15, colorRes);
  ctx.fillStyle = "#ffffff";
  ctx.font = `bold 14px ${letra}`;
  ctx.textAlign = "center";
  ctx.fillText(String(datos.numero), ANCHO - MARGEN_X - 150, 43);
  ctx.textAlign = "left";
  ctx.fillStyle = colorRes;
  ctx.font = `bold 26px ${letra}`;
  ctx.fillText(completo ? "✓" : "✗", ANCHO - MARGEN_X - 128, 47);
  if (datos.puntaje) {
    ctx.font = `bold 22px ${letra}`;
    const pts = `${puntosTexto(datos.obtenidos)}/${puntosTexto(datos.total)}`;
    ctx.fillText(pts, ANCHO - MARGEN_X - ctx.measureText(pts).width, 46);
  }
  ctx.fillStyle = "#e2e8f0";
  ctx.fillRect(MARGEN_X, ENCABEZADO + 6, ANCHO - 2 * MARGEN_X, 1);

  // Hoja rayada con su margen rojo y la columna de notas.
  ctx.fillStyle = "#fbfaf7";
  ctx.fillRect(MARGEN_X, arriba - 8, NOTAS_X - 14 - MARGEN_X, finHoja - arriba + 8);
  ctx.fillStyle = RAYA;
  for (let n = 0; base(n) + 9 < finHoja; n++) ctx.fillRect(MARGEN_X, base(n) + 9, NOTAS_X - 14 - MARGEN_X, 1);
  ctx.fillStyle = "#fca5a5";
  ctx.fillRect(TEXTO_X - 14, arriba - 8, 1.5, finHoja - arriba + 8);
  ctx.fillStyle = "#cbd5e1";
  ctx.fillRect(NOTAS_X - 14, arriba - 8, 1, finHoja - arriba + 8);

  // Subrayado de los errores: un color por error del mismo renglón.
  const errores = datos.anotaciones.filter((a) => a.error && a.tramo);
  const porRenglon = new Map<number, number>();
  const colorError = new Map<string, string>();
  for (const a of errores) {
    const primera = palabras.find((p) => p.fin > a.tramo!.inicio && p.inicio < a.tramo!.fin);
    if (!primera) continue;
    const k = porRenglon.get(primera.renglon) ?? 0;
    porRenglon.set(primera.renglon, k + 1);
    colorError.set(a.numeral, COLORES_ERROR[k % COLORES_ERROR.length]);
  }
  ctx.font = `${TAM_TEXTO}px ${letra}`;
  /** Dónde cae un tramo del texto: por renglón, de dónde a dónde (en x). */
  const lineasDe = ({ inicio, fin }: { inicio: number; fin: number }) => {
    const porLinea = new Map<number, [number, number]>();
    for (const p of palabras) {
      if (p.fin <= inicio || p.inicio >= fin) continue;
      const x0 = p.x + ctx.measureText(p.texto.slice(0, Math.max(0, inicio - p.inicio))).width;
      const x1 = p.x + ctx.measureText(p.texto.slice(0, Math.min(p.texto.length, fin - p.inicio))).width;
      const previo = porLinea.get(p.renglon);
      porLinea.set(p.renglon, previo ? [Math.min(previo[0], x0), Math.max(previo[1], x1)] : [x0, x1]);
    }
    return porLinea;
  };
  for (const a of errores) {
    const color = colorError.get(a.numeral) ?? ROJO;
    ctx.fillStyle = color;
    for (const [n, [x0, x1]] of lineasDe(a.tramo!)) {
      ctx.globalAlpha = 0.1;
      ctx.fillRect(x0 - 1, base(n) - TAM_TEXTO * 0.8, x1 - x0 + 2, TAM_TEXTO * 1.05);
      ctx.globalAlpha = 1;
      ctx.fillRect(x0, base(n) + 4, x1 - x0, 2.2);
    }
  }
  for (const c of chips) if (c.anot.error) c.color = colorError.get(c.anot.numeral) ?? ROJO;
  // Elementos de la rúbrica: línea punteada bajo el fragmento que los evidencia, en su color.
  ctx.setLineDash([4, 3]);
  ctx.lineWidth = 1.6;
  for (const c of chips) {
    if (c.anot.error || !c.anot.tramo) continue;
    ctx.strokeStyle = c.color;
    for (const [n, [x0, x1]] of lineasDe(c.anot.tramo)) {
      ctx.beginPath();
      ctx.moveTo(x0, base(n) + 5);
      ctx.lineTo(x1, base(n) + 5);
      ctx.stroke();
    }
  }
  ctx.setLineDash([]);

  // Texto del alumno.
  ctx.fillStyle = TINTA;
  ctx.font = `${TAM_TEXTO}px ${letra}`;
  for (const p of palabras) ctx.fillText(p.texto, p.x, base(p.renglon));

  // Numerales sobre el texto.
  for (const c of chips) chip(ctx, c.anot.numeral, c.x, centro(c.renglon), c.color, letra);

  // Notas del margen.
  notas.forEach((n, i) => {
    const y = posNotas[i];
    chip(ctx, n.c.anot.numeral, NOTAS_X, y + 10, n.c.color, letra);
    ctx.font = `${TAM_NOTA}px ${mano}`;
    ctx.fillStyle = n.c.anot.ok ? VERDE : n.c.color;
    n.lineas.forEach((l, k) => ctx.fillText(l, NOTAS_X + 50, y + 16 + k * RENGLON_NOTA));
  });

  // Pie.
  let y = finHoja + 20;
  if (lineasComentario.length) {
    ctx.fillStyle = GRIS;
    ctx.font = `600 13px ${letra}`;
    ctx.fillText(tx.retroalimentacion.toLocaleUpperCase(), MARGEN_X, y + 12);
    y += 26;
    ctx.fillStyle = colorRes;
    ctx.font = `${TAM_NOTA}px ${mano}`;
    for (const l of lineasComentario) {
      ctx.fillText(l, MARGEN_X + 8, y + 14);
      y += RENGLON_NOTA;
    }
    y += 8;
  }
  if (sueltos.length) {
    ctx.fillStyle = GRIS;
    ctx.font = `600 13px ${letra}`;
    ctx.fillText(tx.rubrica.toLocaleUpperCase(), MARGEN_X, y + 12);
    y += 26;
    sueltos.forEach((a, i) => {
      const color = colorDe(a);
      chip(ctx, a.numeral, MARGEN_X + 8, y + 8, color, letra);
      ctx.fillStyle = color;
      ctx.font = `${TAM_NOTA}px ${mano}`;
      lineasSueltos[i].forEach((l, k) => ctx.fillText(l, MARGEN_X + 62, y + 14 + k * RENGLON_NOTA));
      y += lineasSueltos[i].length * RENGLON_NOTA + 4;
    });
  }
}

export function TextoCorregido({
  actividad,
  reactivo,
  resultado,
  texto,
  puntaje,
  tx,
}: {
  actividad: Pick<Actividad, "criterios">;
  reactivo: Pick<Reactivo, "numero" | "puntos" | "pasos">;
  resultado: ResultadoReactivo;
  texto: string;
  puntaje: boolean;
  tx: TextosTextoCorregido;
}) {
  const [url, setUrl] = useState<string>();
  const clave = JSON.stringify([texto, resultado, actividad.criterios, reactivo.puntos, puntaje, tx]);

  useEffect(() => {
    let vigente = true;
    let creada: string | undefined;
    const generar = async () => {
      // Se espera a que carguen las letras (Inter para el texto y Caveat para las notas).
      try {
        await document.fonts.ready;
        await Promise.all([document.fonts.load(`19px ${familia("--font-inter", "sans-serif")}`), document.fonts.load(`21px ${familia("--font-caveat", "cursive")}`)]);
      } catch {}
      if (!vigente) return;
      const canvas = document.createElement("canvas");
      dibujar(
        canvas,
        {
          texto,
          anotaciones: anotacionesTexto(actividad, reactivo, resultado),
          numero: reactivo.numero,
          obtenidos: resultado.puntosObtenidos,
          total: reactivo.puntos,
          comentario: resultado.comentario,
          puntaje,
        },
        tx,
      );
      canvas.toBlob((blob) => {
        if (!blob || !vigente) return;
        creada = URL.createObjectURL(blob);
        setUrl(creada);
      }, "image/png");
    };
    generar();
    return () => {
      vigente = false;
      if (creada) URL.revokeObjectURL(creada);
    };
    // La clave resume todo lo que cambia el dibujo.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clave]);

  return (
    <figure className="mt-3">
      {url ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={url} alt={tx.alt} className="block h-auto w-full rounded-lg bg-white shadow-sm ring-1 ring-slate-200" />
      ) : (
        <div className="aspect-[3/2] w-full animate-pulse rounded-lg bg-slate-100" aria-label={tx.alt} />
      )}
      {url && (
        <figcaption className="mt-1 flex justify-end gap-4 text-xs font-medium">
          <a href={url} target="_blank" rel="noopener" className="text-tinta-700 hover:underline">
            {tx.abrir}
          </a>
          <a href={url} download={`reactivo-${reactivo.numero}-corregido.png`} className="text-tinta-700 hover:underline">
            {tx.descargar}
          </a>
        </figcaption>
      )}
    </figure>
  );
}
