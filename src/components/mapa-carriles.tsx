"use client";

// Capa "Todas las unidades" del mapa del curso: unidades en carriles, línea de tiempo arriba y
// temas en su fecha (ver src/lib/mapa-carriles.ts).
import { useId, type ReactNode } from "react";
import type { Diccionario } from "@/lib/i18n/diccionario";
import { formato } from "@/lib/i18n/idiomas";
import type { AcomodoCarriles } from "@/lib/mapa-carriles";
import { colorUnidad, temaDe, type AvanceNodo, type NodoTemario, type Punto } from "@/lib/mapa-temario";

const corto = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);

/** Acorta el principio y el final de una línea quebrada (para no tapar los nodos). */
function recortar(p: Punto[], inicio: number, fin: number): Punto[] {
  if (p.length < 2) return p;
  const mover = (de: Punto, hacia: Punto, d: number) => {
    const dx = hacia.x - de.x;
    const dy = hacia.y - de.y;
    const l = Math.hypot(dx, dy) || 1;
    const k = Math.min(d, l / 2) / l;
    return { x: de.x + dx * k, y: de.y + dy * k };
  };
  const c = [...p];
  c[0] = mover(c[0], c[1], inicio);
  c[c.length - 1] = mover(c[c.length - 1], c[c.length - 2], fin);
  return c;
}

/** Trazo de una línea quebrada con las esquinas redondeadas. */
function trazo(p: Punto[], radio = 10): string {
  if (p.length < 3) return p.map((q, i) => `${i ? "L" : "M"} ${q.x} ${q.y}`).join(" ");
  let d = `M ${p[0].x} ${p[0].y}`;
  for (let i = 1; i < p.length - 1; i++) {
    const [a, b, c] = [p[i - 1], p[i], p[i + 1]];
    const r = Math.min(radio, Math.hypot(b.x - a.x, b.y - a.y) / 2, Math.hypot(c.x - b.x, c.y - b.y) / 2);
    const u1 = { x: (a.x - b.x) / (Math.hypot(a.x - b.x, a.y - b.y) || 1), y: (a.y - b.y) / (Math.hypot(a.x - b.x, a.y - b.y) || 1) };
    const u2 = { x: (c.x - b.x) / (Math.hypot(c.x - b.x, c.y - b.y) || 1), y: (c.y - b.y) / (Math.hypot(c.x - b.x, c.y - b.y) || 1) };
    d += ` L ${b.x + u1.x * r} ${b.y + u1.y * r} Q ${b.x} ${b.y} ${b.x + u2.x * r} ${b.y + u2.y * r}`;
  }
  const z = p[p.length - 1];
  return `${d} L ${z.x} ${z.y}`;
}

const R = 12;

