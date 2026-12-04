"use client";

// El profesor adapta el Modelo CREAR a la disciplina de su curso: para cada etapa escribe los
// elementos característicos, los procesos, los modelos de trabajo y las evidencias del logro
// esperado. Parte de una plantilla según la materia.
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { guardarModeloCrear } from "@/app/acciones-perfil";
import { formato } from "@/lib/i18n/idiomas";
import { CAMPOS_ETAPA, COLOR_ETAPA, DISCIPLINAS, ETAPAS_CREAR, LARGO_CAMPO, LARGO_NOMBRE_PLANTILLA, PREFIJO_PROPIA, SOLO_DE_ETAPA, plantilla } from "@/lib/perfil/crear";
import type { DefinicionEtapaCrear, EtapaCrear } from "@/lib/tipos";
import { TextoAjustable } from "./texto-ajustable";
import { Boton, campo } from "./ui";
import { useTextos } from "./proveedor-textos";

type Etapas = Record<EtapaCrear, DefinicionEtapaCrear>;

/** Valor del selector para guardar lo escrito como plantilla nueva con nombre. */
const NUEVA = "__nueva";

export function EditorModeloCrear({
  grupoId,
  disciplina: inicial,
  etapas: inicialEtapas,
  propias,
}: {
  grupoId: string;
  disciplina: string;
  etapas: Etapas;
  /** Plantillas que el profesor ya guardó con nombre. */
  propias: { id: string; nombre: string; etapas: Etapas }[];
}) {
  const { t } = useTextos();
  const tc = t.perfil.crear;
  const router = useRouter();
  const [disciplina, setDisciplina] = useState(inicial);
  // Plantilla de la que parte el modelo; "Nuevo" no la cambia hasta guardar.
  const [base, setBase] = useState(inicial);
  const [nombreNueva, setNombreNueva] = useState("");
  const esNueva = disciplina === NUEVA;
  const [etapas, setEtapas] = useState<Etapas>(inicialEtapas);
  const [mensaje, setMensaje] = useState<{ texto: string; error?: boolean } | null>(null);
  const [pendiente, iniciar] = useTransition();

  const cambiar = (e: EtapaCrear, c: keyof DefinicionEtapaCrear, v: string) => {
    setMensaje(null);
    setEtapas((x) => ({ ...x, [e]: { ...x[e], [c]: v } }));
  };

  function guardar() {
    setMensaje(null);
    const nombre = nombreNueva.trim();
    if (esNueva && !nombre) return setMensaje({ texto: tc.faltaNombre, error: true });
    iniciar(async () => {
      const r = await guardarModeloCrear(grupoId, esNueva ? base : disciplina, etapas, esNueva ? nombre : undefined);
      if ("error" in r) return setMensaje({ texto: r.error === "nombre" ? tc.faltaNombre : tc.error, error: true });
      if (esNueva) {
        setDisciplina(r.disciplina);
        setBase(r.disciplina);
        setNombreNueva("");
        setMensaje({ texto: formato(tc.plantillaCreada, { n: nombre, v: r.version }) });
      } else {
        setBase(disciplina);
        setMensaje({ texto: r.cambio ? formato(tc.guardado, { v: r.version }) : tc.sinCambios });
      }
      router.refresh();
    });
  }

  function cargar() {
    if (!window.confirm(tc.usarConfirma)) return;
    const propia = propias.find((p) => `${PREFIJO_PROPIA}${p.id}` === disciplina);
    setEtapas(propia ? (Object.fromEntries(ETAPAS_CREAR.map((e) => [e, { ...propia.etapas[e] }])) as Etapas) : plantilla(disciplina));
    setMensaje(null);
  }

  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-slate-200 bg-white p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <label className="flex-1 text-sm font-medium text-slate-700">
            {tc.disciplina}
            <select
              className={campo}
              value={disciplina}
              onChange={(e) => {
                setMensaje(null);
                setDisciplina(e.target.value);
              }}
            >
              <optgroup label={tc.plantillasApp}>
                {DISCIPLINAS.map((d) => (
                  <option key={d} value={d}>
                    {tc.disciplinas[d as keyof typeof tc.disciplinas] ?? d}
                  </option>
                ))}
              </optgroup>
              {propias.length > 0 && (
                <optgroup label={tc.misPlantillas}>
                  {propias.map((p) => (
                    <option key={p.id} value={`${PREFIJO_PROPIA}${p.id}`}>
                      {p.nombre}
                    </option>
                  ))}
                </optgroup>
              )}
              <option value={NUEVA}>{tc.nueva}</option>
            </select>
          </label>
          {!esNueva && (
            <Boton type="button" variante="secundario" onClick={cargar}>
              {tc.usarPlantilla}
            </Boton>
          )}
        </div>
        {esNueva && (
          <label className="mt-3 block text-sm font-medium text-slate-700">
            {tc.nombreNueva}
            <input
              className={`${campo} font-normal`}
              value={nombreNueva}
              maxLength={LARGO_NOMBRE_PLANTILLA}
              placeholder={tc.nombreNuevaEjemplo}
              onChange={(e) => {
                setMensaje(null);
                setNombreNueva(e.target.value);
              }}
              autoFocus
            />
            <span className="mt-1 block text-xs font-normal text-slate-500">{tc.nombreNuevaAyuda}</span>
          </label>
        )}
      </div>

      {/* Infografía del ciclo CREAR (imagen de Omar, versión pastel), centrada entre la plantilla y las etapas. */}
      <figure className="flex justify-center rounded-2xl border border-slate-200 bg-white p-3 sm:p-5">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/crear/infografia-crear-pastel.webp"
          alt={tc.infografia}
          width={907}
          height={947}
          loading="lazy"
          className="h-auto w-full max-w-md"
        />
      </figure>

      {ETAPAS_CREAR.map((e) => (
        <fieldset
          key={e}
          className="rounded-2xl border border-slate-200 bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_4px_12px_rgba(15,23,42,0.05)] sm:p-5"
          style={{ borderLeft: `6px solid ${COLOR_ETAPA[e].fuerte}` }}
        >
          <legend className="sr-only">{tc.etapas[e].nombre}</legend>
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-base font-semibold text-slate-900">
              <span
                className="mr-2 inline-flex size-7 items-center justify-center rounded-full text-sm font-bold"
                style={{ background: COLOR_ETAPA[e].fondo, color: COLOR_ETAPA[e].fuerte, boxShadow: `inset 0 0 0 2px ${COLOR_ETAPA[e].fuerte}` }}
              >
                {e === "transferencia" ? "+" : tc.etapas[e].nombre.charAt(0)}
              </span>
              {tc.etapas[e].nombre}
            </h2>
            <span className="text-xs font-medium text-slate-500">{formato(tc.nivel, { nivel: tc.solo[SOLO_DE_ETAPA[e]] })}</span>
          </div>
          <p className="mt-1 text-sm text-slate-600">{tc.etapas[e].descripcion}</p>
          <div className="mt-3 grid gap-3 md:grid-cols-2">
            {CAMPOS_ETAPA.map((c) => (
              <label key={c} className="text-sm font-medium text-slate-700">
                {tc.campos[c]}
                <TextoAjustable className={`${campo} font-normal`} minFilas={2} maxLength={LARGO_CAMPO} value={etapas[e][c]} onChange={(ev) => cambiar(e, c, ev.target.value)} />
              </label>
            ))}
          </div>
        </fieldset>
      ))}

      <div className="sticky bottom-3 flex flex-wrap items-center gap-3 rounded-2xl bg-white/95 p-3 shadow-md ring-1 ring-slate-200">
        <Boton type="button" onClick={guardar} disabled={pendiente}>
          {pendiente ? tc.guardando : tc.guardar}
        </Boton>
        {mensaje && <p className={`text-sm ${mensaje.error ? "text-error" : "text-slate-700"}`}>{mensaje.texto}</p>}
      </div>
    </div>
  );
}
