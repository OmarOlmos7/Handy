// Gráfica de la solución (por ejemplo el diagrama de V(x) o M(x)) dibujada en SVG con los valores
// que calcula lib/graficas: ejes con marcas, área sombreada, curva y valores rotulados.
import { calcularGrafica, numeroCorto } from "@/lib/graficas";
import type { GraficaSolucion as Grafica, PaginaSolucion } from "@/lib/tipos";
import { TextoMat } from "./texto-mat";

/** Un color distinto por gráfica. */
export const COLORES_GRAFICA = ["#1d43c9", "#dc2626", "#16a34a", "#9333ea", "#ea580c"];

const ANCHO = 700;
const ALTO = 250;
const IZQ = 64;
const DER = 20;
const ARR = 16;
const ABA = 44;

export function GraficaSolucion({ grafica, color }: { grafica: Grafica; color: string }) {
  const s = calcularGrafica(grafica);
  if (!s) return null;
  const px = (x: number) => IZQ + ((x - s.xMin) / (s.xMax - s.xMin || 1)) * (ANCHO - IZQ - DER);
  const py = (y: number) => ARR + ((s.yMax - y) / (s.yMax - s.yMin || 1)) * (ALTO - ARR - ABA);
  const y0 = py(0);
  // Curva continua; entre tramos, la línea vertical del salto (como en el diagrama de cortante).
  const linea = s.tramos
    .map((t, i) => t.map(([x, y], j) => `${i === 0 && j === 0 ? "M" : "L"}${px(x).toFixed(1)},${py(y).toFixed(1)}`).join(" "))
    .join(" ");
  const primero = s.tramos[0][0];
  const ultimo = s.tramos.at(-1)!.at(-1)!;
  const area = `M${px(primero[0]).toFixed(1)},${y0.toFixed(1)} ${linea.replace(/^M/, "L")} L${px(ultimo[0]).toFixed(1)},${y0.toFixed(1)} Z`;
  return (
    <figure className="sin-cortar">
      <figcaption className="mb-1 text-[15px] font-semibold" style={{ color }}>
        <TextoMat texto={grafica.titulo} />
      </figcaption>
      <svg viewBox={`0 0 ${ANCHO} ${ALTO}`} className="h-auto w-full" role="img" aria-label={grafica.titulo}>
        {/* Rejilla y marcas */}
        {s.marcasY.map((v) => (
          <g key={`y${v}`}>
            <line x1={IZQ} x2={ANCHO - DER} y1={py(v)} y2={py(v)} stroke="#e2e8f0" strokeWidth={1} />
            <text x={IZQ - 6} y={py(v) + 4} textAnchor="end" fontSize={11} fill="#64748b">
              {numeroCorto(v)}
            </text>
          </g>
        ))}
        {s.marcasX.map((v) => (
          <g key={`x${v}`}>
            <line x1={px(v)} x2={px(v)} y1={ARR} y2={ALTO - ABA} stroke="#f1f5f9" strokeWidth={1} />
            <text x={px(v)} y={ALTO - ABA + 16} textAnchor="middle" fontSize={11} fill="#64748b">
              {numeroCorto(v)}
            </text>
          </g>
        ))}
        <path d={area} fill={color} fillOpacity={0.14} />
        <line x1={IZQ} x2={ANCHO - DER} y1={y0} y2={y0} stroke="#0f172a" strokeWidth={1.4} />
        <line x1={IZQ} x2={IZQ} y1={ARR} y2={ALTO - ABA} stroke="#0f172a" strokeWidth={1.4} />
        <path d={linea} fill="none" stroke={color} strokeWidth={2.4} strokeLinejoin="round" />
        {s.puntos.map((p, i) => {
          const arriba = p.y >= 0;
          // Cerca de los bordes, el rótulo se recorre hacia adentro para no encimarse con los ejes.
          const ancla = px(p.x) > ANCHO - 90 ? "end" : px(p.x) < IZQ + 60 ? "start" : "middle";
          const xTexto = ancla === "start" ? px(p.x) + 8 : ancla === "end" ? px(p.x) - 8 : px(p.x);
          return (
            <g key={i}>
              <circle cx={px(p.x)} cy={py(p.y)} r={3.5} fill={color} />
              <text
                x={xTexto}
                y={py(p.y) + (arriba ? -8 : 16)}
                textAnchor={ancla}
                fontSize={12}
                fontWeight={600}
                fill="#0f172a"
              >
                {p.etiqueta ? `${p.etiqueta} = ${numeroCorto(p.y)}` : numeroCorto(p.y)}
              </text>
            </g>
          );
        })}
        <text x={(IZQ + ANCHO - DER) / 2} y={ALTO - 8} textAnchor="middle" fontSize={12} fontWeight={600} fill="#334155">
          {grafica.ejeX}
        </text>
        <text x={14} y={(ARR + ALTO - ABA) / 2} textAnchor="middle" fontSize={12} fontWeight={600} fill="#334155" transform={`rotate(-90 14 ${(ARR + ALTO - ABA) / 2})`}>
          {grafica.ejeY}
        </text>
      </svg>
    </figure>
  );
}

/** Páginas extra de la solución en tarjetas (solución en texto: actividades escaneadas o en plataforma). */
export function PaginasSolucionWeb({ paginas, tituloPorOmision }: { paginas: PaginaSolucion[]; tituloPorOmision: string }) {
  let color = 0;
  return (
    <>
      {paginas.map((p, i) => (
        <section key={i} className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
          <h3 className="text-lg font-semibold text-slate-900">
            <TextoMat texto={p.titulo || tituloPorOmision} />
          </h3>
          {p.texto.length > 0 && (
            <ol className="mt-2 space-y-1 text-sm text-slate-700">
              {p.texto.map((l, j) => (
                <li key={j}>
                  <TextoMat texto={l} />
                </li>
              ))}
            </ol>
          )}
          <div className="mt-4 space-y-6">
            {p.graficas.map((g, j) => (
              <GraficaSolucion key={j} grafica={g} color={COLORES_GRAFICA[color++ % COLORES_GRAFICA.length]} />
            ))}
          </div>
        </section>
      ))}
    </>
  );
}
