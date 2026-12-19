// Marcas verticales de fecha en el eje horizontal de las gráficas del perfil (ver lib/perfil/eje-tiempo).
import type { EjeTiempo } from "@/lib/perfil/eje-tiempo";

/** Líneas punteadas verticales con su fecha abajo. Va dentro de un <svg>. */
export function MarcasTiempo({ eje, izq, ancho, arriba, abajo }: { eje: EjeTiempo; izq: number; ancho: number; arriba: number; abajo: number }) {
  const x = (t: number) => izq + ((t - eje.inicio) / (eje.fin - eje.inicio)) * ancho;
  const ultima = eje.marcas.length - 1;
  return (
    <g>
      {eje.marcas.map((m, i) => (
        <g key={i}>
          <line x1={x(m.t)} x2={x(m.t)} y1={arriba} y2={abajo + 4} stroke="#cbd5e1" strokeWidth={1} strokeDasharray="3 3" />
          <text x={x(m.t)} y={abajo + 16} textAnchor={i === 0 ? "start" : i === ultima ? "end" : "middle"} fontSize={11} fill="#64748b">
            {m.texto}
          </text>
        </g>
      ))}
    </g>
  );
}
