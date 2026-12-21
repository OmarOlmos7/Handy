"use client";

// La carrera de "Juega con Pascal": cancha de futbol vista de lado a lado, con la salida a la
// izquierda y la portería a la derecha. Cada uno de los 5 primeros lugares es un balón en su
// carril que rueda desde donde iba hasta donde quedó; Pascal corre junto al líder y celebra el gol.
import { useEffect, useState } from "react";
import type { FilaMarcador } from "@/lib/juegos";
import { Balon, Pascal, pts } from "./comun";

const SALIDA = 7; // % del ancho donde está la línea de salida
const META = 91; // % donde está la línea de gol (avance = 1 entra a la red)
const x = (avance: number) => SALIDA + Math.min(Math.max(avance, 0), 1) * (META - SALIDA + 3);

export function Cancha({ filas, pregunta, total }: { filas: FilaMarcador[]; pregunta: number; total: number }) {
  const top = filas.slice(0, 5);
  // Primero se dibujan donde iban y un instante después ruedan a su nuevo lugar.
  const [rodando, setRodando] = useState(false);
  useEffect(() => {
    const t = window.setTimeout(() => setRodando(true), 120);
    return () => window.clearTimeout(t);
  }, []);
  const lider = top[0];
  const gol = Boolean(lider && lider.avance >= 0.999);
  const posLider = lider ? x(rodando ? lider.avance : lider.avanceAnterior) : SALIDA;
  const transicion = "left 1.6s cubic-bezier(0.22, 1, 0.36, 1), width 1.6s cubic-bezier(0.22, 1, 0.36, 1)";

  return (
    <div className="relative w-full overflow-hidden rounded-2xl shadow-lg ring-4 ring-white" style={{ aspectRatio: "16 / 7.4", background: "repeating-linear-gradient(90deg, #15803d 0 6.25%, #16a34a 6.25% 12.5%)" }}>
      {/* Líneas de la cancha */}
      <div className="absolute inset-[3%] rounded-sm border-2 border-white/80" aria-hidden />
      <div className="absolute top-[3%] bottom-[3%] left-1/2 border-l-2 border-white/80" aria-hidden />
      <div className="absolute top-1/2 left-1/2 aspect-square h-[30%] -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white/80" aria-hidden />
      <div className="absolute top-[8%] bottom-[8%] border-2 border-r-0 border-white/80" style={{ left: `${META - 9}%`, right: "3%" }} aria-hidden />
      {/* Portería con red */}
      <div
        className="absolute top-[12%] bottom-[12%] rounded-l-md border-[3px] border-r-0 border-white"
        style={{ left: `${META}%`, right: "0.5%", background: "repeating-linear-gradient(45deg, #ffffff55 0 2px, transparent 2px 9px), repeating-linear-gradient(-45deg, #ffffff55 0 2px, transparent 2px 9px)" }}
        aria-hidden
      />
      {/* Salida */}
      <div className="absolute top-[3%] bottom-[3%] border-l-4 border-dashed border-amber-300" style={{ left: `${SALIDA}%` }} aria-hidden />
      <span className="absolute top-[4.5%] rounded bg-amber-300 px-1.5 text-[1.1cqw] font-bold tracking-wide text-amber-950 uppercase" style={{ left: `${SALIDA + 0.6}%`, fontSize: "clamp(9px, 1vw, 14px)" }}>
        Salida
      </span>
      <span className="absolute top-[5%] rounded bg-white/90 px-1.5 font-bold tracking-wide text-emerald-800 uppercase" style={{ right: "1.2%", fontSize: "clamp(9px, 1vw, 14px)" }}>
        Meta
      </span>
      <span className="absolute bottom-[4.5%] left-[8.5%] rounded-full bg-black/35 px-3 py-0.5 font-semibold text-white" style={{ fontSize: "clamp(10px, 1.2vw, 18px)" }}>
        Pregunta {pregunta} de {total}
      </span>

      {/* Carriles: 5 primeros lugares */}
      {top.map((f, i) => {
        const y = 15 + i * 16;
        const izq = x(rodando ? f.avance : f.avanceAnterior);
        const sube = f.lugarAnterior - f.lugar;
        return (
          <div key={f.jugador} className="absolute inset-x-0" style={{ top: `${y}%`, height: "13%" }}>
            {/* Estela del balón */}
            <div className="absolute top-1/2 h-1 -translate-y-1/2 rounded-full bg-white/50" style={{ left: `${SALIDA}%`, width: `${izq - SALIDA}%`, transition: transicion }} aria-hidden />
            <div className="absolute top-0 flex h-full -translate-x-1/2 items-center" style={{ left: `${izq}%`, transition: transicion }}>
              <Balon className={`h-full w-auto ${rodando ? "juego-balon" : ""}`} />
              <span className="absolute right-[calc(100%+6px)] flex items-center gap-1.5 whitespace-nowrap rounded-full bg-white px-2.5 py-1 font-semibold text-slate-900 shadow" style={{ fontSize: "clamp(10px, 1.25vw, 20px)" }}>
                <span className={`inline-flex h-[1.6em] w-[1.6em] items-center justify-center rounded-full text-white ${["bg-amber-500", "bg-slate-400", "bg-orange-700", "bg-tinta-600", "bg-tinta-600"][i]}`}>{f.lugar}</span>
                <span className="max-w-[12ch] truncate">{f.alias}</span>
                <span className="text-emerald-700 tabular-nums">{pts(f.puntos)}</span>
                {sube > 0 && <span className="text-emerald-600" title={`Subió ${sube}`}>▲{sube}</span>}
                {sube < 0 && <span className="text-rose-600" title={`Bajó ${-sube}`}>▼{-sube}</span>}
              </span>
            </div>
          </div>
        );
      })}
      {top.length === 0 && <p className="absolute inset-0 flex items-center justify-center text-xl font-semibold text-white">Nadie ha anotado puntos todavía.</p>}

      {/* Pascal corre junto al líder y celebra el gol */}
      {lider && (
        <div className="absolute bottom-[1%] h-[24%] -translate-x-1/2" style={{ left: `${Math.min(posLider, 86)}%`, transition: transicion }}>
          <Pascal pose={gol && rodando ? "alegre" : "corre"} className="h-full w-auto" alt="Pascal corre con el balón" />
        </div>
      )}
      {gol && rodando && (
        <div className="juego-gol pointer-events-none absolute inset-x-0 top-[2%] flex justify-center">
          <span className="rounded-2xl bg-white/95 px-6 py-1 font-black tracking-wider text-emerald-700 shadow-2xl" style={{ fontSize: "clamp(22px, 3.5vw, 60px)" }}>
            ¡GOOOL!
          </span>
        </div>
      )}
    </div>
  );
}
