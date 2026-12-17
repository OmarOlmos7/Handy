"use client";

// Paso 1 de una actividad con reactivos cargados de un examen: el profesor revisa los recursos
// (sube o cambia cada audio, revisa o cambia los recortes de lecturas e imágenes), ve lo que no se pasó a la plataforma
// y abre el examen original.
import { useRouter } from "next/navigation";
import { useState } from "react";
import { formato } from "@/lib/i18n/idiomas";
import { audiosFaltantes } from "@/lib/importar-reactivos";
import { urlArchivo } from "@/lib/plataforma";
import { ACEPTA_ARCHIVOS } from "@/lib/contenido";
import type { RecursoActividad } from "@/lib/tipos";
import { useTextos } from "./proveedor-textos";
import { Boton } from "./ui";

/** Solo audios y videos del valor accept de los anexos. */
const ACEPTA_AUDIO = ACEPTA_ARCHIVOS.split(",")
  .filter((x) => /^(audio|video)\//.test(x) || /^\.(mp3|m4a|wav|ogg|oga|aac|weba|mp4|m4v|webm|mov|ogv)$/.test(x))
  .join(",");

const ICONO: Record<Exclude<RecursoActividad["tipo"], "contenido">, string> = { audio: "🎧", lectura: "📖", imagen: "🖼️" };

/** "1-5, 7" a partir de los números de reactivo. */
function rangos(ns: number[]): string {
  const partes: string[] = [];
  for (let i = 0; i < ns.length; i++) {
    let j = i;
    while (j + 1 < ns.length && ns[j + 1] === ns[j] + 1) j++;
    partes.push(j > i ? `${ns[i]}-${ns[j]}` : String(ns[i]));
    i = j;
  }
  return partes.join(", ");
}

function Recurso({ actividadId, recurso, numeros }: { actividadId: string; recurso: RecursoActividad & { tipo: Exclude<RecursoActividad["tipo"], "contenido"> }; numeros: number[] }) {
  const { t } = useTextos();
  const ti = t.importar;
  const router = useRouter();
  const [texto, setTexto] = useState(recurso.texto ?? "");
  const [estado, setEstado] = useState<"listo" | "guardando" | "guardado" | "error">("listo");
  const [mensaje, setMensaje] = useState("");

  async function subirAudio(archivo: File | undefined) {
    if (!archivo) return;
    const datos = new FormData();
    datos.set("recurso", recurso.id);
    datos.set("audio", archivo);
    setEstado("guardando");
    try {
      const r = await fetch(`/api/actividades/${actividadId}/recursos`, { method: "POST", body: datos });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.error ?? ti.noSeGuardo);
      setEstado("guardado");
      router.refresh();
    } catch (e) {
      setEstado("error");
      setMensaje(e instanceof Error ? e.message : ti.noSeGuardo);
    }
  }

  async function cambiarImagen(archivo: File | undefined) {
    if (!archivo) return;
    const datos = new FormData();
    datos.set("recurso", recurso.id);
    datos.set("imagen", archivo);
    setEstado("guardando");
    try {
      const r = await fetch(`/api/actividades/${actividadId}/recursos`, { method: "POST", body: datos });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.error ?? ti.noSeGuardo);
      setEstado("guardado");
      router.refresh();
    } catch (e) {
      setEstado("error");
      setMensaje(e instanceof Error ? e.message : ti.noSeGuardo);
    }
  }

  async function guardarTexto() {
    setEstado("guardando");
    try {
      const r = await fetch(`/api/actividades/${actividadId}/recursos`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ recurso: recurso.id, texto }),
      });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.error ?? ti.noSeGuardo);
      setEstado("guardado");
      router.refresh();
    } catch (e) {
      setEstado("error");
      setMensaje(e instanceof Error ? e.message : ti.noSeGuardo);
    }
  }

  return (
    <li className="rounded-xl bg-white p-3 ring-1 ring-slate-200">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p className="text-sm font-semibold text-slate-900">
          <span aria-hidden>{ICONO[recurso.tipo]} </span>
          {ti.tipo[recurso.tipo]} · {recurso.titulo}
        </p>
        <span className="text-xs text-slate-500">{numeros.length ? formato(ti.reactivosDe, { lista: rangos(numeros) }) : ti.sinReactivos}</span>
      </div>
      {recurso.tipo === "audio" && (
        <div className="mt-2 space-y-2">
          {recurso.archivo ? (
            recurso.clase === "video" ? (
              <video controls preload="metadata" src={urlArchivo(recurso.archivo)} className="w-full rounded-lg bg-black" />
            ) : (
              <audio controls preload="metadata" src={urlArchivo(recurso.archivo)} className="w-full" />
            )
          ) : (
            <p className="rounded-lg bg-aviso-suave px-3 py-2 text-sm text-aviso">{ti.faltaAudio}</p>
          )}
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-white px-3 py-1.5 text-sm font-medium text-tinta-700 ring-1 ring-tinta-200 hover:bg-tinta-50">
            <span aria-hidden>⬆️</span>
            {recurso.archivo ? ti.cambiarAudio : ti.subirAudio}
            <input type="file" accept={ACEPTA_AUDIO} className="sr-only" disabled={estado === "guardando"} onChange={(e) => subirAudio(e.target.files?.[0])} />
          </label>
          {recurso.nombre && <span className="ml-2 text-xs text-slate-500">{recurso.nombre}</span>}
        </div>
      )}
      {recurso.tipo === "lectura" && !recurso.imagen && (
        <div className="mt-2 space-y-2">
          <label className="block text-xs font-medium text-slate-600">
            {ti.textoLectura}
            <textarea value={texto} onChange={(e) => setTexto(e.target.value)} rows={6} className="mt-1 w-full rounded-lg border border-slate-300 p-2 text-sm font-normal text-slate-800" />
          </label>
          <Boton type="button" onClick={guardarTexto} disabled={estado === "guardando" || texto === (recurso.texto ?? "")}>
            {estado === "guardando" ? ti.guardando : ti.guardarTexto}
          </Boton>
        </div>
      )}
      {recurso.imagen && (
        // Recorte original del examen (sin transcribir): se revisa aquí y se cambia si no quedó bien.
        <div className="mt-2 space-y-2">
          <div className="flex flex-wrap gap-2">
            {[recurso.imagen, ...(recurso.imagenesExtra ?? [])].map((ruta) => (
              <a key={ruta} href={urlArchivo(ruta)} target="_blank" rel="noopener" title={ti.ampliar}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={urlArchivo(ruta)} alt={recurso.titulo} className="max-h-48 w-auto rounded-lg bg-white ring-1 ring-slate-200" />
              </a>
            ))}
          </div>
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-white px-3 py-1.5 text-sm font-medium text-tinta-700 ring-1 ring-tinta-200 hover:bg-tinta-50">
            <span aria-hidden>🖼️</span>
            {ti.cambiarImagen}
            <input type="file" accept="image/*" className="sr-only" disabled={estado === "guardando"} onChange={(e) => cambiarImagen(e.target.files?.[0])} />
          </label>
          <span className="ml-2 text-xs text-slate-500">{ti.recorteAyuda}</span>
        </div>
      )}
      {estado === "guardado" && <p className="mt-1 text-xs text-emerald-700">{ti.guardado}</p>}
      {estado === "error" && <p className="mt-1 text-xs text-error">{mensaje}</p>}
    </li>
  );
}

