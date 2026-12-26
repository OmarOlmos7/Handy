"use client";

// Marcador del alumno: celebración con Pascal de las insignias nuevas y canje de premios.
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { cancelarCanje, canjearPremio, celebrarInsignias } from "@/app/acciones-logros";
import { NOMBRES_NIVEL } from "@/lib/logros";
import { imagenPascal } from "@/lib/pascal";
import { IconoPremio, Medalla } from "./iconos-logros";
import { Boton } from "./ui";

const CONFETI = ["#f59e0b", "#ea580c", "#16a34a", "#2563eb", "#db2777", "#9333ea", "#facc15"];

export interface NuevaInsignia {
  id: string;
  nombre: string;
  lema: string;
  icono: string;
  color: string;
  nivel: number;
  niveles: number;
  puntos: number;
}

/**
 * Ventana de celebración: Pascal salta de gusto, cae confeti y aparece cada insignia nueva (o el
 * nivel nuevo). Al cerrarla, quedan marcadas como vistas para no repetir la fiesta.
 */
export function CelebracionPascal({ grupoId, nuevas }: { grupoId: string; nuevas: NuevaInsignia[] }) {
  const router = useRouter();
  const [abierta, setAbierta] = useState(nuevas.length > 0);
  const [i, setI] = useState(0);
  const [, iniciar] = useTransition();
  const [ladra, setLadra] = useState(true);

  useEffect(() => {
    const t = setTimeout(() => setLadra(false), 1600);
    return () => clearTimeout(t);
  }, [i]);

  if (!abierta || !nuevas.length) return null;
  // Con muchas a la vez (p. ej. al activar la gamificación a medio curso), una sola pantalla con todas.
  const resumen = nuevas.length > 3;
  const n = nuevas[i];
  const ultima = resumen || i === nuevas.length - 1;
  const puntosTotal = nuevas.reduce((s, x) => s + x.puntos, 0);

  function cerrar() {
    setAbierta(false);
    iniciar(async () => {
      await celebrarInsignias(grupoId);
      router.refresh();
    });
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4" role="dialog" aria-modal="true" aria-label="¡Insignia nueva!">
      <div className="relative w-full max-w-md overflow-hidden rounded-3xl bg-white p-6 text-center shadow-2xl">
        {/* Confeti */}
        <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
          {Array.from({ length: 28 }, (_, k) => (
            <span
              key={k}
              className="logro-confeti"
              style={{ left: `${(k * 37) % 100}%`, background: CONFETI[k % CONFETI.length], animationDelay: `${(k % 9) * 0.25}s`, animationDuration: `${2.2 + (k % 5) * 0.3}s` }}
            />
          ))}
        </div>
        {resumen ? (
          <>
            <p className="relative text-sm font-bold tracking-widest text-orange-600 uppercase">¡{nuevas.length} insignias nuevas!</p>
            <ul className="relative mt-4 grid grid-cols-4 gap-2">
              {nuevas.map((x, k) => (
                <li key={`${x.id}-${x.nivel}`} className="logro-salta flex flex-col items-center gap-1" style={{ animationDelay: `${k * 80}ms` }} title={x.lema}>
                  <Medalla icono={x.icono} color={x.color} nivel={x.nivel} niveles={x.niveles} tamano="chica" />
                  <span className="line-clamp-2 text-[11px] leading-tight font-semibold text-slate-700">{x.nombre}</span>
                </li>
              ))}
            </ul>
            {puntosTotal > 0 && <p className="relative mt-3 inline-block rounded-full bg-amber-100 px-3 py-1 text-sm font-bold text-amber-800">+{puntosTotal} puntos</p>}
          </>
        ) : (
          <>
            <p className="relative text-sm font-bold tracking-widest text-orange-600 uppercase">{n.nivel > 1 ? `¡Subiste a ${NOMBRES_NIVEL[n.nivel - 1]}!` : "¡Insignia nueva!"}</p>
            <div key={`${n.id}-${n.nivel}`} className="logro-salta relative mx-auto mt-4 w-fit">
              <Medalla icono={n.icono} color={n.color} nivel={n.nivel} niveles={n.niveles} tamano="grande" brillo />
            </div>
            <h2 className="relative mt-3 text-2xl font-extrabold text-slate-900">{n.nombre}</h2>
            <p className="relative mt-1 text-sm text-slate-600">{n.lema}</p>
            {n.puntos > 0 && <p className="relative mt-2 inline-block rounded-full bg-amber-100 px-3 py-1 text-sm font-bold text-amber-800">+{n.puntos} puntos</p>}
          </>
        )}
        <div className="relative mt-4 flex items-end justify-center gap-2">
          {/* eslint-disable-next-line @next/next/no-img-element -- pose pequeña ya optimizada (webp) */}
          <img src={imagenPascal("alegre")} alt="Pascal" className={`h-24 w-24 object-contain object-bottom ${ladra ? "pascal-ladra" : ""}`} />
          <p className="mb-6 rounded-2xl rounded-bl-none bg-amber-50 px-3 py-2 text-left text-sm font-medium text-amber-950 ring-1 ring-amber-200">
            {ladra ? "¡Guau, guau!" : resumen ? "¡Qué manera de empezar! Todas van directo a tu vitrina." : n.nivel > 1 ? "¡Cada vez más alto! Estoy orgulloso de ti." : "¡Lo lograste! Esta va directo a tu vitrina."}
          </p>
        </div>
        <div className="relative mt-4 flex justify-center gap-2">
          {ultima ? (
            <Boton onClick={cerrar}>¡Gracias, Pascal! 🐾</Boton>
          ) : (
            <Boton onClick={() => setI(i + 1)}>
              Siguiente ({i + 2} de {nuevas.length}) →
            </Boton>
          )}
        </div>
      </div>
    </div>
  );
}

