"use client";

// Acciones del profesor en el tablero de insignias del grupo: activar, entregar premios, otorgar
// insignias manuales y ajustar puntos.
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { activarLogros, ajustarPuntos, otorgarInsignia, quitarOtorgamiento, resolverCanje } from "@/app/acciones-logros";
import { GlifoLogro, IconoPremio, Medalla } from "./iconos-logros";
import { Interruptor } from "./interruptor";
import { Boton } from "./ui";

const campo = "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-tinta-500 focus:ring-2 focus:ring-tinta-100";

function useAccion() {
  const router = useRouter();
  const [pendiente, iniciar] = useTransition();
  const [mensaje, setMensaje] = useState<{ ok: boolean; texto: string } | null>(null);
  const correr = (f: () => Promise<{ ok: true } | { error: string }>, exito?: string, despues?: () => void) => {
    setMensaje(null);
    iniciar(async () => {
      const r = await f();
      if ("error" in r) setMensaje({ ok: false, texto: r.error });
      else {
        if (exito) setMensaje({ ok: true, texto: exito });
        despues?.();
        router.refresh();
      }
    });
  };
  return { pendiente, mensaje, correr };
}

export function ActivarLogros({ grupoId, activo }: { grupoId: string; activo: boolean }) {
  const { pendiente, mensaje, correr } = useAccion();
  return (
    <div>
      <Interruptor
        etiqueta="Gamificación del curso"
        ayuda="Con ella activa, los alumnos ven su marcador, sus insignias y los premios."
        activo={activo}
        onCambio={(v) => correr(() => activarLogros(grupoId, v))}
        deshabilitado={pendiente}
        textoSi="Activa"
        textoNo="Apagada"
      />
      {mensaje && !mensaje.ok && <p className="mt-1 text-xs text-error">{mensaje.texto}</p>}
    </div>
  );
}

export interface CanjeVista {
  id: string;
  alumno: string;
  premio: string;
  icono: string;
  costo: number;
  fecha: string;
  detalle?: string;
}

export function PremiosPorEntregar({ grupoId, canjes }: { grupoId: string; canjes: CanjeVista[] }) {
  const { pendiente, mensaje, correr } = useAccion();
  if (!canjes.length) return <p className="rounded-xl bg-white p-4 text-sm text-slate-500 ring-1 ring-slate-200">No hay premios pendientes. Cuando un alumno canjee uno, aparecerá aquí.</p>;
  return (
    <div>
      <ul className="divide-y divide-slate-100 rounded-2xl bg-white ring-1 ring-slate-200">
        {canjes.map((c) => (
          <li key={c.id} className="flex flex-wrap items-center gap-3 p-3">
            <IconoPremio icono={c.icono} className="h-10 w-10" />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-slate-900">
                {c.alumno} pidió «{c.premio}»
              </p>
              <p className="text-xs text-slate-500">
                {c.costo} pts · {c.fecha}
                {c.detalle ? ` · ${c.detalle}` : ""}
              </p>
            </div>
            <div className="flex gap-2">
              <Boton variante="verde" className="!px-3 !py-1.5" disabled={pendiente} onClick={() => correr(() => resolverCanje(grupoId, c.id, true), `«${c.premio}» entregado a ${c.alumno}.`)}>
                Entregar
              </Boton>
              <Boton
                variante="secundario"
                className="!px-3 !py-1.5"
                disabled={pendiente}
                onClick={() => window.confirm(`¿Rechazar «${c.premio}»? Los ${c.costo} puntos regresan a ${c.alumno}.`) && correr(() => resolverCanje(grupoId, c.id, false))}
              >
                Rechazar
              </Boton>
            </div>
          </li>
        ))}
      </ul>
      {mensaje && <p className={`mt-2 text-sm ${mensaje.ok ? "text-acierto" : "text-error"}`}>{mensaje.texto}</p>}
    </div>
  );
}

interface AlumnoOpcion {
  matricula: string;
  nombre: string;
}

