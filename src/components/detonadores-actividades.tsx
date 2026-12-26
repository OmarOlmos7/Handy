"use client";

// Detonador de actividades (pedido de Omar, 2026-12-15): menú por tipo de actividad para encender o
// apagar los avisos automáticos (al publicar y un día antes de la entrega). Se abre desde la
// personalización del curso (engrane de la tarjeta) y desde la herramienta de Avisos del curso.
import { useEffect, useState, useTransition } from "react";
import { createPortal } from "react-dom";
import { guardarDetonadores, leerDetonadores, type DatosDetonadores } from "@/app/acciones-detonadores";
import { claveTipo } from "@/lib/detonadores";
import type { DetonadoresCurso, ReglaDetonador } from "@/lib/tipos";
import { iconoTipoActividad } from "@/lib/iconos-tipo";
import { Interruptor } from "./interruptor";
import { useTextos } from "./proveedor-textos";
import { Boton } from "./ui";

export function BotonDetonadores({ grupoId, variante = "fila" }: { grupoId: string; variante?: "fila" | "boton" }) {
  const td = useTextos().t.detonadores;
  const [abierto, setAbierto] = useState(false);
  return (
    <>
      {variante === "boton" ? (
        <Boton type="button" variante="secundario" onClick={() => setAbierto(true)} title={td.botonAyuda} className="!px-3 !py-1.5">
          🔔 {td.boton}
        </Boton>
      ) : (
        <button
          type="button"
          onClick={() => setAbierto(true)}
          title={td.botonAyuda}
          className="flex w-full items-center justify-between gap-2 rounded-lg border border-slate-200 px-3 py-2 text-left text-sm font-semibold text-slate-900 hover:border-tinta-300 hover:bg-tinta-50"
        >
          <span>🔔 {td.titulo}</span>
          <span aria-hidden className="text-tinta-700">›</span>
        </button>
      )}
      {abierto && <DialogoDetonadores grupoId={grupoId} onCerrar={() => setAbierto(false)} />}
    </>
  );
}

