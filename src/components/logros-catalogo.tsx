"use client";

// Editor del catálogo de insignias, puntos por acción y premios de un curso. Empieza con la matriz
// recomendada; el profesor cambia nombres, íconos, colores, metas y puntos, apaga o crea las suyas.
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { guardarCatalogo, restablecerCatalogo } from "@/app/acciones-logros";
import {
  COLORES_INSIGNIA,
  DISPARADORES,
  EVENTOS_PUNTOS,
  ICONOS_INSIGNIA,
  ICONOS_PREMIO,
  MAX_NIVELES,
  NOMBRES_NIVEL,
  COLOR_NIVEL,
  TIPOS_PREMIO,
} from "@/lib/logros";
import type { DisparadorInsignia, EventoPuntos, InsigniaCurso, PremioCurso, TipoPremio } from "@/lib/tipos";
import { GlifoLogro, IconoPremio, Medalla } from "./iconos-logros";
import { MatrizInsignias } from "./logros-vista";
import { Boton } from "./ui";

const campoChico = "w-full rounded-md border border-slate-300 bg-white px-2 py-1 text-sm outline-none focus:border-tinta-500 focus:ring-2 focus:ring-tinta-100";
const numero = "w-16 rounded-md border border-slate-300 bg-white px-1.5 py-1 text-center text-sm tabular-nums outline-none focus:border-tinta-500";

