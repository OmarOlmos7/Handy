// Línea de tiempo del curso: las unidades del temario repartidas entre el inicio y el término del
// curso. Cada unidad es un cuadro con una franja de color (oscura si ya debió cubrirse, clara si
// sigue en fila) con su número e ícono, y debajo su nombre; unidos por flechas. La unidad que se
// desarrolla hoy va marcada en rojo con una luz que parpadea.
import type { ClaseHorario } from "@/lib/tipos";
import Link from "next/link";
import type { Diccionario } from "@/lib/i18n/diccionario";
import { formato } from "@/lib/i18n/idiomas";
import { columnasParejas, type IconoUnidad, type UnidadEnTiempo } from "@/lib/linea-tiempo";
import { colorProgreso, colorUnidad } from "@/lib/mapa-temario";
import { AjustesCurso } from "./asesorias";
import { BotonUnidad } from "./unidades-curso";
import { Corredera } from "./corredera";
import { fechaLarga } from "./ui";

const trazoBase = {
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.6,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  "aria-hidden": true,
  className: "h-8 w-8",
};

/** Íconos de línea para las unidades (cada uno con pocas formas, para leerse a 32 px). */
function IconoDeUnidad({ icono, className }: { icono: IconoUnidad; className?: string }) {
  const trazo = { ...trazoBase, className: className ?? trazoBase.className };
  switch (icono) {
    case "regla":
      return (
        <svg {...trazo}>
          <rect x="2.5" y="8" width="19" height="8" rx="1.5" />
          <path d="M6 8v3M9.5 8v4.5M13 8v3M16.5 8v4.5M20 8v3" />
        </svg>
      );
    case "movimiento":
      return (
        <svg {...trazo}>
          <circle cx="17" cy="12" r="3.5" />
          <path d="M2.5 9h7M4.5 12h6M2.5 15h7" />
        </svg>
      );
    case "fuerza":
      return (
        <svg {...trazo}>
          <rect x="3" y="9" width="8" height="8" rx="1" />
          <path d="M11 13h9M17 10l3 3-3 3M2 20h20" />
        </svg>
      );
    case "energia":
      return (
        <svg {...trazo}>
          <path d="M13 2 4 14h7l-1 8 9-12h-7Z" />
        </svg>
      );
    case "termometro":
      return (
        <svg {...trazo}>
          <path d="M10 14.5V5a2 2 0 1 1 4 0v9.5a4 4 0 1 1-4 0Z" />
          <path d="M12 9v8M16.5 6h2.5M16.5 9h2" />
        </svg>
      );
    case "iman":
      return (
        <svg {...trazo}>
          <path d="M5 4h4v8a3 3 0 0 0 6 0V4h4v8a7 7 0 0 1-14 0Z" />
          <path d="M5 8h4M15 8h4" />
        </svg>
      );
    case "onda":
      return (
        <svg {...trazo}>
          <path d="M2 12c2-5 4-5 5 0s3 5 5 0 3-5 5 0 3 5 5 0" />
        </svg>
      );
    case "luz":
      return (
        <svg {...trazo}>
          <path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3Z" />
        </svg>
      );
    case "atomo":
      return (
        <svg {...trazo}>
          <circle cx="12" cy="12" r="1.6" />
          <ellipse cx="12" cy="12" rx="10" ry="4" />
          <ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(60 12 12)" />
          <ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(-60 12 12)" />
        </svg>
      );
    case "matraz":
      return (
        <svg {...trazo}>
          <path d="M9 3h6M10 3v6L4.5 19a1.5 1.5 0 0 0 1.3 2h12.4a1.5 1.5 0 0 0 1.3-2L14 9V3" />
          <path d="M7 15h10" />
        </svg>
      );
    case "funcion":
      return (
        <svg {...trazo}>
          <path d="M3 12h4M5 10v4" />
          <path d="M15 4c-2 0-2.5 1.5-3 4l-1.5 8c-.5 2.5-1 4-3 4M10 10h5M16 12l5 6M21 12l-5 6" />
        </svg>
      );
    case "grafica":
      return (
        <svg {...trazo}>
          <path d="M3 3v18h18" />
          <path d="M7 16v-3M11.5 16v-6M16 16v-4M20 16V8" />
          <path d="m7 10 4.5-4 4.5 3 4-4" />
        </svg>
      );
    case "triangulo":
      return (
        <svg {...trazo}>
          <path d="M3 20h18L3 4Z" />
          <path d="M3 15a5 5 0 0 1 5 5M8 13h3" />
        </svg>
      );
    case "hoja":
      return (
        <svg {...trazo}>
          <path d="M5 19C5 10 10 4 20 4c0 10-6 15-15 15Z" />
          <path d="M5 19 14 10" />
        </svg>
      );
    case "reloj":
      return (
        <svg {...trazo}>
          <path d="M6 3h12M6 21h12M7 3c0 5 10 5 10 9s-10 4-10 9M17 3c0 5-10 5-10 9s10 4 10 9" />
        </svg>
      );
    case "globo":
      return (
        <svg {...trazo}>
          <circle cx="12" cy="12" r="9" />
          <path d="M3 12h18M12 3c2.5 2.5 3.5 5.5 3.5 9s-1 6.5-3.5 9c-2.5-2.5-3.5-5.5-3.5-9S9.5 5.5 12 3Z" />
        </svg>
      );
    case "codigo":
      return (
        <svg {...trazo}>
          <path d="m8 7-5 5 5 5M16 7l5 5-5 5M14 4l-4 16" />
        </svg>
      );
    case "libro":
      return (
        <svg {...trazo}>
          <path d="M12 6c-2-1.5-5-2-8-1.5v14c3-.5 6 0 8 1.5 2-1.5 5-2 8-1.5v-14c-3-.5-6 0-8 1.5Z" />
          <path d="M12 6v14" />
        </svg>
      );
  }
}

