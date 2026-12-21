"use client";

// Pantalla del salón de "Juega con Pascal". Pasa por las fases del partido:
// sala (QR, código y jugadores que entran) → pregunta (cuenta regresiva y quién ya contestó) →
// respuesta (la correcta, cuántos eligieron cada opción y la campana del bono de esfuerzo) →
// carrera (los 5 primeros avanzan hacia la portería) → … → podio final con insignias.
// Se actualiza sola cada segundo; la pregunta se cierra al acabarse el tiempo o cuando todos
// contestaron.
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { anexosVisibles, maximoPorPregunta, PUNTOS_ACIERTO, PUNTOS_ESFUERZO, TOPE_RACHA, type EnVivoJuego, type FilaMarcador, type InsigniaJuego, type Juego, type ResultadoPregunta } from "@/lib/juegos";
import { TextoMat } from "../texto-mat";
import { Boton } from "../ui";
import { AnexosPregunta } from "./anexos";
import { Cancha } from "./cancha";
import { COLORES_OPCION, LETRAS, Pascal, pts } from "./comun";
import { CurvaEsfuerzo } from "./curva";
import { Podio } from "./podio";

type Accion = "sala" | "empezar" | "revelar" | "carrera" | "siguiente" | "final" | "terminar" | "expulsar" | "nueva";

interface Tablero {
  enVivo: EnVivoJuego | null;
  jugadores: { id: string; alias: string }[];
  contestaron: number;
  msRestantes: number;
  resultado: ResultadoPregunta | null;
  marcador: FilaMarcador[];
  insignias: InsigniaJuego[];
}

export interface UnionJuego {
  url: string;
  codigo: string;
  qr: string;
}

const CADA_MS = 1000;

