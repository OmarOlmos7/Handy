"use client";

// Opciones del alta de actividad que también aparecen al editarla ("Editar actividad" muestra las
// mismas que "Nueva actividad"): modalidad individual/equipo, tipos de reactivo de Quiz y Examen,
// instrucciones para la actividad y cómo entrega el alumno en Tarea, Actividad y Ensayo.
import { LARGO_INSTRUCCIONES_ACTIVIDAD, TIPOS_QUIZ, type TipoQuiz } from "@/lib/alta-reactivos";
import { formato } from "@/lib/i18n/idiomas";
import { Basculante } from "./basculante";
import { Interruptor } from "./interruptor";
import { useTextos } from "./proveedor-textos";
import { campo } from "./ui";

export type Modalidad = "individual" | "equipo";

/** Basculante Individual / Equipo. */
export function OpcionModalidad({ valor, onCambio, className = "w-fit max-w-[22rem]" }: { valor: Modalidad; onCambio: (v: Modalidad) => void; className?: string }) {
  const ta = useTextos().t.altaReactivos;
  return (
    <>
      <input type="hidden" name="modalidad" value={valor} />
      <Basculante
        etiqueta={ta.modalidad}
        valor={valor}
        onCambio={onCambio}
        opciones={[
          { valor: "individual", texto: ta.individual, icono: "👤" },
          { valor: "equipo", texto: ta.equipo.opcion, icono: "👥" },
        ]}
        ayuda={valor === "equipo" ? ta.equipo.equipoAyuda : ta.equipo.individualAyuda}
        className={className}
      />
    </>
  );
}

/** Submenú de Quiz y Examen: tipos de reactivo (como en el autoestudio) y quién califica los archivos. */
export function SubmenuTiposQuiz({
  etiqueta,
  tipos,
  onTipos,
  califica,
  onCalifica,
}: {
  etiqueta: string;
  tipos: TipoQuiz[];
  onTipos: (t: TipoQuiz[]) => void;
  califica: "ia" | "profesor";
  onCalifica: (v: "ia" | "profesor") => void;
}) {
  const ta = useTextos().t.altaReactivos;
  const chip = (activo: boolean, texto: string, onClick: () => void, clave: string) => (
    <button
      key={clave}
      type="button"
      aria-pressed={activo}
      onClick={onClick}
      className={`rounded-full px-3 py-1 text-sm ring-1 transition ${activo ? "bg-tinta-600 text-white ring-tinta-600" : "bg-white text-slate-700 ring-slate-300 hover:ring-slate-400"}`}
    >
      {clave === "carga_archivo" && <span aria-hidden>📎 </span>}
      {clave === "grabacion_voz" && <span aria-hidden>🎙️ </span>}
      {texto}
    </button>
  );
  return (
    <fieldset className="rounded-xl bg-slate-50 p-4 ring-1 ring-slate-200">
      <legend className="sr-only">{ta.tiposReactivo}</legend>
      <p className="text-sm font-medium text-slate-700" aria-hidden>
        {ta.tiposReactivo}
      </p>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {chip(tipos.length === 0, ta.mezclar, () => onTipos([]), "mezclar")}
        {TIPOS_QUIZ.map((x) => chip(tipos.includes(x), ta.tipos[x], () => onTipos(tipos.includes(x) ? tipos.filter((y) => y !== x) : TIPOS_QUIZ.filter((y) => y === x || tipos.includes(y))), x))}
      </div>
      <p className="mt-2 text-xs text-slate-500">{formato(ta.tiposAyuda, { tipo: etiqueta.trim() })}</p>
      {tipos.includes("carga_archivo") && (
        <Basculante
          etiqueta={`📎 ${ta.califica}`}
          valor={califica}
          onCambio={onCalifica}
          opciones={[
            { valor: "ia", texto: ta.calificaIA, icono: "✨" },
            { valor: "profesor", texto: ta.calificaProfesor, icono: "👩‍🏫" },
          ]}
          ayuda={califica === "ia" ? ta.calificaIAAyuda : ta.calificaProfesorAyuda}
          className="mt-4 w-fit max-w-[22rem]"
        />
      )}
      {tipos.includes("grabacion_voz") && <p className="mt-3 text-xs text-slate-600">🎙️ {ta.voz.ayudaAlta}</p>}
    </fieldset>
  );
}

/** "Instrucciones para la actividad": se imprimen después del nombre y la matrícula. */
export function CampoInstruccionesActividad({ inicial, soloLectura = false }: { inicial?: string; soloLectura?: boolean }) {
  const ta = useTextos().t.altaReactivos;
  return (
    <label className="block text-sm font-bold text-slate-900">
      {ta.instruccionesTitulo}
      <textarea
        name="instruccionesActividad"
        rows={4}
        maxLength={LARGO_INSTRUCCIONES_ACTIVIDAD}
        defaultValue={inicial}
        readOnly={soloLectura}
        className={`${campo} font-normal ${soloLectura ? "bg-slate-50 text-slate-500" : ""}`}
        placeholder={ta.instruccionesEjemplo}
      />
      <span className="mt-1 block text-xs font-normal text-slate-500">{ta.instruccionesAyuda}</span>
    </label>
  );
}

/** Tarea, Actividad y Ensayo: qué puede usar el alumno al entregar (al menos una opción). */
export function OpcionesEntrega({
  archivo,
  foto,
  onArchivo,
  onFoto,
}: {
  archivo: boolean;
  foto: boolean;
  onArchivo: (v: boolean) => void;
  onFoto: (v: boolean) => void;
}) {
  const ta = useTextos().t.altaReactivos;
  return (
    <div className="rounded-xl bg-slate-50 p-4 ring-1 ring-slate-200">
      <p className="text-sm font-medium text-slate-700">{ta.entregaTitulo}</p>
      <div className="mt-2 flex flex-wrap gap-x-8 gap-y-3">
        <Interruptor
          etiqueta={`📎 ${ta.cargaArchivo}`}
          ayuda={ta.cargaArchivoAyuda}
          activo={archivo}
          onCambio={onArchivo}
          deshabilitado={archivo && !foto}
          textoSi={ta.encendido}
          textoNo={ta.apagado}
        />
        <Interruptor
          etiqueta={`📷 ${ta.tomarFoto}`}
          ayuda={ta.tomarFotoAyuda}
          activo={foto}
          onCambio={onFoto}
          deshabilitado={foto && !archivo}
          textoSi={ta.encendido}
          textoNo={ta.apagado}
        />
      </div>
      <p className="mt-2 text-xs text-slate-500">{ta.entregaAyuda}</p>
    </div>
  );
}
