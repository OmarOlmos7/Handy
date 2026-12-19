"use client";

// Panel para dar de alta, cambiar o ver un evento del calendario, con sus invitados (alumnos y
// profesores). Lo usan el calendario del alumno y el del profesor.
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { borrarEvento, guardarEvento, marcarCalendarioVisto, quitarmeDeEvento, type RolCalendario } from "@/app/acciones-calendario";
import { hora } from "@/lib/asesorias";
import { HORAS_EVENTO, LARGO_LUGAR_EVENTO, LARGO_NOTA_EVENTO, LARGO_TITULO_EVENTO, TIPOS_EVENTO, type CursoInvitable, type VistaEvento } from "@/lib/eventos-calendario";
import { formato } from "@/lib/i18n/idiomas";
import type { EventoCalendario } from "@/lib/tipos";
import { useTextos } from "./proveedor-textos";
import { campo } from "./ui";

/** Al abrir el calendario se apaga el aviso de invitaciones (y asesorías) nuevas del menú. */
export function MarcarCalendarioVisto({ rol, pendientes }: { rol: RolCalendario; pendientes: boolean }) {
  const router = useRouter();
  useEffect(() => {
    if (!pendientes) return;
    // Deja ver el resaltado un momento; el aviso del menú se apaga enseguida.
    const t = setTimeout(() => {
      marcarCalendarioVisto(rol).then((r) => r.cambios && router.refresh());
    }, 1500);
    return () => clearTimeout(t);
  }, [rol, pendientes, router]);
  return null;
}

