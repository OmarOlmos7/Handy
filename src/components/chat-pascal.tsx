"use client";

// Línea de comando de Pascal en su tarjeta flotante: el alumno pregunta sobre una actividad del
// curso o sobre la materia. Dos modos: "Guíame con preguntas" (socrático) y "Fórmulas y datos"
// (técnico). La conversación vive solo en esta pantalla: no se guarda en el servidor.
import { useEffect, useRef, useState } from "react";
import { formato } from "@/lib/i18n/idiomas";
import { LARGO_PREGUNTA, MODOS_PASCAL, TURNOS_HISTORIAL, type ModoPascal, type TurnoPascal } from "@/lib/pascal-chat";
import { useTextos } from "./proveedor-textos";
import { TextoMat } from "./texto-mat";

export interface ActividadChat {
  id: string;
  titulo: string;
}

interface Mensaje extends TurnoPascal {
  practica?: string;
}

/** La respuesta respeta sus renglones; los que empiezan con "-" o "•" se ven como viñetas. */
function Renglones({ texto }: { texto: string }) {
  const lineas = texto.split(/\n+/).map((x) => x.trim()).filter(Boolean);
  return (
    <div className="space-y-1">
      {lineas.map((l, i) => {
        const vineta = /^[-•*]\s+/.test(l);
        return (
          <p key={i} className={vineta ? "relative pl-3.5" : ""}>
            {vineta && <span aria-hidden className="absolute left-0 text-amber-600">•</span>}
            <TextoMat texto={vineta ? l.replace(/^[-•*]\s+/, "") : l} />
          </p>
        );
      })}
    </div>
  );
}

