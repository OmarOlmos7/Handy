"use client";

// Parte del alta de una actividad de contenido: material anexo con vista previa, preguntas de
// comprensión opcionales e instrucciones (escritas por el profesor o redactadas con IA a partir del
// material). Sin preguntas es solo material para consultar; con preguntas, un cuestionario de opción
// múltiple que se califica al instante (pedido de Omar, 2026-12-12).
import { useState } from "react";
import {
  ACEPTA_ARCHIVOS,
  MAX_ANEXOS,
  MAX_BYTES_ARCHIVO,
  MAX_BYTES_TOTAL,
  MAX_PREGUNTAS_COMPRENSION,
  PREGUNTAS_COMPRENSION_INICIAL,
  claseDeArchivo,
  laIALee,
  revisarArchivos,
} from "@/lib/contenido";
import { formato } from "@/lib/i18n/idiomas";
import type { EntregaContenido } from "@/lib/tipos";
import { useTextos } from "./proveedor-textos";
import { Basculante } from "./basculante";
import { CantidadBasculante } from "./cantidad-basculante";
import { Boton, campo } from "./ui";
import { VisorArchivos, type ArchivoVisor } from "./visor-archivos";

const MB = (b: number) => Math.round(b / 1024 / 1024);

/** Mensaje del primer problema de la lista de archivos (cantidad, tipo o tamaño), o "" si no hay. */
export function useErrorArchivos() {
  const tc = useTextos().t.contenido;
  return (archivos: File[], max: number) => {
    const p = revisarArchivos(archivos, max);
    if (!p) return "";
    if (p.error === "cantidad") return formato(tc.errores.cantidad, { n: max });
    if (p.error === "tipo") return formato(tc.errores.tipo, { nombre: p.nombre ?? "" });
    if (p.error === "tamano") return formato(tc.errores.tamano, { nombre: p.nombre ?? "", mb: MB(MAX_BYTES_ARCHIVO) });
    return formato(tc.errores.total, { mb: MB(MAX_BYTES_TOTAL) });
  };
}

export function AltaContenido({
  anexos,
  onAnexos,
  entrega = "digital",
  instrucciones,
  onInstrucciones,
  datosIA,
  comprension = 0,
  onComprension,
  puntosTarea = 100,
}: {
  anexos: File[];
  onAnexos: (f: File[]) => void;
  /** Contenido simplificado: el alumno no entrega evidencia (solo consulta o contesta preguntas). */
  entrega?: EntregaContenido;
  instrucciones: string;
  onInstrucciones: (v: string) => void;
  /** Título, curso e idioma para que la IA redacte las instrucciones. */
  datosIA: () => { titulo: string; grupo: string; idioma: string };
  /** Preguntas de comprensión de opción múltiple (0 = sin preguntas). */
  comprension?: number;
  onComprension?: (n: number) => void;
  /** Puntos de la tarea (100 o 10) para explicar cuánto vale cada pregunta. */
  puntosTarea?: number;
}) {
  const { t } = useTextos();
  const tc = t.contenido;
  const errorDe = useErrorArchivos();
  const [peticion, setPeticion] = useState("");
  const [estadoIA, setEstadoIA] = useState<"listo" | "redactando" | "error">("listo");
  const [mensaje, setMensaje] = useState("");
  const errorAnexos = errorDe(anexos, MAX_ANEXOS);

  const paraVisor: ArchivoVisor[] = anexos.map((f) => ({ archivo: f, nombre: f.name, clase: claseDeArchivo(f.name, f.type) ?? "pdf", bytes: f.size }));

  async function redactar() {
    if (instrucciones.trim() && !window.confirm(tc.confirmarReemplazo)) return;
    const { titulo, grupo, idioma } = datosIA();
    const datos = new FormData();
    datos.set("peticion", peticion);
    datos.set("titulo", titulo);
    datos.set("grupo", grupo);
    datos.set("idioma", idioma);
    datos.set("entregaContenido", entrega);
    // Del audio y el video solo va el nombre: la IA no los puede ver ni escuchar.
    const legibles = anexos.filter((f) => laIALee(claseDeArchivo(f.name, f.type) ?? "audio"));
    legibles.forEach((f) => datos.append("anexos", f));
    datos.set("otros", JSON.stringify(anexos.filter((f) => !legibles.includes(f)).map((f) => f.name)));
    setEstadoIA("redactando");
    setMensaje("");
    try {
      const r = await fetch("/api/actividades/instrucciones", { method: "POST", body: datos });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error ?? tc.noSeRedacto);
      onInstrucciones((j.instrucciones as string[]).join("\n"));
      setEstadoIA("listo");
    } catch (e) {
      setEstadoIA("error");
      setMensaje(e instanceof Error ? e.message : tc.noSeRedacto);
    }
  }

  return (
    <div className="space-y-5">
      <div>
        <p className="text-sm font-medium text-slate-700">{tc.anexos}</p>
        <label className="mt-1 flex cursor-pointer flex-col items-center gap-1 rounded-xl border-2 border-dashed border-slate-300 p-5 text-center text-sm text-slate-500 hover:border-tinta-500 hover:bg-tinta-50">
          <span className="text-2xl" aria-hidden>
            📕 📘 📗 📙 🎧 🎬
          </span>
          <span className="font-medium text-tinta-700">{anexos.length ? tc.agregarMas : tc.elegir}</span>
          <span className="text-xs">{formato(tc.anexosAyuda, { n: MAX_ANEXOS, mb: MB(MAX_BYTES_ARCHIVO) })}</span>
          <input
            type="file"
            accept={ACEPTA_ARCHIVOS}
            multiple
            className="sr-only"
            onChange={(e) => {
              onAnexos([...anexos, ...Array.from(e.target.files ?? [])]);
              e.target.value = "";
            }}
          />
        </label>
        {errorAnexos && <p className="mt-2 rounded-lg bg-error-suave px-3 py-2 text-sm text-error">{errorAnexos}</p>}
        {anexos.length > 0 && (
          <div className="mt-3">
            <p className="mb-1 text-xs font-medium text-slate-500">{tc.vistaPrevia}</p>
            <VisorArchivos archivos={paraVisor} onQuitar={(i) => onAnexos(anexos.filter((_, j) => j !== i))} />
          </div>
        )}
      </div>

      {onComprension && (
        <PreguntasComprension
          valor={comprension}
          onCambio={onComprension}
          puntosTarea={puntosTarea}
          sinMaterialLegible={anexos.length > 0 && !anexos.some((f) => laIALee(claseDeArchivo(f.name, f.type) ?? "audio"))}
        />
      )}

      <div className="rounded-xl bg-gradient-to-br from-tinta-50 to-white p-4 ring-1 ring-tinta-100">
        <label className="block text-sm font-medium text-slate-700">
          {tc.promptTitulo}
          <textarea
            rows={3}
            value={peticion}
            onChange={(e) => setPeticion(e.target.value)}
            className={campo}
            placeholder={tc.ejemploPrompt}
          />
          <span className="mt-1 block text-xs font-normal text-slate-500">{tc.promptAyuda}</span>
        </label>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <Boton type="button" variante="secundario" onClick={redactar} disabled={estadoIA === "redactando" || peticion.trim().length < 10 || Boolean(errorAnexos)}>
            {estadoIA === "redactando" ? tc.redactando : tc.redactar}
          </Boton>
          {estadoIA === "error" && <span className="text-sm text-error">{mensaje}</span>}
        </div>
      </div>

      <label className="block text-sm font-medium text-slate-700">
        {tc.instrucciones}
        <textarea
          name="instruccionesAlumno"
          rows={6}
          value={instrucciones}
          onChange={(e) => onInstrucciones(e.target.value)}
          className={campo}
          placeholder={tc.ejemploInstrucciones}
        />
        <span className="mt-1 block text-xs font-normal text-slate-500">{tc.instruccionesAyuda}</span>
      </label>
    </div>
  );
}

