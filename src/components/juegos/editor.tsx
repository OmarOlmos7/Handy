"use client";

// Editor de un juego de "Juega con Pascal": título, reglas de puntos y las preguntas (texto, 2 a 4
// opciones con la correcta marcada y el tiempo). Se guarda solo unos instantes después de cada cambio.
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  faltaEnPregunta,
  MAX_ANEXOS,
  MAX_ECUACION,
  MAX_TEXTO_ANEXO,
  MAX_VIDEO_MB,
  urlArchivoJuego,
  type AnexoJuego,
  type TipoAnexo,
  MAX_OPCION_JUEGO,
  MAX_OPCIONES_JUEGO,
  MAX_PREGUNTA_JUEGO,
  MAX_PREGUNTAS_JUEGO,
  MAX_TITULO_JUEGO,
  MIN_OPCIONES_JUEGO,
  nuevaPreguntaJuego,
  PUNTOS_ACIERTO,
  PUNTOS_ESFUERZO,
  TIEMPOS,
  TOPE_RACHA,
  type Juego,
  type PreguntaJuego,
  type Reparto,
} from "@/lib/juegos";
import { TextoMat } from "../texto-mat";
import { Boton, BotonLink, campo } from "../ui";
import { COLORES_OPCION, LETRAS, Pascal } from "./comun";

const idNuevo = () => (crypto.randomUUID?.() ?? `${Date.now()}${Math.random()}`).replace(/[^a-z0-9-]/gi, "").slice(0, 12);

type Datos = { titulo: string; preguntas: PreguntaJuego[]; reparto: Reparto; racha: boolean };

