// Hoja imprimible de una actividad generada con IA. Estilo de referencia del profesor:
// letra Inter, encabezado limpio con logo, calificación y QR; instrucciones en dos columnas;
// criterios de evaluación en etiquetas; cada problema con número y puntaje en un renglón,
// el texto debajo, el dibujo a la derecha, un cuadro de desarrollo en blanco y, al pie,
// un recuadro de RESPUESTA por inciso.
import { conPuntaje } from "@/lib/modalidad";
import { Fragment, type ReactNode } from "react";
import type { Actividad, Reactivo } from "@/lib/tipos";
import { TextoMat } from "./texto-mat";
import { HojaPaginada } from "./hoja-paginada";
import { letraDe, respuestasColumnas, respuestasIncisos, separarIncisos } from "@/lib/incisos";

export { separarIncisos };
import { escalaDe } from "@/lib/estadisticas";
import { fechaLarga, NombreApp } from "./ui";
import { textos } from "@/lib/i18n/servidor";
import { formato } from "@/lib/i18n/idiomas";
import type { Diccionario } from "@/lib/i18n/diccionario";
import { respuestaMat } from "@/lib/notacion";
import { altoAbierto, altoDesarrollo } from "@/lib/cuadros-hoja";
import { InstruccionesActividad } from "./instrucciones-actividad";
import { palabrasClave } from "@/lib/alta-reactivos";
import { FechasEncabezado } from "./fechas-encabezado";
import { COLORES_GRAFICA, GraficaSolucion } from "./grafica-solucion";
import { BloquesManual, BloqueVista } from "./bloques-manual";
import { recursosAlFinal } from "@/lib/manual";
import type { BloqueManual } from "@/lib/tipos";
import { srcImagen, valorImagen } from "@/lib/imagen-reactivo";
import { figurasParaAlumno, recursosParaAlumno, urlArchivo } from "@/lib/plataforma";
import { FigurasReactivo, RecursoActividad } from "./recurso-actividad";

/** Creación manual: bloques de contenido que van antes del reactivo i (la primera vez que aparece su recurso). */
function contenidoAntes(actividad: Actividad, i: number): BloqueManual[] {
  const r = actividad.reactivos[i];
  if (!r?.recurso || actividad.reactivos[i - 1]?.recurso === r.recurso) return [];
  const x = actividad.recursosReactivos?.find((y) => y.id === r.recurso);
  return x?.tipo === "contenido" ? (x.bloques ?? []) : [];
}

/** Creación manual: el contenido que queda después del último reactivo. */
function contenidoFinal(actividad: Actividad): BloqueManual[] {
  return recursosAlFinal(actividad.recursosReactivos ?? [], actividad.reactivos).flatMap((x) => x.bloques ?? []);
}

type TextosHoja = Diccionario["profesor"]["hojaImpresa"];

/** Planteamiento e incisos con la letra resaltada. */
function Enunciado({ texto }: { texto: string }) {
  const { planteamiento, incisos } = separarIncisos(texto);
  return (
    <>
      {planteamiento && (
        <p className="whitespace-pre-line text-[15px] leading-snug text-slate-800">
          <TextoMat texto={planteamiento} />
        </p>
      )}
      {incisos.length > 0 && (
        <p className="mt-1.5 text-[15px] leading-relaxed text-slate-700">
          {incisos.map((inc, i) => (
            <span key={i} className="mr-5 inline-block">
              <span className="font-bold text-tinta-600">{inc.slice(0, 2)}</span> <TextoMat texto={inc.slice(2).trim()} />
            </span>
          ))}
        </p>
      )}
    </>
  );
}

const svgUrl = srcImagen;

/** Recuadro en blanco (sin rejilla ni renglones) donde el alumno escribe. Con la solución, crece con su contenido. */
function Cuadro({ alto, crecer = false, children }: { alto: number; crecer?: boolean; children?: ReactNode }) {
  return (
    <div className="sin-cortar relative mt-3 rounded-xl border border-slate-300" style={crecer ? { minHeight: alto } : { height: alto }}>
      {children}
    </div>
  );
}

/** Tinta de la solución propuesta: azul, con la misma tipografía de la hoja. */
const TINTA = "text-[#1d43c9]";

