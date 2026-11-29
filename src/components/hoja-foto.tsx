"use client";

// Foto real de la hoja del alumno con las correcciones, igual que el PDF corregido:
// sobre la hoja, un círculo relleno con el número de comentario y la paloma o el tache
// a un lado; en el margen derecho, los comentarios numerados a la misma altura.
import { formato } from "@/lib/i18n/idiomas";
import { useTextos } from "./proveedor-textos";
import { useLayoutEffect, useRef } from "react";
import type { Actividad, Entrega } from "@/lib/tipos";
import { anotacionesNumeradas, fraccionEjercicio, mitadSeccion, puntosTexto } from "@/lib/elementos";
import { esCerrado, incisosCerrado } from "@/lib/calificar";
import { conPuntaje } from "@/lib/modalidad";
import { coloresPorRenglon, xEtiqueta } from "@/lib/marcas-hoja";

/** Rojo para el primer error del renglón; los siguientes del mismo renglón, en otros colores. */
const COLORES_ERROR = ["var(--color-error)", "#ea580c", "#7c3aed", "#db2777", "#0369a1", "#0f766e"];

interface MarcaEnHoja {
  numeral: string;
  nombre: string;
  ok: boolean;
  pagina: number;
  y: number;
  /** Inicio de la expresión (solo si se conoce): se subraya si es un error. */
  x0?: number;
  /** Final de la expresión: la etiqueta va a su derecha. */
  x1: number;
  /** y es la línea base del renglón (la etiqueta sube un poco para quedar a media altura). */
  base: boolean;
}

