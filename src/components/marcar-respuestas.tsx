"use client";

// Paso 2 (Solución) de una actividad en plataforma: el profesor marca a mano la respuesta correcta
// de cada reactivo cerrado (opción múltiple, selección, falso/verdadero, sí/no, relación, orden y
// numérica). Se califican por código con esa clave y la IA no la cambia.
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { claveDeSeleccion, letrasDisponibles, seleccionDeClave, type SeleccionClave } from "@/lib/clave-manual";
import { formato } from "@/lib/i18n/idiomas";
import { letraDeOpcion, sinLetra } from "@/lib/plataforma";
import type { Reactivo } from "@/lib/tipos";
import { useTextos } from "./proveedor-textos";
import { FigurasReactivo } from "./recurso-actividad";
import { TextoMat } from "./texto-mat";
import { Boton } from "./ui";

export type ReactivoClaveVista = Pick<Reactivo, "numero" | "tipo" | "enunciado" | "respuesta" | "opciones" | "columnaA" | "columnaB" | "claveManual"> & {
  /** Dibujos SVG de los reactivos con imágenes. */
  imagenes?: string[];
  /** Recortes del examen que acompañan al reactivo (por ejemplo las fotos por asociar). */
  figuras?: { url: string; etiqueta?: string }[];
};

const svgUrl = (svg: string) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;

const boton = (activa: boolean) =>
  `rounded-lg px-3 py-1.5 text-sm font-medium ring-1 transition ${activa ? "bg-emerald-600 text-white ring-emerald-600" : "bg-white text-slate-700 ring-slate-300 hover:bg-slate-50"}`;

/** Reactivo con las imágenes como lista (la clave solo cuenta cuántas son). */
const comoClave = (r: ReactivoClaveVista) => ({ ...r, imagenes: r.imagenes?.map((svg) => ({ svg, descripcion: "" })) });

