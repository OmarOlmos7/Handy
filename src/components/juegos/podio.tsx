// Podio final de "Juega con Pascal": los 3 mejores puntajes en escalones (2.º, 1.º, 3.º) con su
// medalla, Pascal celebrando con confeti y las insignias especiales del partido.
import { Medalla } from "@/components/iconos-logros";
import type { FilaMarcador, InsigniaJuego } from "@/lib/juegos";
import { Pascal, pts } from "./comun";

const CONFETI = ["#f59e0b", "#2554e8", "#059669", "#e11d48", "#9333ea", "#0891b2"];

export function Podio({ filas, insignias }: { filas: FilaMarcador[]; insignias: InsigniaJuego[] }) {
  const tres = filas.filter((f) => f.puntos > 0).slice(0, 3);
  const alias = new Map(filas.map((f) => [f.jugador, f.alias]));
  const orden = [tres[1], tres[0], tres[2]];
  const escalones = [
    { alto: "h-[38%]", color: "from-slate-300 to-slate-400", medalla: { icono: "medalla", color: "azul" }, n: 2 },
    { alto: "h-[55%]", color: "from-amber-300 to-amber-500", medalla: { icono: "trofeo", color: "dorado" }, n: 1 },
    { alto: "h-[26%]", color: "from-orange-300 to-orange-600", medalla: { icono: "medalla", color: "naranja" }, n: 3 },
  ];
  const especiales = insignias.filter((i) => !["oro", "plata", "bronce"].includes(i.clave));
  return (
    <div className="relative overflow-hidden rounded-2xl bg-gradient-to-b from-sky-100 to-emerald-50 p-4 shadow-lg ring-1 ring-slate-200">
      {Array.from({ length: 28 }, (_, i) => (
        <span key={i} className="logro-confeti" style={{ left: `${(i * 37) % 100}%`, background: CONFETI[i % CONFETI.length], animationDelay: `${(i % 7) * 0.35}s` }} aria-hidden />
      ))}
      <Pascal pose="alegre" className="absolute top-3 left-3 hidden h-32 w-32 sm:block" alt="Pascal celebra" />
      <h2 className="relative text-center text-3xl font-black text-slate-900 sm:text-4xl">🏆 ¡Final del partido!</h2>
      <div className="relative mx-auto mt-4 flex h-[clamp(260px,42vh,460px)] max-w-3xl items-end justify-center gap-3">
        {orden.map((f, k) => {
          const e = escalones[k];
          if (!f) return <div key={k} className="flex-1" />;
          return (
            <div key={f.jugador} className="logro-salta flex h-full flex-1 flex-col items-center justify-end" style={{ animationDelay: `${[0.6, 1.2, 0.2][k]}s` }}>
              <Medalla icono={e.medalla.icono} color={e.medalla.color} tamano={e.n === 1 ? "grande" : "media"} nivel={4 - e.n} niveles={3} brillo={e.n === 1} />
              <p className="mt-1 max-w-full truncate text-center text-lg font-bold text-slate-900 sm:text-2xl">{f.alias}</p>
              <p className="text-sm font-semibold text-emerald-700 tabular-nums sm:text-lg">{pts(f.puntos)} pts</p>
              <div className={`mt-1 flex w-full ${e.alto} items-start justify-center rounded-t-xl bg-gradient-to-b ${e.color} pt-2 text-4xl font-black text-white shadow-inner sm:text-6xl`}>{e.n}</div>
            </div>
          );
        })}
              </div>
      {tres.length === 0 && <p className="relative mt-4 text-center text-slate-600">Nadie sumó puntos en este partido.</p>}
      {especiales.length > 0 && (
        <ul className="relative mt-5 flex flex-wrap justify-center gap-3">
          {especiales.map((i) => (
            <li key={i.clave} className="flex items-center gap-3 rounded-2xl bg-white/90 px-4 py-2 shadow ring-1 ring-slate-200">
              <Medalla icono={i.icono} color={i.color} tamano="chica" nivel={1} />
              <span>
                <span className="block text-sm font-bold text-slate-900">{i.nombre}</span>
                <span className="block text-xs text-slate-600">
                  {i.jugadores.map((j) => alias.get(j)).join(", ")} · {i.detalle}
                </span>
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