/** Reactivo de carga de archivo (o de grabación de voz): un recuadro punteado que le recuerda al alumno anexar su archivo o grabarse. */
function AvisoArchivo({ texto, voz = false }: { texto: string; voz?: boolean }) {
  return (
    <p className="sin-cortar mt-3 flex items-center gap-3 rounded-xl border-[1.5px] border-dashed border-slate-400 px-4 py-3 text-[14px] font-medium text-slate-700">
      <span className="text-xl" aria-hidden>
        {voz ? "🎙️" : "📎"}
      </span>
      {texto}
    </p>
  );
}

/** Relación con imágenes: los elementos numerados y las imágenes con su letra. */
function RelacionImagenes({ r, solucion }: { r: Reactivo; solucion: boolean }) {
  const claves = solucion ? respuestasColumnas(r) : [];
  return (
    <div className="mt-2.5 grid gap-4 text-[14.5px] sm:grid-cols-2">
      <ol className="space-y-2">
        {r.columnaA?.map((a, i) => (
          <li key={a} className="flex gap-2.5">
            <span className={`inline-flex h-6 w-9 shrink-0 items-center justify-center rounded-md border-[1.5px] border-slate-300 text-[14px] font-bold ${TINTA}`}>{claves[i] ?? ""}</span>
            <span>
              <span className="mr-1 font-bold text-tinta-600">{i + 1}.</span>
              <TextoMat texto={a} />
            </span>
          </li>
        ))}
      </ol>
      <div className="grid grid-cols-3 gap-2">
        {r.imagenes?.map((im, i) => (
          <figure key={i} className="text-center text-xs font-bold text-tinta-600">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={svgUrl(valorImagen(im))} alt={im.descripcion} className="aspect-[4/3] w-full rounded-md border border-slate-200 bg-white object-contain p-1" />
            {String.fromCharCode(97 + i)})
          </figure>
        ))}
      </div>
    </div>
  );
}