export function PanelRecursos({
  actividadId,
  recursos,
  reactivos,
  originales,
  omitidas,
}: {
  actividadId: string;
  recursos: RecursoActividad[];
  reactivos: { numero: number; recurso?: string }[];
  originales: string[];
  omitidas: string[];
}) {
  const { t } = useTextos();
  const ti = t.importar;
  const faltan = audiosFaltantes(recursos).length;
  return (
    <section className="no-imprimir space-y-3 rounded-2xl bg-slate-50 p-4 ring-1 ring-slate-200 sm:p-5">
      <div>
        <h2 className="text-base font-semibold text-slate-900">{ti.panelTitulo}</h2>
        <p className="mt-1 text-xs text-slate-600">{ti.panelAyuda}</p>
      </div>
      {faltan > 0 && <p className="rounded-lg bg-aviso-suave px-3 py-2 text-sm font-medium text-aviso">{faltan === 1 ? ti.falta1Audio : formato(ti.faltanAudios, { n: faltan })}</p>}
      {recursos.length > 0 && (
        <ul className="space-y-2">
          {recursos.flatMap((r) => (r.tipo === "contenido" ? [] : [{ ...r, tipo: r.tipo }])).map((r) => (
            <Recurso key={`${r.id}-${r.archivo ?? ""}`} actividadId={actividadId} recurso={r} numeros={reactivos.filter((x) => x.recurso === r.id).map((x) => x.numero)} />
          ))}
        </ul>
      )}
      {omitidas.length > 0 && (
        <div className="rounded-xl bg-white p-3 ring-1 ring-slate-200">
          <p className="text-sm font-semibold text-slate-900">{ti.omitidas}</p>
          <ul className="mt-1 list-disc pl-5 text-sm text-slate-700">
            {omitidas.map((o, i) => (
              <li key={i}>{o}</li>
            ))}
          </ul>
        </div>
      )}
      {originales.length > 0 && (
        <p className="flex flex-wrap items-center gap-2 text-sm text-slate-700">
          <span className="font-medium">{ti.original}:</span>
          {originales.map((ruta, i) => (
            <a key={ruta} href={urlArchivo(ruta)} target="_blank" rel="noreferrer" className="rounded-md bg-white px-2 py-0.5 text-tinta-700 ring-1 ring-slate-200 hover:bg-tinta-50">
              📄 {formato(ti.archivoOriginal, { n: i + 1 })}
            </a>
          ))}
        </p>
      )}
    </section>
  );
}
