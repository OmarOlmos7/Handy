"use client";

// Editor de una consulta en vivo, con la forma de PowerPoint: miniaturas de las preguntas a la
// izquierda, la diapositiva al centro y sus ajustes a la derecha (tipo, pregunta, imagen y
// opciones). Se guarda solo, unos instantes después de cada cambio.
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  ajustarImagenesOpciones,
  cambiarTipo,
  conImagenEnOpciones,
  imagenDeOpcion,
  urlImagen,
  conOpciones,
  deDosOpciones,
  MAX_DIAPOSITIVAS,
  MAX_OPCION,
  MAX_OPCIONES,
  MAX_PREGUNTA,
  MAX_TITULO,
  MIN_OPCIONES,
  nuevaDiapositiva,
  opcionesDe,
  TIPOS_PREGUNTA,
  type Consulta,
  type Diapositiva,
  type TipoPregunta,
} from "@/lib/consultas";
import { formato } from "@/lib/i18n/idiomas";
import { useTextos } from "../proveedor-textos";
import { Boton, campo } from "../ui";
import { COLORES_CONSULTA, Escenario, Miniatura } from "./escenario";
import { IconoTipo } from "./iconos";

const idNuevo = () => (crypto.randomUUID?.() ?? `${Date.now()}-${Math.random()}`).replace(/[^a-z0-9-]/gi, "").slice(0, 12);

