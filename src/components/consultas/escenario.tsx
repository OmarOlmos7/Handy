"use client";

// Diapositiva de una consulta en vivo: la pregunta, su imagen y los resultados (columnas, nube de
// palabras, tarjetas de texto o ranking). Todo se mide en unidades del contenedor (cqw), así la
// misma pieza sirve para la pantalla del salón, la vista previa del editor y las miniaturas.
import type { CSSProperties, ReactNode } from "react";
import { ordenNube, porcentaje, type Diapositiva, type Resultados } from "@/lib/consultas";
import { formato } from "@/lib/i18n/idiomas";
import { useTextos } from "../proveedor-textos";

export const COLORES_CONSULTA = ["#2554e8", "#ea580c", "#059669", "#9333ea", "#e11d48", "#0891b2", "#ca8a04", "#475569"];
const COLORES_DOS = ["#059669", "#e11d48"];

const cq = (n: number): CSSProperties => ({ fontSize: `${n}cqw` });

export interface Union {
  /** Dirección para entrar (sin https://), p. ej. ieureka-eskola.com/consulta */
  url: string;
  codigo: string;
  qr: string;
}

export function Escenario({
  diapositiva,
  opciones,
  resultados,
  mostrarResultados = true,
  cerrada = false,
  union,
  imagen,
  imagenesOpciones,
  miniatura = false,
  pie,
  alAmpliarQr,
}: {
  diapositiva: Diapositiva;
  /** Opciones como las ve el salón (V/F y sí/no ya traducidas). */
  opciones: string[];
  resultados?: Resultados | null;
  mostrarResultados?: boolean;
  cerrada?: boolean;
  union?: Union;
  /** Dirección de la imagen de la pregunta. */
  imagen?: string;
  /** Direcciones de las imágenes de las opciones ("" = sin imagen), en el orden de `opciones`. */
  imagenesOpciones?: string[];
  miniatura?: boolean;
  pie?: ReactNode;
  alAmpliarQr?: () => void;
}) {
  const { t } = useTextos();
  const tc = t.consultas;
  const total = resultados?.total ?? 0;
  return (
    <div className="relative aspect-video w-full overflow-hidden bg-white text-slate-900" style={{ containerType: "inline-size" }}>
      <div className="absolute inset-0 flex flex-col" style={{ padding: "3.2cqw 3.6cqw 2.4cqw" }}>
        <div className="flex items-start" style={{ gap: "2cqw" }}>
          <div className="min-w-0 flex-1">
            <p className="font-semibold uppercase tracking-wide text-tinta-600" style={cq(1.25)}>
              {tc.tipos[diapositiva.tipo]}
            </p>
            <h2 className="mt-[0.6cqw] whitespace-pre-line font-semibold leading-tight" style={cq(diapositiva.pregunta.length > 140 ? 2.6 : 3.4)}>
              {diapositiva.pregunta || <span className="text-slate-300">{tc.editor.sinPregunta}</span>}
            </h2>
          </div>
          {union && !miniatura && (
            <button
              type="button"
              onClick={alAmpliarQr}
              title={tc.presentador.qrGrande}
              aria-label={tc.presentador.qrGrande}
              className="flex shrink-0 items-center rounded-[1cqw] bg-slate-50 text-left ring-1 ring-slate-200"
              style={{ gap: "1.2cqw", padding: "0.8cqw" }}
            >
              <span className="leading-tight text-slate-600" style={cq(1.15)}>
                {tc.presentador.entra}
                <br />
                <b className="text-slate-900">{union.url}</b>
                <br />
                {tc.presentador.escribe}
                <br />
                <b className="font-mono tracking-wider text-tinta-700" style={cq(2.4)}>
                  {union.codigo}
                </b>
              </span>
              {/* eslint-disable-next-line @next/next/no-img-element -- QR generado como data URL */}
              <img src={union.qr} alt="" className="aspect-square" style={{ width: "9cqw" }} />
            </button>
          )}
        </div>

        <div className="mt-[1.6cqw] flex min-h-0 flex-1" style={{ gap: "2.4cqw" }}>
          {imagen && (
            <div className="flex min-h-0 w-[38%] shrink-0 items-center justify-center">
              {/* eslint-disable-next-line @next/next/no-img-element -- imagen subida por el profesor */}
              <img src={imagen} alt="" className="max-h-full max-w-full rounded-[0.8cqw] object-contain" />
            </div>
          )}
          <div className="relative flex min-h-0 min-w-0 flex-1 flex-col">
            {mostrarResultados ? (
              <Grafica diapositiva={diapositiva} opciones={opciones} imagenesOpciones={imagenesOpciones} resultados={resultados} miniatura={miniatura} />
            ) : (
              <SinResultados opciones={opciones} imagenesOpciones={imagenesOpciones} texto={tc.presentador.ocultos} />
            )}
          </div>
        </div>

        {!miniatura && (
          <div className="mt-[1cqw] flex items-center justify-between text-slate-500" style={cq(1.2)}>
            <span>{cerrada ? `🔒 ${tc.presentador.cerradas}` : ""}</span>
            <span className="flex items-center" style={{ gap: "1.6cqw" }}>
              {pie}
              <span className="font-medium text-slate-700">{total === 1 ? tc.presentador.unaRespuesta : formato(tc.presentador.respuestas, { n: total })}</span>
            </span>
          </div>
        )}
      </div>
    </div>
  );
}

