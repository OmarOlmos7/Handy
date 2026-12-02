"use client";

// Temporizador del salón (herramienta del profesor): un reloj digital que ocupa la pantalla, para
// proyectarlo mientras los alumnos trabajan. Se agrega tiempo de +1, +5 o +10 minutos (también
// mientras corre) y tiene Iniciar, Pausa y Reiniciar (vuelve a 00:00). Al llegar a cero parpadea en
// rojo y suena tres veces. "Pantalla completa" lo lleva a todo el monitor o proyector.
import { useCallback, useEffect, useRef, useState } from "react";
import { formato } from "@/lib/i18n/idiomas";
import { useTextos } from "./proveedor-textos";

const MINUTO = 60_000;
const MAXIMO = 10 * 60 * MINUTO;

/** mm:ss (o h:mm:ss desde una hora), redondeando hacia arriba para no mostrar 00:00 antes de tiempo. */
export function textoReloj(ms: number): string {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const dos = (n: number) => String(n).padStart(2, "0");
  return h > 0 ? `${h}:${dos(m)}:${dos(s)}` : `${dos(m)}:${dos(s)}`;
}

/** Tres pitidos cortos con el audio del navegador (sin archivos). */
function sonar() {
  try {
    const Contexto = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Contexto) return;
    const ctx = new Contexto();
    for (let i = 0; i < 3; i++) {
      const osc = ctx.createOscillator();
      const vol = ctx.createGain();
      osc.frequency.value = 880;
      osc.connect(vol).connect(ctx.destination);
      const t0 = ctx.currentTime + i * 0.45;
      vol.gain.setValueAtTime(0.0001, t0);
      vol.gain.exponentialRampToValueAtTime(0.4, t0 + 0.02);
      vol.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.3);
      osc.start(t0);
      osc.stop(t0 + 0.32);
    }
    window.setTimeout(() => ctx.close().catch(() => {}), 2000);
  } catch {
    // Sin audio: basta el parpadeo.
  }
}

export function Temporizador() {
  const tt = useTextos().t.marco.temporizador;
  const [restante, setRestante] = useState(0);
  const [corriendo, setCorriendo] = useState(false);
  const [termino, setTermino] = useState(false);
  const [completa, setCompleta] = useState(false);
  // Hora (ms) en que llega a cero mientras corre.
  const fin = useRef<number | null>(null);
  const caja = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!corriendo) return;
    const tic = () => {
      const quedan = (fin.current ?? Date.now()) - Date.now();
      if (quedan <= 0) {
        fin.current = null;
        setRestante(0);
        setCorriendo(false);
        setTermino(true);
        sonar();
      } else setRestante(quedan);
    };
    const id = window.setInterval(tic, 200);
    return () => window.clearInterval(id);
  }, [corriendo]);

  useEffect(() => {
    const cambio = () => setCompleta(document.fullscreenElement === caja.current);
    document.addEventListener("fullscreenchange", cambio);
    return () => document.removeEventListener("fullscreenchange", cambio);
  }, []);

  const agregar = useCallback(
    (minutos: number) => {
      setTermino(false);
      if (corriendo && fin.current !== null) {
        const ahora = Date.now();
        fin.current = Math.min(fin.current + minutos * MINUTO, ahora + MAXIMO);
        setRestante(fin.current - ahora);
      } else setRestante((r) => Math.min(r + minutos * MINUTO, MAXIMO));
    },
    [corriendo],
  );
  const iniciar = useCallback(() => {
    if (restante <= 0) return;
    setTermino(false);
    fin.current = Date.now() + restante;
    setCorriendo(true);
  }, [restante]);
  const pausar = useCallback(() => {
    if (fin.current !== null) setRestante(Math.max(0, fin.current - Date.now()));
    fin.current = null;
    setCorriendo(false);
  }, []);
  const reiniciar = () => {
    fin.current = null;
    setCorriendo(false);
    setTermino(false);
    setRestante(0);
  };

  // Barra espaciadora: iniciar o pausar (fuera de los botones, que ya responden a ella).
  useEffect(() => {
    const tecla = (e: KeyboardEvent) => {
      if (e.code !== "Space" || (e.target as HTMLElement | null)?.closest("button, input, textarea, select")) return;
      e.preventDefault();
      if (corriendo) pausar();
      else iniciar();
    };
    window.addEventListener("keydown", tecla);
    return () => window.removeEventListener("keydown", tecla);
  }, [corriendo, iniciar, pausar]);

  const alternarPantalla = () => {
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    else caja.current?.requestFullscreen?.().catch(() => {});
  };

  const boton = "rounded-2xl px-5 py-3 text-lg font-semibold shadow-sm transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-tinta-500 disabled:opacity-40 sm:px-7 sm:text-xl";
  return (
    <div
      ref={caja}
      className={`flex min-h-[calc(100dvh-11rem)] flex-col items-center justify-center gap-6 rounded-3xl p-4 ring-1 sm:gap-8 sm:p-8 ${
        termino ? "temporizador-fin bg-red-50 ring-red-300" : "bg-white ring-slate-200"
      } ${completa ? "min-h-screen rounded-none" : ""}`}
    >
      <p
        role="timer"
        aria-live="off"
        aria-label={formato(tt.restante, { t: textoReloj(restante) })}
        className={`leading-none font-bold tracking-tight tabular-nums ${termino ? "text-red-600" : corriendo ? "text-slate-900" : "text-slate-700"} ${
          completa ? "text-[min(30vw,60vh)]" : "text-[min(22vw,42vh)]"
        }`}
      >
        {textoReloj(restante)}
      </p>
      <p className={`-mt-2 h-8 text-2xl font-bold text-red-600 ${termino ? "" : "invisible"}`} role="status">
        {termino ? tt.termino : ""}
      </p>
      <div className="flex flex-wrap justify-center gap-3">
        {[1, 5, 10].map((n) => (
          <button key={n} type="button" onClick={() => agregar(n)} className={`${boton} bg-tinta-50 text-tinta-800 ring-1 ring-tinta-200 hover:bg-tinta-100`}>
            {formato(tt.agregar, { n })}
          </button>
        ))}
      </div>
      <div className="flex flex-wrap justify-center gap-3">
        {corriendo ? (
          <button type="button" onClick={pausar} className={`${boton} bg-amber-500 text-white hover:bg-amber-600`}>
            ⏸ {tt.pausa}
          </button>
        ) : (
          <button type="button" onClick={iniciar} disabled={restante <= 0} className={`${boton} bg-emerald-600 text-white hover:bg-emerald-700`}>
            ▶ {tt.iniciar}
          </button>
        )}
        <button type="button" onClick={reiniciar} className={`${boton} bg-white text-slate-800 ring-1 ring-slate-300 hover:bg-slate-50`}>
          ↺ {tt.reiniciar}
        </button>
        <button type="button" onClick={alternarPantalla} className={`${boton} bg-slate-800 text-white hover:bg-slate-900`}>
          {completa ? `⤡ ${tt.salir}` : `⛶ ${tt.pantallaCompleta}`}
        </button>
      </div>
    </div>
  );
}
