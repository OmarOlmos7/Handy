// Piezas visuales de la taxonomía SOLO: un solo tono (azul tinta) de claro a oscuro según la
// complejidad del nivel, siempre con la abreviatura escrita para no depender del color.
import type { NivelSolo } from "@/lib/perfil/crear";
import { NIVELES_SOLO, indiceSolo } from "@/lib/perfil/solo";

/** Fondo y texto del nivel: escala secuencial de 8 pasos. */
export function colorSolo(n: NivelSolo): { fondo: string; texto: string } {
  const i = Math.max(0, indiceSolo(n));
  // Del azul muy claro al azul tinta oscuro; el texto pasa a blanco solo donde el fondo es oscuro.
  return { fondo: `color-mix(in srgb, #172a6b ${Math.round(6 + i * 13)}%, #dbe6fe)`, texto: i >= 4 ? "#ffffff" : "#172a6b" };
}

/** Etiqueta del nivel con su abreviatura y nombre. */
export function ChipSolo({ nivel, abreviatura, nombre, soloAbreviatura = false, titulo }: { nivel?: NivelSolo; abreviatura?: string; nombre?: string; soloAbreviatura?: boolean; titulo?: string }) {
  if (!nivel) return <span className="text-slate-400">—</span>;
  const c = colorSolo(nivel);
  return (
    <span
      title={titulo ?? nombre}
      className="inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-semibold whitespace-nowrap"
      style={{ backgroundColor: c.fondo, color: c.texto }}
    >
      <span className="tabular-nums">{abreviatura}</span>
      {!soloAbreviatura && nombre && <span className="font-medium first-letter:uppercase">{nombre}</span>}
    </span>
  );
}

/** Barra apilada con cuántos alumnos hay en cada nivel (con 2 px de separación entre tramos). */
export function BarraDistribucion({
  distribucion,
  abreviaturas,
  texto,
}: {
  distribucion: Record<NivelSolo, number>;
  abreviaturas: Record<NivelSolo, string>;
  texto: (nivel: NivelSolo, n: number) => string;
}) {
  const total = NIVELES_SOLO.reduce((s, n) => s + distribucion[n], 0);
  if (!total) return <span className="text-xs text-slate-400">—</span>;
  return (
    <div className="flex h-6 w-full min-w-[9rem] gap-0.5 overflow-hidden rounded-md">
      {NIVELES_SOLO.filter((n) => distribucion[n] > 0).map((n) => {
        const c = colorSolo(n);
        const ancho = (distribucion[n] / total) * 100;
        return (
          <span
            key={n}
            title={texto(n, distribucion[n])}
            className="flex items-center justify-center text-[11px] font-semibold"
            style={{ width: `${ancho}%`, backgroundColor: c.fondo, color: c.texto }}
          >
            {ancho >= 12 ? `${abreviaturas[n]} ${distribucion[n]}` : ""}
          </span>
        );
      })}
    </div>
  );
}

/** Leyenda de los 8 niveles. */
export function LeyendaSolo({ titulo, abreviaturas, nombres }: { titulo: string; abreviaturas: Record<NivelSolo, string>; nombres: Record<NivelSolo, string> }) {
  return (
    <div className="text-xs text-slate-600">
      <p className="mb-1.5 font-medium">{titulo}</p>
      <ul className="flex flex-wrap gap-1.5">
        {NIVELES_SOLO.map((n) => (
          <li key={n}>
            <ChipSolo nivel={n} abreviatura={abreviaturas[n]} nombre={nombres[n]} />
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Escalera de los 8 niveles con el nivel actual resaltado y su descripción. */
export function EscaleraSolo({
  nivel,
  abreviaturas,
  nombres,
  descripciones,
}: {
  nivel?: NivelSolo;
  abreviaturas: Record<NivelSolo, string>;
  nombres: Record<NivelSolo, string>;
  descripciones: Record<NivelSolo, string>;
}) {
  const actual = nivel ? indiceSolo(nivel) : -1;
  return (
    <div>
      <div className="flex h-28 items-end gap-1" role="img" aria-label={nivel ? nombres[nivel] : undefined}>
        {NIVELES_SOLO.map((n, i) => {
          const c = colorSolo(n);
          const alcanzado = i <= actual;
          return (
            <div
              key={n}
              title={`${nombres[n]}: ${descripciones[n]}`}
              className={`flex flex-1 items-start justify-center rounded-t-md pt-1 text-[11px] font-bold ${i === actual ? "ring-2 ring-slate-900 ring-offset-2" : ""}`}
              style={{ height: `${22 + i * 11}%`, backgroundColor: alcanzado ? c.fondo : "#f1f5f9", color: alcanzado ? c.texto : "#94a3b8" }}
            >
              {abreviaturas[n]}
            </div>
          );
        })}
      </div>
      {nivel && (
        <p className="mt-3 text-sm text-slate-700">
          <span className="font-semibold text-slate-900 first-letter:uppercase">{nombres[nivel]}</span> · {descripciones[nivel]}
        </p>
      )}
    </div>
  );
}

/** Escalones del nivel SOLO de cada intento (una sola serie, en orden de fecha). */
export function ProgresionSolo({ puntos, abreviaturas }: { puntos: { nivel: NivelSolo; titulo: string }[]; abreviaturas: Record<NivelSolo, string> }) {
  const ancho = 640;
  const alto = 190;
  const m = { izq: 34, der: 12, arr: 10, aba: 12 };
  const w = ancho - m.izq - m.der;
  const h = alto - m.arr - m.aba;
  const x = (i: number) => m.izq + (puntos.length === 1 ? w / 2 : (i * w) / (puntos.length - 1));
  const y = (n: NivelSolo) => m.arr + h - (indiceSolo(n) * h) / 7;
  const camino = puntos.map((p, i) => (i ? `H${x(i).toFixed(1)}V${y(p.nivel).toFixed(1)}` : `M${x(0).toFixed(1)},${y(p.nivel).toFixed(1)}`)).join("");
  return (
    <svg viewBox={`0 0 ${ancho} ${alto}`} className="h-auto w-full" role="img">
      {NIVELES_SOLO.map((n) => (
        <g key={n}>
          <line x1={m.izq} x2={ancho - m.der} y1={y(n)} y2={y(n)} stroke="#e2e8f0" strokeWidth={1} />
          <text x={m.izq - 6} y={y(n) + 4} textAnchor="end" fontSize={11} fill="#64748b">
            {abreviaturas[n]}
          </text>
        </g>
      ))}
      {puntos.length > 1 && <path d={camino} fill="none" stroke="#2554e8" strokeWidth={2} strokeLinejoin="round" />}
      {puntos.map((p, i) => (
        <g key={i}>
          <circle cx={x(i)} cy={y(p.nivel)} r={5} fill="#2554e8" stroke="#ffffff" strokeWidth={2} />
          <circle cx={x(i)} cy={y(p.nivel)} r={12} fill="transparent">
            <title>{p.titulo}</title>
          </circle>
        </g>
      ))}
    </svg>
  );
}