export function ChatPascal({
  grupoId,
  actividades,
  onPracticar,
  onApoyo,
  onPensando,
  inicial,
}: {
  grupoId: string;
  actividades: ActividadChat[];
  /** Abre el formulario de autoestudio con el tema que propone Pascal. */
  onPracticar: (tema: string) => void;
  /** Texto con señales de riesgo: el compañero muestra solo la frase de apoyo. */
  onApoyo: () => void;
  onPensando?: (pensando: boolean) => void;
  /** Solo para vistas de muestra. */
  inicial?: { mensajes: Mensaje[]; modo?: ModoPascal; actividadId?: string };
}) {
  const { t } = useTextos();
  const tc = t.autoestudio.companero.chat;
  const [modo, setModo] = useState<ModoPascal>(inicial?.modo ?? "socratico");
  const [actividadId, setActividadId] = useState(inicial?.actividadId ?? actividades[0]?.id ?? "");
  const [mensajes, setMensajes] = useState<Mensaje[]>(inicial?.mensajes ?? []);
  const [pregunta, setPregunta] = useState("");
  const [pensando, setPensando] = useState(false);
  const [error, setError] = useState("");
  const [restantes, setRestantes] = useState<number | null>(null);
  const lista = useRef<HTMLDivElement>(null);

  useEffect(() => {
    lista.current?.scrollTo({ top: lista.current.scrollHeight, behavior: "smooth" });
  }, [mensajes, pensando]);

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    const texto = pregunta.trim();
    if (!texto || pensando) return;
    setError("");
    const historial = mensajes.slice(-TURNOS_HISTORIAL).map(({ rol, texto }) => ({ rol, texto }));
    setMensajes((m) => [...m, { rol: "alumno", texto }]);
    setPregunta("");
    setPensando(true);
    onPensando?.(true);
    try {
      const r = await fetch("/api/pascal", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ grupoId, actividadId, modo, pregunta: texto, historial }),
      });
      const j = await r.json().catch(() => ({}));
      if (j.bloqueado) {
        setMensajes((m) => m.slice(0, -1));
        onApoyo();
        return;
      }
      if (!r.ok || !j.respuesta) throw new Error(j.error ?? tc.error);
      setMensajes((m) => [...m, { rol: "pascal", texto: j.respuesta, practica: j.practica || undefined }]);
      if (typeof j.restantes === "number") setRestantes(j.restantes);
    } catch (err) {
      setError(err instanceof Error ? err.message : tc.error);
    } finally {
      setPensando(false);
      onPensando?.(false);
    }
  }

  return (
    <div className="mt-4 rounded-2xl bg-white p-3 shadow-sm ring-1 ring-slate-200">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-sm font-semibold text-slate-900">💬 {tc.titulo}</h2>
        {mensajes.length > 0 && (
          <button type="button" onClick={() => { setMensajes([]); setError(""); }} className="text-xs font-medium text-tinta-700 hover:underline">
            {tc.nueva}
          </button>
        )}
      </div>

      <div role="radiogroup" aria-label={tc.titulo} className="mt-2 grid grid-cols-2 gap-1.5">
        {MODOS_PASCAL.map((m) => (
          <button
            key={m}
            type="button"
            role="radio"
            aria-checked={modo === m}
            onClick={() => setModo(m)}
            className={`rounded-lg px-2 py-1.5 text-xs font-medium ring-1 transition ${modo === m ? "bg-amber-50 text-amber-900 ring-amber-400" : "bg-white text-slate-600 ring-slate-200 hover:ring-slate-300"}`}
          >
            {m === "socratico" ? tc.modoSocratico : tc.modoTecnico}
          </button>
        ))}
      </div>
      <p className="mt-1 text-xs text-slate-500">{modo === "socratico" ? tc.ayudaSocratico : tc.ayudaTecnico}</p>

      <label className="mt-2 flex items-center gap-2 text-xs font-medium text-slate-600">
        {tc.sobre}
        <select value={actividadId} onChange={(e) => setActividadId(e.target.value)} className="min-w-0 flex-1 rounded-md border border-slate-300 bg-white px-2 py-1 text-xs text-slate-800">
          {actividades.map((a) => (
            <option key={a.id} value={a.id}>
              {a.titulo}
            </option>
          ))}
          <option value="">{tc.general}</option>
        </select>
      </label>

      {(mensajes.length > 0 || pensando) && (
        <div ref={lista} className="mt-2 max-h-72 space-y-2 overflow-y-auto pr-1" aria-live="polite">
          {mensajes.map((m, i) =>
            m.rol === "alumno" ? (
              <div key={i} className="ml-6 rounded-xl rounded-br-sm bg-tinta-600 px-3 py-2 text-sm text-white">
                <span className="sr-only">{tc.tu}: </span>
                {m.texto}
              </div>
            ) : (
              <div key={i} className="mr-4 rounded-xl rounded-bl-sm bg-amber-50 px-3 py-2 text-sm leading-relaxed text-slate-800 ring-1 ring-amber-200">
                <span className="sr-only">Pascal: </span>
                <Renglones texto={m.texto} />
                {m.practica && (
                  <button type="button" onClick={() => onPracticar(m.practica!)} className="mt-2 block rounded-full bg-tinta-600 px-3 py-1 text-xs font-medium text-white hover:bg-tinta-700">
                    ✨ {formato(tc.practicar, { tema: m.practica })}
                  </button>
                )}
              </div>
            ),
          )}
          {pensando && <p className="mr-4 animate-pulse rounded-xl bg-amber-50 px-3 py-2 text-sm text-amber-800 ring-1 ring-amber-200">🐾 {tc.pensando}</p>}
        </div>
      )}

      <form onSubmit={enviar} className="mt-2 flex items-center gap-1.5">
        <span aria-hidden className="font-mono text-sm font-bold text-amber-600">›</span>
        <input
          value={pregunta}
          onChange={(e) => setPregunta(e.target.value)}
          maxLength={LARGO_PREGUNTA}
          placeholder={tc.placeholder}
          aria-label={tc.placeholder}
          disabled={pensando}
          className="min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-tinta-500 focus:outline-none disabled:bg-slate-50"
        />
        <button type="submit" disabled={pensando || !pregunta.trim()} className="rounded-lg bg-tinta-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-tinta-700 disabled:opacity-50">
          {tc.enviar}
        </button>
      </form>
      {error && <p className="mt-1.5 text-xs text-error">{error}</p>}
      <p className="mt-1.5 text-[11px] leading-snug text-slate-500">
        {tc.nota}
        {restantes !== null && <> {formato(tc.restantes, { n: restantes })}</>}
      </p>
    </div>
  );
}