function CuerpoReactivo({ r, solucion, th, textoArchivo = "", textoVoz = "" }: { r: Reactivo; solucion: boolean; th: TextosHoja; textoArchivo?: string; textoVoz?: string }) {
  // Llena el espacio: el alumno escribe en los espacios del texto; en la solución, la respuesta de cada uno.
  if (r.tipo === "completar") {
    return solucion && r.respuesta.trim() ? (
      <p className={`mt-2.5 text-[14.5px] font-semibold ${TINTA}`}>
        {r.respuesta
          .split("|")
          .map((x, i) => `(${i + 1}) ${x.trim()}`)
          .join("   ")}
      </p>
    ) : null;
  }
  if (r.tipo === "relacion_imagenes" && r.imagenes?.length) return <RelacionImagenes r={r} solucion={solucion} />;
  if (r.tipo === "carga_archivo") {
    return solucion && r.respuesta.trim() ? (
      <div className={`mt-3 whitespace-pre-line rounded-xl border border-slate-300 p-4 text-[14.5px] leading-relaxed ${TINTA}`}>
        <TextoMat texto={r.respuesta} negritas="font-semibold" />
      </div>
    ) : (
      <AvisoArchivo texto={r.grabacion ? textoVoz : textoArchivo} voz={r.grabacion} />
    );
  }
  if (r.tipo === "opcion_multiple" && r.opciones?.length) {
    const correcta = solucion && r.respuesta.trim() ? letraDe(r.respuesta) : undefined;
    return (
      <ul className="mt-2.5 grid grid-cols-2 gap-x-8 gap-y-2 text-[14.5px]">
        {r.opciones.map((o) => (
          <li key={o} className="flex items-start gap-2.5">
            <span
              className={`mt-0.5 inline-block h-[18px] w-[18px] shrink-0 rounded-full border-[1.5px] ${
                correcta === letraDe(o) ? "border-[#1d43c9] bg-[#1d43c9]" : "border-slate-400"
              }`}
            />
            <span>
              <span className="font-bold text-tinta-600">{o.slice(0, 2)}</span>
              <TextoMat texto={o.slice(2)} />
            </span>
          </li>
        ))}
      </ul>
    );
  }
  if (r.tipo === "verdadero_falso") {
    const correcta = solucion ? r.respuesta.trim().charAt(0).toUpperCase() : "";
    return (
      <p className="mt-2.5 flex gap-3 text-sm font-semibold text-slate-500">
        {["V", "F"].map((v) => (
          <span
            key={v}
            className={`rounded-lg border-[1.5px] px-4 py-1 ${correcta === v ? `border-[#1d43c9] bg-[#1d43c9]/10 ${TINTA}` : "border-slate-300"}`}
          >
            {v === "V" ? th.verdadero : th.falso}
          </span>
        ))}
      </p>
    );
  }
  if ((r.tipo === "relacion_columnas" || r.tipo === "parentesis") && (r.columnaA?.length || r.columnaB?.length)) {
    const claves = solucion ? respuestasColumnas(r) : [];
    return (
      <div className="mt-2.5 grid grid-cols-2 gap-8 text-[14.5px]">
        <ol className="space-y-2">
          {r.columnaA?.map((a, i) => (
            <li key={a} className="flex gap-2.5">
              <span
                className={`inline-flex h-6 w-9 shrink-0 items-center justify-center rounded-md border-[1.5px] border-slate-300 text-[14px] font-bold ${TINTA}`}
              >
                {claves[i] ?? ""}
              </span>
              <span>
                <TextoMat texto={a} />
              </span>
            </li>
          ))}
        </ol>
        <ul className="space-y-2 border-l border-slate-200 pl-5">
          {r.columnaB?.map((b) => (
            <li key={b}>
              <span className="font-bold text-tinta-600">{b.slice(0, 2)}</span>
              <TextoMat texto={b.slice(2)} />
            </li>
          ))}
        </ul>
      </div>
    );
  }
  if (r.tipo === "abierto") {
    return (
      <Cuadro alto={altoAbierto(r)} crecer={solucion}>
        {solucion && r.respuesta.trim() && (
          <div className={`whitespace-pre-line p-4 text-[14.5px] leading-relaxed ${TINTA}`}>
            <TextoMat texto={r.respuesta} negritas="font-semibold" />
          </div>
        )}
      </Cuadro>
    );
  }
  // Problema de desarrollo: espacio en blanco para el procedimiento y, al pie, los recuadros de
  // respuesta de cada inciso repartidos a lo ancho (o uno solo si el problema no tiene incisos).
  const letras = separarIncisos(r.enunciado).incisos.map((inc) => inc.slice(0, 2));
  const filas = Math.ceil(Math.max(1, letras.length) / 4);
  if (solucion) return <DesarrolloResuelto th={th} r={r} letras={letras} alto={altoDesarrollo(r)} />;
  return (
    <Cuadro alto={altoDesarrollo(r) + (filas - 1) * 72}>
      <div
        className={`absolute bottom-3 grid gap-2.5 ${letras.length > 1 ? "left-3 right-3" : "right-3 w-[29%]"}`}
        style={letras.length > 1 ? { gridTemplateColumns: `repeat(${Math.min(4, letras.length)}, minmax(0, 1fr))` } : undefined}
      >
        {(letras.length ? letras : [""]).map((letra) => (
          <div key={letra || "unica"} className="relative h-[64px] rounded-lg border-[1.5px] border-slate-800 bg-white">
            <span className="absolute bottom-1.5 left-2.5 text-[10px] font-bold uppercase tracking-[0.2em] text-slate-500">
              {th.respuesta}{letra && <span className="ml-1 normal-case tracking-normal text-tinta-600 text-[12px]">{letra}</span>}
            </span>
          </div>
        ))}
      </div>
    </Cuadro>
  );
}

/** Problema de desarrollo con la solución propuesta: el procedimiento en el cuadro y la respuesta en sus recuadros. */
function DesarrolloResuelto({ r, letras, alto, th }: { r: Reactivo; letras: string[]; alto: number; th: TextosHoja }) {
  const respuesta = respuestasIncisos(r.enunciado, r.respuesta);
  const recuadro = (clave: string, letra: string, texto: string) => (
    <div key={clave} className="flex min-h-[64px] flex-col justify-between rounded-lg border-[1.5px] border-slate-800 bg-white px-2.5 pb-1.5 pt-2">
      <span className={`text-[14px] leading-snug ${TINTA}`}>
        <TextoMat texto={respuestaMat(texto)} negritas="font-semibold" />
      </span>
      <span className="mt-1 text-[10px] font-bold uppercase tracking-[0.2em] text-slate-500">
        {th.respuesta}{letra && <span className="ml-1 text-[12px] normal-case tracking-normal text-tinta-600">{letra}</span>}
      </span>
    </div>
  );
  return (
    <Cuadro alto={alto} crecer>
      <div className="flex min-h-[inherit] flex-col justify-between gap-4 p-4">
        {r.solucionPasos?.length ? (
          <ol className={`space-y-1.5 text-[14.5px] leading-relaxed ${TINTA}`}>
            {r.solucionPasos.map((p, i) => (
              <li key={i}>
                <TextoMat texto={p} negritas="font-semibold" />
              </li>
            ))}
          </ol>
        ) : (
          <p className="text-sm text-slate-400">{th.sinProcedimiento}</p>
        )}
        {"letras" in respuesta ? (
          <div className="grid gap-2.5" style={{ gridTemplateColumns: `repeat(${Math.min(4, respuesta.letras.length)}, minmax(0, 1fr))` }}>
            {respuesta.letras.map((letra, i) => recuadro(letra, letra, respuesta.textos[i]))}
          </div>
        ) : (
          <div className={letras.length > 1 ? "" : "ml-auto w-fit min-w-[45%] max-w-full"}>
            {recuadro("unica", "", respuesta.completa)}
          </div>
        )}
      </div>
    </Cuadro>
  );
}

export async function HojaActividad({
  actividad,
  curso,
  qrSrc,
  solucion = false,
  version,
  logo = "/logo.png",
  paginada = false,
}: {
  actividad: Actividad;
  /** Imagen del encabezado: el logo propio del profesor o el de iEureka eskola. */
  logo?: string;
  curso: string;
  /** Letra de la versión (A, B…) cuando la actividad tiene varias; se imprime junto al título. */
  version?: string;
  /** Sin QR (por ejemplo, al mostrar la solución), el recuadro dice "Solución propuesta". */
  qrSrc?: string;
  /** Muestra la solución propuesta escrita sobre la hoja. */
  solucion?: boolean;
  /** Vista por páginas carta, con su número (en la pantalla de la hoja imprimible). */
  paginada?: boolean;
}) {
  const total = actividad.reactivos.reduce((s, r) => s + r.puntos, 0);
  const criterios = (actividad.criterios ?? []).filter((c) => c.porcentaje > 0);
  const { t, locale } = await textos();
  const th = t.profesor.hojaImpresa;
  const instrucciones = [...(actividad.instruccionesAlumno ?? []).slice(0, 3), th.alTerminar];
  const fecha = fechaLarga(actividad.fechaAplicacion, locale);
  return (
    <article
      className={`hoja-actividad mx-auto font-hoja text-slate-800 ${paginada ? "" : "max-w-[8.5in] rounded-xl bg-white px-10 py-9 shadow-md ring-1 ring-slate-200"}`}
    >
      <Paginas paginada={paginada} etiqueta={th.paginaDe}>
      <div data-bloque>
      <header className="sin-cortar flex items-stretch gap-5">
        <div className="flex min-w-0 flex-1 flex-col">
          <div className="flex items-start gap-4">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={logo} alt="" className="h-[74px] w-auto max-w-[10rem] object-contain" />
            <div className="min-w-0">
              <p className="flex flex-wrap items-center gap-x-3 text-xs font-bold uppercase tracking-[0.3em] text-tinta-600">
                {curso}
                {version && (
                  <span className="rounded-md bg-slate-900 px-2 py-0.5 text-[13px] tracking-[0.15em] text-white">{formato(t.comun.version, { v: version })}</span>
                )}
              </p>
              <h1 className="mt-0.5 text-[28px] font-bold leading-[1.1] tracking-tight text-slate-900">{actividad.titulo}</h1>
              <p className="mt-1 text-sm text-slate-500">
                {fecha} · {formato(conPuntaje(actividad) ? th.resumen : th.resumenSinPuntos, { n: actividad.reactivos.length, p: total })}
              </p>
            </div>
          </div>
          {/* En equipo: "Nombres" debajo del logo con dos líneas hasta el cuadro de calificación; la
              segunda queda alineada con el borde inferior del cuadro. */}
          {actividad.enEquipo && (
            <div className="mt-auto pt-4 text-[15px] font-semibold text-slate-800">
              <div className="flex items-end gap-2">
                {t.altaReactivos.equipo.nombres}
                <span className={`mb-1 flex-1 border-b border-slate-400 text-[15px] ${TINTA}`}>{solucion ? th.solucionPropuesta : ""}</span>
              </div>
              <div className="flex items-end gap-2" aria-hidden>
                <span className="invisible">{t.altaReactivos.equipo.nombres}</span>
                <span className="mt-6 flex-1 border-b border-slate-400" />
              </div>
            </div>
          )}
          {/* Individual: Nombre y Matrícula. */}
          {!actividad.enEquipo && (
            <div className="mt-auto flex items-end gap-6 pt-5 text-[15px] font-semibold text-slate-800">
              <span className="flex flex-[3] items-end gap-2">
                {th.nombre}{" "}
                <span className={`mb-1 flex-1 border-b border-slate-400 text-[15px] ${TINTA}`}>{solucion ? th.solucionPropuesta : ""}</span>
              </span>
              <span className="flex flex-[2] items-end gap-2">
                {th.matricula} <span className="mb-1 flex-1 border-b border-slate-400" />
              </span>
            </div>
          )}
        </div>
        {conPuntaje(actividad) && (
          <div className="flex w-[130px] shrink-0 flex-col justify-between rounded-xl border-[1.5px] border-slate-800 px-3 py-2">
            <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-slate-500">{th.calificacion}</span>
            <span className="text-right text-lg text-slate-500">/ {escalaDe(actividad)}</span>
          </div>
        )}
        {qrSrc && (
          <div className="flex w-[104px] shrink-0 flex-col items-center justify-center self-start rounded-xl border border-slate-200 p-1.5">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={qrSrc} alt={th.altQr} className="h-[80px] w-[80px]" />
            <span className="mt-0.5 text-center text-[10px] font-semibold leading-tight text-slate-500">{th.escanea}</span>
          </div>
        )}
      </header>

      {/* Entre el encabezado y la línea: la fecha y hora del alta y de la entrega, y la modalidad. */}
      <FechasEncabezado actividad={actividad} t={t} locale={locale} className="sin-cortar mt-3" />

      <div className="mt-3 border-t-[3px] border-slate-800" />

      <InstruccionesActividad texto={actividad.instruccionesActividad} titulo={t.altaReactivos.instruccionesTitulo} claves={palabrasClave(actividad)} className="mt-4" />

      <section className="sin-cortar mt-4">
        <ol className="grid grid-cols-2 gap-x-10 gap-y-1.5 text-justify text-[14px] leading-snug text-slate-700 [hyphens:auto]">
          {instrucciones.map((ins, i) => (
            <li key={i} className="flex gap-2">
              <span className="font-bold text-tinta-600">{i + 1}</span>
              <span>
                <TextoMat texto={ins} />
              </span>
            </li>
          ))}
        </ol>
        {criterios.length > 0 && (
          <p className="mt-3 flex flex-wrap items-center gap-2 text-[13px]">
            <span className="mr-1 font-bold text-slate-900">{th.evaluacionPorProblema}</span>
            {criterios.map((c) => (
              <span key={c.nombre} className="rounded-full bg-tinta-50 px-3 py-0.5 font-semibold text-tinta-600">
                {c.nombre} {c.porcentaje}%
              </span>
            ))}
          </p>
        )}
      </section>
      </div>

      <ol className="mt-5 space-y-6">
        {actividad.reactivos.map((r, i) => (
          <Fragment key={r.numero}>
          {/* Creación manual: el contenido que va antes del reactivo, un bloque por renglón para la paginación. */}
          {contenidoAntes(actividad, i).map((b) => (
            <li key={`${r.numero}-${b.id}`} data-bloque className={b.tipo === "tabla" ? "" : "sin-cortar"}>
              <BloqueVista b={b} impreso t={t.manual.vista} />
            </li>
          ))}
          <li data-bloque className={r.tipo === "desarrollo" || r.tipo === "abierto" ? "" : "sin-cortar"}>
            {/* Número y puntos en un renglón; el texto debajo, alineado con el número; el dibujo
                a la derecha ocupa la altura de todo el bloque. */}
            <div className="flex items-stretch gap-4 [break-after:avoid] [break-inside:avoid]">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-tinta-600 text-[15px] font-bold text-white">
                    {r.numero}
                  </span>
                  {conPuntaje(actividad) && (
                    <span className="rounded-full border border-slate-300 px-3 py-0.5 text-[13px] font-bold text-slate-800">
                      {r.puntos} {r.puntos === 1 ? th.pt : th.pts}
                    </span>
                  )}
                </div>
                <div className="mt-2">
                  <Enunciado texto={r.enunciado} />
                </div>
              </div>
              {r.ilustracion && r.ubicacionIlustracion !== "abajo" && (
                <div className="relative min-h-[120px] w-[190px] shrink-0 rounded-lg border border-slate-200 bg-white">
                  {/* Dibujo de la IA ya revisado por svgSeguro; como <img> no puede ejecutar nada. */}
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={svgUrl(r.ilustracion)} alt="" className="absolute inset-0 h-full w-full object-contain p-1.5" />
                </div>
              )}
            </div>
            {r.ilustracion && r.ubicacionIlustracion === "abajo" && (
              // Gráfica más grande debajo del enunciado, para que el alumno lea los datos.
              // eslint-disable-next-line @next/next/no-img-element
              <img src={svgUrl(r.ilustracion)} alt="" className="sin-cortar mx-auto mt-3 block h-[200px] w-[320px] rounded-lg border border-slate-200 bg-white p-1.5" />
            )}
            <div>
              <CuerpoReactivo r={r} solucion={solucion} th={th} textoArchivo={t.altaReactivos.hojaArchivo} textoVoz={t.altaReactivos.voz.hoja} />
            </div>
          </li>
          </Fragment>
        ))}
        {contenidoFinal(actividad).map((b) => (
          <li key={`fin-${b.id}`} data-bloque className={b.tipo === "tabla" ? "" : "sin-cortar"}>
            <BloqueVista b={b} impreso t={t.manual.vista} />
          </li>
        ))}
      </ol>

      {/* Páginas que agregó la solución con IA (diagramas, gráficas): cada una empieza hoja nueva y
          cada gráfica es un bloque aparte para que la paginación las acomode. */}
      {solucion &&
        actividad.paginasSolucion?.map((p, i) => (
          <Fragment key={i}>
            <section data-bloque data-pagina-nueva className={`break-before-page ${paginada ? "" : "mt-10 border-t-2 border-dashed border-slate-300 pt-8"}`}>
              <h2 className="text-[20px] font-bold text-slate-900">
                <TextoMat texto={p.titulo || th.paginaExtra} />
              </h2>
              {p.texto.length > 0 && (
                <ol className={`mt-3 space-y-1 text-[14.5px] leading-relaxed ${TINTA}`}>
                  {p.texto.map((l, j) => (
                    <li key={j}>
                      <TextoMat texto={l} negritas="font-semibold" />
                    </li>
                  ))}
                </ol>
              )}
            </section>
            {p.graficas.map((g, j) => (
              <div key={j} data-bloque className="mt-5">
                <GraficaSolucion grafica={g} color={COLORES_GRAFICA[(paletaInicio(actividad, i) + j) % COLORES_GRAFICA.length]} />
              </div>
            ))}
          </Fragment>
        ))}

      <footer data-bloque className="mt-8 flex [break-before:avoid] items-center justify-between text-xs text-slate-500">
        <NombreApp className="font-semibold text-slate-900" />
        <span>
          {actividad.titulo} · {fecha}
        </span>
      </footer>
      </Paginas>
    </article>
  );
}

/** Primer color de la página i: sigue la cuenta de las gráficas de las páginas anteriores. */
function paletaInicio(actividad: Actividad, i: number) {
  return (actividad.paginasSolucion ?? []).slice(0, i).reduce((s, p) => s + p.graficas.length, 0);
}

/** Con `paginada`, el contenido va en hojas carta con su número; si no, tal cual. */
function Paginas({ paginada, etiqueta, children }: { paginada: boolean; etiqueta: string; children: ReactNode }) {
  return paginada ? <HojaPaginada etiqueta={etiqueta}>{children}</HojaPaginada> : <>{children}</>;
}

/**
 * Problemas de la actividad para leerlos en la web (página de entrega del alumno): número, puntos,
 * enunciado, dibujo y opciones, sin cuadros para escribir ni respuestas. El alumno resuelve en su
 * hoja y entrega las fotos.
 */
export async function ReactivosWeb({
  actividad,
  url = urlArchivo,
  impreso = false,
}: {
  actividad: Actividad;
  /** Dirección de cada imagen guardada; la impresión en PDF las incrusta. */
  url?: (ruta: string) => string;
  impreso?: boolean;
}) {
  const { t } = await textos();
  const th = t.profesor.hojaImpresa;
  // Reactivos cargados desde un examen: el audio, la lectura o la imagen que los acompaña va una
  // vez, antes del primer reactivo que lo usa (como al responder en la plataforma).
  const recursos = recursosParaAlumno(actividad, url).filter((x) => x.tipo !== "contenido");
  const recursoAntes = (i: number) => {
    const r = actividad.reactivos[i];
    if (!r?.recurso || actividad.reactivos[i - 1]?.recurso === r.recurso) return undefined;
    return recursos.find((x) => x.id === r.recurso);
  };
  return (
    <ol className="space-y-6">
      {actividad.reactivos.map((r, i) => {
        const recurso = recursoAntes(i);
        const figuras = figurasParaAlumno(r, url);
        return (
        <Fragment key={r.numero}>
        {recurso && (
          <li className="border-t border-slate-200 pt-5 first:border-t-0 first:pt-0">
            <RecursoActividad recurso={recurso} impreso={impreso} />
          </li>
        )}
        {contenidoAntes(actividad, i).length > 0 && (
          <li className="border-t border-slate-200 pt-5 first:border-t-0 first:pt-0">
            <BloquesManual bloques={contenidoAntes(actividad, i)} t={t.manual.vista} />
          </li>
        )}
        <li className="border-t border-slate-200 pt-5 first:border-t-0 first:pt-0">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-stretch sm:gap-4">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2.5">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-tinta-600 text-[15px] font-bold text-white">{r.numero}</span>
                {conPuntaje(actividad) && (
                  <span className="rounded-full border border-slate-300 px-3 py-0.5 text-[13px] font-bold text-slate-800">
                    {r.puntos} {r.puntos === 1 ? th.pt : th.pts}
                  </span>
                )}
              </div>
              <div className="mt-2 [overflow-wrap:anywhere]">
                <Enunciado texto={r.enunciado} />
              </div>
            </div>
            {r.ilustracion && r.ubicacionIlustracion !== "abajo" && (
              // Dibujo de la IA ya revisado por svgSeguro; como <img> no puede ejecutar nada.
              // eslint-disable-next-line @next/next/no-img-element
              <img src={svgUrl(r.ilustracion)} alt="" className="mx-auto h-[150px] w-[220px] shrink-0 rounded-lg border border-slate-200 bg-white object-contain p-1.5 sm:mx-0" />
            )}
          </div>
          {r.ilustracion && r.ubicacionIlustracion === "abajo" && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={svgUrl(r.ilustracion)} alt="" className="mx-auto mt-3 block h-auto w-full max-w-[320px] rounded-lg border border-slate-200 bg-white p-1.5" />
          )}
          {figuras && figuras.length > 0 && <FigurasReactivo figuras={figuras} />}
          {/* Opciones, verdadero/falso y columnas; en abiertos y desarrollos el alumno escribe en su hoja. */}
          {((r.tipo === "opcion_multiple" && r.opciones?.length) ||
            r.tipo === "verdadero_falso" ||
            ((r.tipo === "relacion_columnas" || r.tipo === "parentesis") && (r.columnaA?.length || r.columnaB?.length)) ||
            (r.tipo === "relacion_imagenes" && r.imagenes?.length)) && <CuerpoReactivo r={r} solucion={false} th={th} />}
          {r.tipo === "carga_archivo" && <AvisoArchivo texto={r.grabacion ? t.altaReactivos.voz.hoja : t.altaReactivos.hojaArchivo} voz={r.grabacion} />}
        </li>
        </Fragment>
        );
      })}
      {contenidoFinal(actividad).length > 0 && (
        <li className="border-t border-slate-200 pt-5">
          <BloquesManual bloques={contenidoFinal(actividad)} t={t.manual.vista} />
        </li>
      )}
    </ol>
  );
}