function SinResultados({ opciones, imagenesOpciones, texto }: { opciones: string[]; imagenesOpciones?: string[]; texto: string }) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center" style={{ gap: "1.4cqw" }}>
      {opciones.length > 0 && (
        <div className="flex flex-wrap justify-center" style={{ gap: "1cqw" }}>
          {opciones.map((o, i) => (
            <span key={i} className="flex flex-col items-center" style={{ gap: "0.6cqw" }}>
              {imagenesOpciones?.[i] && <ImagenOpcion src={imagenesOpciones[i]} />}
              <span className="rounded-full font-medium text-white" style={{ ...cq(1.8), padding: "0.6cqw 1.6cqw", background: COLORES_CONSULTA[i % COLORES_CONSULTA.length] }}>
                {o || "…"}
              </span>
            </span>
          ))}
        </div>
      )}
      <p className="text-slate-400" style={cq(1.6)}>
        🙈 {texto}
      </p>
    </div>
  );
}

function Grafica({
  diapositiva,
  opciones,
  imagenesOpciones,
  resultados,
  miniatura,
}: {
  diapositiva: Diapositiva;
  opciones: string[];
  imagenesOpciones?: string[];
  resultados?: Resultados | null;
  miniatura: boolean;
}) {
  const { t } = useTextos();
  const tp = t.consultas.presentador;
  const dos = diapositiva.tipo === "vf" || diapositiva.tipo === "sino";
  const colores = dos ? COLORES_DOS : COLORES_CONSULTA;

  if (diapositiva.tipo === "palabra") {
    const palabras = resultados?.tipo === "palabra" ? resultados.palabras : [];
    if (!palabras.length) return <Vacio texto={miniatura ? "" : tp.esperando} icono="☁️" />;
    return (
      <div className="flex flex-1 flex-wrap content-center items-center justify-center overflow-hidden" style={{ gap: "0.4cqw 1.6cqw" }}>
        {ordenNube(palabras.map((p, i) => ({ ...p, i }))).map((p) => (
          <span key={p.palabra} className="font-bold leading-none" style={{ fontSize: `${1.6 + p.peso * 5.4}cqw`, color: COLORES_CONSULTA[p.i % COLORES_CONSULTA.length], opacity: 0.55 + p.peso * 0.45 }} title={String(p.veces)}>
            {p.palabra}
          </span>
        ))}
      </div>
    );
  }

  if (diapositiva.tipo === "texto") {
    const textos = resultados?.tipo === "texto" ? resultados.textos : [];
    if (!textos.length) return <Vacio texto={miniatura ? "" : tp.esperando} icono="💬" />;
    return (
      <div className="grid flex-1 content-start overflow-hidden" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(20cqw, 1fr))", gap: "1cqw" }}>
        {textos.map((x, i) => (
          <p key={i} className="rounded-[0.8cqw] leading-snug text-slate-800" style={{ ...cq(1.5), padding: "1cqw 1.2cqw", background: ["#fef3c7", "#dbeafe", "#dcfce7", "#fce7f3", "#ede9fe"][i % 5] }}>
            {x}
          </p>
        ))}
      </div>
    );
  }

  if (diapositiva.tipo === "ranking") {
    const total = resultados?.total ?? 0;
    const orden = resultados?.tipo === "ranking" && total ? resultados.orden : opciones.map((_, opcion) => ({ opcion, puntos: 0, lugarPromedio: 0 }));
    const max = Math.max(1, ...orden.map((o) => o.puntos));
    return (
      <ol className="flex flex-1 flex-col justify-center" style={{ gap: "0.9cqw" }}>
        {orden.map((o, lugar) => (
          <li key={o.opcion} className="flex items-center" style={{ gap: "1.2cqw" }}>
            <span className="flex aspect-square shrink-0 items-center justify-center rounded-full bg-slate-900 font-bold text-white" style={{ ...cq(1.5), width: "3.2cqw" }}>
              {lugar + 1}
            </span>
            <div className="relative min-w-0 flex-1 overflow-hidden rounded-[0.6cqw] bg-slate-100" style={{ height: "3.6cqw" }}>
              <div className="absolute inset-y-0 left-0 rounded-[0.6cqw] transition-all duration-500" style={{ width: `${(o.puntos / max) * 100}%`, background: COLORES_CONSULTA[o.opcion % COLORES_CONSULTA.length], opacity: 0.85 }} />
              <span className="relative flex h-full items-center truncate font-medium" style={{ ...cq(1.6), paddingLeft: "1.2cqw" }}>
                {opciones[o.opcion] || "…"}
              </span>
            </div>
            {!miniatura && total > 0 && (
              <span className="w-[14cqw] shrink-0 text-right text-slate-500" style={cq(1.2)}>
                {formato(tp.puntos, { n: o.puntos })} · {formato(tp.lugarPromedio, { n: o.lugarPromedio })}
              </span>
            )}
          </li>
        ))}
      </ol>
    );
  }

  // Opción única, múltiple, V/F y sí/no: columnas con número y porcentaje.
  const conteos = resultados?.tipo === "opciones" ? resultados.conteos : opciones.map(() => 0);
  const total = resultados?.total ?? 0;
  const max = Math.max(1, ...conteos);
  const conImagenes = Boolean(imagenesOpciones?.some(Boolean));
  return (
    <div className="flex flex-1 flex-col">
      <div className="flex min-h-0 flex-1 items-end justify-center" style={{ gap: opciones.length > 5 ? "1.4cqw" : "3cqw" }}>
        {opciones.map((o, i) => {
          const veces = conteos[i] ?? 0;
          return (
            <div key={i} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end" style={{ maxWidth: "16cqw" }}>
              {/* Imagen de la opción, arriba de su columna. */}
              {conImagenes && <div className="mb-auto flex w-full shrink-0 justify-center">{imagenesOpciones?.[i] ? <ImagenOpcion src={imagenesOpciones[i]} /> : null}</div>}
              {!miniatura && (
                <span className="font-semibold text-slate-800" style={cq(1.8)}>
                  {veces}
                  <span className="font-normal text-slate-400" style={cq(1.3)}>
                    {" "}
                    · {porcentaje(veces, total)}%
                  </span>
                </span>
              )}
              <div
                className="mt-[0.4cqw] w-full rounded-t-[0.8cqw] transition-all duration-500"
                style={{ height: `${Math.max(2, (veces / max) * (conImagenes ? 45 : 82))}%`, background: colores[i % colores.length] }}
              />
            </div>
          );
        })}
      </div>
      <div className="flex justify-center border-t-2 border-slate-200" style={{ gap: opciones.length > 5 ? "1.4cqw" : "3cqw", paddingTop: "0.6cqw" }}>
        {opciones.map((o, i) => (
          <p key={i} className="line-clamp-2 min-w-0 flex-1 text-center font-medium leading-tight text-slate-700" style={{ ...cq(opciones.length > 5 ? 1.25 : 1.5), maxWidth: "16cqw" }}>
            {o || "…"}
          </p>
        ))}
      </div>
    </div>
  );
}