/** Selector de preguntas de comprensión (Sí/No) y su número. */
function PreguntasComprension({
  valor,
  onCambio,
  puntosTarea,
  sinMaterialLegible,
}: {
  valor: number;
  onCambio: (n: number) => void;
  puntosTarea: number;
  sinMaterialLegible: boolean;
}) {
  const tq = useTextos().t.contenido.comprension;
  const activa = valor > 0;
  // La calificación se reparte entre las preguntas (el código fija los puntos de cada una).
  const puntos = activa ? Math.max(1, Math.round(puntosTarea / valor)) : 0;
  return (
    <div className="rounded-xl bg-emerald-50/60 p-4 ring-1 ring-emerald-100">
      <div className="flex flex-wrap items-start gap-x-6 gap-y-3">
        <Basculante
          etiqueta={tq.titulo}
          valor={activa}
          onCambio={(v) => onCambio(v ? PREGUNTAS_COMPRENSION_INICIAL : 0)}
          opciones={[
            { valor: true, texto: tq.si },
            { valor: false, texto: tq.no },
          ]}
          className="max-w-[12rem]"
        />
        {activa && (
          <CantidadBasculante
            etiqueta={tq.cuantas}
            opciones={[3, 4, 5, 6]}
            valor={valor}
            onCambio={onCambio}
            maximo={MAX_PREGUNTAS_COMPRENSION}
            textoOtro={tq.otro}
            preguntaOtro={tq.pregunta}
            textoMaximo={formato(tq.maximo, { n: MAX_PREGUNTAS_COMPRENSION })}
          />
        )}
      </div>
      <p className="mt-2 text-xs text-slate-600">{activa ? tq.activa : tq.apagada}</p>
      {activa && (
        <ul className="mt-1 list-disc space-y-0.5 pl-5 text-xs text-slate-500">
          <li>{formato(tq.valor, { p: puntos, t: puntosTarea })}</li>
        </ul>
      )}
      {activa && sinMaterialLegible && <p className="mt-2 rounded-lg bg-aviso-suave px-3 py-2 text-xs text-aviso">{tq.soloLegible}</p>}
    </div>
  );
}