export function EditorConsulta({ consulta }: { consulta: Consulta }) {
  const { t } = useTextos();
  const tc = t.consultas;
  const te = tc.editor;
  const router = useRouter();
  const [titulo, setTitulo] = useState(consulta.titulo);
  const [diapositivas, setDiapositivas] = useState<Diapositiva[]>(consulta.diapositivas);
  const [actual, setActual] = useState(0);
  const [estado, setEstado] = useState<"guardado" | "pendiente" | "guardando" | "error">("guardado");
  const [subiendo, setSubiendo] = useState<"pregunta" | number | null>(null);
  const [errorImagen, setErrorImagen] = useState(false);
  const pendiente = useRef<{ titulo: string; diapositivas: Diapositiva[] } | null>(null);
  const temporizador = useRef<number | undefined>(undefined);

  const guardar = useCallback(async () => {
    window.clearTimeout(temporizador.current);
    const datos = pendiente.current;
    if (!datos) return true;
    pendiente.current = null;
    setEstado("guardando");
    try {
      const r = await fetch(`/api/consultas/${consulta.id}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(datos) });
      if (!r.ok) throw new Error(String(r.status));
      setEstado((e) => (pendiente.current ? e : "guardado"));
      return true;
    } catch {
      pendiente.current ??= datos;
      setEstado("error");
      return false;
    }
  }, [consulta.id]);

  const programar = useCallback(
    (nuevoTitulo: string, nuevas: Diapositiva[]) => {
      pendiente.current = { titulo: nuevoTitulo, diapositivas: nuevas };
      setEstado("pendiente");
      window.clearTimeout(temporizador.current);
      temporizador.current = window.setTimeout(guardar, 700);
    },
    [guardar],
  );

  // Al salir de la página con cambios sin guardar, se intenta guardar (y el navegador avisa).
  useEffect(() => {
    const antes = (e: BeforeUnloadEvent) => {
      if (!pendiente.current) return;
      void guardar();
      e.preventDefault();
    };
    window.addEventListener("beforeunload", antes);
    return () => window.removeEventListener("beforeunload", antes);
  }, [guardar]);

  const cambiarLista = (nuevas: Diapositiva[], seleccion = actual) => {
    setDiapositivas(nuevas);
    setActual(Math.min(Math.max(0, seleccion), nuevas.length - 1));
    programar(titulo, nuevas);
  };
  const cambiarActual = (cambio: (d: Diapositiva) => Diapositiva) => cambiarLista(diapositivas.map((d, i) => (i === actual ? cambio(d) : d)));

  const agregar = (tipo: TipoPregunta) => {
    if (diapositivas.length >= MAX_DIAPOSITIVAS) return;
    const nuevas = [...diapositivas.slice(0, actual + 1), nuevaDiapositiva(idNuevo(), tipo), ...diapositivas.slice(actual + 1)];
    cambiarLista(nuevas, actual + 1);
  };
  const mover = (delta: number) => {
    const j = actual + delta;
    if (j < 0 || j >= diapositivas.length) return;
    const nuevas = diapositivas.slice();
    [nuevas[actual], nuevas[j]] = [nuevas[j], nuevas[actual]];
    cambiarLista(nuevas, j);
  };
  const duplicar = () => {
    if (diapositivas.length >= MAX_DIAPOSITIVAS) return;
    const copia = { ...diapositivas[actual], id: idNuevo(), opciones: [...diapositivas[actual].opciones] };
    cambiarLista([...diapositivas.slice(0, actual + 1), copia, ...diapositivas.slice(actual + 1)], actual + 1);
  };
  const eliminar = () => {
    if (diapositivas.length <= 1) return;
    cambiarLista(
      diapositivas.filter((_, i) => i !== actual),
      actual - (actual === diapositivas.length - 1 ? 1 : 0),
    );
  };

  /** Sube una imagen para la pregunta o para la opción `destino` (índice). */
  const subirImagen = async (archivo: File, destino: "pregunta" | number = "pregunta") => {
    setSubiendo(destino);
    setErrorImagen(false);
    try {
      const form = new FormData();
      form.set("imagen", archivo);
      const r = await fetch(`/api/consultas/${consulta.id}/imagen`, { method: "POST", body: form });
      const datos = (await r.json()) as { nombre?: string };
      if (!r.ok || !datos.nombre) throw new Error("imagen");
      const nombre = datos.nombre;
      cambiarActual((d) =>
        destino === "pregunta" ? { ...d, imagen: nombre } : ajustarImagenesOpciones({ ...d, imagenesOpciones: d.opciones.map((_, j) => (j === destino ? nombre : (d.imagenesOpciones?.[j] ?? ""))) }),
      );
    } catch {
      setErrorImagen(true);
    } finally {
      setSubiendo(null);
    }
  };

  const presentar = async () => {
    if (await guardar()) router.push(`/profesor/consultas/${consulta.id}/presentar`);
  };

  const d = diapositivas[actual];
  const src = (x: Diapositiva) => (x.imagen ? urlImagen(consulta.id, x.imagen) : undefined);
  const srcOpciones = (x: Diapositiva) => (x.imagenesOpciones?.some(Boolean) ? x.opciones.map((_, i) => (imagenDeOpcion(x, i) ? urlImagen(consulta.id, imagenDeOpcion(x, i)) : "")) : undefined);
  const textoEstado = { guardado: `✓ ${te.guardado}`, pendiente: te.guardando, guardando: te.guardando, error: te.errorGuardar }[estado];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <Link href="/profesor/consultas" className="text-sm text-slate-500 hover:text-tinta-700">
          ← {te.volver}
        </Link>
        <input
          aria-label={te.tituloConsulta}
          value={titulo}
          maxLength={MAX_TITULO}
          onChange={(e) => {
            setTitulo(e.target.value);
            programar(e.target.value, diapositivas);
          }}
          className="min-w-0 flex-1 rounded-lg border border-transparent bg-transparent px-2 py-1 text-xl font-semibold text-slate-900 outline-none hover:border-slate-200 focus:border-tinta-400 focus:bg-white"
        />
        <span className={`text-xs ${estado === "error" ? "text-error" : "text-slate-500"}`} aria-live="polite">
          {textoEstado}
        </span>
        <span className="rounded-full bg-slate-100 px-2.5 py-1 font-mono text-xs text-slate-600">{formato(tc.codigo, { c: consulta.id.replace(/^(\d{3})(\d{3})$/, "$1 $2") })}</span>
        <Boton variante="verde" onClick={presentar}>
          ▶ {tc.presentar}
        </Boton>
      </div>

      <div className="grid gap-4 lg:grid-cols-[13rem_minmax(0,1fr)_19rem]">
        {/* Miniaturas */}
        <aside className="order-2 lg:order-1">
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">{te.diapositivas}</p>
          <ol className="flex gap-2 overflow-x-auto pb-2 lg:max-h-[calc(100vh-15rem)] lg:flex-col lg:overflow-y-auto lg:overflow-x-visible lg:pr-1">
            {diapositivas.map((x, i) => (
              <li key={x.id} className="w-40 shrink-0 lg:w-auto">
                <Miniatura numero={i + 1} activa={i === actual} diapositiva={x} opciones={opcionesDe(x, tc.fijas)} imagen={src(x)} imagenesOpciones={srcOpciones(x)} onClick={() => setActual(i)} />
              </li>
            ))}
          </ol>
          <MenuAgregar deshabilitado={diapositivas.length >= MAX_DIAPOSITIVAS} alElegir={agregar} />
        </aside>

        {/* Diapositiva */}
        <section className="order-1 lg:order-2">
          <div className="overflow-hidden rounded-xl shadow-md ring-1 ring-slate-200">
            <Escenario diapositiva={d} opciones={opcionesDe(d, tc.fijas)} imagen={src(d)} imagenesOpciones={srcOpciones(d)} />
          </div>
          <div className="mt-3 flex flex-wrap justify-center gap-2">
            <Boton variante="secundario" onClick={() => mover(-1)} disabled={actual === 0} title={te.subir}>
              ↑ {te.subir}
            </Boton>
            <Boton variante="secundario" onClick={() => mover(1)} disabled={actual === diapositivas.length - 1} title={te.bajar}>
              ↓ {te.bajar}
            </Boton>
            <Boton variante="secundario" onClick={duplicar} disabled={diapositivas.length >= MAX_DIAPOSITIVAS}>
              ⧉ {te.duplicar}
            </Boton>
            <Boton variante="secundario" onClick={eliminar} disabled={diapositivas.length <= 1} className="text-error">
              🗑 {te.eliminar}
            </Boton>
          </div>
        </section>

        {/* Ajustes de la pregunta */}
        <aside className="order-3 space-y-4 rounded-xl bg-white p-4 shadow-sm ring-1 ring-slate-200">
          <div>
            <p className="text-sm font-medium text-slate-700">{te.tipo}</p>
            <div className="mt-1 grid grid-cols-2 gap-1.5">
              {TIPOS_PREGUNTA.map((tipo) => (
                <button
                  key={tipo}
                  type="button"
                  onClick={() => cambiarActual((x) => ajustarImagenesOpciones(cambiarTipo(x, tipo)))}
                  aria-pressed={d.tipo === tipo}
                  className={`flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-left text-xs font-medium transition ${d.tipo === tipo ? "bg-tinta-600 text-white" : "bg-slate-50 text-slate-700 ring-1 ring-slate-200 hover:bg-tinta-50"}`}
                >
                  <IconoTipo tipo={tipo} />
                  {tc.tipos[tipo]}
                </button>
              ))}
            </div>
            <p className="mt-1.5 text-xs text-slate-500">{tc.ayudaTipos[d.tipo]}</p>
          </div>

          <label className="block text-sm font-medium text-slate-700">
            {te.pregunta}
            <textarea
              value={d.pregunta}
              maxLength={MAX_PREGUNTA}
              rows={3}
              placeholder={te.preguntaPista}
              onChange={(e) => cambiarActual((x) => ({ ...x, pregunta: e.target.value }))}
              className={campo}
            />
          </label>

          <div>
            <p className="text-sm font-medium text-slate-700">{te.imagen}</p>
            <div className="mt-1 flex flex-wrap items-center gap-2">
              <label className={`inline-flex cursor-pointer items-center rounded-lg bg-white px-3 py-1.5 text-sm ring-1 ring-slate-300 hover:bg-slate-50 ${subiendo !== null ? "pointer-events-none opacity-60" : ""}`}>
                🖼 {subiendo === "pregunta" ? te.subiendo : d.imagen ? te.cambiarImagen : te.subirImagen}
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  className="sr-only"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    e.target.value = "";
                    if (f) void subirImagen(f);
                  }}
                />
              </label>
              {d.imagen && (
                <button type="button" onClick={() => cambiarActual((x) => ({ ...x, imagen: undefined }))} className="text-sm text-error hover:underline">
                  {te.quitarImagen}
                </button>
              )}
            </div>
            {errorImagen && <p className="mt-1 text-xs text-error">{te.errorImagen}</p>}
          </div>

          {conOpciones(d.tipo) && (
            <div>
              <p className="text-sm font-medium text-slate-700">{te.opciones}</p>
              <ol className="mt-1 space-y-1.5">
                {d.opciones.map((o, i) => (
                  <li key={i} className="flex items-center gap-1.5">
                    <span className="h-3 w-3 shrink-0 rounded-full" style={{ background: COLORES_CONSULTA[i % COLORES_CONSULTA.length] }} />
                    <input
                      value={o}
                      maxLength={MAX_OPCION}
                      placeholder={formato(te.opcion, { n: i + 1 })}
                      onChange={(e) => cambiarActual((x) => ({ ...x, opciones: x.opciones.map((y, j) => (j === i ? e.target.value : y)) }))}
                      className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm outline-none focus:border-tinta-500"
                    />
                    {conImagenEnOpciones(d.tipo) && (
                      <ImagenDeOpcionEditor
                        src={imagenDeOpcion(d, i) ? urlImagen(consulta.id, imagenDeOpcion(d, i)) : ""}
                        subiendo={subiendo === i}
                        ocupado={subiendo !== null}
                        alElegir={(f) => void subirImagen(f, i)}
                        alQuitar={() => cambiarActual((x) => ajustarImagenesOpciones({ ...x, imagenesOpciones: x.imagenesOpciones?.map((y, j) => (j === i ? "" : y)) }))}
                      />
                    )}
                    <button
                      type="button"
                      aria-label={te.quitarOpcion}
                      title={te.quitarOpcion}
                      disabled={d.opciones.length <= MIN_OPCIONES}
                      onClick={() => cambiarActual((x) => ajustarImagenesOpciones({ ...x, opciones: x.opciones.filter((_, j) => j !== i), imagenesOpciones: x.imagenesOpciones?.filter((_, j) => j !== i) }))}
                      className="rounded px-1.5 text-slate-400 hover:text-error disabled:opacity-30"
                    >
                      ✕
                    </button>
                  </li>
                ))}
              </ol>
              {conImagenEnOpciones(d.tipo) && <p className="mt-1.5 text-xs text-slate-500">🖼 {te.imagenOpcionAyuda}</p>}
              {d.opciones.length < MAX_OPCIONES && (
                <button type="button" onClick={() => cambiarActual((x) => ({ ...x, opciones: [...x.opciones, ""] }))} className="mt-2 text-sm font-medium text-tinta-700 hover:underline">
                  + {te.agregarOpcion}
                </button>
              )}
            </div>
          )}
          {deDosOpciones(d.tipo) && <p className="text-xs text-slate-500">{te.opcionesFijas}</p>}
        </aside>
      </div>
    </div>
  );
}

/** Botón "Agregar pregunta" con la lista de tipos (como "Nueva diapositiva" de PowerPoint). */
function MenuAgregar({ deshabilitado, alElegir }: { deshabilitado: boolean; alElegir: (tipo: TipoPregunta) => void }) {
  const { t } = useTextos();
  const tc = t.consultas;
  const [abierto, setAbierto] = useState(false);
  return (
    <div className="relative mt-2">
      <Boton variante="secundario" className="w-full" disabled={deshabilitado} onClick={() => setAbierto((a) => !a)} aria-expanded={abierto}>
        + {tc.editor.agregar}
      </Boton>
      {abierto && (
        <ul className="absolute bottom-full left-0 z-20 mb-1 w-56 rounded-lg bg-white p-1 shadow-lg ring-1 ring-slate-200 lg:bottom-auto lg:top-full lg:mt-1">
          {TIPOS_PREGUNTA.map((tipo) => (
            <li key={tipo}>
              <button
                type="button"
                onClick={() => {
                  setAbierto(false);
                  alElegir(tipo);
                }}
                className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm text-slate-700 hover:bg-tinta-50"
              >
                <IconoTipo tipo={tipo} />
                {tc.tipos[tipo]}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** Botón de imagen de una opción: miniatura con ✕ si ya tiene, o botón para subirla. */
function ImagenDeOpcionEditor({ src, subiendo, ocupado, alElegir, alQuitar }: { src: string; subiendo: boolean; ocupado: boolean; alElegir: (f: File) => void; alQuitar: () => void }) {
  const te = useTextos().t.consultas.editor;
  const entrada = (
    <input
      type="file"
      accept="image/jpeg,image/png,image/webp,image/gif"
      className="sr-only"
      onChange={(e) => {
        const f = e.target.files?.[0];
        e.target.value = "";
        if (f) alElegir(f);
      }}
    />
  );
  if (src && !subiendo) {
    return (
      <span className="relative shrink-0">
        <label className="block cursor-pointer" title={te.cambiarImagenOpcion}>
          {/* eslint-disable-next-line @next/next/no-img-element -- imagen subida por el profesor */}
          <img src={src} alt="" className="h-9 w-9 rounded-md object-cover ring-1 ring-slate-300" />
          {entrada}
        </label>
        <button type="button" onClick={alQuitar} aria-label={te.quitarImagenOpcion} title={te.quitarImagenOpcion} className="absolute -right-1.5 -top-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-white text-[10px] text-error shadow ring-1 ring-slate-300">
          ✕
        </button>
      </span>
    );
  }
  return (
    <label
      className={`flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-md text-sm ring-1 ring-slate-300 hover:bg-slate-50 ${ocupado ? "pointer-events-none opacity-50" : ""}`}
      title={subiendo ? te.subiendo : te.imagenOpcion}
      aria-label={te.imagenOpcion}
    >
      {subiendo ? "…" : "🖼"}
      {entrada}
    </label>
  );
}