/** Imagen de una opción (cuadrada, recortada sin deformar). */
function ImagenOpcion({ src }: { src: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element -- imagen subida por el profesor
    <img src={src} alt="" className="aspect-square rounded-[0.6cqw] bg-slate-50 object-cover ring-1 ring-slate-200" style={{ width: "min(100%, 11cqw)" }} />
  );
}

function Vacio({ texto, icono }: { texto: string; icono: string }) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center text-slate-300">
      <span style={cq(6)}>{icono}</span>
      {texto && <p style={cq(1.6)}>{texto}</p>}
    </div>
  );
}

/** Miniatura de una diapositiva (como las de PowerPoint): número, vista reducida y marca de activa. */
export function Miniatura({
  numero,
  activa,
  diapositiva,
  opciones,
  imagen,
  imagenesOpciones,
  insignia,
  onClick,
}: {
  numero: number;
  activa: boolean;
  diapositiva: Diapositiva;
  opciones: string[];
  imagen?: string;
  imagenesOpciones?: string[];
  insignia?: ReactNode;
  onClick: () => void;
}) {
  return (
    <div className="flex items-start gap-1.5">
      <span className={`w-5 shrink-0 pt-1 text-right text-xs ${activa ? "font-bold text-tinta-700" : "text-slate-500"}`}>{numero}</span>
      <button
        type="button"
        onClick={onClick}
        aria-current={activa ? "true" : undefined}
        className={`relative block w-full overflow-hidden rounded-md text-left shadow-sm transition ${activa ? "ring-[3px] ring-tinta-500" : "ring-1 ring-slate-300 hover:ring-2 hover:ring-tinta-300"}`}
      >
        <span className="pointer-events-none block">
          <Escenario diapositiva={diapositiva} opciones={opciones} imagen={imagen} imagenesOpciones={imagenesOpciones} miniatura />
        </span>
        {insignia && <span className="absolute right-1 top-1">{insignia}</span>}
      </button>
    </div>
  );
}