function ElegirAlumnos({ alumnos, elegidos, setElegidos }: { alumnos: AlumnoOpcion[]; elegidos: string[]; setElegidos: (x: string[]) => void }) {
  const todos = elegidos.length === alumnos.length && alumnos.length > 0;
  return (
    <div>
      <div className="mb-1 flex items-center justify-between text-xs text-slate-500">
        <span>{elegidos.length ? `${elegidos.length} elegidos` : "Elige alumnos"}</span>
        <button type="button" className="font-medium text-tinta-700 hover:underline" onClick={() => setElegidos(todos ? [] : alumnos.map((a) => a.matricula))}>
          {todos ? "Quitar todos" : "Todo el grupo"}
        </button>
      </div>
      <div className="flex max-h-40 flex-wrap gap-1.5 overflow-y-auto rounded-lg bg-slate-50 p-2 ring-1 ring-slate-200">
        {alumnos.map((a) => {
          const si = elegidos.includes(a.matricula);
          return (
            <button
              key={a.matricula}
              type="button"
              aria-pressed={si}
              onClick={() => setElegidos(si ? elegidos.filter((m) => m !== a.matricula) : [...elegidos, a.matricula])}
              className={`rounded-full px-2.5 py-1 text-xs font-medium ring-1 ${si ? "bg-tinta-600 text-white ring-tinta-600" : "bg-white text-slate-700 ring-slate-300 hover:bg-tinta-50"}`}
            >
              {a.nombre}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function OtorgarInsignia({
  grupoId,
  insignias,
  alumnos,
}: {
  grupoId: string;
  insignias: { id: string; nombre: string; lema: string; icono: string; color: string }[];
  alumnos: AlumnoOpcion[];
}) {
  const { pendiente, mensaje, correr } = useAccion();
  const [insignia, setInsignia] = useState(insignias[0]?.id ?? "");
  const [elegidos, setElegidos] = useState<string[]>([]);
  const [nota, setNota] = useState("");
  const actual = insignias.find((i) => i.id === insignia);
  if (!insignias.length) return <p className="text-sm text-slate-500">No hay insignias manuales activas. Crea una en el catálogo con «La otorga el profesor».</p>;
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        {insignias.map((i) => (
          <button
            key={i.id}
            type="button"
            aria-pressed={insignia === i.id}
            onClick={() => setInsignia(i.id)}
            className={`flex items-center gap-2 rounded-xl px-2 py-1.5 text-left ring-1 ${insignia === i.id ? "bg-amber-50 ring-amber-400" : "bg-white ring-slate-200 hover:bg-slate-50"}`}
          >
            <Medalla icono={i.icono} color={i.color} nivel={1} tamano="chica" />
            <span className="text-sm font-semibold text-slate-800">{i.nombre}</span>
          </button>
        ))}
      </div>
      {actual && <p className="text-xs text-slate-500">{actual.lema}</p>}
      <ElegirAlumnos alumnos={alumnos} elegidos={elegidos} setElegidos={setElegidos} />
      <input value={nota} onChange={(e) => setNota(e.target.value)} maxLength={200} placeholder="Mensaje para el alumno (opcional): ¡Gracias por explicarle a tu equipo!" className={campo} />
      <div className="flex items-center gap-3">
        <Boton
          disabled={pendiente || !elegidos.length}
          onClick={() =>
            correr(
              () => otorgarInsignia(grupoId, insignia, elegidos, nota),
              `¡Listo! Pascal le llevará «${actual?.nombre}» a ${elegidos.length === 1 ? "tu alumno" : `${elegidos.length} alumnos`}.`,
              () => {
                setElegidos([]);
                setNota("");
              },
            )
          }
        >
          🏅 Otorgar insignia
        </Boton>
        {mensaje && <p className={`text-sm ${mensaje.ok ? "text-acierto" : "text-error"}`}>{mensaje.texto}</p>}
      </div>
    </div>
  );
}

export function AjustarPuntos({ grupoId, alumnos }: { grupoId: string; alumnos: AlumnoOpcion[] }) {
  const { pendiente, mensaje, correr } = useAccion();
  const [elegidos, setElegidos] = useState<string[]>([]);
  const [puntos, setPuntos] = useState(10);
  const [motivo, setMotivo] = useState("");
  return (
    <div className="space-y-3">
      <ElegirAlumnos alumnos={alumnos} elegidos={elegidos} setElegidos={setElegidos} />
      <div className="flex flex-wrap gap-2">
        {[5, 10, 25, 50].map((n) => (
          <button key={n} type="button" onClick={() => setPuntos(n)} className={`rounded-full px-3 py-1 text-sm font-semibold ring-1 ${puntos === n ? "bg-emerald-600 text-white ring-emerald-600" : "bg-white text-slate-700 ring-slate-300"}`}>
            +{n}
          </button>
        ))}
        <input type="number" value={puntos} onChange={(e) => setPuntos(Number(e.target.value))} className="w-24 rounded-lg border border-slate-300 px-2 py-1 text-sm" aria-label="Puntos (negativo para restar)" />
      </div>
      <input value={motivo} onChange={(e) => setMotivo(e.target.value)} maxLength={140} placeholder="Motivo (lo ve el alumno): participación en clase" className={campo} />
      <div className="flex items-center gap-3">
        <Boton
          variante="secundario"
          disabled={pendiente || !elegidos.length}
          onClick={() =>
            correr(
              () => ajustarPuntos(grupoId, elegidos, puntos, motivo),
              `${puntos > 0 ? "+" : ""}${puntos} puntos para ${elegidos.length} alumno${elegidos.length === 1 ? "" : "s"}.`,
              () => {
                setElegidos([]);
                setMotivo("");
              },
            )
          }
        >
          <GlifoLogro icono="estrella" className="h-4 w-4" /> Dar puntos
        </Boton>
        {mensaje && <p className={`text-sm ${mensaje.ok ? "text-acierto" : "text-error"}`}>{mensaje.texto}</p>}
      </div>
    </div>
  );
}

export function QuitarOtorgamiento({ grupoId, id, texto }: { grupoId: string; id: string; texto: string }) {
  const { pendiente, correr } = useAccion();
  return (
    <button
      type="button"
      disabled={pendiente}
      onClick={() => window.confirm(`¿Quitar ${texto}?`) && correr(() => quitarOtorgamiento(grupoId, id))}
      className="rounded px-1.5 text-xs text-slate-400 hover:bg-error-suave hover:text-error"
      aria-label={`Quitar ${texto}`}
    >
      ✕
    </button>
  );
}