export interface PremioVista {
  id: string;
  nombre: string;
  descripcion: string;
  icono: string;
  costo: number;
  tipo: string;
  /** Motivo por el que no se puede canjear aún. */
  bloqueo?: "puntos" | "limite" | "inactivo";
  usados: number;
  max?: number;
}

export function PremiosAlumno({
  grupoId,
  premios,
  disponibles,
  actividades,
}: {
  grupoId: string;
  premios: PremioVista[];
  disponibles: number;
  actividades: { id: string; titulo: string }[];
}) {
  const router = useRouter();
  const [abierto, setAbierto] = useState<string | null>(null);
  const [actividad, setActividad] = useState("");
  const [nota, setNota] = useState("");
  const [mensaje, setMensaje] = useState<{ ok: boolean; texto: string } | null>(null);
  const [pendiente, iniciar] = useTransition();

  function canjear(p: PremioVista) {
    setMensaje(null);
    iniciar(async () => {
      const r = await canjearPremio(grupoId, p.id, { actividadId: actividad, nota });
      if ("error" in r) setMensaje({ ok: false, texto: r.error });
      else {
        setMensaje({ ok: true, texto: `¡Pediste «${p.nombre}»! Tu profe lo entregará pronto.` });
        setAbierto(null);
        setNota("");
        setActividad("");
        router.refresh();
      }
    });
  }

  return (
    <div>
      {mensaje && <p className={`mb-3 rounded-lg px-3 py-2 text-sm ${mensaje.ok ? "bg-emerald-50 text-emerald-900" : "bg-red-50 text-red-900"}`}>{mensaje.texto}</p>}
      <ul className="grid gap-3 sm:grid-cols-2">
        {premios.map((p) => {
          const falta = p.costo - disponibles;
          const pct = Math.max(4, Math.min(100, Math.round((disponibles / p.costo) * 100)));
          return (
            <li key={p.id} className={`rounded-2xl bg-white p-3 ring-1 ${p.bloqueo ? "ring-slate-200" : "ring-amber-300 shadow-sm"}`}>
              <div className="flex items-start gap-3">
                <IconoPremio icono={p.icono} apagado={!!p.bloqueo} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <p className="font-semibold text-slate-900">{p.nombre}</p>
                    <span className="shrink-0 rounded-full bg-amber-100 px-2 py-0.5 text-xs font-bold text-amber-800 tabular-nums">{p.costo} pts</span>
                  </div>
                  <p className="text-sm text-slate-600">{p.descripcion}</p>
                  {p.max ? <p className="mt-0.5 text-xs text-slate-400">Usado {p.usados} de {p.max}</p> : null}
                  {p.bloqueo === "puntos" && (
                    <div className="mt-2">
                      <div className="h-1.5 overflow-hidden rounded-full bg-slate-100">
                        <div className="h-full rounded-full bg-amber-400" style={{ width: `${pct}%` }} />
                      </div>
                      <p className="mt-1 text-xs text-slate-500">Te faltan {falta} puntos</p>
                    </div>
                  )}
                  {p.bloqueo === "limite" && <p className="mt-2 text-xs text-slate-500">Ya lo usaste todas las veces.</p>}
                  {!p.bloqueo && abierto !== p.id && (
                    <Boton variante="verde" className="mt-2 !px-3 !py-1.5" onClick={() => setAbierto(p.id)}>
                      Canjear
                    </Boton>
                  )}
                  {abierto === p.id && (
                    <div className="mt-2 space-y-2 rounded-xl bg-amber-50 p-2 ring-1 ring-amber-200">
                      {p.tipo === "intento_extra" &&
                        (actividades.length ? (
                          <label className="block text-xs font-medium text-slate-600">
                            ¿En qué actividad quieres el intento extra?
                            <select value={actividad} onChange={(e) => setActividad(e.target.value)} className="mt-1 w-full rounded-md border border-slate-300 bg-white px-2 py-1 text-sm">
                              <option value="">Elige…</option>
                              {actividades.map((a) => (
                                <option key={a.id} value={a.id}>
                                  {a.titulo}
                                </option>
                              ))}
                            </select>
                          </label>
                        ) : (
                          <p className="text-xs text-slate-600">Aún no tienes quizzes en plataforma calificados donde usarlo.</p>
                        ))}
                      <input
                        value={nota}
                        onChange={(e) => setNota(e.target.value)}
                        maxLength={200}
                        placeholder={p.tipo === "ayudar" ? "¿A quién te gustaría ayudar o con qué tema?" : "Mensaje para tu profe (opcional)"}
                        className="w-full rounded-md border border-slate-300 bg-white px-2 py-1 text-sm"
                      />
                      <div className="flex gap-2">
                        <Boton className="!px-3 !py-1.5" disabled={pendiente || (p.tipo === "intento_extra" && !actividad)} onClick={() => canjear(p)}>
                          Usar {p.costo} puntos
                        </Boton>
                        <Boton variante="fantasma" className="!px-3 !py-1.5" onClick={() => setAbierto(null)}>
                          Cancelar
                        </Boton>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export function CancelarCanje({ grupoId, id }: { grupoId: string; id: string }) {
  const router = useRouter();
  const [pendiente, iniciar] = useTransition();
  return (
    <button
      type="button"
      disabled={pendiente}
      onClick={() =>
        iniciar(async () => {
          await cancelarCanje(grupoId, id);
          router.refresh();
        })
      }
      className="rounded-md px-2 py-0.5 text-xs font-medium text-slate-500 hover:bg-slate-100"
    >
      Cancelar
    </button>
  );
}