export function PresentadorJuego({ juego, union }: { juego: Juego; union: UnionJuego }) {
  const marco = useRef<HTMLDivElement>(null);
  const [tablero, setTablero] = useState<Tablero | null>(null);
  const [error, setError] = useState("");
  const [restante, setRestante] = useState(0);
  const cerrando = useRef<string>("");
  const ev = tablero?.enVivo ?? null;
  const p = ev ? juego.preguntas[ev.indice] : undefined;

  const traer = useCallback(async () => {
    const r = await fetch(`/api/juegos/${juego.id}/tablero`, { cache: "no-store" }).catch(() => undefined);
    if (!r?.ok) return;
    const j = (await r.json()) as Tablero;
    setTablero(j);
    setRestante(j.msRestantes);
  }, [juego.id]);

  const controlar = useCallback(
    async (accion: Accion, extra: Record<string, unknown> = {}) => {
      const r = await fetch(`/api/juegos/${juego.id}/control`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ accion, ...extra }) }).catch(() => undefined);
      const j = (await r?.json().catch(() => undefined)) as { error?: string } | undefined;
      setError(r?.ok ? "" : (j?.error ?? "No se pudo conectar con el servidor."));
      await traer();
    },
    [juego.id, traer],
  );

  // Al abrir, el juego queda en la sala (o sigue donde iba).
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- el estado llega cuando responde el servidor
    void controlar("sala");
  }, [controlar]);

  useEffect(() => {
    const id = window.setInterval(traer, CADA_MS);
    return () => window.clearInterval(id);
  }, [traer]);

  // Cuenta regresiva fluida entre consultas al servidor.
  useEffect(() => {
    if (ev?.fase !== "pregunta") return;
    const id = window.setInterval(() => setRestante((r) => Math.max(0, r - 200)), 200);
    return () => window.clearInterval(id);
  }, [ev?.fase, ev?.indice]);

  // Se cierra la pregunta sola al acabarse el tiempo o cuando ya contestaron todos.
  const total = tablero?.jugadores.length ?? 0;
  const todos = total > 0 && (tablero?.contestaron ?? 0) >= total;
  useEffect(() => {
    if (ev?.fase !== "pregunta" || !p) return;
    const clave = `${ev.indice}-${ev.abiertaEn}`;
    if ((restante <= 0 && tablero && tablero.msRestantes <= 1000) || todos) {
      if (cerrando.current === clave) return;
      cerrando.current = clave;
      void controlar("revelar");
    }
  }, [controlar, ev, p, restante, tablero, todos]);

  const alternarCompleta = useCallback(() => {
    if (document.fullscreenElement) void document.exitFullscreen();
    else void marco.current?.requestFullscreen?.();
  }, []);

  const ultimo = juego.preguntas.length - 1;
  const fase = ev?.fase;

  // Botón principal de cada fase (también con la barra espaciadora o → del control remoto).
  const principal: { texto: string; accion: () => void; deshabilitado?: boolean } | null =
    fase === "sala"
      ? { texto: "⚽ ¡Empezar el partido!", accion: () => void controlar("empezar"), deshabilitado: total === 0 }
      : fase === "pregunta"
        ? { texto: "Ver respuesta", accion: () => void controlar("revelar") }
        : fase === "respuesta"
          ? { texto: "Ver la carrera ▶", accion: () => void controlar("carrera") }
          : fase === "carrera"
            ? { texto: ev && ev.indice >= ultimo ? "🏆 Podio final" : "Siguiente pregunta ▶", accion: () => void controlar("siguiente") }
            : null;
  const refPrincipal = useRef(principal);
  useEffect(() => {
    refPrincipal.current = principal;
  });
  useEffect(() => {
    const tecla = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLElement && e.target.closest("input, textarea, select, button")) return;
      const boton = refPrincipal.current;
      if (["ArrowRight", "PageDown", " "].includes(e.key) && boton && !boton.deshabilitado) {
        e.preventDefault();
        boton.accion();
      } else if (e.key.toLowerCase() === "f") alternarCompleta();
    };
    window.addEventListener("keydown", tecla);
    return () => window.removeEventListener("keydown", tecla);
  }, [alternarCompleta]);

  const segundos = Math.ceil(restante / 1000);
  const fraccion = p ? restante / (p.segundos * 1000) : 0;

  return (
    <div ref={marco} className="flex min-h-[calc(100vh-8rem)] flex-col gap-4 bg-gradient-to-b from-emerald-50 to-sky-50 p-3 sm:p-5 [&:fullscreen]:min-h-screen [&:fullscreen]:overflow-auto">
      {/* Barra superior */}
      <div className="flex flex-wrap items-center gap-2">
        <Link href="/profesor/juegos" className="text-sm text-tinta-700 hover:underline">
          ← Juegos
        </Link>
        <h1 className="min-w-0 flex-1 truncate text-lg font-bold text-slate-900">⚽ {juego.titulo}</h1>
        <span className="rounded-full bg-white px-3 py-1 font-mono text-sm font-semibold text-slate-700 ring-1 ring-slate-200" title="Código para entrar">
          {union.url} · {union.codigo}
        </span>
        <span className="rounded-full bg-white px-3 py-1 text-sm text-slate-700 ring-1 ring-slate-200">👥 {total}</span>
        <Boton type="button" variante="secundario" className="px-3 py-1.5" onClick={alternarCompleta} title="Pantalla completa (F)">
          ⛶
        </Boton>
        {fase && fase !== "sala" && (
          <Boton
            type="button"
            variante="fantasma"
            className="px-3 py-1.5"
            onClick={() => {
              if (window.confirm("¿Terminar el partido? Se cierra para los alumnos.")) void controlar("terminar");
            }}
          >
            ■ Terminar
          </Boton>
        )}
      </div>
      {error && <p className="rounded-lg bg-error-suave px-3 py-2 text-sm text-error">{error}</p>}

      {!tablero && <p className="py-16 text-center text-slate-500">Preparando la cancha…</p>}

      {tablero && !ev && (
        <div className="flex flex-col items-center gap-4 py-16 text-center">
          <Pascal pose="dormido" className="h-40 w-40" />
          <p className="text-lg text-slate-700">El partido terminó.</p>
          <Boton type="button" onClick={() => void controlar("nueva")}>
            Jugar otra vez
          </Boton>
        </div>
      )}

      {/* SALA: QR, código y jugadores */}
      {fase === "sala" && tablero && (
        <div className="grid flex-1 gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]">
          <div className="flex flex-col items-center justify-center gap-3 rounded-2xl bg-white p-5 text-center shadow ring-1 ring-slate-200">
            <p className="text-lg font-semibold text-slate-700">Entra desde tu teléfono</p>
            {/* eslint-disable-next-line @next/next/no-img-element -- QR generado en el servidor */}
            <img src={union.qr} alt="Código QR para entrar al juego" className="h-[clamp(180px,30vh,320px)] w-auto" />
            <p className="text-base text-slate-600">{union.url}</p>
            <p className="font-mono text-[clamp(36px,5vw,80px)] leading-none font-black tracking-widest whitespace-nowrap text-slate-900">{union.codigo}</p>
          </div>
          <div className="flex flex-col gap-4 rounded-2xl bg-white p-5 shadow ring-1 ring-slate-200">
            <div className="flex items-center gap-4">
              <Pascal pose="saluda" className="h-28 w-28 shrink-0" alt="Pascal saluda" />
              <div>
                <p className="text-2xl font-black text-slate-900">¡Juega con Pascal!</p>
                <p className="text-slate-600">
                  {juego.preguntas.length} preguntas. Cada acierto vale {PUNTOS_ACIERTO} puntos y {juego.reparto === "bolsa" ? `se reparten ${PUNTOS_ESFUERZO} más` : `hasta ${PUNTOS_ESFUERZO} más`} por pensar con calma
                  {juego.racha ? ` y hasta +${TOPE_RACHA} por racha` : ""}. ¡No gana el más rápido, gana el que piensa!
                </p>
              </div>
            </div>
            <ul className="flex min-h-24 flex-1 flex-wrap content-start gap-2" aria-live="polite">
              {tablero.jugadores.map((j) => (
                <li key={j.id} className="logro-salta group inline-flex items-center gap-1.5 rounded-full bg-emerald-100 py-1 pr-1.5 pl-3 text-lg font-semibold text-emerald-900">
                  {j.alias}
                  <button
                    type="button"
                    className="rounded-full px-1.5 text-sm text-emerald-700 opacity-40 group-hover:opacity-100 hover:bg-emerald-200"
                    title={`Sacar a ${j.alias}`}
                    onClick={() => {
                      if (window.confirm(`¿Sacar a «${j.alias}» del juego?`)) void controlar("expulsar", { jugador: j.id });
                    }}
                  >
                    ×
                  </button>
                </li>
              ))}
              {total === 0 && <li className="text-slate-500">Esperando jugadores…</li>}
            </ul>
          </div>
        </div>
      )}

      {/* PREGUNTA */}
      {fase === "pregunta" && p && (
        <div className="flex flex-1 flex-col gap-4">
          <div className="flex items-start gap-4 rounded-2xl bg-white p-5 shadow ring-1 ring-slate-200">
            <div className="relative h-24 w-24 shrink-0" role="timer" aria-label={`${segundos} segundos`}>
              <svg viewBox="0 0 36 36" className="h-full w-full -rotate-90">
                <circle cx="18" cy="18" r="16" fill="none" stroke="#e2e8f0" strokeWidth="3.5" />
                <circle cx="18" cy="18" r="16" fill="none" stroke={fraccion < 0.2 ? "#e11d48" : "#16a34a"} strokeWidth="3.5" strokeDasharray={`${Math.max(0, fraccion) * 100.5} 100.5`} strokeLinecap="round" />
              </svg>
              <span className={`absolute inset-0 flex items-center justify-center text-3xl font-black tabular-nums ${fraccion < 0.2 ? "juego-late text-rose-600" : "text-slate-900"}`}>{segundos}</span>
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold tracking-wide text-emerald-700 uppercase">
                Pregunta {ev!.indice + 1} de {juego.preguntas.length}
              </p>
              <p className="text-[clamp(22px,3vw,44px)] leading-tight font-bold whitespace-pre-line text-slate-900">
                <TextoMat texto={p.pregunta} />
              </p>
            </div>
            <div className="hidden shrink-0 flex-col items-center sm:flex">
              <Pascal pose="duda" className="h-24 w-24" alt="Pascal piensa" />
              <span className="text-sm font-semibold text-slate-700">
                {tablero?.contestaron ?? 0} de {total} contestaron
              </span>
            </div>
          </div>
          {/* Con material para ilustrar: el material a la izquierda y las opciones en columna a la derecha. */}
          <div className={`grid flex-1 gap-4 ${anexosVisibles(p.anexos).length ? "lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]" : ""}`}>
            <AnexosPregunta codigo={juego.id} anexos={p.anexos} />
            <ul className={`grid gap-3 ${anexosVisibles(p.anexos).length ? "content-start" : "sm:grid-cols-2"}`}>
              {p.opciones.map((o, i) =>
                o.trim() ? (
                  <li key={i} className={`flex items-center gap-4 rounded-2xl text-white shadow-md ${anexosVisibles(p.anexos).length ? "p-4" : "p-5"}`} style={{ background: COLORES_OPCION[i] }}>
                    <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-white/25 text-3xl font-black">{LETRAS[i]}</span>
                    <span className="text-[clamp(18px,2.2vw,34px)] leading-tight font-semibold">
                      <TextoMat texto={o} negritas="font-bold" />
                    </span>
                  </li>
                ) : null,
              )}
            </ul>
          </div>
          <p className="text-center text-sm text-slate-600 sm:hidden">
            {tablero?.contestaron ?? 0} de {total} contestaron
          </p>
        </div>
      )}

      {/* RESPUESTA: la correcta, conteos y campana */}
      {fase === "respuesta" && p && tablero?.resultado && (
        <div className="grid flex-1 gap-4 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
          <div className="flex flex-col gap-3 rounded-2xl bg-white p-5 shadow ring-1 ring-slate-200">
            <p className="text-sm font-semibold tracking-wide text-emerald-700 uppercase">
              Pregunta {ev!.indice + 1} de {juego.preguntas.length}
            </p>
            <p className="text-2xl font-bold whitespace-pre-line text-slate-900">
                <TextoMat texto={p.pregunta} />
              </p>
            <ul className="space-y-2">
              {p.opciones.map((o, i) => {
                if (!o.trim()) return null;
                const n = tablero.resultado!.conteos[i] ?? 0;
                const max = Math.max(1, ...tablero.resultado!.conteos);
                const buena = i === p.correcta;
                return (
                  <li key={i} className={`relative overflow-hidden rounded-xl ring-2 ${buena ? "ring-emerald-500" : "opacity-60 ring-transparent"}`}>
                    <div className="absolute inset-y-0 left-0 transition-all duration-700" style={{ width: `${(n / max) * 100}%`, background: `${COLORES_OPCION[i]}33` }} aria-hidden />
                    <div className="relative flex items-center gap-3 px-3 py-2.5">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-lg font-black text-white" style={{ background: COLORES_OPCION[i] }}>
                        {LETRAS[i]}
                      </span>
                      <span className="flex-1 text-lg font-semibold text-slate-900">
                        <TextoMat texto={o} />
                      </span>
                      {buena && <span className="text-2xl text-emerald-600">✓</span>}
                      <span className="w-10 text-right text-lg font-bold text-slate-700 tabular-nums">{n}</span>
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
          <div className="flex flex-col gap-3">
            <CurvaEsfuerzo resultado={tablero.resultado} segundos={p.segundos} bolsa={juego.reparto === "bolsa"} />
            <div className="flex items-center gap-3 rounded-2xl bg-white p-4 shadow ring-1 ring-slate-200">
              <Pascal pose={tablero.resultado.conteos[p.correcta] > 0 ? "alegre" : "ladea"} className="h-20 w-20 shrink-0" />
              <p className="text-slate-700">
                {tablero.resultado.conteos[p.correcta] > 0
                  ? `¡${tablero.resultado.conteos[p.correcta]} acertaron! Quienes se tomaron su tiempo para pensar ganan el bono más grande.`
                  : "¡Ánimo! Pascal sabe que la siguiente sale."}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* CARRERA: 5 primeros lugares en la cancha */}
      {fase === "carrera" && ev && tablero && (
        <div className="flex flex-1 flex-col justify-center gap-3">
          <Cancha key={ev.indice} filas={tablero.marcador} pregunta={ev.indice + 1} total={juego.preguntas.length} />
          <p className="text-center text-sm text-slate-600">
            Máximo por pregunta: {pts(maximoPorPregunta(juego))} puntos ({PUNTOS_ACIERTO} acierto + {PUNTOS_ESFUERZO} esfuerzo{juego.racha ? ` + ${TOPE_RACHA} racha` : ""}).
          </p>
        </div>
      )}

      {/* FINAL: podio */}
      {fase === "final" && tablero && (
        <div className="flex flex-1 flex-col gap-3">
          <Podio filas={tablero.marcador} insignias={tablero.insignias} />
          <div className="flex flex-wrap justify-center gap-2">
            <Boton type="button" variante="secundario" onClick={() => void controlar("nueva")}>
              ↺ Nueva partida
            </Boton>
            <Boton type="button" variante="fantasma" onClick={() => void controlar("terminar")}>
              Cerrar el juego
            </Boton>
          </div>
        </div>
      )}

      {principal && (
        <div className="sticky bottom-2 flex justify-center">
          <Boton type="button" variante="verde" className="px-8 py-3 text-lg shadow-lg" onClick={principal.accion} disabled={principal.deshabilitado}>
            {principal.texto}
          </Boton>
        </div>
      )}
    </div>
  );
}