function DialogoDetonadores({ grupoId, onCerrar }: { grupoId: string; onCerrar: () => void }) {
  const td = useTextos().t.detonadores;
  const [datos, setDatos] = useState<DatosDetonadores | null>(null);
  const [config, setConfig] = useState<DetonadoresCurso | null>(null);
  const [mensaje, setMensaje] = useState<{ ok: boolean; texto: string } | null>(null);
  const [pendiente, iniciar] = useTransition();

  useEffect(() => {
    let vigente = true;
    leerDetonadores(grupoId).then((r) => {
      if (!vigente) return;
      if ("error" in r) setMensaje({ ok: false, texto: r.error });
      else {
        setDatos(r);
        setConfig(r.config);
      }
    });
    return () => {
      vigente = false;
    };
  }, [grupoId]);

  useEffect(() => {
    const tecla = (e: KeyboardEvent) => e.key === "Escape" && onCerrar();
    window.addEventListener("keydown", tecla);
    return () => window.removeEventListener("keydown", tecla);
  }, [onCerrar]);

  const reglaTipo = (tipo: string): ReglaDetonador => (config && (config.porTipo?.[claveTipo(tipo)] ?? config.general)) || { publicacion: true, recordatorio: true };

  function cambiarGeneral(campo: keyof ReglaDetonador, valor: boolean) {
    setConfig((c) => c && { ...c, general: { ...c.general, [campo]: valor } });
    setMensaje(null);
  }

  function cambiarTipo(tipo: string, campo: keyof ReglaDetonador, valor: boolean) {
    setConfig((c) => c && { ...c, porTipo: { ...c.porTipo, [claveTipo(tipo)]: { ...reglaTipo(tipo), [campo]: valor } } });
    setMensaje(null);
  }

  function guardar() {
    if (!config) return;
    iniciar(async () => {
      const r = await guardarDetonadores(grupoId, config);
      setMensaje("error" in r ? { ok: false, texto: r.error } : { ok: true, texto: td.guardado });
    });
  }

  const casilla = (marcada: boolean, cambiar: (v: boolean) => void, etiqueta: string, deshabilitada: boolean) => (
    <input
      type="checkbox"
      checked={marcada}
      disabled={deshabilitada}
      onChange={(e) => cambiar(e.target.checked)}
      aria-label={etiqueta}
      className="h-4 w-4 accent-tinta-600"
    />
  );

  const apagado = !config?.activo;

  return createPortal(
    <div className="fixed inset-0 z-[60] flex items-start justify-center overflow-y-auto bg-slate-900/40 p-4 sm:items-center"
      onClick={onCerrar}
      onPointerDown={(e) => e.stopPropagation()}
      onKeyDown={(e) => {
        // Que la tecla no cierre también el panel de personalización que abrió este menú.
        e.stopPropagation();
        if (e.key === "Escape") onCerrar();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={td.titulo}
        className="flex max-h-[calc(100dvh-2rem)] w-full max-w-xl flex-col rounded-2xl bg-white text-left shadow-xl ring-1 ring-slate-200"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-5 py-3.5">
          <h2 className="text-base font-semibold text-slate-900">🔔 {td.titulo}</h2>
          <button type="button" onClick={onCerrar} className="rounded-md px-2 py-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700" aria-label={td.cerrar}>
            ✕
          </button>
        </div>
        <div className="space-y-4 overflow-y-auto px-5 py-4">
          <p className="text-sm text-slate-600">{td.descripcion}</p>
          {!config || !datos ? (
            <p className="text-sm text-slate-500">{mensaje?.texto ?? td.cargando}</p>
          ) : (
            <>
              <Interruptor
                etiqueta={td.activo}
                activo={config.activo}
                onCambio={(v) => {
                  setConfig({ ...config, activo: v });
                  setMensaje(null);
                }}
                textoSi={td.si}
                textoNo={td.no}
              />
              <div className={`overflow-hidden rounded-xl ring-1 ring-slate-200 ${apagado ? "opacity-50" : ""}`}>
                <table className="w-full text-sm">
                  <thead className="bg-slate-50 text-xs text-slate-500">
                    <tr>
                      <th className="px-3 py-2 text-left font-medium">{td.tipo}</th>
                      <th className="w-24 px-2 py-2 text-center font-medium">{td.publicacion}</th>
                      <th className="w-28 px-2 py-2 text-center font-medium">{td.recordatorio}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    <tr className="bg-tinta-50/60">
                      <td className="px-3 py-2">
                        <span className="font-medium text-slate-900">{td.general}</span>
                        <span className="block text-xs text-slate-500">{td.generalAyuda}</span>
                      </td>
                      <td className="px-2 py-2 text-center">{casilla(config.general.publicacion, (v) => cambiarGeneral("publicacion", v), `${td.general} · ${td.publicacion}`, apagado)}</td>
                      <td className="px-2 py-2 text-center">{casilla(config.general.recordatorio, (v) => cambiarGeneral("recordatorio", v), `${td.general} · ${td.recordatorio}`, apagado)}</td>
                    </tr>
                    {datos.tipos.map((tipo) => {
                      const r = reglaTipo(tipo);
                      return (
                        <tr key={tipo}>
                          <td className="px-3 py-2 text-slate-800">
                            <span aria-hidden className="mr-1.5">{iconoTipoActividad(tipo)}</span>
                            {tipo}
                          </td>
                          <td className="px-2 py-2 text-center">{casilla(r.publicacion, (v) => cambiarTipo(tipo, "publicacion", v), `${tipo} · ${td.publicacion}`, apagado)}</td>
                          <td className="px-2 py-2 text-center">{casilla(r.recordatorio, (v) => cambiarTipo(tipo, "recordatorio", v), `${tipo} · ${td.recordatorio}`, apagado)}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              <p className="text-xs text-slate-500">{td.ayuda}</p>
            </>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 px-5 py-3">
          <Boton type="button" onClick={guardar} disabled={!config || pendiente} className="!px-3 !py-1.5">
            {td.guardar}
          </Boton>
          <Boton type="button" variante="secundario" onClick={onCerrar} className="!px-3 !py-1.5">
            {td.cerrar}
          </Boton>
          {mensaje && config && <span className={`text-sm ${mensaje.ok ? "text-acierto" : "text-error"}`}>{mensaje.texto}</span>}
        </div>
      </div>
    </div>,
    document.body,
  );
}
