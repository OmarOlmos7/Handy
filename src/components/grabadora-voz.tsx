"use client";

// Grabadora de voz para los reactivos de "Grabación de voz": el alumno graba con el micrófono del
// navegador (MediaRecorder), se escucha y la puede repetir. La grabación se entrega como el archivo
// del reactivo (audio .weba, .ogg o .m4a según el navegador) y la califica el profesor: el audio no
// va a la IA. Si el navegador no puede grabar, el alumno sube un archivo de audio.
import { useEffect, useMemo, useRef, useState } from "react";
import { extensionGrabacion } from "@/lib/contenido";
import { formato } from "@/lib/i18n/idiomas";
import { useTextos } from "./proveedor-textos";

/** Duración máxima de una grabación. */
export const MINUTOS_GRABACION = 5;

/** Formatos que se piden al navegador, en orden de preferencia, con la extensión del archivo. */
const FORMATOS: [string, string][] = [
  ["audio/webm;codecs=opus", "weba"],
  ["audio/webm", "weba"],
  ["audio/ogg;codecs=opus", "ogg"],
  ["audio/mp4", "m4a"],
];

const ACEPTA_AUDIO = ".mp3,.m4a,.wav,.ogg,.oga,.aac,.weba,audio/mpeg,audio/mp4,audio/wav,audio/ogg,audio/aac,audio/webm";

const reloj = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

export function GrabadoraVoz({ numero, archivo, onArchivo }: { numero: number; archivo: File | null; onArchivo: (f: File | null) => void }) {
  const tv = useTextos().t.altaReactivos.voz;
  const [grabando, setGrabando] = useState(false);
  const [segundos, setSegundos] = useState(0);
  const [error, setError] = useState("");
  const grabadora = useRef<MediaRecorder | null>(null);
  const flujo = useRef<MediaStream | null>(null);
  const reloj$ = useRef<number | null>(null);
  const puede = typeof window !== "undefined" && typeof window.MediaRecorder !== "undefined" && Boolean(navigator.mediaDevices?.getUserMedia);

  // URL para escuchar la grabación (o el audio subido); se libera al cambiar.
  const url = useMemo(() => (archivo ? URL.createObjectURL(archivo) : ""), [archivo]);
  useEffect(() => () => (url ? URL.revokeObjectURL(url) : undefined), [url]);

  const soltar = () => {
    if (reloj$.current) window.clearInterval(reloj$.current);
    reloj$.current = null;
    flujo.current?.getTracks().forEach((t) => t.stop());
    flujo.current = null;
  };
  // Al salir de la página se apaga el micrófono.
  useEffect(() => soltar, []);

  async function grabar() {
    setError("");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      flujo.current = stream;
      const tipo = FORMATOS.find(([m]) => MediaRecorder.isTypeSupported?.(m))?.[0];
      const rec = tipo ? new MediaRecorder(stream, { mimeType: tipo }) : new MediaRecorder(stream);
      const partes: Blob[] = [];
      rec.ondataavailable = (e) => {
        if (e.data.size) partes.push(e.data);
      };
      rec.onstop = () => {
        soltar();
        setGrabando(false);
        const mime = rec.mimeType || tipo || "audio/webm";
        const blob = new Blob(partes, { type: mime.split(";")[0] });
        if (blob.size) onArchivo(new File([blob], `grabacion-r${numero}.${extensionGrabacion(mime)}`, { type: blob.type }));
      };
      grabadora.current = rec;
      rec.start(1000);
      setSegundos(0);
      setGrabando(true);
      const inicio = Date.now();
      reloj$.current = window.setInterval(() => {
        const s = (Date.now() - inicio) / 1000;
        setSegundos(s);
        if (s >= MINUTOS_GRABACION * 60) detener();
      }, 250);
    } catch {
      soltar();
      setError(tv.sinMicrofono);
    }
  }

  function detener() {
    if (grabadora.current?.state === "recording") grabadora.current.stop();
  }

  return (
    <div className="rounded-xl bg-slate-50 p-3 ring-1 ring-slate-200">
      <p className="text-xs text-slate-500">🔒 {tv.permiso}</p>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        {grabando ? (
          <button type="button" onClick={detener} className="inline-flex items-center gap-2 rounded-lg bg-red-600 px-3 py-2 text-sm font-medium text-white hover:bg-red-700">
            <span aria-hidden className="h-2.5 w-2.5 animate-pulse rounded-full bg-white" />
            {tv.detener}
          </button>
        ) : (
          puede && (
            <button type="button" onClick={grabar} className="inline-flex items-center gap-2 rounded-lg bg-tinta-600 px-3 py-2 text-sm font-medium text-white hover:bg-tinta-700">
              🎙️ {archivo ? tv.regrabar : tv.grabar}
            </button>
          )
        )}
        {grabando && (
          <span className="text-sm font-medium tabular-nums text-red-700" role="status">
            {tv.grabando} {reloj(segundos)} / {reloj(MINUTOS_GRABACION * 60)}
          </span>
        )}
        {!grabando && (
          <label className="cursor-pointer text-sm text-tinta-700 underline-offset-2 hover:underline">
            {tv.subirAudio}
            <input
              type="file"
              accept={ACEPTA_AUDIO}
              className="sr-only"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) onArchivo(f);
                e.target.value = "";
              }}
            />
          </label>
        )}
      </div>
      {!puede && <p className="mt-2 text-xs text-slate-500">{tv.sinSoporte}</p>}
      <p className="mt-1 text-xs text-slate-400">{formato(tv.maximo, { n: MINUTOS_GRABACION })}</p>
      {error && <p className="mt-2 rounded-lg bg-error-suave px-3 py-2 text-sm text-error">{error}</p>}
      {archivo && url && !grabando && (
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <span className="text-sm font-medium text-acierto">✓ {tv.lista}</span>
          <audio controls src={url} className="h-10 max-w-full" />
          <button type="button" onClick={() => onArchivo(null)} className="text-sm text-slate-500 hover:text-error">
            {tv.eliminar}
          </button>
        </div>
      )}
    </div>
  );
}
