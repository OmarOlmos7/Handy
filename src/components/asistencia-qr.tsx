"use client";

// Asistencia con QR: el profesor muestra en la pantalla del salón un QR que cambia cada medio
// minuto; cada alumno lo escanea con su teléfono, entra con su cuenta y queda con asistencia (o
// retardo, pasada la tolerancia). La lista se va llenando sola mientras el QR está abierto.
import { useCallback, useEffect, useRef, useState } from "react";
import { qrAsistencia, type AlumnoQr } from "@/app/acciones-asistencia";
import { TOLERANCIAS_QR, TOLERANCIA_QR } from "@/lib/asistencia";
import { formato } from "@/lib/i18n/idiomas";
import { PuntoEstado } from "./asistencia";
import { useTextos } from "./proveedor-textos";
import { Boton, campo } from "./ui";

/** Cada cuánto se pide el QR y la lista de registrados. */
const REVISAR_MS = 4_000;

export function QrAsistencia({
  grupoId,
  sesion,
  fin,
  titulo,
  alumnos,
  onRegistrados,
}: {
  grupoId: string;
  sesion: string;
  fin: number;
  /** Curso y sesión, para la pantalla completa. */
  titulo: string;
  alumnos: { matricula: string; nombre: string }[];
  onRegistrados: (registrados: AlumnoQr[]) => void;
}) {
  const { t, locale } = useTextos();
  const tq = t.asistencia.qr;
  const [tolerancia, setTolerancia] = useState<number>(TOLERANCIA_QR);
  const [qr, setQr] = useState<{ liga: string; imagen: string }>();
  const [registrados, setRegistrados] = useState<AlumnoQr[]>([]);
  const [error, setError] = useState("");
  const [grande, setGrande] = useState(false);
  const pantalla = useRef<HTMLDivElement>(null);
  const avisar = useRef(onRegistrados);
  useEffect(() => {
    avisar.current = onRegistrados;
  }, [onRegistrados]);

  const pedir = useCallback(async () => {
    const r = await qrAsistencia(grupoId, sesion, { fin, tolerancia });
    if ("error" in r) {
      setError(r.error);
      return;
    }
    setError("");
    // La imagen solo cambia cuando cambia la liga (cada medio minuto).
    setQr((ya) => (ya?.liga === r.liga ? ya : { liga: r.liga, imagen: r.imagen }));
    setRegistrados(r.registrados);
    avisar.current(r.registrados);
  }, [grupoId, sesion, fin, tolerancia]);

  useEffect(() => {
    let vivo = true;
    let reloj: ReturnType<typeof setTimeout>;
    const ciclo = async () => {
      try {
        await pedir();
      } catch {
        if (vivo) setError(tq.sinConexion);
      }
      if (vivo) reloj = setTimeout(ciclo, REVISAR_MS);
    };
    ciclo();
    return () => {
      vivo = false;
      clearTimeout(reloj);
    };
  }, [pedir, tq.sinConexion]);

  useEffect(() => {
    if (!grande) return;
    const cerrar = (e: KeyboardEvent) => e.key === "Escape" && setGrande(false);
    window.addEventListener("keydown", cerrar);
    pantalla.current?.requestFullscreen?.().catch(() => {});
    return () => {
      window.removeEventListener("keydown", cerrar);
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    };
  }, [grande]);

  const nombre = new Map(alumnos.map((a) => [a.matricula, a.nombre]));
  const ordenados = [...registrados].sort((a, b) => b.hora.localeCompare(a.hora));
  const horaDe = (iso: string) => new Date(iso).toLocaleTimeString(locale, { hour: "numeric", minute: "2-digit", timeZone: "America/Mexico_City" });
  const cuenta = formato(tq.registrados, { n: registrados.length, total: alumnos.length });

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)]">
      <div className="rounded-xl bg-white p-4 text-center shadow-sm ring-1 ring-slate-200">
        <p className="text-sm font-semibold text-slate-900">{tq.titulo}</p>
        <p className="mt-1 text-xs text-slate-500">{tq.ayuda}</p>
        <div className="mx-auto mt-3 flex aspect-square w-full max-w-[18rem] items-center justify-center rounded-lg bg-slate-50 ring-1 ring-slate-200">
          {error ? (
            <p className="px-4 text-sm text-error">{error}</p>
          ) : qr ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={qr.imagen} alt={tq.alt} className="h-full w-full rounded-lg" />
          ) : (
            <p className="text-sm text-slate-400">{tq.cargando}</p>
          )}
        </div>
        <p className="mt-2 text-xs text-slate-500">{tq.cambia}</p>
        <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
          <Boton type="button" onClick={() => setGrande(true)} disabled={!qr || Boolean(error)}>
            ⛶ {tq.pantalla}
          </Boton>
        </div>
        <label className="mt-3 inline-flex items-center gap-2 text-xs font-medium text-slate-600">
          {tq.tolerancia}
          <select value={tolerancia} onChange={(e) => setTolerancia(Number(e.target.value))} className={`${campo} !mt-0 !w-auto !py-1`}>
            {TOLERANCIAS_QR.map((m) => (
              <option key={m} value={m}>
                {formato(tq.minutos, { n: m })}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="rounded-xl bg-white p-4 shadow-sm ring-1 ring-slate-200">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <p className="text-sm font-semibold text-slate-900">{tq.lista}</p>
          <p className="text-sm text-slate-600">{cuenta}</p>
        </div>
        {ordenados.length === 0 ? (
          <p className="mt-3 text-sm text-slate-500">{tq.nadie}</p>
        ) : (
          <ol className="mt-2 divide-y divide-slate-100">
            {ordenados.map((r) => (
              <li key={r.matricula} className="flex items-center gap-3 py-2 text-sm">
                <PuntoEstado estado={r.estado} />
                <span className="min-w-0 flex-1 truncate font-medium text-slate-800">{nombre.get(r.matricula) ?? r.matricula}</span>
                <span className="text-xs text-slate-500">
                  {t.asistencia.estados[r.estado]} · {horaDe(r.hora)}
                </span>
              </li>
            ))}
          </ol>
        )}
        <p className="mt-3 text-xs text-slate-500">{tq.nota}</p>
      </div>

      {grande && qr && (
        <div ref={pantalla} role="dialog" aria-modal="true" aria-label={tq.titulo} className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-4 bg-white p-6">
          <p className="text-center text-xl font-semibold text-slate-900 sm:text-3xl">{titulo}</p>
          <p className="text-center text-base text-slate-600 sm:text-xl">{tq.escanea}</p>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={qr.imagen} alt={tq.alt} className="aspect-square w-full max-w-[min(80vw,68vh)]" style={{ imageRendering: "pixelated" }} />
          <p className="text-lg font-medium text-tinta-700 sm:text-2xl">{cuenta}</p>
          <button type="button" onClick={() => setGrande(false)} className="absolute top-4 right-4 rounded-lg px-3 py-2 text-sm font-medium text-slate-600 ring-1 ring-slate-300 hover:bg-slate-50">
            ✕ {tq.cerrar}
          </button>
        </div>
      )}
    </div>
  );
}