export function PanelEvento({
  rol,
  evento,
  fechaInicial,
  cursos,
  cursoInicial,
  cerrarHref,
}: {
  rol: RolCalendario;
  /** Sin evento: alta de uno nuevo. */
  evento?: VistaEvento;
  fechaInicial: string;
  cursos: CursoInvitable[];
  cursoInicial?: string;
  cerrarHref: string;
}) {
  const { t, locale } = useTextos();
  const te = t.asesorias.calendario.eventos;
  const router = useRouter();
  const editable = !evento || evento.esCreador;
  const [titulo, setTitulo] = useState(evento?.titulo ?? "");
  const [tipo, setTipo] = useState<EventoCalendario["tipo"]>(evento?.tipo ?? (rol === "alumno" ? "reunion" : "clase"));
  const [fecha, setFecha] = useState(evento?.fecha ?? fechaInicial);
  const [inicio, setInicio] = useState(evento?.inicio ?? 16 * 60);
  const [fin, setFin] = useState(evento?.fin ?? 17 * 60);
  const [lugar, setLugar] = useState(evento?.lugar ?? "");
  const [nota, setNota] = useState(evento?.nota ?? "");
  const [grupoId, setGrupoId] = useState(evento ? (evento.grupoId ?? "") : (cursoInicial ?? ""));
  const [elegidos, setElegidos] = useState<Set<string>>(new Set(evento?.claves ?? []));
  const [todoElGrupo, setTodoElGrupo] = useState(false);
  const [correos, setCorreos] = useState("");
  const [buscar, setBuscar] = useState("");
  const [estado, setEstado] = useState<"listo" | "guardando">("listo");
  const [error, setError] = useState("");
  const curso = cursos.find((c) => c.id === grupoId);
  const filtrados = useMemo(() => {
    const q = buscar.trim().toLowerCase();
    return (curso?.alumnos ?? []).filter((a) => !q || a.nombre.toLowerCase().includes(q));
  }, [curso, buscar]);
  // Invitados de otros cursos (o profesores de fuera) que ya estaban: se conservan.
  const fuera = (evento?.invitados ?? []).filter((i) => elegidos.has(i.clave) && !curso?.alumnos.some((a) => a.clave === i.clave) && curso?.profesor?.clave !== i.clave);
  const fechaTexto = new Date(`${(evento?.fecha ?? fecha)}T12:00:00Z`).toLocaleDateString(locale, { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });

  function alternar(clave: string) {
    setElegidos((s) => {
      const n = new Set(s);
      if (n.has(clave)) n.delete(clave);
      else n.add(clave);
      return n;
    });
  }

  async function guardar(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setEstado("guardando");
    // Al cambiar de curso, los alumnos de otro curso ya no aplican.
    const validos = [...elegidos].filter((c) => c.startsWith("profesor:") || !grupoId || c.startsWith(`alumno:${grupoId}:`));
    const r = await guardarEvento(rol, {
      id: evento?.id,
      titulo,
      tipo,
      fecha,
      inicio,
      fin,
      lugar,
      nota,
      grupoId,
      invitados: grupoId ? validos : validos.filter((c) => c.startsWith("profesor:") && rol === "profesor"),
      todoElGrupo,
      correosProfesores: correos,
    });
    setEstado("listo");
    if ("error" in r) return setError(r.error);
    router.push(cerrarHref);
    router.refresh();
  }

  async function borrar() {
    if (!evento || !confirm(te.confirmarBorrar)) return;
    const r = await borrarEvento(rol, evento.id);
    if ("error" in r) return setError(r.error);
    router.push(cerrarHref);
    router.refresh();
  }

  async function quitarme() {
    if (!evento) return;
    const r = await quitarmeDeEvento(rol, evento.id);
    if ("error" in r) return setError(r.error);
    router.push(cerrarHref);
    router.refresh();
  }

  const encabezado = (
    <div className="mb-3 flex items-start justify-between gap-3">
      <h2 className="text-base font-semibold text-slate-900">{!evento ? te.tituloNuevo : editable ? te.tituloEditar : te.detalle}</h2>
      <Link href={cerrarHref} className="rounded-md px-2 py-1 text-sm text-slate-500 hover:bg-slate-100" aria-label={te.cerrar} title={te.cerrar}>
        ✕
      </Link>
    </div>
  );

  // Invitado: solo ve el evento y puede quitarlo de su calendario.
  if (evento && !editable)
    return (
      <section className="mb-5 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200 sm:p-5" aria-label={evento.titulo}>
        {encabezado}
        <p className="text-lg font-semibold text-slate-900">
          📨 {evento.titulo} <span className="ml-1 text-sm font-normal text-slate-500">· {te.tipos[evento.tipo]}</span>
        </p>
        <p className="mt-1 text-sm text-slate-700">{formato(te.hora, { fecha: fechaTexto, de: hora(evento.inicio), a: hora(evento.fin) })}</p>
        {evento.curso && <p className="text-sm text-slate-600">{evento.curso}</p>}
        {evento.lugar && <p className="mt-1 text-sm text-slate-600">📍 {evento.lugar}</p>}
        {evento.nota && <p className="mt-2 whitespace-pre-line rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-700">{evento.nota}</p>}
        <p className="mt-2 text-xs text-slate-500">{formato(te.creadoPor, { nombre: evento.creador })}</p>
        <p className="mt-1 text-xs text-slate-500">
          {te.invitados}: {evento.invitados.map((i) => `${i.nombre}${i.rechazado ? ` (${te.noVa})` : ""}`).join(", ")}
        </p>
        {error && <p className="mt-2 text-sm text-error">{error}</p>}
        {!evento.rechazado && (
          <button type="button" onClick={quitarme} className="mt-3 rounded-lg px-3 py-1.5 text-sm font-medium text-slate-700 ring-1 ring-slate-300 hover:bg-slate-50">
            {te.quitarme}
          </button>
        )}
      </section>
    );

  return (
    <form onSubmit={guardar} className="mb-5 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200 sm:p-5">
      {encabezado}
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block text-sm font-medium text-slate-700 sm:col-span-2">
          {te.titulo}
          <input value={titulo} onChange={(e) => setTitulo(e.target.value)} maxLength={LARGO_TITULO_EVENTO} placeholder={te.tituloEjemplo} className={campo} required />
        </label>
        <label className="block text-sm font-medium text-slate-700">
          {te.tipo}
          <select value={tipo} onChange={(e) => setTipo(e.target.value as EventoCalendario["tipo"])} className={campo}>
            {TIPOS_EVENTO.map((x) => (
              <option key={x} value={x}>
                {te.tipos[x]}
              </option>
            ))}
          </select>
        </label>
        <label className="block text-sm font-medium text-slate-700">
          {te.fecha}
          <input type="date" value={fecha} min={fechaInicial < fecha ? fechaInicial : undefined} onChange={(e) => setFecha(e.target.value)} className={campo} required />
        </label>
        <div className="grid grid-cols-2 gap-3">
          <label className="block text-sm font-medium text-slate-700">
            {te.de}
            <select value={inicio} onChange={(e) => setInicio(Number(e.target.value))} className={campo}>
              {HORAS_EVENTO.slice(0, -1).map((m) => (
                <option key={m} value={m}>
                  {hora(m)}
                </option>
              ))}
            </select>
          </label>
          <label className="block text-sm font-medium text-slate-700">
            {te.a}
            <select value={fin} onChange={(e) => setFin(Number(e.target.value))} className={campo}>
              {HORAS_EVENTO.filter((m) => m > inicio).map((m) => (
                <option key={m} value={m}>
                  {hora(m)}
                </option>
              ))}
            </select>
          </label>
        </div>
        <label className="block text-sm font-medium text-slate-700">
          {te.lugar}
          <input value={lugar} onChange={(e) => setLugar(e.target.value)} maxLength={LARGO_LUGAR_EVENTO} className={campo} />
        </label>
        <label className="block text-sm font-medium text-slate-700 sm:col-span-2">
          {te.nota}
          <textarea value={nota} onChange={(e) => setNota(e.target.value)} maxLength={LARGO_NOTA_EVENTO} rows={2} className={campo} />
        </label>
      </div>

      <fieldset className="mt-4 rounded-xl bg-slate-50 p-3 ring-1 ring-slate-200">
        <legend className="px-1 text-sm font-semibold text-slate-800">
          {te.invitados} {elegidos.size > 0 && <span className="ml-1 rounded-full bg-tinta-100 px-2 text-xs font-medium text-tinta-800">{formato(te.seleccionados, { n: elegidos.size })}</span>}
        </legend>
        <p className="mb-2 text-xs text-slate-500">{te.invitadosAyuda}</p>
        <label className="block text-sm font-medium text-slate-700">
          {te.curso}
          <select value={grupoId} onChange={(e) => setGrupoId(e.target.value)} className={campo}>
            <option value="">{te.sinCurso}</option>
            {cursos.map((c) => (
              <option key={c.id} value={c.id}>
                {c.nombre}
              </option>
            ))}
          </select>
        </label>
        {curso && (
          <div className="mt-3 space-y-2">
            {curso.profesor && (
              <label className="flex items-center gap-2 text-sm font-medium text-slate-800">
                <input type="checkbox" checked={elegidos.has(curso.profesor.clave)} onChange={() => alternar(curso.profesor!.clave)} className="h-4 w-4 accent-tinta-600" />
                👩‍🏫 {formato(te.profesorDelCurso, { nombre: curso.profesor.nombre })}
              </label>
            )}
            {rol === "profesor" && (
              <label className="flex items-center gap-2 text-sm font-medium text-slate-800">
                <input type="checkbox" checked={todoElGrupo} onChange={(e) => setTodoElGrupo(e.target.checked)} className="h-4 w-4 accent-tinta-600" />
                👥 {te.todoElGrupo} ({curso.alumnos.length})
              </label>
            )}
            {!todoElGrupo && curso.alumnos.length > 0 && (
              <>
                {curso.alumnos.length > 8 && <input value={buscar} onChange={(e) => setBuscar(e.target.value)} placeholder={te.buscar} className={`${campo} !mt-0`} aria-label={te.buscar} />}
                <ul className="grid max-h-52 gap-1 overflow-y-auto rounded-lg bg-white p-2 ring-1 ring-slate-200 sm:grid-cols-2">
                  {filtrados.map((a) => (
                    <li key={a.clave}>
                      <label className="flex items-center gap-2 rounded px-1.5 py-1 text-sm text-slate-700 hover:bg-slate-50">
                        <input type="checkbox" checked={elegidos.has(a.clave)} onChange={() => alternar(a.clave)} className="h-4 w-4 accent-tinta-600" />
                        <span className="truncate">{a.nombre}</span>
                      </label>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </div>
        )}
        {fuera.length > 0 && (
          <p className="mt-2 text-xs text-slate-600">
            {fuera.map((i) => (
              <button key={i.clave} type="button" onClick={() => alternar(i.clave)} className="mr-1 mb-1 rounded-full bg-white px-2 py-0.5 ring-1 ring-slate-300 hover:ring-red-300" title="✕">
                {i.nombre} ✕
              </button>
            ))}
          </p>
        )}
        {rol === "profesor" && (
          <label className="mt-3 block text-sm font-medium text-slate-700">
            {te.profesores}
            <input value={correos} onChange={(e) => setCorreos(e.target.value)} placeholder="nombre@escuela.mx" className={campo} />
            <span className="mt-1 block text-xs font-normal text-slate-500">{te.profesoresAyuda}</span>
          </label>
        )}
      </fieldset>

      {evento && evento.invitados.some((i) => i.rechazado) && (
        <p className="mt-2 text-xs text-slate-500">
          {evento.invitados
            .filter((i) => i.rechazado)
            .map((i) => `${i.nombre} (${te.noVa})`)
            .join(", ")}
        </p>
      )}
      {error && <p className="mt-3 text-sm text-error">{error}</p>}
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <button type="submit" disabled={estado === "guardando"} className="rounded-lg bg-tinta-600 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-tinta-700 disabled:opacity-60">
          {estado === "guardando" ? te.guardando : te.guardar}
        </button>
        <Link href={cerrarHref} className="text-sm font-medium text-slate-600 hover:underline">
          {te.cerrar}
        </Link>
        {evento && (
          <button type="button" onClick={borrar} className="ml-auto rounded-lg px-3 py-2 text-sm font-medium text-error ring-1 ring-error/30 hover:bg-error-suave">
            {te.borrar}
          </button>
        )}
      </div>
    </form>
  );
}