export function HojaFoto({
  actividad,
  entrega,
  pagina,
  anotada = true,
  modoProfesor = false,
}: {
  actividad: Actividad;
  entrega: Entrega;
  pagina: number;
  anotada?: boolean;
  modoProfesor?: boolean;
}) {
  const th = useTextos().t.profesor.hojaAlumno;
  const margen = useRef<HTMLDivElement>(null);
  const foto = useRef<HTMLImageElement>(null);
  const ruta = entrega.imagenes?.[pagina - 1];
  const puntaje = conPuntaje(actividad);
  const marcas = anotada
    ? numerarMarcas(entrega).filter(
        (m) => (m.res.ubicacion?.pagina ?? 1) === pagina,
      )
    : [];

  // Numerales de la rúbrica (y fragmentos subrayados) de todas las páginas, con su color: los
  // errores que comparten renglón llevan colores distintos, en la hoja y en el margen.
  const sobreHoja: MarcaEnHoja[] = anotada
    ? entrega.resultados.flatMap((res) => {
        const r = actividad.reactivos.find((x) => x.numero === res.numero);
        if (!r) return [];
        return anotacionesNumeradas(actividad, r, res).flatMap((el): MarcaEnHoja[] => {
          const s = el.subrayado;
          if (s) return [{ numeral: el.numeral, nombre: el.nombre, ok: false, pagina: s.pagina, y: s.y, x0: s.x0, x1: s.x1, base: true }];
          const u = el.ubicacion;
          if (!u) return [];
          return [{ numeral: el.numeral, nombre: el.nombre, ok: el.ok, pagina: u.pagina, y: u.y, x0: u.x0, x1: u.x, base: u.x0 !== undefined }];
        });
      })
    : [];
  const indiceColor = coloresPorRenglon(
    sobreHoja.filter((m) => !m.ok && m.x0 !== undefined).map((m) => ({ clave: m.numeral, pagina: m.pagina, y: m.y, x: m.x0! })),
  );
  const colorMarca = (m: { numeral: string; ok: boolean }) =>
    m.ok ? "var(--color-acierto)" : COLORES_ERROR[(indiceColor.get(m.numeral) ?? 0) % COLORES_ERROR.length];

  // Los comentarios empiezan en la parte superior del margen y bajan uno tras otro (como en el PDF).
  useLayoutEffect(() => {
    const caja = margen.current;
    const img = foto.current;
    if (!caja || !img) return;
    const acomodar = () => {
      const alto = img.clientHeight;
      let limite = 8;
      for (const el of Array.from(caja.children) as HTMLElement[]) {
        // El pastel de un ejercicio con varios incisos va a la mitad de su sección en la hoja.
        const mitad = Number(el.dataset.mitad);
        const top = el.dataset.mitad ? Math.max(limite, mitad * alto - 15) : limite;
        el.style.top = `${top}px`;
        limite = top + el.offsetHeight + 6;
      }
      // Si los comentarios no caben junto a la foto, el margen crece hacia abajo.
      caja.style.minHeight = limite > alto ? `${limite}px` : "";
    };
    acomodar();
    const obs = new ResizeObserver(acomodar);
    obs.observe(img);
    return () => obs.disconnect();
  }, [entrega, pagina, anotada]);

  if (!ruta) return null;
  return (
    <div className="flex overflow-hidden rounded-md bg-white shadow-md ring-1 ring-slate-200">
      <div
        className={`@container relative self-start ${marcas.length ? "w-[72%]" : "w-full"}`}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          ref={foto}
          src={`/api/archivos/${ruta}`}
          alt={formato(th.fotoAlt, { p: pagina })}
          className="block h-auto w-full"
        />
        {marcas.map(({ res }) => {
          const r = actividad.reactivos.find((x) => x.numero === res.numero);
          if (!r) return null;
          const completo = res.puntosObtenidos >= r.puntos;
          // Con varios incisos, el pastel va solo en el costado: sobre la hoja ya están las marcas de cada inciso.
          if (fraccionEjercicio(actividad, r, res) !== undefined) return null;
          const x = Math.min(0.94, Math.max(0.02, res.ubicacion?.x ?? 0.9));
          const y = Math.min(0.98, Math.max(0.02, res.ubicacion?.y ?? 0.5));
          return (
            <span
              key={res.numero}
              className={`absolute ml-2 flex -translate-y-1/2 items-center gap-0.5 ${completo ? "text-acierto" : "text-error"}`}
              style={{ left: `${x * 100}%`, top: `${y * 100}%` }}
            >
              <Numero n={res.numero} completo={completo} />
              <span className="text-base font-bold leading-none drop-shadow-[0_0_2px_white]">
                {completo ? "✓" : "✗"}
              </span>
              {!completo && unicaIncorrecta(r, res.respuestaLeida) && (
                <span className="font-mano text-base font-bold leading-none drop-shadow-[0_0_2px_white]">{unicaIncorrecta(r, res.respuestaLeida)}</span>
              )}
            </span>
          );
        })}
        {/* Cerrados con varios renglones: paloma junto a cada respuesta correcta; tache y la letra correcta junto a cada incorrecta. */}
        {anotada &&
          entrega.resultados.flatMap((res) => {
            const r = actividad.reactivos.find((x) => x.numero === res.numero);
            if (!r || !esCerrado(r) || !res.ubicacionesIncisos?.length) return [];
            return incisosCerrado(r, res.respuestaLeida).flatMap((inc, j) => {
              const u = res.ubicacionesIncisos?.[j];
              if (!u || u.pagina !== pagina) return [];
              if (inc.palabra) {
                // Palabra elegida: paloma sobre la elegida si acertó; si no, tache sobre la correcta.
                const ux = inc.correcto ? u.x : (u.xCorrecta ?? u.x);
                const uy = inc.correcto ? u.y : (u.yCorrecta ?? u.y);
                return [
                  <span
                    key={`i${res.numero}.${j}`}
                    className={`absolute -translate-x-1/2 -translate-y-full text-sm font-bold leading-none drop-shadow-[0_0_2px_white] sm:text-base ${inc.correcto ? "text-acierto" : "text-error"}`}
                    style={{ left: `${Math.min(0.98, Math.max(0.01, ux)) * 100}%`, top: `${Math.min(0.98, Math.max(0.02, uy)) * 100}%` }}
                  >
                    {inc.correcto ? "✓" : "✗"}
                  </span>,
                ];
              }
              return [
                <span
                  key={`i${res.numero}.${j}`}
                  className={`absolute ml-0.5 flex -translate-y-1/2 items-center gap-0.5 font-bold leading-none drop-shadow-[0_0_2px_white] ${inc.correcto ? "text-acierto" : "text-error"}`}
                  style={{ left: `${Math.min(0.95, Math.max(0, u.x)) * 100}%`, top: `${Math.min(0.98, Math.max(0.02, u.y)) * 100}%` }}
                >
                  <span className="text-sm sm:text-base">{inc.correcto ? "✓" : "✗"}</span>
                  {!inc.correcto && <span className="font-mano text-sm sm:text-base">{inc.correcta}</span>}
                </span>,
              ];
            });
          })}
        {/* Sobre la hoja solo van los numerales, a la derecha de la expresión que señalan; los
            errores van subrayados (con otro color si comparten renglón). La descripción, en el margen. */}
        {sobreHoja
          .filter((m) => m.pagina === pagina)
          .flatMap((m, _, lista) => {
            // Si otra etiqueta ya cae en el mismo lugar, esta se recorre a su derecha.
            const antes = lista.slice(0, lista.indexOf(m)).filter((o) => Math.abs(o.y - m.y) < 0.012 && Math.abs(o.x1 - m.x1) < 0.02).length;
            const color = colorMarca(m);
            const subrayar = !m.ok && m.x0 !== undefined && m.x1 - m.x0 > 0.004;
            const y = Math.min(0.98, Math.max(0.02, m.base ? m.y - 0.012 : m.y));
            return [
              subrayar && (
                <span
                  key={`s${m.numeral}`}
                  aria-hidden
                  className="pointer-events-none absolute h-0 translate-y-0.5 border-b-2"
                  style={{ left: `${m.x0! * 100}%`, width: `${(m.x1 - m.x0!) * 100}%`, top: `${m.y * 100}%`, borderColor: color }}
                />
              ),
              <span
                key={`e${m.numeral}`}
                title={m.nombre}
                className="absolute flex -translate-y-1/2 leading-none"
                style={{ left: `calc(${xEtiqueta(m.x1) * 100}% + ${antes * 2.8}cqw)`, top: `${y * 100}%` }}
              >
                <Etiqueta texto={m.numeral} color={color} grande />
              </span>,
            ];
          })}
      </div>
      {marcas.length > 0 && (
        <div
          ref={margen}
          className="relative w-[28%] border-l border-slate-300"
        >
          {marcas.map(({ res }) => {
            const r = actividad.reactivos.find((x) => x.numero === res.numero);
            if (!r) return null;
            const completo = res.puntosObtenidos >= r.puntos;
            const color = completo ? "text-acierto" : "text-error";
            return (
              <div
                key={res.numero}
                data-mitad={fraccionEjercicio(actividad, r, res) === undefined ? undefined : mitadSeccion(actividad, r, res)}
                className="absolute inset-x-0 px-1.5 sm:px-2"
                style={{ top: 0 }}
              >
                <div className={`flex items-center gap-1 ${color}`}>
                  <Numero n={res.numero} completo={completo} fraccion={fraccionEjercicio(actividad, r, res)} />
                  <span className="text-base font-bold leading-none">
                    {completo ? "✓" : "✗"}
                  </span>
                  <span className="text-xs font-semibold leading-none sm:text-sm">
                    {formato(th.reactivo, { n: res.numero })}
                    {puntaje && ` · ${puntosTexto(res.puntosObtenidos)}/${puntosTexto(r.puntos)}`}
                  </span>
                  {modoProfesor && res.confianza === "baja" && (
                    <span className="rounded bg-aviso px-1 text-[10px] font-semibold text-white">
                      {th.revisar}
                    </span>
                  )}
                </div>
                {res.comentario && (
                  <p
                    className={`font-mano mt-0.5 text-xs leading-tight sm:text-sm ${color}`}
                  >
                    {res.comentario}
                  </p>
                )}
                {anotacionesNumeradas(actividad, r, res).length > 0 && (
                  <ul className="mt-1 space-y-0.5 text-[10px] leading-tight text-slate-600 sm:text-[11px]">
                    {anotacionesNumeradas(actividad, r, res).map((el) => {
                      const ok = el.ok;
                      return (
                        <li key={el.numeral} className={`flex items-start gap-1 ${ok ? "text-acierto" : "text-error"}`}>
                          <span className="w-2.5 shrink-0 text-center font-bold">{ok ? "✓" : "✗"}</span>
                          <Etiqueta texto={el.numeral} color={colorMarca({ numeral: el.numeral, ok })} />
                          <span>
                            {el.nombre}
                            {puntaje && el.puntos && ` ${puntosTexto(el.puntos.obtenidos)}/${puntosTexto(el.puntos.total)}`}
                          </span>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

/**
 * Número del ejercicio. Si tiene varios reactivos, es un mini pastel 1.5 veces más grande:
 * en verde la parte correcta y en rojo el resto.
 */
function Numero({ n, completo, fraccion }: { n: number; completo: boolean; fraccion?: number }) {
  if (fraccion !== undefined) {
    const p = Math.round(fraccion * 1000) / 10;
    return (
      <span
        className="inline-flex h-[1.875rem] w-[1.875rem] shrink-0 items-center justify-center rounded-full text-base font-bold leading-none text-white ring-2 ring-white [text-shadow:0_0_2px_rgb(0_0_0/0.45)]"
        style={{ background: `conic-gradient(var(--color-acierto) 0 ${p}%, var(--color-error) ${p}% 100%)` }}
        title={`${p}%`}
      >
        {n}
      </span>
    );
  }
  return (
    <span
      className={`inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-bold leading-none text-white ring-2 ring-white ${completo ? "bg-acierto" : "bg-error"}`}
    >
      {n}
    </span>
  );
}

/** Respuesta correcta de un cerrado de una sola respuesta (opción múltiple, V/F) mal contestado. */
function unicaIncorrecta(r: Actividad["reactivos"][number], leida: string) {
  if (!esCerrado(r)) return "";
  const lista = incisosCerrado(r, leida);
  return lista.length === 1 && !lista[0].correcto ? lista[0].correcta : "";
}

/**
 * Numeral del elemento (1.1, 1.2…) en un círculo de color. Sobre la hoja ("grande") su tamaño va
 * en proporción al ancho de la foto (60 % del tamaño anterior), así crece en la vista completa.
 */
function Etiqueta({ texto, color, grande = false }: { texto: string; color: string; grande?: boolean }) {
  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center rounded-full font-bold leading-none text-white ${grande ? "" : "h-3.5 min-w-3.5 px-1 text-[8px] sm:h-4 sm:min-w-4 sm:text-[9px]"}`}
      style={
        grande
          ? { background: color, boxShadow: "0 0 0 1px white", height: "max(9px, 2.2cqw)", minWidth: "max(9px, 2.2cqw)", fontSize: "max(5.5px, 1.2cqw)", padding: "0 max(2px, 0.4cqw)" }
          : { background: color }
      }
    >
      {texto}
    </span>
  );
}

/** Números de comentario en orden de lectura: página, luego de arriba abajo, luego de izquierda a derecha. */
export function numerarMarcas(entrega: Entrega) {
  return entrega.resultados
    .slice()
    .sort(
      (a, b) =>
        (a.ubicacion?.pagina ?? 1) - (b.ubicacion?.pagina ?? 1) ||
        (a.ubicacion?.y ?? 0.5) - (b.ubicacion?.y ?? 0.5) ||
        (a.ubicacion?.x ?? 0.9) - (b.ubicacion?.x ?? 0.9),
    )
    .map((res, i) => ({ res, numero: i + 1 }));
}

/** Hojas corregidas ya archivadas en el PDF (las fotos se borraron). */
export function HojasArchivadas({ actividadId, matricula }: { actividadId: string; matricula: string }) {
  const th = useTextos().t.profesor.hojaAlumno;
  const url = `/api/pdf/${actividadId}/${encodeURIComponent(matricula)}?hojas=1`;
  return (
    <div className="overflow-hidden rounded-xl bg-white shadow-sm ring-1 ring-slate-200">
      <iframe src={`${url}#view=FitH`} title={th.hojasCorregidas} className="h-[80vh] w-full" />
      <a
        href={url}
        target="_blank"
        className="block border-t border-slate-100 px-4 py-2 text-center text-xs font-medium text-tinta-700 hover:bg-slate-50"
      >
        {th.abrirHojas}
      </a>
    </div>
  );
}