export function CatalogoLogros({
  grupoId,
  inicial,
}: {
  grupoId: string;
  inicial: { insignias: InsigniaCurso[]; premios: PremioCurso[]; puntos: Record<EventoPuntos, number> };
}) {
  const router = useRouter();
  const [insignias, setInsignias] = useState(inicial.insignias);
  const [premios, setPremios] = useState(inicial.premios);
  const [puntos, setPuntos] = useState(inicial.puntos);
  const [abierta, setAbierta] = useState<string | null>(null);
  const [mensaje, setMensaje] = useState<{ ok: boolean; texto: string } | null>(null);
  const [cambios, setCambios] = useState(false);
  const [pendiente, iniciar] = useTransition();

  const tocar = () => {
    setCambios(true);
    setMensaje(null);
  };
  const cambiarInsignia = (i: number, cambio: Partial<InsigniaCurso>) => {
    tocar();
    setInsignias((xs) => xs.map((x, j) => (j === i ? { ...x, ...cambio } : x)));
  };
  const cambiarPremio = (i: number, cambio: Partial<PremioCurso>) => {
    tocar();
    setPremios((xs) => xs.map((x, j) => (j === i ? { ...x, ...cambio } : x)));
  };

  function agregarInsignia() {
    tocar();
    const nueva: InsigniaCurso = {
      id: `nueva-${Date.now().toString(36)}`,
      nombre: "Insignia nueva",
      lema: "Escribe aquí cómo se gana.",
      icono: "medalla",
      color: "azul",
      disparador: "manual",
      niveles: [{ meta: 1, puntos: 30 }],
      activa: true,
    };
    setInsignias((xs) => [...xs, nueva]);
    setAbierta(nueva.id);
  }

  function agregarPremio() {
    tocar();
    setPremios((xs) => [...xs, { id: `nuevo-${Date.now().toString(36)}`, nombre: "Premio nuevo", descripcion: "", icono: "estrella", tipo: "otro", costo: 150, activo: true }]);
  }

  function guardar() {
    setMensaje(null);
    iniciar(async () => {
      const r = await guardarCatalogo(grupoId, { insignias, premios, puntos });
      if ("error" in r) setMensaje({ ok: false, texto: r.error });
      else {
        setCambios(false);
        setMensaje({ ok: true, texto: "¡Listo! Pascal ya conoce el catálogo nuevo." });
        router.refresh();
      }
    });
  }

  function restablecer() {
    if (!window.confirm("¿Volver a la matriz recomendada? Se reemplazan insignias, premios y puntos; lo que los alumnos ya ganaron se conserva.")) return;
    iniciar(async () => {
      const r = await restablecerCatalogo(grupoId);
      if ("error" in r) setMensaje({ ok: false, texto: r.error });
      else {
        // La página vuelve a cargar con la matriz recomendada.
        window.location.reload();
      }
    });
  }

  return (
    <div className="space-y-8">
      <section>
        <h2 className="text-lg font-semibold">Matriz del curso</h2>
        <p className="mb-3 text-sm text-slate-600">Así se ve el catálogo con tus cambios: cada nivel pide una meta y da puntos. Empieza con la matriz recomendada.</p>
        <MatrizInsignias insignias={insignias} />
      </section>

      <section>
        <h2 className="text-lg font-semibold">Puntos por acción</h2>
        <p className="mb-3 text-sm text-slate-600">Los puntos premian el esfuerzo de cada día y se canjean por premios. Se suman cada vez que pasa la acción.</p>
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          {(Object.keys(EVENTOS_PUNTOS) as EventoPuntos[]).map((k) => (
            <label key={k} className="flex items-center justify-between gap-2 rounded-xl bg-white px-3 py-2 ring-1 ring-slate-200">
              <span className="min-w-0">
                <span className="block text-sm font-medium text-slate-800">{EVENTOS_PUNTOS[k].nombre}</span>
                <span className="block text-xs text-slate-500">{EVENTOS_PUNTOS[k].ayuda}</span>
              </span>
              <span className="flex shrink-0 items-center gap-1 text-xs text-slate-500">
                +
                <input
                  type="number"
                  min={0}
                  max={1000}
                  value={puntos[k]}
                  onChange={(e) => {
                    tocar();
                    setPuntos((p) => ({ ...p, [k]: Number(e.target.value) }));
                  }}
                  className={numero}
                  aria-label={`Puntos por ${EVENTOS_PUNTOS[k].nombre}`}
                />
              </span>
            </label>
          ))}
        </div>
      </section>

      <section>
        <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="text-lg font-semibold">Insignias ({insignias.filter((i) => i.activa).length} activas)</h2>
            <p className="text-sm text-slate-600">Las automáticas las detecta la plataforma; las de «La otorga el profesor» las das tú desde el tablero del grupo.</p>
          </div>
          <Boton variante="secundario" onClick={agregarInsignia}>
            ＋ Nueva insignia
          </Boton>
        </div>
        <ul className="grid gap-3 lg:grid-cols-2">
          {insignias.map((ins, i) => (
            <li key={ins.id} className={`rounded-2xl bg-white p-3 ring-1 ${abierta === ins.id ? "ring-tinta-300" : "ring-slate-200"} ${ins.activa ? "" : "bg-slate-50"}`}>
              <div className="flex items-start gap-3">
                <Medalla icono={ins.icono} color={ins.color} nivel={ins.activa ? ins.niveles.length : 0} niveles={ins.niveles.length} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-semibold text-slate-900">{ins.nombre}</p>
                      <p className="text-xs text-slate-500">
                        {DISPARADORES[ins.disparador].nombre}
                        {ins.disparador === "excelentes" ? ` ≥ ${ins.umbral ?? 90} %` : ""} · {ins.niveles.map((n) => `${n.meta}→${n.puntos} pts`).join(" · ")}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        role="switch"
                        aria-checked={ins.activa}
                        aria-label={`Insignia ${ins.nombre} ${ins.activa ? "activa" : "apagada"}`}
                        onClick={() => cambiarInsignia(i, { activa: !ins.activa })}
                        className={`relative inline-flex h-6 w-10 items-center rounded-full transition ${ins.activa ? "bg-emerald-500" : "bg-slate-300"}`}
                      >
                        <span className={`inline-block h-4 w-4 rounded-full bg-white shadow transition ${ins.activa ? "translate-x-5" : "translate-x-1"}`} />
                      </button>
                      <button
                        type="button"
                        onClick={() => setAbierta(abierta === ins.id ? null : ins.id)}
                        className="rounded-md px-2 py-1 text-xs font-medium text-tinta-700 hover:bg-tinta-50"
                        aria-expanded={abierta === ins.id}
                      >
                        {abierta === ins.id ? "Cerrar" : "Editar"}
                      </button>
                    </div>
                  </div>
                  {abierta !== ins.id && <p className="mt-1 text-sm text-slate-600">{ins.lema}</p>}
                </div>
              </div>
              {abierta === ins.id && (
                <div className="mt-3 space-y-3 border-t border-slate-100 pt-3">
                  <div className="grid gap-2 sm:grid-cols-2">
                    <label className="block text-xs font-medium text-slate-500">
                      Nombre
                      <input value={ins.nombre} maxLength={40} onChange={(e) => cambiarInsignia(i, { nombre: e.target.value })} className={campoChico} />
                    </label>
                    <label className="block text-xs font-medium text-slate-500">
                      Se gana con
                      <select value={ins.disparador} onChange={(e) => cambiarInsignia(i, { disparador: e.target.value as DisparadorInsignia })} className={campoChico}>
                        {(Object.keys(DISPARADORES) as DisparadorInsignia[]).map((d) => (
                          <option key={d} value={d}>
                            {DISPARADORES[d].nombre}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>
                  <p className="text-xs text-slate-500">{DISPARADORES[ins.disparador].ayuda}</p>
                  {ins.disparador === "excelentes" && (
                    <label className="flex items-center gap-2 text-xs font-medium text-slate-500">
                      Calificación mínima
                      <input type="number" min={50} max={100} value={ins.umbral ?? 90} onChange={(e) => cambiarInsignia(i, { umbral: Number(e.target.value) })} className={numero} /> %
                    </label>
                  )}
                  <label className="block text-xs font-medium text-slate-500">
                    Lema (lo lee el alumno)
                    <input value={ins.lema} maxLength={140} onChange={(e) => cambiarInsignia(i, { lema: e.target.value })} className={campoChico} />
                  </label>
                  <div>
                    <p className="text-xs font-medium text-slate-500">Niveles: meta y puntos</p>
                    <div className="mt-1 flex flex-wrap items-center gap-2">
                      {ins.niveles.map((n, k) => (
                        <span key={k} className="inline-flex items-center gap-1 rounded-lg bg-slate-50 px-2 py-1 ring-1 ring-slate-200">
                          <span className="text-[11px] font-bold" style={{ color: COLOR_NIVEL[k] }}>
                            {NOMBRES_NIVEL[k]}
                          </span>
                          <input
                            type="number"
                            min={1}
                            value={n.meta}
                            aria-label={`Meta ${NOMBRES_NIVEL[k]}`}
                            onChange={(e) => cambiarInsignia(i, { niveles: ins.niveles.map((x, j) => (j === k ? { ...x, meta: Number(e.target.value) } : x)) })}
                            className={`${numero} !w-12`}
                          />
                          <span className="text-xs text-slate-400">→</span>
                          <input
                            type="number"
                            min={0}
                            value={n.puntos}
                            aria-label={`Puntos ${NOMBRES_NIVEL[k]}`}
                            onChange={(e) => cambiarInsignia(i, { niveles: ins.niveles.map((x, j) => (j === k ? { ...x, puntos: Number(e.target.value) } : x)) })}
                            className={`${numero} !w-14`}
                          />
                          <span className="text-xs text-slate-400">pts</span>
                        </span>
                      ))}
                      {ins.niveles.length < MAX_NIVELES && (
                        <button
                          type="button"
                          onClick={() => {
                            const u = ins.niveles.at(-1) ?? { meta: 0, puntos: 0 };
                            cambiarInsignia(i, { niveles: [...ins.niveles, { meta: Math.max(1, u.meta * 2), puntos: Math.max(10, u.puntos * 2) }] });
                          }}
                          className="rounded-md px-2 py-1 text-xs font-medium text-tinta-700 hover:bg-tinta-50"
                        >
                          ＋ Nivel
                        </button>
                      )}
                      {ins.niveles.length > 1 && (
                        <button type="button" onClick={() => cambiarInsignia(i, { niveles: ins.niveles.slice(0, -1) })} className="rounded-md px-2 py-1 text-xs text-slate-500 hover:bg-slate-100">
                          − Nivel
                        </button>
                      )}
                    </div>
                    <p className="mt-1 text-[11px] text-slate-400">Las metas deben crecer de un nivel al siguiente.</p>
                  </div>
                  <div>
                    <p className="text-xs font-medium text-slate-500">Ícono</p>
                    <div className="mt-1 flex flex-wrap gap-1">
                      {ICONOS_INSIGNIA.map((ic) => (
                        <button
                          key={ic}
                          type="button"
                          title={ic}
                          aria-label={`Ícono ${ic}`}
                          aria-pressed={ins.icono === ic}
                          onClick={() => cambiarInsignia(i, { icono: ic })}
                          className={`inline-flex h-9 w-9 items-center justify-center rounded-lg ${ins.icono === ic ? "bg-tinta-600 text-white" : "bg-slate-100 text-slate-600 hover:bg-tinta-50"}`}
                        >
                          <GlifoLogro icono={ic} className="h-5 w-5" />
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <p className="text-xs font-medium text-slate-500">Color</p>
                    <div className="mt-1 flex flex-wrap gap-1.5">
                      {Object.entries(COLORES_INSIGNIA).map(([clave, c]) => (
                        <button
                          key={clave}
                          type="button"
                          title={c.nombre}
                          aria-label={`Color ${c.nombre}`}
                          aria-pressed={ins.color === clave}
                          onClick={() => cambiarInsignia(i, { color: clave })}
                          className={`h-7 w-7 rounded-full ${ins.color === clave ? "ring-2 ring-slate-900 ring-offset-2" : ""}`}
                          style={{ background: `linear-gradient(135deg, ${c.de}, ${c.a})` }}
                        />
                      ))}
                    </div>
                  </div>
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() => {
                        if (!window.confirm(`¿Quitar «${ins.nombre}» del catálogo? Si la quieres pausar, mejor apágala.`)) return;
                        tocar();
                        setInsignias((xs) => xs.filter((_, j) => j !== i));
                      }}
                      className="rounded-md px-2 py-1 text-xs font-medium text-error hover:bg-error-suave"
                    >
                      Quitar insignia
                    </button>
                  </div>
                </div>
              )}
            </li>
          ))}
        </ul>
      </section>

      <section>
        <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="text-lg font-semibold">Premios</h2>
            <p className="text-sm text-slate-600">El alumno los pide con sus puntos y tú los entregas desde el tablero del grupo. Si rechazas uno, sus puntos regresan.</p>
          </div>
          <Boton variante="secundario" onClick={agregarPremio}>
            ＋ Nuevo premio
          </Boton>
        </div>
        <ul className="grid gap-3 md:grid-cols-2">
          {premios.map((p, i) => (
            <li key={p.id} className={`rounded-2xl p-3 ring-1 ring-slate-200 ${p.activo ? "bg-white" : "bg-slate-50"}`}>
              <div className="flex items-start gap-3">
                <IconoPremio icono={p.icono} apagado={!p.activo} />
                <div className="min-w-0 flex-1 space-y-2">
                  <div className="flex gap-2">
                    <input value={p.nombre} maxLength={40} onChange={(e) => cambiarPremio(i, { nombre: e.target.value })} className={`${campoChico} font-semibold`} aria-label="Nombre del premio" />
                    <button
                      type="button"
                      role="switch"
                      aria-checked={p.activo}
                      aria-label={`Premio ${p.nombre} ${p.activo ? "activo" : "apagado"}`}
                      onClick={() => cambiarPremio(i, { activo: !p.activo })}
                      className={`relative mt-1 inline-flex h-6 w-10 shrink-0 items-center rounded-full transition ${p.activo ? "bg-emerald-500" : "bg-slate-300"}`}
                    >
                      <span className={`inline-block h-4 w-4 rounded-full bg-white shadow transition ${p.activo ? "translate-x-5" : "translate-x-1"}`} />
                    </button>
                  </div>
                  <input value={p.descripcion} maxLength={160} onChange={(e) => cambiarPremio(i, { descripcion: e.target.value })} className={campoChico} aria-label="Descripción del premio" placeholder="¿Qué obtiene el alumno?" />
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    <label className="flex items-center gap-1">
                      Cuesta
                      <input type="number" min={1} value={p.costo} onChange={(e) => cambiarPremio(i, { costo: Number(e.target.value) })} className={numero} /> pts
                    </label>
                    <label className="flex items-center gap-1">
                      Máx. por alumno
                      <input
                        type="number"
                        min={0}
                        value={p.maxPorAlumno ?? 0}
                        onChange={(e) => cambiarPremio(i, { maxPorAlumno: Number(e.target.value) || undefined })}
                        className={`${numero} !w-12`}
                        title="0 = sin límite"
                      />
                    </label>
                    <select value={p.tipo} onChange={(e) => cambiarPremio(i, { tipo: e.target.value as TipoPremio })} className="rounded-md border border-slate-300 bg-white px-1.5 py-1 text-xs" aria-label="Tipo de premio">
                      {(Object.keys(TIPOS_PREMIO) as TipoPremio[]).map((t) => (
                        <option key={t} value={t}>
                          {TIPOS_PREMIO[t].nombre}
                        </option>
                      ))}
                    </select>
                  </div>
                  <p className="text-[11px] text-slate-400">{TIPOS_PREMIO[p.tipo].ayuda}</p>
                  <div className="flex flex-wrap items-center gap-1">
                    {ICONOS_PREMIO.map((ic) => (
                      <button
                        key={ic}
                        type="button"
                        aria-label={`Ícono ${ic}`}
                        aria-pressed={p.icono === ic}
                        onClick={() => cambiarPremio(i, { icono: ic })}
                        className={`inline-flex h-8 w-8 items-center justify-center rounded-lg ${p.icono === ic ? "bg-orange-500 text-white" : "bg-slate-100 text-slate-600 hover:bg-orange-50"}`}
                      >
                        <GlifoLogro icono={ic} className="h-4 w-4" />
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => {
                        tocar();
                        setPremios((xs) => xs.filter((_, j) => j !== i));
                      }}
                      className="ml-auto rounded-md px-2 py-1 text-xs font-medium text-error hover:bg-error-suave"
                    >
                      Quitar
                    </button>
                  </div>
                </div>
              </div>
            </li>
          ))}
        </ul>
      </section>

      {/* Barra fija para guardar. */}
      <div className="sticky bottom-2 z-30 rounded-2xl bg-white/95 px-4 py-3 shadow-lg ring-1 ring-slate-200 backdrop-blur">
        <div className="flex flex-wrap items-center justify-end gap-3">
          {mensaje && <p className={`mr-auto text-sm ${mensaje.ok ? "text-acierto" : "text-error"}`}>{mensaje.texto}</p>}
          {!mensaje && cambios && <p className="mr-auto text-sm text-aviso">Tienes cambios sin guardar.</p>}
          <Boton variante="fantasma" onClick={restablecer} disabled={pendiente}>
            Restablecer matriz recomendada
          </Boton>
          <Boton onClick={guardar} disabled={pendiente || !cambios}>
            {pendiente ? "Guardando…" : "Guardar catálogo"}
          </Boton>
        </div>
      </div>
    </div>
  );
}