export function EditorJuego({ juego }: { juego: Juego }) {
  const router = useRouter();
  const [datos, setDatos] = useState<Datos>({ titulo: juego.titulo, preguntas: juego.preguntas, reparto: juego.reparto, racha: juego.racha });
  const [estado, setEstado] = useState<"guardado" | "pendiente" | "guardando" | "error">("guardado");
  const [mensajeError, setMensajeError] = useState("");
  const pendiente = useRef<Datos | null>(null);
  const temporizador = useRef<number | undefined>(undefined);

  const guardar = useCallback(async () => {
    window.clearTimeout(temporizador.current);
    const d = pendiente.current;
    if (!d) return true;
    pendiente.current = null;
    setEstado("guardando");
    const r = await fetch(`/api/juegos/${juego.id}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(d) }).catch(() => undefined);
    if (!r?.ok) {
      const j = (await r?.json().catch(() => undefined)) as { error?: string } | undefined;
      setMensajeError(j?.error ?? "No se pudo guardar. Revisa tu conexión.");
      setEstado("error");
      return false;
    }
    setMensajeError("");
    setEstado(pendiente.current ? "pendiente" : "guardado");
    return true;
  }, [juego.id]);

  const cambiar = useCallback(
    (cambio: (d: Datos) => Datos) => {
      setDatos((d) => {
        const nuevo = cambio(d);
        pendiente.current = nuevo;
        return nuevo;
      });
      setEstado("pendiente");
      window.clearTimeout(temporizador.current);
      temporizador.current = window.setTimeout(() => void guardar(), 700);
    },
    [guardar],
  );

  // Avisa si cierra la pestaña con cambios sin guardar.
  useEffect(() => {
    const antes = (e: BeforeUnloadEvent) => {
      if (pendiente.current) e.preventDefault();
    };
    window.addEventListener("beforeunload", antes);
    return () => window.removeEventListener("beforeunload", antes);
  }, []);

  const cambiarPregunta = (i: number, cambio: (p: PreguntaJuego) => PreguntaJuego) => cambiar((d) => ({ ...d, preguntas: d.preguntas.map((p, k) => (k === i ? cambio(p) : p)) }));
  const mover = (i: number, a: number) =>
    cambiar((d) => {
      if (a < 0 || a >= d.preguntas.length) return d;
      const l = [...d.preguntas];
      [l[i], l[a]] = [l[a], l[i]];
      return { ...d, preguntas: l };
    });

  const incompletas = datos.preguntas.filter((p) => faltaEnPregunta(p)).length;

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <div className="flex flex-wrap items-center gap-2">
        <Link href="/profesor/juegos" className="text-sm text-tinta-700 hover:underline">
          ← Juega con Pascal
        </Link>
        <span className="ml-auto text-xs text-slate-500" aria-live="polite">
          {estado === "guardado" ? "✓ Guardado" : estado === "guardando" ? "Guardando…" : estado === "pendiente" ? "Cambios sin guardar…" : "⚠ Sin guardar"}
        </span>
        {incompletas === 0 && datos.preguntas.length > 0 ? (
          <BotonLink
            href={`/profesor/juegos/${juego.id}/jugar`}
            variante="verde"
            onClick={async (e) => {
              if (pendiente.current) {
                e.preventDefault();
                if (await guardar()) router.push(`/profesor/juegos/${juego.id}/jugar`);
              }
            }}
          >
            ▶ Jugar
          </BotonLink>
        ) : (
          <span className="rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800 ring-1 ring-amber-200">Completa {incompletas === 1 ? "1 pregunta" : `${incompletas} preguntas`} para jugar</span>
        )}
      </div>
      {mensajeError && <p className="rounded-lg bg-error-suave px-3 py-2 text-sm text-error">{mensajeError}</p>}

      <section className="flex flex-col gap-4 rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200 sm:flex-row">
        <Pascal pose="idea" className="h-24 w-24 shrink-0 self-center" />
        <div className="flex-1 space-y-3">
          <label className="block text-sm font-medium text-slate-700">
            Nombre del juego
            <input value={datos.titulo} maxLength={MAX_TITULO_JUEGO} onChange={(e) => cambiar((d) => ({ ...d, titulo: e.target.value }))} className={`${campo} text-base font-semibold`} />
          </label>
          <fieldset>
            <legend className="text-sm font-medium text-slate-700">Bono de esfuerzo (además de {PUNTOS_ACIERTO} puntos por acierto)</legend>
            <div className="mt-1 grid gap-2 sm:grid-cols-2">
              {(
                [
                  ["campana", "Hasta +100 a cada alumno (recomendado)", "Cada quien gana hasta 100 según qué tan cerca contestó del tiempo en que respondió el 40 % de la clase. El esfuerzo pesa igual que el acierto, aunque el grupo sea grande."],
                  ["bolsa", "Bolsa de 100 por pregunta", "Se reparten 100 puntos entre quienes acertaron, con la misma campana. En grupos grandes el bono por alumno es pequeño."],
                ] as [Reparto, string, string][]
              ).map(([valor, titulo, ayuda]) => (
                <label key={valor} className={`flex cursor-pointer gap-2 rounded-xl p-3 text-sm ring-1 ${datos.reparto === valor ? "bg-emerald-50 ring-emerald-400" : "ring-slate-200 hover:bg-slate-50"}`}>
                  <input type="radio" name="reparto" checked={datos.reparto === valor} onChange={() => cambiar((d) => ({ ...d, reparto: valor }))} className="mt-0.5" />
                  <span>
                    <span className="block font-semibold text-slate-900">{titulo}</span>
                    <span className="block text-xs text-slate-600">{ayuda}</span>
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
          <label className="flex items-center gap-2 text-sm text-slate-700">
            <input type="checkbox" checked={datos.racha} onChange={(e) => cambiar((d) => ({ ...d, racha: e.target.checked }))} />
            🔥 Bono de racha: +10 al 2.º acierto seguido, +20 al 3.º y +{TOPE_RACHA} del 4.º en adelante
          </label>
          <p className="text-xs text-slate-500">
            Por pregunta se ganan hasta {PUNTOS_ACIERTO + PUNTOS_ESFUERZO + (datos.racha ? TOPE_RACHA : 0)} puntos. Contestar al aventón da poco bono: gana quien piensa.
          </p>
        </div>
      </section>

      <ol className="space-y-4">
        {datos.preguntas.map((p, i) => {
          const falta = faltaEnPregunta(p);
          return (
            <li key={p.id} className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200">
              <div className="mb-2 flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-emerald-600 px-2.5 py-0.5 text-sm font-bold text-white">{i + 1}</span>
                <label className="ml-auto flex items-center gap-1 text-sm text-slate-600">
                  ⏱
                  <select value={p.segundos} onChange={(e) => cambiarPregunta(i, (x) => ({ ...x, segundos: Number(e.target.value) }))} className="rounded-lg border border-slate-300 px-2 py-1 text-sm">
                    {TIEMPOS.map((s) => (
                      <option key={s} value={s}>
                        {s < 60 ? `${s} s` : `${s / 60} min`}
                      </option>
                    ))}
                  </select>
                </label>
                <button type="button" className="rounded px-2 py-1 text-slate-500 hover:bg-slate-100 disabled:opacity-30" disabled={i === 0} onClick={() => mover(i, i - 1)} title="Subir">
                  ↑
                </button>
                <button type="button" className="rounded px-2 py-1 text-slate-500 hover:bg-slate-100 disabled:opacity-30" disabled={i === datos.preguntas.length - 1} onClick={() => mover(i, i + 1)} title="Bajar">
                  ↓
                </button>
                <button
                  type="button"
                  className="rounded px-2 py-1 text-slate-500 hover:bg-slate-100"
                  title="Duplicar"
                  onClick={() => cambiar((d) => ({ ...d, preguntas: [...d.preguntas.slice(0, i + 1), { ...p, id: idNuevo() }, ...d.preguntas.slice(i + 1)].slice(0, MAX_PREGUNTAS_JUEGO) }))}
                >
                  ⧉
                </button>
                <button
                  type="button"
                  className="rounded px-2 py-1 text-error hover:bg-error-suave disabled:opacity-30"
                  title="Borrar"
                  disabled={datos.preguntas.length === 1}
                  onClick={() => cambiar((d) => ({ ...d, preguntas: d.preguntas.filter((_, k) => k !== i) }))}
                >
                  🗑
                </button>
              </div>
              <textarea
                value={p.pregunta}
                maxLength={MAX_PREGUNTA_JUEGO}
                rows={2}
                placeholder="Escribe la pregunta…"
                onChange={(e) => cambiarPregunta(i, (x) => ({ ...x, pregunta: e.target.value }))}
                className={`${campo} text-base`}
              />
              <EditorAnexos codigo={juego.id} anexos={p.anexos ?? []} alCambiar={(anexos) => cambiarPregunta(i, (x) => ({ ...x, anexos }))} />
              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                {p.opciones.map((o, k) => (
                  <div key={k} className={`flex items-center gap-2 rounded-xl p-1.5 ring-2 ${p.correcta === k ? "ring-emerald-500" : "ring-transparent"}`}>
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full font-black text-white" style={{ background: COLORES_OPCION[k] }}>
                      {LETRAS[k]}
                    </span>
                    <input
                      value={o}
                      maxLength={MAX_OPCION_JUEGO}
                      placeholder={`Opción ${LETRAS[k]}${k >= MIN_OPCIONES_JUEGO ? " (opcional)" : ""}`}
                      onChange={(e) => cambiarPregunta(i, (x) => ({ ...x, opciones: x.opciones.map((v, z) => (z === k ? e.target.value : v)) }))}
                      className="min-w-0 flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-tinta-500"
                    />
                    <label className={`flex shrink-0 cursor-pointer items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold ${p.correcta === k ? "bg-emerald-600 text-white" : "text-slate-500 hover:bg-slate-100"}`} title="Marcar como correcta">
                      <input type="radio" name={`correcta-${p.id}`} checked={p.correcta === k} onChange={() => cambiarPregunta(i, (x) => ({ ...x, correcta: k }))} className="sr-only" />✓
                    </label>
                  </div>
                ))}
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
                {p.opciones.length < MAX_OPCIONES_JUEGO && (
                  <button type="button" className="rounded-lg px-2 py-1 text-tinta-700 hover:bg-tinta-50" onClick={() => cambiarPregunta(i, (x) => ({ ...x, opciones: [...x.opciones, ""] }))}>
                    + Opción
                  </button>
                )}
                {p.opciones.length > MIN_OPCIONES_JUEGO && (
                  <button
                    type="button"
                    className="rounded-lg px-2 py-1 text-slate-500 hover:bg-slate-100"
                    onClick={() => cambiarPregunta(i, (x) => ({ ...x, opciones: x.opciones.slice(0, -1), correcta: Math.min(x.correcta, x.opciones.length - 2) }))}
                  >
                    − Quitar la última
                  </button>
                )}
                {falta && <span className="ml-auto text-amber-700">⚠ {falta}</span>}
              </div>
            </li>
          );
        })}
      </ol>
      {datos.preguntas.length < MAX_PREGUNTAS_JUEGO && (
        <Boton type="button" variante="secundario" className="w-full" onClick={() => cambiar((d) => ({ ...d, preguntas: [...d.preguntas, nuevaPreguntaJuego(idNuevo())] }))}>
          + Agregar pregunta
        </Boton>
      )}
    </div>
  );
}

const BOTONES_ANEXO: [TipoAnexo, string, string][] = [
  ["imagen", "🖼", "Imagen"],
  ["texto", "¶", "Texto"],
  ["ecuacion", "∑", "Ecuación"],
  ["video", "🎬", "Video corto"],
];

/**
 * Material para ilustrar una pregunta (hasta 4): imágenes y un video corto que se suben al juego,
 * textos (admiten $fórmulas$) y ecuaciones en LaTeX con vista previa.
 */
function EditorAnexos({ codigo, anexos, alCambiar }: { codigo: string; anexos: AnexoJuego[]; alCambiar: (a: AnexoJuego[]) => void }) {
  const [subiendo, setSubiendo] = useState<TipoAnexo | null>(null);
  const [error, setError] = useState("");
  const lleno = anexos.length >= MAX_ANEXOS;
  const hayVideo = anexos.some((a) => a.tipo === "video");

  async function subir(archivo: File, tipo: TipoAnexo) {
    if (tipo === "video" && archivo.size > MAX_VIDEO_MB * 1024 * 1024) return setError(`El video pesa más de ${MAX_VIDEO_MB} MB. Recórtalo o grábalo más corto.`);
    setSubiendo(tipo);
    setError("");
    const datos = new FormData();
    datos.append("archivo", archivo);
    const r = await fetch(`/api/juegos/${codigo}/archivo`, { method: "POST", body: datos }).catch(() => undefined);
    const j = (await r?.json().catch(() => undefined)) as { nombre?: string; error?: string } | undefined;
    setSubiendo(null);
    if (!r?.ok || !j?.nombre) return setError(j?.error ?? "No se pudo subir el archivo.");
    alCambiar([...anexos, { tipo, valor: j.nombre }].slice(0, MAX_ANEXOS));
  }

  const agregar = (tipo: TipoAnexo) => alCambiar([...anexos, { tipo, valor: "" }]);

  const cambiar = (k: number, valor: string) => alCambiar(anexos.map((a, z) => (z === k ? { ...a, valor } : a)));
  const quitar = (k: number) => alCambiar(anexos.filter((_, z) => z !== k));

  return (
    <div className="mt-2">
      {anexos.length > 0 && (
        <ul className="mb-2 grid gap-2 sm:grid-cols-2">
          {anexos.map((a, k) => (
            <li key={k} className="relative rounded-xl bg-slate-50 p-2 ring-1 ring-slate-200">
              <button type="button" onClick={() => quitar(k)} className="absolute top-1 right-1 z-10 rounded-full bg-white px-2 text-sm text-error shadow hover:bg-error-suave" title="Quitar">
                ×
              </button>
              {a.tipo === "imagen" && (
                // eslint-disable-next-line @next/next/no-img-element -- vista previa de la imagen subida
                <img src={urlArchivoJuego(codigo, a.valor)} alt="Imagen de la pregunta" className="mx-auto max-h-40 rounded-lg object-contain" />
              )}
              {a.tipo === "video" && <video src={urlArchivoJuego(codigo, a.valor)} controls playsInline preload="metadata" className="max-h-40 w-full rounded-lg bg-black" />}
              {a.tipo === "texto" && (
                <label className="block text-xs font-medium text-slate-600">
                  ¶ Texto (lectura, dato o contexto; admite $fórmulas$)
                  <textarea value={a.valor} maxLength={MAX_TEXTO_ANEXO} rows={3} onChange={(e) => cambiar(k, e.target.value)} className={`${campo} text-sm`} placeholder="Ej. Un tren sale de Monterrey a 80 km/h…" />
                </label>
              )}
              {a.tipo === "ecuacion" && (
                <label className="block text-xs font-medium text-slate-600">
                  ∑ Ecuación en LaTeX
                  <input value={a.valor} maxLength={MAX_ECUACION} onChange={(e) => cambiar(k, e.target.value)} className={`${campo} font-mono text-sm`} placeholder="x = \frac{-b \pm \sqrt{b^2-4ac}}{2a}" />
                  {a.valor.trim() && (
                    <span className="mt-1 block overflow-x-auto rounded-lg bg-white px-2 py-1 text-center text-base text-slate-900">
                      <TextoMat texto={`$$${a.valor.replace(/\$/g, "")}$$`} />
                    </span>
                  )}
                </label>
              )}
            </li>
          ))}
        </ul>
      )}
      <div className="flex flex-wrap items-center gap-1.5 text-xs">
        <span className="text-slate-500">Ilustrar la pregunta:</span>
        {BOTONES_ANEXO.map(([tipo, icono, texto]) => {
          const apagado = lleno || subiendo !== null || (tipo === "video" && hayVideo);
          const clase = `rounded-full bg-white px-2.5 py-1 font-medium text-slate-700 ring-1 ring-slate-300 hover:bg-tinta-50 ${apagado ? "pointer-events-none opacity-40" : "cursor-pointer"}`;
          const rotulo = subiendo === tipo ? "Subiendo…" : `${icono} ${texto}`;
          // Imagen y video abren el selector de archivos del sistema (en el teléfono, también la cámara).
          if (tipo === "imagen" || tipo === "video")
            return (
              <label key={tipo} className={clase} title={tipo === "video" ? `Un video por pregunta, hasta ${MAX_VIDEO_MB} MB` : undefined}>
                {rotulo}
                <input
                  type="file"
                  className="sr-only"
                  disabled={apagado}
                  accept={tipo === "imagen" ? "image/*" : "video/mp4,video/quicktime,video/webm"}
                  onChange={(e) => {
                    const archivo = e.target.files?.[0];
                    e.target.value = "";
                    if (archivo) void subir(archivo, tipo);
                  }}
                />
              </label>
            );
          return (
            <button key={tipo} type="button" disabled={apagado} onClick={() => agregar(tipo)} className={clase}>
              {rotulo}
            </button>
          );
        })}
        {lleno && <span className="text-slate-500">Máximo {MAX_ANEXOS} por pregunta.</span>}
        {error && <span className="text-error">{error}</span>}
      </div>
    </div>
  );
}