/** Fecha corta sin el año (para las marcas de la barra en el teléfono). */
function sinAnio(iso: string, locale: string) {
  const [a, m, d] = iso.split("-").map(Number);
  if (!locale.startsWith("es")) {
    return new Date(Date.UTC(a, m - 1, d)).toLocaleDateString(locale, { day: "numeric", month: "short", timeZone: "UTC" });
  }
  return fechaLarga(iso, locale).replace(/ \d{4}$/, "");
}

function SinBoton({ children }: { indice: number; nombre: string; children: React.ReactNode }) {
  return <>{children}</>;
}

// Cuadros de las unidades: tantos por renglón como quepan con al menos 8 rem de lado (2 a 8),
// repartidos en renglones parejos (7 unidades en 7, o 4 + 3 si no caben).
const MAXIMOS = [2, 3, 4, 5, 6, 7, 8] as const;

/** Variables con los cuadros por renglón para cada ancho. */
export function estiloColumnas(n: number): React.CSSProperties {
  return Object.fromEntries(MAXIMOS.map((max) => [`--c${max}`, columnasParejas(n, max)])) as React.CSSProperties;
}

// Clases literales para que Tailwind las genere: la flecha se ve si el cuadro no cierra su renglón.
// Anchos mínimos del contenedor: max × 8 rem + (max − 1) × 1.75 rem de separación.
const FLECHA: Record<number, [string, string]> = {
  2: ["@min-[18rem]:block", "@min-[18rem]:hidden"],
  3: ["@min-[27.5rem]:block", "@min-[27.5rem]:hidden"],
  4: ["@min-[37.25rem]:block", "@min-[37.25rem]:hidden"],
  5: ["@min-[47rem]:block", "@min-[47rem]:hidden"],
  6: ["@min-[56.75rem]:block", "@min-[56.75rem]:hidden"],
  7: ["@min-[66.5rem]:block", "@min-[66.5rem]:hidden"],
  8: ["@min-[76.25rem]:block", "@min-[76.25rem]:hidden"],
};

export function clasesFlecha(i: number, n: number) {
  return MAXIMOS.map((max) => FLECHA[max][(i + 1) % columnasParejas(n, max) === 0 ? 1 : 0]).join(" ");
}