export function MapaCarriles({
  acomodo,
  temas,
  avance,
  colorNodo,
  seleccion,
  elegir,
  ruta,
  puntosRuta,
  indicadores,
  locale,
  tm,
  miniPie,
}: {
  acomodo: AcomodoCarriles;
  temas: NodoTemario[];
  avance: Record<string, AvanceNodo>;
  colorNodo: (p: number | null | undefined) => string;
  seleccion: string | null;
  elegir: (clave: string) => void;
  ruta: string[];
  puntosRuta: { clave: string; p?: Punto }[];
  indicadores?: Record<string, number | null>;
  locale: string;
  tm: Diccionario["profesor"]["mapa"];
  miniPie: (p: { x: number; y: number; p: number | null; chico?: boolean }) => ReactNode;
}) {
  const id = useId().replace(/:/g, "");
  const flecha = `flecha-${id}`;
  const flechaFuerte = `flecha-f-${id}`;
  const { eje, etiqueta } = acomodo;
  const selTema = seleccion ? temaDe(seleccion) : null;
  const mes = (f: string, conAnio: boolean) =>
    new Date(`${f}T12:00:00Z`).toLocaleDateString(locale, { month: "short", ...(conAnio ? { year: "numeric" } : {}), timeZone: "UTC" });

  return (
    <div className="overflow-x-auto">
      <svg
        viewBox={`0 0 ${acomodo.ancho} ${acomodo.alto}`}
        className="mx-auto block h-auto w-full select-none"
        style={{ minWidth: Math.round(acomodo.ancho * 0.7) }}
        role="img"
        aria-label={tm.titulo}
      >
        <defs>
          <marker id={flecha} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
            <path d="M0 0 L10 5 L0 10 Z" fill="#64748b" />
          </marker>
          <marker id={flechaFuerte} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
            <path d="M0 0 L10 5 L0 10 Z" fill="#1e293b" />
          </marker>
        </defs>

        {/* Línea de tiempo del curso */}
        {eje && (
          <g>
            <line x1={eje.desde} y1={eje.y + 14} x2={eje.hasta} y2={eje.y + 14} stroke="#94a3b8" strokeWidth={2} strokeLinecap="round" />
            {eje.marcas.map((m, i) => (
              <g key={m.fecha}>
                <line x1={m.x} y1={eje.y + 8} x2={m.x} y2={eje.y + 20} stroke="#94a3b8" strokeWidth={1.5} />
                <text x={m.x} y={eje.y} textAnchor="middle" className="fill-slate-500 text-[12px] font-medium">
                  {mes(m.fecha, i === 0 || m.fecha.slice(5, 7) === "01")}
                </text>
              </g>
            ))}
            {eje.hoy !== undefined && (
              <g className="pointer-events-none">
                <line x1={eje.hoy} y1={eje.y + 6} x2={eje.hoy} y2={acomodo.alto - 6} stroke="#dc2626" strokeOpacity={0.5} strokeWidth={1.5} strokeDasharray="5 5" />
                <circle cx={eje.hoy} cy={eje.y + 14} r={5} fill="#dc2626" stroke="#fff" strokeWidth={1.5} />
                <text x={eje.hoy + 8} y={eje.y + 30} className="fill-red-600 text-[11px] font-semibold">
                  {tm.hoy}
                </text>
              </g>
            )}
          </g>
        )}

        {/* Guías de los carriles */}
        {acomodo.carriles.map((c) => (
          <line key={`g${c.clave}`} x1={acomodo.x0 - 30} y1={c.y} x2={acomodo.ancho - 16} y2={c.y} stroke="#cbd5e1" strokeWidth={1} strokeDasharray="3 5" />
        ))}

        {/* Unidades relacionadas por completo: arcos a la izquierda de las etiquetas */}
        {acomodo.completas.map((x) => {
          const resaltada = seleccion === x.a || seleccion === x.b;
          return (
            <path key={`c${x.ua}-${x.ub}`} d={trazo(x.puntos, 12)} fill="none" stroke="#1e293b" strokeOpacity={resaltada ? 0.9 : 0.5} strokeWidth={resaltada ? 5 : 3.5} strokeLinecap="round">
              <title>{`${x.a} ↔ ${x.b}: ${tm.relacionUnidades}${x.motivo ? ` — ${x.motivo}` : ""}`}</title>
            </path>
          );
        })}

        {/* Temas afines: por arriba de la escalera, en ángulo recto */}
        {acomodo.afines.map((l) => {
          const resaltada = selTema !== null && (l.a === selTema || l.b === selTema);
          return (
            <path
              key={`a${l.a}|${l.b}`}
              d={trazo(recortar(l.puntos, R + 4, R + 6))}
              fill="none"
              stroke={resaltada ? "#1e293b" : "#475569"}
              strokeOpacity={resaltada ? 0.95 : 0.5}
              strokeWidth={resaltada ? 2.4 : 1.3}
              markerEnd={`url(#${resaltada ? flechaFuerte : flecha})`}
            >
              {l.motivo && <title>{l.motivo}</title>}
            </path>
          );
        })}

        {/* Secuencia del temario */}
        {acomodo.secuencia.map((l) => (
          <path key={`s${l.a}|${l.b}`} d={trazo(recortar(l.puntos, R + 5, R + 7))} fill="none" stroke="#64748b" strokeOpacity={0.8} strokeWidth={2} markerEnd={`url(#${flecha})`} />
        ))}

        {/* Ruta del alumno */}
        {puntosRuta.length > 1 && (
          <polyline
            className="pointer-events-none"
            points={puntosRuta.map((x) => `${x.p!.x},${x.p!.y}`).join(" ")}
            fill="none"
            stroke="#2563eb"
            strokeWidth={3}
            strokeOpacity={0.45}
            strokeLinejoin="round"
            strokeDasharray="10 6"
          />
        )}

        {/* Etiquetas de las unidades */}
        {acomodo.carriles.map((c) => {
          const col = colorUnidad(c.unidad);
          const av = avance[c.clave];
          const activo = seleccion === c.clave;
          return (
            <g key={`u${c.clave}`} className="cursor-pointer" onClick={() => elegir(c.clave)}>
              <title>{`${c.nombre} — ${tm.abrirUnidad}`}</title>
              <rect x={etiqueta.x} y={c.y - 18} width={etiqueta.ancho} height={36} rx={9} fill={col.fondo} stroke={col.borde} strokeWidth={activo ? 3 : 1.5} />
              <circle cx={etiqueta.x + 20} cy={c.y} r={14.5} fill="none" stroke={colorNodo(av?.promedio)} strokeWidth={av?.actividades.length ? 3 : 0} />
              <circle cx={etiqueta.x + 20} cy={c.y} r={12} fill={col.nodo} />
              <text x={etiqueta.x + 20} y={c.y + 4} textAnchor="middle" className="pointer-events-none fill-white text-[11px] font-bold">
                {formato(tm.unidadCorta, { n: c.unidad + 1 })}
              </text>
              <text x={etiqueta.x + 40} y={c.y + 4.5} className="pointer-events-none fill-slate-800 text-[13px] font-semibold">
                {corto(c.nombre, 20)}
              </text>
              {indicadores && miniPie({ x: etiqueta.x + etiqueta.ancho / 2, y: c.y + 32, p: indicadores[c.clave] ?? null, chico: true })}
            </g>
          );
        })}

        {/* Temas */}
        {temas.map((n) => {
          const p = acomodo.posiciones[n.clave];
          if (!p) return null;
          const c = colorUnidad(n.unidad);
          const av = avance[n.clave];
          const activo = seleccion === n.clave;
          const iRuta = ruta.indexOf(n.clave);
          const numero = acomodo.numeros[n.clave] ?? "";
          const sinNumero = n.nombre.replace(/^\d+(\.\d+)*[.)]?\s*/, "");
          const nombreCorto = acomodo.paso >= 72 ? corto(sinNumero, Math.floor(acomodo.paso / 6.2)) : "";
          return (
            <g key={n.clave} className="cursor-pointer" onClick={() => elegir(n.clave)}>
              <title>{n.nombre}</title>
              {activo && <circle cx={p.x} cy={p.y} r={R + 9} fill="#0f172a" fillOpacity={0.12} />}
              <circle cx={p.x} cy={p.y} r={R + 3.5} fill="#fff" stroke={colorNodo(av?.promedio)} strokeWidth={av?.actividades.length ? 3.5 : 0} />
              <circle cx={p.x} cy={p.y} r={R} fill={c.nodo} stroke={c.borde} strokeWidth={activo ? 3 : 1.5} />
              {av && av.actividades.length > 0 && (
                <text x={p.x} y={p.y + 3.5} textAnchor="middle" className="pointer-events-none fill-white text-[10px] font-bold">
                  {av.actividades.length}
                </text>
              )}
              {iRuta >= 0 && (
                <g>
                  <circle cx={p.x + R} cy={p.y - R} r={8} fill="#2563eb" stroke="#fff" strokeWidth={1.5} />
                  <text x={p.x + R} y={p.y - R + 3.5} textAnchor="middle" className="pointer-events-none fill-white text-[9px] font-bold">
                    {iRuta + 1}
                  </text>
                </g>
              )}
              {/* Número del tema y, si cabe, su nombre corto (el completo, en el globo y al tocarlo). */}
              <text
                x={p.x}
                y={p.y + R + 15}
                textAnchor="middle"
                className="pointer-events-none fill-slate-800 text-[12px] font-bold"
                style={{ paintOrder: "stroke", stroke: "rgba(255,255,255,0.9)", strokeWidth: 3 }}
              >
                {numero}
              </text>
              {nombreCorto && (
                <text
                  x={p.x}
                  y={p.y + R + 28}
                  textAnchor="middle"
                  className="pointer-events-none fill-slate-600 text-[11px]"
                  style={{ paintOrder: "stroke", stroke: "rgba(255,255,255,0.9)", strokeWidth: 3 }}
                >
                  {nombreCorto}
                </text>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
}