function Control({ r, valor, onCambiar }: { r: ReactivoClaveVista; valor: SeleccionClave; onCambiar: (v: SeleccionClave) => void }) {
  const { t } = useTextos();
  const tc = t.importar.claves;
  const sel = valor.seleccion;
  const disponibles = letrasDisponibles(comoClave(r));
  switch (r.tipo) {
    case "verdadero_falso":
    case "si_no": {
      const valores = r.tipo === "verdadero_falso" ? ["V", "F"] : ["Sí", "No"];
      const etiquetas = r.tipo === "verdadero_falso" ? [tc.verdadero, tc.falso] : [tc.si, tc.no];
      return (
        <div className="flex gap-2" role="radiogroup">
          {valores.map((v, i) => (
            <button key={v} type="button" role="radio" aria-checked={sel[0] === v} onClick={() => onCambiar({ seleccion: [v] })} className={boton(sel[0] === v)}>
              {etiquetas[i]}
            </button>
          ))}
        </div>
      );
    }
    case "opcion_multiple":
    case "seleccion_multiple": {
      const multiple = r.tipo === "seleccion_multiple";
      return (
        <div className="space-y-1.5" role={multiple ? "group" : "radiogroup"}>
          {(r.opciones ?? []).map((o, i) => {
            const l = letraDeOpcion(o, i);
            const activa = sel.includes(l);
            return (
              <button
                key={l + i}
                type="button"
                role={multiple ? "checkbox" : "radio"}
                aria-checked={activa}
                onClick={() => onCambiar({ seleccion: multiple ? (activa ? sel.filter((x) => x !== l) : [...sel, l].sort()) : [l] })}
                className={`flex w-full items-start gap-2 rounded-lg px-3 py-1.5 text-left text-sm ring-1 transition ${activa ? "bg-emerald-50 ring-emerald-500" : "bg-white ring-slate-200 hover:bg-slate-50"}`}
              >
                <span
                  aria-hidden
                  className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center border text-[10px] font-bold ${multiple ? "rounded" : "rounded-full"} ${activa ? "border-emerald-600 bg-emerald-600 text-white" : "border-slate-400 bg-white"}`}
                >
                  {activa ? "✓" : ""}
                </span>
                <span>
                  <span className="mr-1 font-semibold text-slate-500">{l})</span>
                  <TextoMat texto={sinLetra(o)} />
                </span>
              </button>
            );
          })}
        </div>
      );
    }
    case "seleccion_imagenes":
      return (
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-6" role="group">
          {(r.imagenes ?? []).map((svg, i) => {
            const l = disponibles[i];
            const activa = sel.includes(l);
            return (
              <button
                key={i}
                type="button"
                role="checkbox"
                aria-checked={activa}
                onClick={() => onCambiar({ seleccion: activa ? sel.filter((x) => x !== l) : [...sel, l].sort() })}
                className={`rounded-lg p-1 ring-2 ${activa ? "bg-emerald-50 ring-emerald-500" : "bg-white ring-slate-200"}`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={svgUrl(svg)} alt={`${l})`} className="aspect-[4/3] w-full object-contain" />
                <span className="block text-center text-xs font-semibold">{l})</span>
              </button>
            );
          })}
        </div>
      );
    case "relacion_columnas":
    case "relacion_imagenes":
      return (
        <div className="space-y-2">
          {r.tipo === "relacion_columnas" ? (
            <ul className="rounded-lg bg-slate-50 p-2 text-xs text-slate-700">
              {(r.columnaB ?? []).map((o, i) => (
                <li key={i}>
                  <span className="mr-1 font-semibold">{disponibles[i]})</span>
                  <TextoMat texto={sinLetra(o)} />
                </li>
              ))}
            </ul>
          ) : (
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
              {(r.imagenes ?? []).map((svg, i) => (
                <figure key={i} className="rounded-lg bg-white p-1 ring-1 ring-slate-200">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={svgUrl(svg)} alt={`${disponibles[i]})`} className="aspect-[4/3] w-full object-contain" />
                  <figcaption className="text-center text-xs font-semibold">{disponibles[i]})</figcaption>
                </figure>
              ))}
            </div>
          )}
          <ul className="space-y-1.5">
            {(r.columnaA ?? []).map((a, i) => (
              <li key={i} className="flex items-center justify-between gap-3 rounded-lg bg-white px-3 py-1.5 text-sm ring-1 ring-slate-200">
                <span>
                  <span className="mr-1 font-semibold text-slate-500">{i + 1}.</span>
                  <TextoMat texto={sinLetra(a)} />
                </span>
                <select
                  aria-label={`${i + 1}. ${sinLetra(a)}`}
                  value={sel[i] ?? ""}
                  onChange={(e) => {
                    const nueva = (r.columnaA ?? []).map((_, j) => sel[j] ?? "");
                    nueva[i] = e.target.value;
                    onCambiar({ seleccion: nueva });
                  }}
                  className={`rounded-lg border px-2 py-1 text-sm font-semibold ${sel[i] ? "border-emerald-500 bg-emerald-50" : "border-slate-300 bg-white"}`}
                >
                  <option value="">{tc.elige}</option>
                  {disponibles.map((l) => (
                    <option key={l} value={l}>
                      {l})
                    </option>
                  ))}
                </select>
              </li>
            ))}
          </ul>
        </div>
      );
    case "orden": {
      const orden = sel.length === disponibles.length ? sel : disponibles;
      const texto = (l: string) => sinLetra((r.opciones ?? [])[disponibles.indexOf(l)] ?? "");
      const mover = (i: number, d: -1 | 1) => {
        const nuevo = [...orden];
        [nuevo[i], nuevo[i + d]] = [nuevo[i + d], nuevo[i]];
        onCambiar({ seleccion: nuevo });
      };
      return (
        <div>
          <p className="mb-1 text-xs text-slate-500">{tc.ordenAyuda}</p>
          <ol className="space-y-1.5">
            {orden.map((l, i) => (
              <li key={l} className="flex items-center gap-2 rounded-lg bg-white px-3 py-1.5 text-sm ring-1 ring-slate-200">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-xs font-bold text-white">{i + 1}</span>
                <span className="flex-1">
                  <span className="mr-1 font-semibold text-slate-500">{l})</span>
                  <TextoMat texto={texto(l)} />
                </span>
                <button type="button" aria-label={tc.subir} disabled={i === 0} onClick={() => mover(i, -1)} className="px-1.5 text-slate-500 hover:text-emerald-700 disabled:opacity-20">
                  ▲
                </button>
                <button type="button" aria-label={tc.bajar} disabled={i === orden.length - 1} onClick={() => mover(i, 1)} className="px-1.5 text-slate-500 hover:text-emerald-700 disabled:opacity-20">
                  ▼
                </button>
              </li>
            ))}
          </ol>
          {sel.length !== disponibles.length && (
            <button type="button" onClick={() => onCambiar({ seleccion: orden })} className="mt-2 text-xs font-medium text-emerald-700 underline">
              {tc.ordenAsi}
            </button>
          )}
        </div>
      );
    }
    case "numerica":
      return (
        <label className="block text-xs font-medium text-slate-600">
          {tc.resultado}
          <input
            inputMode="decimal"
            value={valor.texto ?? ""}
            onChange={(e) => onCambiar({ seleccion: [], texto: e.target.value })}
            placeholder="9.8 m/s²"
            className="mt-1 block w-full max-w-xs rounded-lg border border-slate-300 px-2 py-1.5 text-sm"
          />
        </label>
      );
    default:
      return null;
  }
}

export function MarcarRespuestas({ actividadId, reactivos, bloqueado, conVersiones }: { actividadId: string; reactivos: ReactivoClaveVista[]; bloqueado?: boolean; conVersiones?: boolean }) {
  const { t } = useTextos();
  const tc = t.importar.claves;
  const router = useRouter();
  const iniciales = useMemo(() => new Map(reactivos.map((r) => [r.numero, seleccionDeClave(comoClave(r))])), [reactivos]);
  const [valores, setValores] = useState(iniciales);
  const [estado, setEstado] = useState<"listo" | "guardando" | "guardado" | "error">("listo");
  const [mensaje, setMensaje] = useState("");

  const clave = (r: ReactivoClaveVista) => claveDeSeleccion(comoClave(r), valores.get(r.numero) ?? { seleccion: [] });
  const cambiados = reactivos.filter((r) => {
    const c = clave(r);
    return c !== null && c !== r.respuesta;
  });
  const sinMarcar = reactivos.filter((r) => clave(r) === null).length;

  async function guardar() {
    setEstado("guardando");
    try {
      const res = await fetch(`/api/actividades/${actividadId}/claves`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ claves: cambiados.map((r) => ({ numero: r.numero, ...valores.get(r.numero) })) }),
      });
      const j = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(j.error ?? tc.noSeGuardo);
      setEstado("guardado");
      router.refresh();
    } catch (e) {
      setEstado("error");
      setMensaje(e instanceof Error ? e.message : tc.noSeGuardo);
    }
  }

  return (
    <section className="space-y-3 rounded-2xl bg-emerald-50/50 p-4 ring-1 ring-emerald-200 sm:p-5" aria-labelledby="marcar-respuestas">
      <div>
        <h2 id="marcar-respuestas" className="text-base font-semibold text-slate-900">
          <span aria-hidden>✅ </span>
          {tc.titulo}
        </h2>
        <p className="mt-1 text-xs text-slate-600">{tc.ayuda}</p>
        {conVersiones && <p className="mt-1 text-xs text-slate-500">{tc.version}</p>}
      </div>
      {bloqueado && <p className="rounded-lg bg-aviso-suave px-3 py-2 text-sm text-aviso">{tc.bloqueado}</p>}
      <ol className="space-y-3">
        {reactivos.map((r) => {
          const c = clave(r);
          return (
            <li key={r.numero} className="rounded-xl bg-white p-3 ring-1 ring-slate-200">
              <div className="mb-2 flex flex-wrap items-start justify-between gap-2">
                <p className="text-sm font-medium text-slate-900">
                  {r.numero}. <TextoMat texto={r.enunciado} />
                </p>
                <span className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold ${c === null ? "bg-aviso-suave text-aviso" : c !== r.respuesta ? "bg-tinta-50 text-tinta-700" : "bg-emerald-100 text-emerald-800"}`}>
                  {c === null ? tc.sinMarcar : c !== r.respuesta ? tc.sinGuardar : r.claveManual ? tc.marcada : tc.correcta}
                </span>
              </div>
              {r.figuras?.length ? <div className="mb-2">{<FigurasReactivo figuras={r.figuras} />}</div> : null}
              <fieldset disabled={bloqueado} className="disabled:opacity-60">
                <Control
                  r={r}
                  valor={valores.get(r.numero) ?? { seleccion: [] }}
                  onCambiar={(v) => {
                    setValores((m) => new Map(m).set(r.numero, v));
                    setEstado("listo");
                  }}
                />
              </fieldset>
            </li>
          );
        })}
      </ol>
      <div className="flex flex-wrap items-center gap-3">
        <Boton type="button" onClick={guardar} disabled={bloqueado || !cambiados.length || estado === "guardando"}>
          {estado === "guardando" ? tc.guardando : tc.guardar}
        </Boton>
        {sinMarcar > 0 && <span className="text-xs text-aviso">{sinMarcar === 1 ? tc.falta1 : formato(tc.faltan, { n: sinMarcar })}</span>}
        {estado === "guardado" && <span className="text-xs text-emerald-700">{tc.guardado}</span>}
        {estado === "error" && <span className="text-xs text-error">{mensaje}</span>}
      </div>
    </section>
  );
}
