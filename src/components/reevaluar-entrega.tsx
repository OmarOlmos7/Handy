"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { formato } from "@/lib/i18n/idiomas";
import { useTextos } from "./proveedor-textos";
import { Boton } from "./ui";

/**
 * Línea bajo el nombre del alumno en la revisión: con qué modelo se evaluó la entrega y un
 * selector para re-evaluarla con un modelo superior. Solo cambia esta entrega: la actividad y la
 * Configuración siguen igual.
 */
export function ReevaluarEntrega({
  actividadId,
  matricula,
  modelo,
  respaldo,
  adaptativo,
  opciones,
}: {
  actividadId: string;
  matricula: string;
  /** "Haiku 5.5 - Alto" (con lo que se evaluó la última vez). */
  modelo: string;
  respaldo: boolean;
  /** Selección adaptativa: entrega de la muestra o que subió al siguiente modelo. */
  adaptativo?: "muestra" | "subida";
  /** Modelos superiores con su costo para esta entrega; vacío si ya se usó el más preciso. */
  opciones: { clave: string; nombre: string; creditos: string }[];
}) {
  const router = useRouter();
  const { t } = useTextos();
  const tm = t.modelosIA;
  const [elegido, setElegido] = useState("");
  const [enCurso, setEnCurso] = useState(false);
  const [error, setError] = useState("");
  const [listo, setListo] = useState("");

  async function reevaluar() {
    const opcion = opciones.find((o) => o.clave === elegido);
    if (!opcion) return;
    setEnCurso(true);
    setError("");
    setListo("");
    try {
      const r = await fetch(`/api/evaluar/${actividadId}/${encodeURIComponent(matricula)}?reevaluar=1&punto=${opcion.clave}`, { method: "POST" });
      if (!r.ok) {
        const j = await r.json().catch(() => ({}));
        setError(j.error ?? "error");
      } else {
        setListo(formato(tm.listo, { m: opcion.nombre }));
        setElegido("");
        router.refresh();
      }
    } catch {
      setError(t.profesor.reevaluar.sinConexion);
    }
    setEnCurso(false);
  }

  return (
    <div className="mb-4 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-xl bg-white px-4 py-3 text-sm shadow-sm ring-1 ring-slate-200">
      <span className="font-medium text-slate-800">{formato(adaptativo === "muestra" ? tm.adaptativo.muestraEntrega : adaptativo === "subida" ? tm.adaptativo.subidaEntrega : respaldo ? tm.conRespaldo : tm.evaluadaCon, { m: modelo })}</span>
      {opciones.length === 0 ? (
        <span className="text-xs text-slate-500">{tm.sinSuperior}</span>
      ) : (
        <span className="flex flex-wrap items-center gap-2">
          <label className="flex flex-wrap items-center gap-2 text-slate-700">
            {tm.superior}
            <select
              value={elegido}
              onChange={(e) => setElegido(e.target.value)}
              disabled={enCurso}
              className="rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-sm focus:border-tinta-500 focus:outline-none focus:ring-2 focus:ring-tinta-200"
            >
              <option value="">{tm.elegir}</option>
              {opciones.map((o) => (
                <option key={o.clave} value={o.clave}>
                  {formato(tm.opcion, { m: o.nombre, c: o.creditos })}
                </option>
              ))}
            </select>
          </label>
          <Boton type="button" onClick={reevaluar} disabled={!elegido || enCurso} className="px-3 py-1.5">
            {enCurso ? tm.evaluando : tm.boton}
          </Boton>
        </span>
      )}
      <span className="basis-full text-xs text-slate-500">{tm.soloEntrega}</span>
      {listo && <span className="basis-full text-xs text-acierto">{listo}</span>}
      {error && <span className="basis-full text-xs text-error">{error}</span>}
    </div>
  );
}