/** Cuadros por renglón según el ancho del contenedor (va con `estiloColumnas`). */
export const CLASE_COLUMNAS =
  "[--cols:1] @min-[18rem]:[--cols:var(--c2)] @min-[27.5rem]:[--cols:var(--c3)] @min-[37.25rem]:[--cols:var(--c4)] @min-[47rem]:[--cols:var(--c5)] @min-[56.75rem]:[--cols:var(--c6)] @min-[66.5rem]:[--cols:var(--c7)] @min-[76.25rem]:[--cols:var(--c8)]";

/** Ancho de cada cuadro: hasta 10 rem, repartido entre los del renglón. */
export const CLASE_ANCHO_CUADRO = "w-[min(10rem,calc((100%_-_(var(--cols)_-_1)_*_1.75rem)_/_var(--cols)))]";

export interface UnidadLinea extends UnidadEnTiempo {
  icono: IconoUnidad;
  /** Avance del grupo en la unidad (0 a 100); null si no tiene actividades ligadas. */
  avance: number | null;
}

export function LineaTiempoCurso({
  grupoId,
  inicio,
  fin,
  horario,
  cadaSemanas,
  unidades,
  transcurrido,
  hoy,
  hayTemario,
  t,
  locale,
  conteos,
  vista = "profesor",
}: {
  grupoId: string;
  inicio?: string;
  fin?: string;
  /** Horario de clase (se edita con el mismo engrane). */
  horario?: ClaseHorario[];
  cadaSemanas?: number;
  /** null si faltan las fechas del curso. */
  unidades: UnidadLinea[] | null;
  /** % del curso transcurrido. */
  transcurrido: number | null;
  hoy: string;
  hayTemario: boolean;
  t: Diccionario;
  locale: string;
  /** Actividades por unidad: con ellas cada tarjeta es un botón que muestra solo esa unidad. */
  conteos?: number[];
  /** El alumno ve su propio avance, el mapa del temario y no tiene el engrane de fechas. */
  vista?: "profesor" | "alumno";
}) {
  const tl = t.marco.lineaTiempo;
  const tu = t.marco.unidades;
  const Envoltura = conteos ? BotonUnidad : SinBoton;
  const corta = (iso: string) => fechaLarga(iso, locale);
  const alumno = vista === "alumno";
  const textoAvance = alumno ? tl.avanceAlumno : tl.avance;

  return (
    <section aria-labelledby="linea-tiempo" className="mb-6 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200 sm:p-5">
      <div className="mb-4 flex flex-wrap items-start gap-x-4 gap-y-2">
        <div className="min-w-0 basis-full sm:min-w-56 sm:basis-0 sm:flex-1">
          <h2 id="linea-tiempo" className="text-base font-semibold text-slate-900">
            {tl.titulo}
          </h2>
          {(unidades || !hayTemario) && inicio && fin && <p className="text-sm text-slate-500">{formato(hayTemario ? tl.subtitulo : tl.subtituloPeriodo, { inicio: corta(inicio), fin: corta(fin) })}</p>}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {transcurrido !== null && (
            <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700">{formato(tl.transcurrido, { p: transcurrido })}</span>
          )}
          {hayTemario && (
            <Link
              href={alumno ? `/alumno/cursos/${grupoId}/mapa` : `/profesor/grupos/${grupoId}/avance`}
              className="text-xs font-medium text-tinta-700 hover:underline"
            >
              {alumno ? tl.verMapa : tl.verAvance} →
            </Link>
          )}
          {!alumno && <AjustesCurso grupoId={grupoId} inicio={inicio} fin={fin} horario={horario} cadaSemanas={cadaSemanas} />}
        </div>
      </div>

      {!hayTemario ? (
        <>
          {/* Sin temario, al menos el periodo del curso con la marca de hoy. */}
          {inicio && fin && transcurrido !== null && (
            <div className="relative mt-8 mb-4">
              <div className="h-3 overflow-hidden rounded-full bg-slate-100 ring-1 ring-slate-200">
                <div className="h-full rounded-full bg-tinta-500" style={{ width: `${Math.max(0, Math.min(100, transcurrido))}%` }} />
              </div>
              {transcurrido > 0 && transcurrido < 100 && (
                <span className="absolute -top-6 flex -translate-x-1/2 flex-col items-center" style={{ left: `${transcurrido}%` }}>
                  <span className="whitespace-nowrap rounded bg-slate-900 px-1.5 text-[10px] font-semibold text-white">{corta(hoy)}</span>
                  <span className="h-5 w-0.5 rounded bg-slate-900" />
                </span>
              )}
              <div className="mt-1 flex justify-between text-[11px] text-slate-500">
                <span>{corta(inicio)}</span>
                <span>{corta(fin)}</span>
              </div>
            </div>
          )}
          {alumno ? (
            <p className="rounded-xl bg-slate-50 px-4 py-3 text-sm text-slate-600">📚 {tl.sinTemarioAlumno}</p>
          ) : (
            <p className="rounded-xl bg-slate-50 px-4 py-3 text-sm text-slate-600">
              {tl.sinTemario}{" "}
              <Link href="/profesor/asignaturas" className="font-medium text-tinta-700 hover:underline">
                {tl.irAsignaturas} →
              </Link>
            </p>
          )}
        </>
      ) : !unidades ? (
        <p className="rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800">{alumno ? `📅 ${tl.sinFechasAlumno}` : `⚙️ ${tl.sinFechas}`}</p>
      ) : (
        <>
          {/* Barra del periodo: un tramo por unidad y la marca de hoy. */}
          <div className="relative mt-8 mb-5">
            <div className="flex h-3 overflow-hidden rounded-full ring-1 ring-slate-200">
              {unidades.map((u) => {
                const c = colorUnidad(u.indice);
                return (
                  <span
                    key={u.indice}
                    title={`${formato(tl.unidad, { n: u.indice + 1 })} · ${corta(u.desde)} – ${corta(u.hasta)}`}
                    className="h-full flex-1 border-r border-white last:border-r-0"
                    style={{ background: u.estado === "pendiente" ? c.fondo : u.estado === "en_curso" ? c.borde : c.nodo }}
                  />
                );
              })}
            </div>
            {transcurrido !== null && transcurrido > 0 && transcurrido < 100 && (
              <span className="absolute -top-6 flex -translate-x-1/2 flex-col items-center" style={{ left: `${transcurrido}%` }}>
                <span className="whitespace-nowrap rounded bg-slate-900 px-1.5 text-[10px] font-semibold text-white">{corta(hoy)}</span>
                <span className="h-5 w-0.5 rounded bg-slate-900" />
              </span>
            )}
            {/* Fecha de inicio de cada unidad bajo su tramo (y el término del curso al final), para ver
                cada intervalo (pedido de Omar, 2026-12-13). En el teléfono, sin el año ni el término. */}
            <div className="mt-1 flex text-[11px] leading-tight text-slate-500">
              {unidades.map((u, i) => (
                <span key={u.indice} className="flex min-w-0 flex-1 justify-between gap-1">
                  <span className="truncate" title={`${formato(tl.unidad, { n: u.indice + 1 })} · ${corta(u.desde)}`}>
                    <span className="hidden sm:inline">{corta(u.desde)}</span>
                    <span className="sm:hidden">{sinAnio(u.desde, locale)}</span>
                  </span>
                  {i === unidades.length - 1 && fin && (
                    // En el teléfono no cabe junto a la última fecha: el término ya va en el subtítulo.
                    <span className="hidden shrink-0 text-right sm:inline">{corta(fin)}</span>
                  )}
                </span>
              ))}
            </div>
          </div>

          {alumno ? (
            // El alumno explora sus unidades en una corredera de postales que se desliza con el dedo
            // (y con flechas en la computadora); al entrar queda a la vista la unidad de hoy.
            <Corredera etiqueta={tl.titulo} separacion="gap-3 sm:gap-4" className="[--fondo-corredera:#fff]" inicio={Math.max(0, unidades.findIndex((u) => u.estado === "en_curso"))}>
              {unidades.map((u) => (
                <Envoltura key={u.indice} indice={u.indice} nombre={u.nombre}>
                  <PostalUnidad u={u} conteo={conteos?.[u.indice]} t={t} />
                </Envoltura>
              ))}
            </Corredera>
          ) : (
          /* Tarjetas de las unidades, en orden, unidas por flechas. Ocupan todo el ancho y se
              reparten en renglones parejos según el espacio (7 unidades: 4 + 3), centrados. */
          <div className="@container">
          <ol
            className={`flex flex-wrap justify-center gap-x-7 gap-y-4 overflow-x-clip p-1 ${CLASE_COLUMNAS}`}
            style={estiloColumnas(unidades.length)}
          >
            {unidades.map((u, i) => {
              const c = colorUnidad(u.indice);
              const bloque = u.estado === "pendiente" ? c.fondo : u.estado === "en_curso" ? c.borde : c.nodo;
              const textoBloque = u.estado === "pendiente" ? c.nodo : "#ffffff";
              const estado = u.estado === "cubierta" ? tl.cubierta : u.estado === "en_curso" ? tl.enCurso : tl.pendiente;
              const enCurso = u.estado === "en_curso";
              return (
                <li key={u.indice} className={`relative ${CLASE_ANCHO_CUADRO}`}>
                  <Envoltura indice={u.indice} nombre={u.nombre}>
                  {/* Cuadro de la unidad: franja de color con el número y el ícono; abajo, nombre, fechas y avance. */}
                  <div
                    className={`flex aspect-square flex-col overflow-hidden rounded-xl bg-white shadow-sm ${enCurso ? "unidad-en-curso ring-2 ring-red-600" : "ring-1 ring-slate-200"}`}
                    title={`${formato(tl.unidad, { n: u.indice + 1 })} · ${estado}`}
                  >
                    <div className="flex h-9 shrink-0 items-center gap-1.5 px-2.5" style={{ background: bloque, color: textoBloque }}>
                      <span className="text-xl leading-none font-semibold" aria-hidden>
                        {u.indice + 1}
                      </span>
                      {enCurso && (
                        // Hoy se desarrolla: luz roja que parpadea.
                        <span className="inline-flex min-w-0 items-center gap-1 rounded-full bg-white px-1.5 py-0.5 text-[9px] font-bold whitespace-nowrap text-red-700">
                          <span className="luz-en-curso h-1.5 w-1.5 rounded-full bg-red-600" aria-hidden />
                          {estado}
                        </span>
                      )}
                      {/* En la unidad de hoy, la etiqueta roja ocupa el lugar del ícono. */}
                      {!enCurso && (
                        <span className="ml-auto">
                          <IconoDeUnidad icono={u.icono} className="h-5 w-5" />
                        </span>
                      )}
                    </div>
                    <div className="flex min-h-0 flex-1 flex-col gap-0.5 px-2.5 py-1.5">
                      {!enCurso && <span className="sr-only">{estado}</span>}
                      <p className="line-clamp-2 text-xs leading-tight font-semibold text-slate-900" title={u.nombre}>
                        <span className="sr-only">{formato(tl.unidad, { n: u.indice + 1 })}: </span>
                        {u.nombre}
                      </p>
                      {conteos && (
                        <p className={`text-[10px] font-medium ${conteos[u.indice] ? "text-tinta-700" : "text-slate-400"}`}>
                          {conteos[u.indice] === 1 ? tu.actividades1 : formato(tu.actividadesN, { n: conteos[u.indice] ?? 0 })}
                        </p>
                      )}
                      {u.avance === null && !conteos && <p className="text-[10px] text-slate-400">{tl.sinActividades}</p>}
                      {/* Avance de la unidad; en 0 % (o sin actividades) la línea queda en gris claro con su "0 %". */}
                      <div className="mt-auto" title={formato(textoAvance, { p: u.avance ?? 0 })}>
                        <div className="h-1 overflow-hidden rounded-full bg-slate-200">
                          {!!u.avance && <div className="h-full rounded-full" style={{ width: `${u.avance}%`, background: colorProgreso(u.avance) }} />}
                        </div>
                        <p className="mt-0.5 text-[10px] text-slate-500">{u.avance ?? 0} %</p>
                      </div>
                    </div>
                  </div>
                  </Envoltura>
                  {i < unidades.length - 1 && (
                    <svg viewBox="0 0 24 12" className={`absolute top-1/2 -right-[1.6rem] hidden h-3 w-6 -translate-y-1/2 text-slate-400 ${clasesFlecha(i, unidades.length)}`} aria-hidden>
                      <path d="M1 6h20M16 1.5 21 6l-5 4.5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  )}
                </li>
              );
            })}
          </ol>
          </div>
          )}
        </>
      )}
    </section>
  );
}

/**
 * Postal de una unidad en la corredera del alumno: "imagen" de color con el número grande y el ícono
 * del tema; abajo, el nombre, cuántas actividades tiene y su avance (0 % en gris claro). Sin fechas:
 * la de inicio va en la barra de arriba.
 */
function PostalUnidad({ u, conteo, t }: { u: UnidadLinea; conteo?: number; t: Diccionario }) {
  const tl = t.marco.lineaTiempo;
  const tu = t.marco.unidades;
  const c = colorUnidad(u.indice);
  const enCurso = u.estado === "en_curso";
  const pendiente = u.estado === "pendiente";
  const estado = u.estado === "cubierta" ? tl.cubierta : enCurso ? tl.enCurso : tl.pendiente;
  const fondo = pendiente ? `linear-gradient(145deg, ${c.fondo}, ${c.borde})` : `linear-gradient(145deg, ${c.borde}, ${c.nodo})`;
  return (
    <div
      className={`flex h-full w-40 flex-col overflow-hidden rounded-3xl bg-white shadow-[0_2px_4px_rgba(15,23,42,0.05),0_8px_20px_rgba(15,23,42,0.08)] sm:w-44 ${
        enCurso ? "unidad-en-curso ring-2 ring-red-600" : "ring-1 ring-slate-200/80"
      }`}
      title={`${formato(tl.unidad, { n: u.indice + 1 })} · ${estado}`}
    >
      <div className="relative h-28 overflow-hidden text-white" style={{ background: fondo }}>
        <span aria-hidden className="absolute -top-8 -right-8 h-24 w-24 rounded-full bg-white/20" />
        <span aria-hidden className="absolute -bottom-6 -left-4 h-16 w-16 rounded-full bg-white/10" />
        <span aria-hidden className="absolute top-2 left-3 text-5xl leading-none font-black drop-shadow-sm" style={pendiente ? { color: c.nodo } : undefined}>
          {u.indice + 1}
        </span>
        <span aria-hidden className="absolute right-3 bottom-3 flex h-11 w-11 items-center justify-center rounded-2xl bg-white/90 shadow-sm" style={{ color: c.nodo }}>
          <IconoDeUnidad icono={u.icono} className="h-7 w-7" />
        </span>
        {enCurso ? (
          <span className="absolute bottom-3 left-3 inline-flex items-center gap-1 rounded-full bg-white px-2 py-0.5 text-[10px] font-bold whitespace-nowrap text-red-700">
            <span className="luz-en-curso h-1.5 w-1.5 rounded-full bg-red-600" aria-hidden />
            {estado}
          </span>
        ) : (
          <span className="sr-only">{estado}</span>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-1 px-3 pt-2 pb-3 text-left">
        <p className="line-clamp-2 text-[13px] leading-tight font-bold text-slate-900" title={u.nombre}>
          <span className="sr-only">{formato(tl.unidad, { n: u.indice + 1 })}: </span>
          {u.nombre}
        </p>
        {conteo !== undefined && (
          <p className={`text-[11px] font-semibold ${conteo ? "text-tinta-700" : "text-slate-400"}`}>
            {conteo === 1 ? tu.actividades1 : formato(tu.actividadesN, { n: conteo })}
          </p>
        )}
        {u.avance === null && conteo === undefined && <p className="text-[11px] text-slate-400">{tl.sinActividades}</p>}
        {/* Avance propio en la unidad; en 0 % (o sin actividades) la línea queda en gris claro con su "0 %". */}
        <div className="mt-auto flex items-center gap-2 pt-1" title={formato(tl.avanceAlumno, { p: u.avance ?? 0 })}>
          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-200">
            {!!u.avance && <div className="h-full rounded-full" style={{ width: `${u.avance}%`, background: colorProgreso(u.avance) }} />}
          </div>
          <span className={`text-[11px] font-semibold ${u.avance ? "text-slate-700" : "text-slate-400"}`}>{u.avance ?? 0} %</span>
        </div>
      </div>
    </div>
  );
}
