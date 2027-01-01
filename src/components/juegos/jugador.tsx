"use client";

// Teléfono del alumno en "Juega con Pascal": entra con un apodo (sin cuenta ni nombre real),
// contesta tocando la opción de su color y, al cerrarse la pregunta, ve si acertó, lo que ganó
// (acierto, esfuerzo y racha) y su lugar. El teléfono guarda un identificador al azar.
import { useCallback, useEffect, useState } from "react";
import { MAX_ALIAS, type VistaJugador } from "@/lib/juegos";
import { TextoMat } from "../texto-mat";
import { Boton } from "../ui";
import { AnexosPregunta } from "./anexos";
import { COLORES_OPCION, LETRAS, Pascal, pts } from "./comun";

const CADA_MS = 1500;
const CLAVE = "juego-jugador";

function idJugador(): string {
  try {
    let id = localStorage.getItem(CLAVE);
    if (!id) {
      id = crypto.randomUUID();
      localStorage.setItem(CLAVE, id);
    }
    return id;
  } catch {
    return crypto.randomUUID();
  }
}

export function JugadorJuego({ codigo }: { codigo: string }) {
  const [yo, setYo] = useState("");
  const [vista, setVista] = useState<VistaJugador | null>(null);
  const [alias, setAlias] = useState("");
  const [error, setError] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [elegida, setElegida] = useState<{ pregunta: string; opcion: number } | null>(null);
  const [restante, setRestante] = useState(0);
  const [sinConexion, setSinConexion] = useState(false);

  useEffect(() => {
    // El identificador solo existe en el navegador.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setYo(idJugador());
  }, []);

  const traer = useCallback(async () => {
    if (!yo) return;
    const r = await fetch(`/api/juegos/${codigo}/estado?j=${encodeURIComponent(yo)}`, { cache: "no-store" }).catch(() => undefined);
    if (!r?.ok) return setSinConexion(true);
    setSinConexion(false);
    const v = (await r.json()) as VistaJugador;
    setVista(v);
    setRestante(v.pregunta?.msRestantes ?? 0);
  }, [codigo, yo]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- primera lectura del estado
    void traer();
    const id = window.setInterval(traer, CADA_MS);
    return () => window.clearInterval(id);
  }, [traer]);

  const abierta = vista?.fase === "pregunta";
  useEffect(() => {
    if (!abierta) return;
    const id = window.setInterval(() => setRestante((r) => Math.max(0, r - 250)), 250);
    return () => window.clearInterval(id);
  }, [abierta, vista?.indice]);

  async function unirse(e: React.FormEvent) {
    e.preventDefault();
    setEnviando(true);
    setError("");
    const r = await fetch(`/api/juegos/${codigo}/unirse`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ jugador: yo, alias }) }).catch(() => undefined);
    const j = (await r?.json().catch(() => undefined)) as { error?: string } | undefined;
    setEnviando(false);
    if (!r?.ok) return setError(j?.error ?? "No se pudo entrar. Revisa tu conexión.");
    await traer();
  }

  async function contestar(opcion: number) {
    if (!vista?.pregunta || enviando) return;
    setEnviando(true);
    setElegida({ pregunta: vista.pregunta.id, opcion });
    const r = await fetch(`/api/juegos/${codigo}/responder`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ jugador: yo, preguntaId: vista.pregunta.id, opcion }) }).catch(() => undefined);
    setEnviando(false);
    if (!r?.ok) {
      const j = (await r?.json().catch(() => undefined)) as { error?: string } | undefined;
      setElegida(null);
      setError(j?.error === "tiempo" || j?.error === "cerrada" ? "Se acabó el tiempo de esta pregunta." : "No se envió tu respuesta. Intenta otra vez.");
    } else setError("");
    await traer();
  }

  const tarjeta = "rounded-2xl bg-white p-5 text-center shadow-sm ring-1 ring-slate-200";

  if (!vista) return <p className="py-10 text-center text-slate-500">Cargando…</p>;

  // Aún no se ha unido: pide un apodo.
  if (!vista.unido) {
    if (vista.fase === "espera" || vista.fase === "final")
      return (
        <div className={tarjeta}>
          <Pascal pose="dormido" className="mx-auto h-32 w-32" />
          <p className="mt-2 font-semibold text-slate-900">{vista.titulo}</p>
          <p className="text-sm text-slate-600">{vista.fase === "final" ? "Este partido ya terminó." : "El profesor aún no abre el juego. Espera un momento…"}</p>
        </div>
      );
    return (
      <form onSubmit={unirse} className={`${tarjeta} space-y-4`}>
        <Pascal pose="saluda" className="mx-auto h-32 w-32" alt="Pascal saluda" />
        <h1 className="text-xl font-black text-slate-900">⚽ {vista.titulo}</h1>
        <label className="block text-left text-sm text-slate-600">
          Tu apodo para el juego
          <input
            value={alias}
            onChange={(e) => setAlias(e.target.value)}
            maxLength={MAX_ALIAS}
            required
            minLength={2}
            autoComplete="off"
            placeholder="Ej. Luz, Tigre, Ana M."
            className="mt-1 w-full rounded-xl border border-slate-300 px-4 py-3 text-center text-2xl font-semibold outline-none focus:border-tinta-500"
          />
        </label>
        <p className="text-xs text-slate-500">Se verá en la pantalla del salón. No uses tu nombre completo.</p>
        {error && <p className="rounded-lg bg-error-suave px-3 py-2 text-sm text-error">{error}</p>}
        <Boton type="submit" variante="verde" className="w-full py-3 text-base" disabled={enviando || !yo}>
          ¡Entrar a la cancha!
        </Boton>
      </form>
    );
  }

  const encabezado = (
    <div className="mb-3 flex items-center justify-between text-sm">
      <span className="rounded-full bg-emerald-100 px-3 py-1 font-semibold text-emerald-900">{vista.alias}</span>
      {vista.puntos !== undefined && <span className="font-semibold text-slate-700 tabular-nums">{pts(vista.puntos)} pts</span>}
    </div>
  );

  if (vista.fase === "espera")
    return (
      <div className={tarjeta}>
        <Pascal pose="dormido" className="mx-auto h-32 w-32" />
        <p className="mt-2 text-slate-700">El partido terminó. ¡Gracias por jugar!</p>
      </div>
    );

  if (vista.fase === "sala")
    return (
      <>
        {encabezado}
        <div className={tarjeta}>
          <Pascal pose="corre" className="mx-auto h-36 w-36" alt="Pascal calienta" />
          <p className="mt-2 text-xl font-black text-slate-900">¡Ya estás en la cancha!</p>
          <p className="text-slate-600">Busca tu apodo en la pantalla y espera el silbatazo. Recuerda: gana quien piensa, no quien contesta más rápido.</p>
        </div>
      </>
    );

  if (vista.fase === "pregunta" && vista.pregunta) {
    const p = vista.pregunta;
    const mia = vista.contesto ?? (elegida?.pregunta === p.id ? elegida.opcion : undefined);
    return (
      <>
        {encabezado}
        <div className="mb-3 flex items-center justify-between">
          <span className="text-sm font-semibold text-emerald-700">
            Pregunta {vista.indice + 1} de {vista.total}
          </span>
          <span className={`rounded-full px-3 py-1 font-mono text-lg font-bold ${restante < 5000 ? "bg-rose-100 text-rose-700" : "bg-slate-100 text-slate-800"}`}>{Math.ceil(restante / 1000)} s</span>
        </div>
        <p className="mb-3 text-lg leading-snug font-semibold whitespace-pre-line text-slate-900">
          <TextoMat texto={p.texto} />
        </p>
        {mia === undefined && (
          <div className="mb-4">
            <AnexosPregunta codigo={codigo} anexos={p.anexos} enTelefono />
          </div>
        )}
        {mia === undefined ? (
          <div className="grid gap-3">
            {p.opciones.map((o, i) =>
              o.trim() ? (
                <button
                  key={i}
                  type="button"
                  disabled={enviando || restante <= 0}
                  onClick={() => void contestar(i)}
                  className="flex min-h-16 items-center gap-3 rounded-2xl px-4 py-3 text-left text-white shadow-md transition active:scale-95 disabled:opacity-60"
                  style={{ background: COLORES_OPCION[i] }}
                >
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/25 text-xl font-black">{LETRAS[i]}</span>
                  <span className="text-base font-semibold">
                    <TextoMat texto={o} negritas="font-bold" />
                  </span>
                </button>
              ) : null,
            )}
          </div>
        ) : (
          <div className={tarjeta}>
            <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full text-2xl font-black text-white" style={{ background: COLORES_OPCION[mia] }}>
              {LETRAS[mia]}
            </span>
            <Pascal pose="guino" className="mx-auto mt-2 h-28 w-28" />
            <p className="font-semibold text-slate-900">¡Respuesta enviada!</p>
            <p className="text-sm text-slate-600">Espera a que se cierre la pregunta.</p>
          </div>
        )}
        {error && <p className="mt-3 rounded-lg bg-error-suave px-3 py-2 text-sm text-error">{error}</p>}
      </>
    );
  }

  if ((vista.fase === "respuesta" || vista.fase === "carrera") && vista.pregunta) {
    const g = vista.ganado;
    const acerto = g?.correcta;
    return (
      <>
        {encabezado}
        <div className={`${tarjeta} ${acerto ? "bg-emerald-50 ring-emerald-300" : ""}`}>
          <Pascal pose={acerto ? "alegre" : vista.contesto === undefined ? "dormido" : "ladea"} className="mx-auto h-32 w-32" />
          <p className={`text-2xl font-black ${acerto ? "text-emerald-700" : "text-slate-800"}`}>{acerto ? "¡Golazo! Correcto" : vista.contesto === undefined ? "No alcanzaste a contestar" : "¡Casi! No era esa"}</p>
          {vista.correcta !== undefined && !acerto && (
            <p className="mt-1 text-sm text-slate-600">
              La correcta era <strong>{LETRAS[vista.correcta]}</strong>: <TextoMat texto={vista.pregunta.opciones[vista.correcta]} />
            </p>
          )}
          {g && acerto && (
            <ul className="mx-auto mt-3 max-w-xs space-y-1 text-left text-sm">
              <li className="flex justify-between">
                <span>✓ Acierto</span>
                <strong>+{g.acierto}</strong>
              </li>
              <li className="flex justify-between">
                <span>🧠 Esfuerzo (pensaste {g.segundos} s)</span>
                <strong>+{g.esfuerzo}</strong>
              </li>
              {g.racha > 0 && (
                <li className="flex justify-between">
                  <span>🔥 Racha</span>
                  <strong>+{g.racha}</strong>
                </li>
              )}
              <li className="flex justify-between border-t border-emerald-200 pt-1 text-base">
                <span>Total</span>
                <strong className="text-emerald-700">+{g.total}</strong>
              </li>
            </ul>
          )}
          {vista.lugar !== undefined && (
            <p className="mt-3 text-lg font-bold text-slate-900">
              Vas en {vista.lugar}.º lugar de {vista.jugadores}
            </p>
          )}
        </div>
      </>
    );
  }

  if (vista.fase === "final") {
    const medalla = vista.lugar && vista.lugar <= 3 && (vista.puntos ?? 0) > 0 ? ["🥇", "🥈", "🥉"][vista.lugar - 1] : "";
    return (
      <>
        {encabezado}
        <div className={tarjeta}>
          {medalla && <p className="logro-salta text-6xl">{medalla}</p>}
          <Pascal pose="alegre" className="mx-auto h-32 w-32" />
          <p className="text-2xl font-black text-slate-900">¡Final del partido!</p>
          <p className="mt-1 text-lg text-slate-700">
            Quedaste en <strong>{vista.lugar}.º lugar</strong> con <strong>{pts(vista.puntos ?? 0)}</strong> puntos.
          </p>
        </div>
      </>
    );
  }

  return (
    <div className={tarjeta}>
      {sinConexion ? "Sin conexión, reintentando…" : "Esperando…"}
    </div>
  );
}
