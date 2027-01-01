// Campana del esfuerzo de una pregunta: eje de tiempo (0 a los segundos de la pregunta), la curva
// normal centrada donde contestó el 40 % de quienes acertaron y un punto por cada respuesta
// correcta (sin nombres). Explica en el salón por qué no gana quien contesta más rápido.
import { pesoCampana, PUNTOS_ESFUERZO, type ResultadoPregunta } from "@/lib/juegos";

export function CurvaEsfuerzo({ resultado, segundos, bolsa }: { resultado: ResultadoPregunta; segundos: number; bolsa: boolean }) {
  const W = 600;
  const H = 170;
  const piso = 140;
  const alto = 110;
  const buenas = resultado.respuestas.filter((r) => r.correcta);
  const sx = (t: number) => 20 + (Math.min(t, segundos) / segundos) * (W - 40);
  const puntos = Array.from({ length: 121 }, (_, i) => {
    const t = (i / 120) * segundos;
    return `${sx(t).toFixed(1)},${(piso - pesoCampana(t, resultado.mu, resultado.sigma) * alto).toFixed(1)}`;
  });
  return (
    <figure className="rounded-2xl bg-white p-3 shadow ring-1 ring-slate-200">
      <figcaption className="mb-1 flex flex-wrap items-baseline justify-between gap-2 px-1 text-sm">
        <span className="font-semibold text-slate-900">🧠 Bono de esfuerzo</span>
        <span className="text-slate-600">
          {bolsa ? `${PUNTOS_ESFUERZO} puntos repartidos entre quienes acertaron` : `Hasta +${PUNTOS_ESFUERZO} por acertar pensando`}: el centro es donde contestó el 40 % de la clase ({resultado.mu.toFixed(1)} s)
        </span>
      </figcaption>
      {buenas.length === 0 ? (
        <p className="py-8 text-center text-sm text-slate-500">Nadie acertó esta vez: no hay bono de esfuerzo.</p>
      ) : (
        <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label={`Curva de esfuerzo centrada en ${resultado.mu.toFixed(1)} segundos`}>
          <defs>
            <linearGradient id="relleno-campana" x1="0" x2="0" y1="0" y2="1">
              <stop offset="0" stopColor="#8b5cf6" stopOpacity="0.45" />
              <stop offset="1" stopColor="#8b5cf6" stopOpacity="0.03" />
            </linearGradient>
          </defs>
          <polygon points={`${sx(0)},${piso} ${puntos.join(" ")} ${sx(segundos)},${piso}`} fill="url(#relleno-campana)" />
          <polyline points={puntos.join(" ")} fill="none" stroke="#7c3aed" strokeWidth="3" />
          <line x1={sx(resultado.mu)} x2={sx(resultado.mu)} y1={piso - alto - 6} y2={piso} stroke="#7c3aed" strokeDasharray="4 4" />
          <text x={sx(resultado.mu)} y={piso - alto - 10} textAnchor="middle" fontSize="12" fill="#5b21b6" fontWeight="700">
            40 %
          </text>
          <line x1="20" x2={W - 20} y1={piso} y2={piso} stroke="#94a3b8" />
          {[0, 0.25, 0.5, 0.75, 1].map((f) => (
            <text key={f} x={sx(f * segundos)} y={piso + 18} textAnchor="middle" fontSize="12" fill="#64748b">
              {Math.round(f * segundos)} s
            </text>
          ))}
          {buenas.map((r, i) => (
            <circle key={r.jugador} cx={sx(r.segundos)} cy={piso - pesoCampana(Math.min(r.segundos, segundos), resultado.mu, resultado.sigma) * alto - (i % 3) * 3} r="6" fill="#f59e0b" stroke="#fff" strokeWidth="1.5" />
          ))}
        </svg>
      )}
    </figure>
  );
}
