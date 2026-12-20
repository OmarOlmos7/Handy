"use client";

// Editor de "Creación manual": las secciones de la estructura con sus bloques de contenido (texto,
// fórmulas, tablas, imágenes, videos, archivos y ligas) y los reactivos que arma el profesor. Al
// guardar, el servidor numera los reactivos y prepara lo que ven la hoja y el alumno.
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import type { BloqueManual, FormatoActividad, ReactivoManual, SeccionManual, TipoBloqueManual, TipoReactivo } from "@/lib/tipos";
import { COLORES_RECUADRO, MAX_COLUMNAS, MAX_ETIQUETA, MAX_FILAS, MAX_OPCIONES, TIPOS_MANUAL, espaciosDeTexto, urlSegura, videoIncrustado } from "@/lib/manual";
import { srcImagen } from "@/lib/imagen-reactivo";
import { ACEPTA_ARCHIVOS, ACEPTA_FOTOS } from "@/lib/contenido";
import { formato as fmt } from "@/lib/i18n/idiomas";
import { useTextos } from "./proveedor-textos";
import { TextoMat } from "./texto-mat";
import { EditorEcuacion, InsertarFormula, insertarEn } from "./editor-ecuacion";
import { BloqueVista, ESTILO_RECUADRO } from "./bloques-manual";
import { ArchivoManual } from "./archivo-manual";
import { Boton, campo } from "./ui";
import { Basculante } from "./basculante";

const ICONO_BLOQUE: Record<TipoBloqueManual, string> = {
  titulo: "🔠",
  texto: "📝",
  ecuacion: "∑",
  tabla: "▦",
  imagen: "🖼️",
  video: "🎬",
  archivo: "📎",
  liga: "🔗",
  recuadro: "🟦",
  reactivo: "❓",
};

/** Bloques de contenido (botones de "Agregar"); los reactivos se agregan con el selector de tipo. */
const BLOQUES_CONTENIDO = (Object.keys(ICONO_BLOQUE) as TipoBloqueManual[]).filter((x) => x !== "reactivo");

const ICONO_TIPO: Partial<Record<TipoReactivo, string>> = {
  verdadero_falso: "✓✗",
  opcion_multiple: "◉",
  seleccion_multiple: "☑",
  completar: "▁",
  abierto: "✍️",
  relacion_columnas: "⇄",
  orden: "↕",
  numerica: "#",
  desarrollo: "📷",
  relacion_imagenes: "🖼️",
  si_no: "?",
  carga_archivo: "📎",
};

const CON_OPCIONES: TipoReactivo[] = ["opcion_multiple", "seleccion_multiple", "orden"];
const CON_PARES: TipoReactivo[] = ["relacion_columnas", "relacion_imagenes"];

const ACEPTA_VIDEO = ACEPTA_ARCHIVOS.split(",")
  .filter((x) => /^video\//.test(x) || /^\.(mp4|m4v|webm|mov|ogv)$/.test(x))
  .join(",");
const ACEPTA_DOCUMENTO = ACEPTA_ARCHIVOS.split(",")
  .filter((x) => !/^image\//.test(x) && !/^video\//.test(x) && !/^\.(jpe?g|png|webp|gif|heic|heif|mp4|m4v|webm|mov|ogv)$/.test(x))
  .join(",");

let contador = 0;
const nuevoId = (p: string) => `${p}${Date.now().toString(36)}${(contador++).toString(36)}`;

function reactivoNuevo(tipo: TipoReactivo): ReactivoManual {
  const base: ReactivoManual = { tipo, enunciado: "", puntos: 10 };
  if (tipo === "opcion_multiple" || tipo === "seleccion_multiple") return { ...base, opciones: ["", "", "", ""], correctas: [] };
  if (tipo === "orden") return { ...base, opciones: ["", "", ""] };
  if (tipo === "relacion_columnas" || tipo === "relacion_imagenes") return { ...base, pares: [{ a: "", b: "" }, { a: "", b: "" }, { a: "", b: "" }] };
  if (tipo === "desarrollo") return { ...base, lineas: 12 };
  if (tipo === "abierto") return { ...base, lineas: 5 };
  return base;
}

/** Cambia el tipo de un reactivo conservando lo que sirve (enunciado, puntos, opciones o parejas). */
function cambiarTipo(r: ReactivoManual, tipo: TipoReactivo): ReactivoManual {
  const nuevo: ReactivoManual = { ...reactivoNuevo(tipo), enunciado: r.enunciado, puntos: r.puntos };
  if (CON_OPCIONES.includes(tipo) && CON_OPCIONES.includes(r.tipo) && r.opciones?.length) {
    nuevo.opciones = r.opciones;
    if (tipo === "seleccion_multiple") nuevo.correctas = r.correctas ?? [];
    if (tipo === "opcion_multiple") nuevo.correctas = (r.correctas ?? []).slice(0, 1);
  }
  if (CON_PARES.includes(tipo) && CON_PARES.includes(r.tipo) && r.pares?.length) nuevo.pares = r.pares.map((p) => ({ a: p.a, b: tipo === r.tipo ? p.b : "", ...(tipo === r.tipo && p.archivo ? { archivo: p.archivo, nombre: p.nombre } : {}) }));
  return nuevo;
}

function bloqueNuevo(tipo: TipoBloqueManual, formato: FormatoActividad): BloqueManual {
  const id = nuevoId("b");
  if (tipo === "tabla")
    return {
      id,
      tipo,
      tabla: [
        ["", ""],
        ["", ""],
      ],
    };
  if (tipo === "reactivo") return { id, tipo, reactivo: reactivoNuevo(TIPOS_MANUAL[formato][0]) };
  if (tipo === "recuadro") return { id, tipo, etiqueta: "", color: "azul", texto: "" };
  return { id, tipo, texto: "" };
}

/** Mueve el elemento i a i + d (sin salirse). */
function mover<T>(xs: T[], i: number, d: number): T[] {
  const j = i + d;
  if (j < 0 || j >= xs.length) return xs;
  const r = [...xs];
  [r[i], r[j]] = [r[j], r[i]];
  return r;
}

function BotonIcono({ onClick, titulo, children, disabled }: { onClick: () => void; titulo: string; children: ReactNode; disabled?: boolean }) {
  return (
    <button type="button" onClick={onClick} disabled={disabled} title={titulo} aria-label={titulo} className="rounded-md px-2 py-1 text-sm text-slate-500 hover:bg-slate-100 hover:text-tinta-700 disabled:opacity-25">
      {children}
    </button>
  );
}

export function EditorManual({
  actividadId,
  seccionesIniciales,
  formato,
  escala,
  conEntregas,
}: {
  actividadId: string;
  seccionesIniciales: SeccionManual[];
  formato: FormatoActividad;
  /** Escala de la actividad (sin valor: sin puntos). */
  escala?: number;
  conEntregas: boolean;
}) {
  const router = useRouter();
  const { t } = useTextos();
  const te = t.manual.editor;
  const [secciones, setSecciones] = useState<SeccionManual[]>(seccionesIniciales.length ? seccionesIniciales : [{ id: "s1", titulo: "", bloques: [] }]);
  const [estado, setEstado] = useState<"limpio" | "cambios" | "guardando" | "guardado" | "error">("limpio");
  const [mensaje, setMensaje] = useState("");
  const primera = useRef(true);
  useEffect(() => {
    if (primera.current) {
      primera.current = false;
      return;
    }
    setEstado("cambios");
  }, [secciones]);
  // Aviso al salir con cambios sin guardar.
  useEffect(() => {
    if (estado !== "cambios") return;
    const aviso = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", aviso);
    return () => window.removeEventListener("beforeunload", aviso);
  }, [estado]);

  const cambiarSeccion = (i: number, cambio: Partial<SeccionManual>) => setSecciones((xs) => xs.map((s, k) => (k === i ? { ...s, ...cambio } : s)));
  const cambiarBloque = (i: number, j: number, cambio: Partial<BloqueManual>) =>
    setSecciones((xs) => xs.map((s, k) => (k === i ? { ...s, bloques: s.bloques.map((b, m) => (m === j ? { ...b, ...cambio } : b)) } : s)));

  const reactivos = secciones.flatMap((s) => s.bloques.filter((b) => b.tipo === "reactivo" && b.reactivo));
  const puntos = reactivos.reduce((s, b) => s + (b.reactivo?.puntos ?? 0), 0);
  // Número de cada reactivo (por el id de su bloque), en el orden de las secciones.
  const numeros = new Map(reactivos.map((b, k) => [b.id, k + 1]));

  async function guardar(irAHoja = false) {
    setEstado("guardando");
    setMensaje("");
    try {
      const r = await fetch(`/api/actividades/${actividadId}/manual`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ secciones }),
      });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.error ?? te.error);
      setEstado("guardado");
      if (irAHoja) router.push(`/profesor/actividades/${actividadId}/hoja`);
      else router.refresh();
    } catch (e) {
      setEstado("error");
      setMensaje(e instanceof Error ? e.message : te.error);
    }
  }

  return (
    <div className="mx-auto max-w-4xl space-y-5 pb-24">
      {conEntregas && <p className="rounded-lg bg-aviso-suave px-4 py-3 text-sm text-aviso">{te.bloqueada}</p>}
      {secciones.map((s, i) => (
        <section key={s.id} className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200 sm:p-5" aria-label={fmt(te.seccion, { n: i + 1 })}>
          <div className="flex flex-wrap items-start gap-2">
            <span className="mt-2 rounded-full bg-tinta-600 px-2.5 py-0.5 text-xs font-bold text-white">{fmt(te.seccion, { n: i + 1 })}</span>
            <input
              value={s.titulo}
              onChange={(e) => cambiarSeccion(i, { titulo: e.target.value })}
              placeholder={te.tituloSeccion}
              aria-label={te.tituloSeccion}
              className="min-w-0 flex-1 rounded-lg border border-transparent px-2 py-1.5 text-lg font-bold text-slate-900 outline-none hover:border-slate-200 focus:border-tinta-500"
            />
            <div className="flex">
              <BotonIcono titulo={te.subir} onClick={() => setSecciones((xs) => mover(xs, i, -1))} disabled={i === 0}>
                ↑
              </BotonIcono>
              <BotonIcono titulo={te.bajar} onClick={() => setSecciones((xs) => mover(xs, i, 1))} disabled={i === secciones.length - 1}>
                ↓
              </BotonIcono>
              <BotonIcono titulo={te.quitarSeccion} onClick={() => setSecciones((xs) => xs.filter((_, k) => k !== i))} disabled={secciones.length === 1}>
                ✕
              </BotonIcono>
            </div>
          </div>
          {s.guia && (
            <p className="mt-1 rounded-lg bg-amber-50 px-3 py-1.5 text-xs text-amber-900">
              <strong className="font-semibold">{te.guia}</strong> {s.guia}
            </p>
          )}

          <div className="mt-4 space-y-3">
            {s.bloques.length === 0 && <p className="rounded-lg border border-dashed border-slate-300 px-4 py-6 text-center text-sm text-slate-500">{te.vacia}</p>}
            {s.bloques.map((b, j) => {
              return (
                <div key={b.id} className={`rounded-xl p-3 ring-1 ${b.tipo === "reactivo" ? "bg-tinta-50/60 ring-tinta-200" : "bg-slate-50/60 ring-slate-200"}`}>
                  <div className="mb-2 flex items-center gap-2">
                    <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                      <span aria-hidden>{ICONO_BLOQUE[b.tipo]} </span>
                      {b.tipo === "reactivo" ? `${te.bloques.reactivo} ${numeros.get(b.id) ?? ""}` : te.bloques[b.tipo]}
                    </span>
                    <span className="ml-auto flex">
                      <BotonIcono titulo={te.subir} onClick={() => cambiarSeccion(i, { bloques: mover(s.bloques, j, -1) })} disabled={j === 0}>
                        ↑
                      </BotonIcono>
                      <BotonIcono titulo={te.bajar} onClick={() => cambiarSeccion(i, { bloques: mover(s.bloques, j, 1) })} disabled={j === s.bloques.length - 1}>
                        ↓
                      </BotonIcono>
                      <BotonIcono titulo={te.quitar} onClick={() => cambiarSeccion(i, { bloques: s.bloques.filter((_, m) => m !== j) })}>
                        ✕
                      </BotonIcono>
                    </span>
                  </div>
                  <EditorBloque actividadId={actividadId} bloque={b} formato={formato} conPuntos={escala !== undefined} onCambio={(c) => cambiarBloque(i, j, c)} />
                </div>
              );
            })}
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-1.5 border-t border-slate-100 pt-3">
            <span className="mr-1 text-xs font-medium text-slate-500">{te.agregar}</span>
            {BLOQUES_CONTENIDO.map((tipo) => (
              <button
                key={tipo}
                type="button"
                onClick={() => cambiarSeccion(i, { bloques: [...s.bloques, bloqueNuevo(tipo, formato)] })}
                className="rounded-full bg-white px-3 py-1.5 text-xs font-medium text-slate-700 ring-1 ring-slate-200 hover:bg-tinta-50 hover:ring-tinta-300"
              >
                <span aria-hidden>{ICONO_BLOQUE[tipo]} </span>
                {te.bloques[tipo]}
              </button>
            ))}
          </div>
          {/* Debajo del contenido: el selector de tipo de reactivo; cada tipo agrega un reactivo con sus campos. */}
          <AgregarReactivo formato={formato} onAgregar={(tipo) => cambiarSeccion(i, { bloques: [...s.bloques, { id: nuevoId("b"), tipo: "reactivo", reactivo: reactivoNuevo(tipo) }] })} />
        </section>
      ))}

      <button
        type="button"
        onClick={() => setSecciones((xs) => [...xs, { id: nuevoId("s"), titulo: "", bloques: [] }])}
        className="w-full rounded-2xl border-2 border-dashed border-slate-300 py-3 text-sm font-medium text-slate-600 hover:border-tinta-400 hover:bg-tinta-50 hover:text-tinta-700"
      >
        + {te.agregarSeccion}
      </button>

      {/* Barra fija: total de reactivos y puntos, y guardar. */}
      <div className="sticky bottom-3 z-10 flex flex-wrap items-center gap-3 rounded-2xl bg-white/95 p-3 shadow-lg ring-1 ring-slate-200 backdrop-blur">
        <p className={`text-sm ${escala !== undefined && puntos !== escala && reactivos.length ? "text-aviso" : "text-slate-600"}`}>
          {escala !== undefined ? fmt(te.total, { n: reactivos.length, p: Math.round(puntos * 100) / 100, e: escala }) : fmt(te.totalSinPuntos, { n: reactivos.length })}
        </p>
        <span className="text-xs text-slate-500" role="status">
          {estado === "cambios" ? te.sinGuardar : estado === "guardado" ? te.guardado : estado === "error" ? mensaje : ""}
        </span>
        <span className="ml-auto flex gap-2">
          <Boton type="button" variante="secundario" disabled={estado === "guardando"} onClick={() => guardar(false)}>
            {estado === "guardando" ? te.guardando : te.guardar}
          </Boton>
          <Boton type="button" disabled={estado === "guardando"} onClick={() => guardar(true)}>
            {te.verHoja}
          </Boton>
        </span>
      </div>
    </div>
  );
}

/** Sube un archivo del editor y devuelve su ruta guardada. */
function useSubir(actividadId: string) {
  const te = useTextos().t.manual.editor.archivo;
  const [subiendo, setSubiendo] = useState(false);
  const [error, setError] = useState("");
  async function subir(f: File): Promise<{ archivo: string; nombre: string; clase: BloqueManual["clase"] } | undefined> {
    setSubiendo(true);
    setError("");
    try {
      const datos = new FormData();
      datos.set("archivo", f);
      const r = await fetch(`/api/actividades/${actividadId}/manual`, { method: "POST", body: datos });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.error ?? te.noSubio);
      return j;
    } catch (e) {
      setError(e instanceof Error ? e.message : te.noSubio);
      return undefined;
    } finally {
      setSubiendo(false);
    }
  }
  return { subir, subiendo, error };
}

function ElegirArchivo({ acepta, texto, onArchivo, subiendo, error }: { acepta: string; texto: string; onArchivo: (f: File) => void; subiendo: boolean; error: string }) {
  const te = useTextos().t.manual.editor.archivo;
  return (
    <div>
      <label className="block cursor-pointer rounded-xl border-2 border-dashed border-slate-300 bg-white p-4 text-center text-sm text-slate-500 hover:border-tinta-500 hover:bg-tinta-50">
        {subiendo ? te.subiendo : texto}
        <input
          type="file"
          accept={acepta}
          className="sr-only"
          disabled={subiendo}
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) onArchivo(f);
            e.target.value = "";
          }}
        />
      </label>
      {error && <p className="mt-1 text-sm text-error">{error}</p>}
    </div>
  );
}

function CampoTexto({ valor, onCambio, placeholder, filas = 4, sinVista = false }: { valor: string; onCambio: (v: string) => void; placeholder?: string; filas?: number; sinVista?: boolean }) {
  const te = useTextos().t.manual.editor;
  const area = useRef<HTMLTextAreaElement>(null);
  return (
    <div>
      <textarea ref={area} value={valor} onChange={(e) => onCambio(e.target.value)} rows={filas} placeholder={placeholder} className={`${campo} mt-0`} />
      <div className="mt-1 flex flex-wrap items-center gap-2">
        <InsertarFormula onInsertar={(tex) => insertarEn(area.current, valor, tex, onCambio)} />
        <span className="text-xs text-slate-500">{te.textoAyuda}</span>
      </div>
      {!sinVista && /\$|\*\*/.test(valor) && (
        <div className="mt-2 whitespace-pre-line rounded-lg bg-white px-3 py-2 text-sm text-slate-800 ring-1 ring-slate-200">
          <TextoMat texto={valor} />
        </div>
      )}
    </div>
  );
}

function EditorBloque({
  actividadId,
  bloque: b,
  formato,
  conPuntos,
  onCambio,
}: {
  actividadId: string;
  bloque: BloqueManual;
  formato: FormatoActividad;
  conPuntos: boolean;
  onCambio: (c: Partial<BloqueManual>) => void;
}) {
  const { t } = useTextos();
  const te = t.manual.editor;
  const { subir, subiendo, error } = useSubir(actividadId);
  const conArchivo = async (f: File) => {
    const r = await subir(f);
    if (r) onCambio({ archivo: r.archivo, nombre: r.nombre, clase: r.clase, ...(b.tipo === "video" ? { url: undefined } : {}) });
  };

  switch (b.tipo) {
    case "titulo":
      return <input value={b.texto ?? ""} onChange={(e) => onCambio({ texto: e.target.value })} placeholder={te.subtituloPlaceholder} className={`${campo} mt-0 font-semibold`} />;
    case "texto":
      return <CampoTexto valor={b.texto ?? ""} onCambio={(texto) => onCambio({ texto })} placeholder={te.textoPlaceholder} />;
    case "ecuacion":
      return <EditorEcuacion valor={b.texto ?? ""} onCambio={(texto) => onCambio({ texto })} />;
    case "tabla":
      return <EditorTabla tabla={b.tabla ?? [[""]]} onCambio={(tabla) => onCambio({ tabla })} />;
    case "imagen":
      return (
        <div className="space-y-2">
          {b.archivo && <BloqueVista b={{ ...b, texto: undefined }} impreso={false} t={t.manual.vista} />}
          <ElegirArchivo acepta={ACEPTA_FOTOS} texto={b.archivo ? `${te.archivo.cambiar}: ${b.nombre ?? ""}` : te.archivo.elegirImagen} onArchivo={conArchivo} subiendo={subiendo} error={error} />
          <input value={b.texto ?? ""} onChange={(e) => onCambio({ texto: e.target.value })} placeholder={te.archivo.pie} className={`${campo} mt-0`} />
        </div>
      );
    case "video": {
      const url = b.url ?? "";
      const vista = videoIncrustado(urlSegura(url));
      return (
        <div className="space-y-2">
          <input
            value={url}
            onChange={(e) => onCambio({ url: e.target.value, ...(e.target.value ? { archivo: undefined, nombre: undefined, clase: undefined } : {}) })}
            placeholder={te.video.url}
            className={`${campo} mt-0`}
            inputMode="url"
          />
          {url && !vista && urlSegura(url) && <p className="text-xs text-slate-500">{te.video.sinVista}</p>}
          {url && !urlSegura(url) && <p className="text-xs text-error">{te.liga.invalida}</p>}
          {!url && <ElegirArchivo acepta={ACEPTA_VIDEO} texto={b.archivo ? `${te.archivo.cambiar}: ${b.nombre ?? ""}` : te.archivo.elegirVideo} onArchivo={conArchivo} subiendo={subiendo} error={error} />}
          <input value={b.texto ?? ""} onChange={(e) => onCambio({ texto: e.target.value })} placeholder={te.video.titulo} className={`${campo} mt-0`} />
          {(vista || b.archivo) && <BloqueVista b={{ ...b, url: urlSegura(url), texto: undefined }} impreso={false} t={t.manual.vista} />}
        </div>
      );
    }
    case "archivo":
      return (
        <div className="space-y-2">
          {b.archivo && b.clase && <ArchivoManual ruta={b.archivo} nombre={b.nombre ?? ""} clase={b.clase} />}
          <ElegirArchivo acepta={ACEPTA_DOCUMENTO} texto={b.archivo ? `${te.archivo.cambiar}: ${b.nombre ?? ""}` : te.archivo.elegirArchivo} onArchivo={conArchivo} subiendo={subiendo} error={error} />
          <input value={b.texto ?? ""} onChange={(e) => onCambio({ texto: e.target.value })} placeholder={te.archivo.nota} className={`${campo} mt-0`} />
        </div>
      );
    case "liga":
      return (
        <div className="grid gap-2 sm:grid-cols-2">
          <input value={b.url ?? ""} onChange={(e) => onCambio({ url: e.target.value })} placeholder={te.liga.url} inputMode="url" className={`${campo} mt-0`} />
          <input value={b.texto ?? ""} onChange={(e) => onCambio({ texto: e.target.value })} placeholder={te.liga.texto} className={`${campo} mt-0`} />
          {b.url && !urlSegura(b.url) && <p className="text-xs text-error sm:col-span-2">{te.liga.invalida}</p>}
        </div>
      );
    case "recuadro":
      return (
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <input
              value={b.etiqueta ?? ""}
              onChange={(e) => onCambio({ etiqueta: e.target.value.slice(0, MAX_ETIQUETA) })}
              placeholder={te.recuadro.etiqueta}
              className={`${campo} mt-0 max-w-xs flex-1 font-semibold uppercase`}
            />
            <span className="text-xs text-slate-500">{te.recuadro.color}</span>
            {COLORES_RECUADRO.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => onCambio({ color: c })}
                title={te.recuadro.colores[c]}
                aria-label={te.recuadro.colores[c]}
                aria-pressed={(b.color ?? "azul") === c}
                className={`h-7 w-7 rounded-full border-4 ring-offset-1 ${ESTILO_RECUADRO[c].caja} ${(b.color ?? "azul") === c ? "ring-2 ring-tinta-500" : "ring-1 ring-slate-200"}`}
              />
            ))}
          </div>
          <CampoTexto valor={b.texto ?? ""} onCambio={(texto) => onCambio({ texto })} placeholder={te.recuadro.texto} filas={4} sinVista />
          <BloqueVista b={b} impreso={false} t={t.manual.vista} />
        </div>
      );
    case "reactivo":
      return b.reactivo ? <EditorReactivo actividadId={actividadId} id={b.id} r={b.reactivo} formato={formato} conPuntos={conPuntos} onCambio={(reactivo) => onCambio({ reactivo })} /> : null;
    default:
      return null;
  }
}

function EditorTabla({ tabla, onCambio }: { tabla: string[][]; onCambio: (t: string[][]) => void }) {
  const tt = useTextos().t.manual.editor.tabla;
  const columnas = Math.max(1, ...tabla.map((f) => f.length));
  const celda = (i: number, j: number, v: string) => onCambio(tabla.map((f, a) => (a === i ? Array.from({ length: columnas }, (_, b) => (b === j ? v : (f[b] ?? ""))) : f)));
  const boton = "rounded-md bg-white px-2.5 py-1 text-xs font-medium text-slate-700 ring-1 ring-slate-200 hover:bg-tinta-50 disabled:opacity-30";
  return (
    <div className="space-y-2">
      <div className="overflow-x-auto">
        <table className="w-full border-collapse">
          <tbody>
            {tabla.map((f, i) => (
              <tr key={i}>
                {Array.from({ length: columnas }, (_, j) => (
                  <td key={j} className="border border-slate-300 p-0">
                    <input
                      value={f[j] ?? ""}
                      onChange={(e) => celda(i, j, e.target.value)}
                      className={`w-full min-w-24 px-2 py-1.5 text-sm outline-none focus:bg-tinta-50 ${i === 0 ? "bg-slate-100 font-semibold" : "bg-white"}`}
                    />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="flex flex-wrap gap-1.5">
        <button type="button" className={boton} disabled={tabla.length >= MAX_FILAS} onClick={() => onCambio([...tabla, Array(columnas).fill("")])}>
          {tt.agregarFila}
        </button>
        <button type="button" className={boton} disabled={tabla.length <= 1} onClick={() => onCambio(tabla.slice(0, -1))}>
          {tt.quitarFila}
        </button>
        <button type="button" className={boton} disabled={columnas >= MAX_COLUMNAS} onClick={() => onCambio(tabla.map((f) => [...Array.from({ length: columnas }, (_, b) => f[b] ?? ""), ""]))}>
          {tt.agregarColumna}
        </button>
        <button type="button" className={boton} disabled={columnas <= 1} onClick={() => onCambio(tabla.map((f) => f.slice(0, columnas - 1)))}>
          {tt.quitarColumna}
        </button>
        <span className="self-center text-xs text-slate-500">{tt.ayuda}</span>
      </div>
    </div>
  );
}

/** Selector de tipo de reactivo bajo los botones de contenido: cada tipo agrega un reactivo nuevo. */
function AgregarReactivo({ formato, onAgregar }: { formato: FormatoActividad; onAgregar: (tipo: TipoReactivo) => void }) {
  const tr = useTextos().t.manual.editor.reactivo;
  return (
    <div className="mt-3">
      <p className="text-xs font-semibold text-tinta-700">
        <span aria-hidden>{ICONO_BLOQUE.reactivo} </span>
        {tr.agregarReactivo}
      </p>
      <div role="group" aria-label={tr.agregarReactivo} className="mt-1 flex flex-wrap gap-1 rounded-3xl bg-tinta-600 p-1 shadow-sm">
        {TIPOS_MANUAL[formato].map((tipo) => (
          <button
            key={tipo}
            type="button"
            title={tr.ayudas[tipo as keyof typeof tr.ayudas]}
            onClick={() => onAgregar(tipo)}
            className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-semibold whitespace-nowrap text-white/95 transition hover:bg-white hover:text-tinta-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            <span aria-hidden className="text-xs">{ICONO_TIPO[tipo]}</span>
            {tr.nombres[tipo as keyof typeof tr.nombres]}
          </button>
        ))}
      </div>
    </div>
  );
}

function EditorReactivo({
  actividadId,
  id,
  r,
  formato,
  conPuntos,
  onCambio,
}: {
  actividadId: string;
  id: string;
  r: ReactivoManual;
  formato: FormatoActividad;
  conPuntos: boolean;
  onCambio: (r: ReactivoManual) => void;
}) {
  const { t } = useTextos();
  const tr = t.manual.editor.reactivo;
  const nombreTipo = (x: TipoReactivo) => tr.nombres[x as keyof typeof tr.nombres] ?? t.profesor.tipos[x];
  const ayudaTipo = (x: TipoReactivo) => tr.ayudas[x as keyof typeof tr.ayudas] ?? "";
  // Los tipos del selector y, si el reactivo es de uno que ya no se muestra (p. ej. Sí / No), también ese.
  const tipos = TIPOS_MANUAL[formato].includes(r.tipo) ? TIPOS_MANUAL[formato] : [...TIPOS_MANUAL[formato], r.tipo];
  const cambiar = (c: Partial<ReactivoManual>) => onCambio({ ...r, ...c });
  const opciones = r.opciones ?? [];
  const pares = r.pares ?? [];
  const varias = r.tipo === "seleccion_multiple";
  const letra = (k: number) => String.fromCharCode(97 + k);
  const quitarOpcion = (k: number) =>
    cambiar({
      opciones: opciones.filter((_, m) => m !== k),
      correctas: (r.correctas ?? []).filter((c) => c !== k).map((c) => (c > k ? c - 1 : c)),
    });

  return (
    <div className="space-y-3">
      <Basculante
        etiqueta={tr.tipo}
        envolver
        valor={r.tipo}
        onCambio={(tipo) => tipo !== r.tipo && onCambio(cambiarTipo(r, tipo))}
        opciones={tipos.map((x) => ({ valor: x, texto: nombreTipo(x), icono: ICONO_TIPO[x], ayuda: ayudaTipo(x) }))}
        ayuda={ayudaTipo(r.tipo)}
      />
      <div className="flex flex-wrap gap-3">
        {conPuntos && (
          <label className="block w-24 text-xs font-medium text-slate-600">
            {tr.puntos}
            <input type="number" min={0} step={0.5} value={r.puntos} onChange={(e) => cambiar({ puntos: Math.max(0, Number(e.target.value) || 0) })} className={campo} />
          </label>
        )}
      </div>
      <div className="text-xs font-medium text-slate-600">
        {tr.enunciado}
        {r.tipo === "completar" && <span className="mt-0.5 block font-normal text-slate-500">{tr.completarAyuda}</span>}
        <div className="mt-1 font-normal">
          <CampoTexto valor={r.enunciado} onCambio={(enunciado) => cambiar({ enunciado })} placeholder={r.tipo === "completar" ? tr.completarPlaceholder : tr.enunciadoPlaceholder} filas={3} />
        </div>
      </div>

      {r.tipo === "completar" && <VistaCompletar texto={r.enunciado} />}
      {r.tipo === "relacion_imagenes" && <ParesImagenes actividadId={actividadId} pares={pares} onCambio={(p) => cambiar({ pares: p })} />}

      {(r.tipo === "opcion_multiple" || r.tipo === "seleccion_multiple" || r.tipo === "orden") && (
        <fieldset className="space-y-1.5">
          <legend className="text-xs font-medium text-slate-600">
            {tr.opciones} · <span className="font-normal text-slate-500">{r.tipo === "orden" ? tr.ordenCorrecto : varias ? tr.marcaCorrectas : tr.marcaCorrecta}</span>
          </legend>
          {opciones.map((o, k) => (
            <div key={k} className="flex items-center gap-2">
              {r.tipo === "orden" ? (
                <span className="w-6 text-center text-sm font-bold text-tinta-600">{k + 1}</span>
              ) : (
                <input
                  type={varias ? "checkbox" : "radio"}
                  name={`correcta-${id}`}
                  checked={(r.correctas ?? []).includes(k)}
                  onChange={(e) => cambiar({ correctas: varias ? (e.target.checked ? [...(r.correctas ?? []), k] : (r.correctas ?? []).filter((c) => c !== k)) : [k] })}
                  aria-label={fmt(tr.opcion, { l: letra(k) })}
                  className="size-4 accent-tinta-600"
                />
              )}
              <span className="w-5 text-sm font-bold text-tinta-600">{r.tipo === "orden" ? "" : `${letra(k)})`}</span>
              <input value={o} onChange={(e) => cambiar({ opciones: opciones.map((x, m) => (m === k ? e.target.value : x)) })} placeholder={fmt(tr.opcion, { l: letra(k) })} className={`${campo} mt-0 flex-1`} />
              <BotonIcono titulo={t.manual.editor.quitar} onClick={() => quitarOpcion(k)} disabled={opciones.length <= 2}>
                ✕
              </BotonIcono>
            </div>
          ))}
          <button type="button" disabled={opciones.length >= MAX_OPCIONES} onClick={() => cambiar({ opciones: [...opciones, ""] })} className="text-xs font-medium text-tinta-700 hover:underline disabled:opacity-30">
            {tr.agregarOpcion}
          </button>
        </fieldset>
      )}

      {r.tipo === "relacion_columnas" && (
        <fieldset className="space-y-1.5">
          <legend className="text-xs font-medium text-slate-600">
            {tr.columnaA} ↔ {tr.columnaB} · <span className="font-normal text-slate-500">{tr.pares}</span>
          </legend>
          {pares.map((p, k) => (
            <div key={k} className="flex items-center gap-2">
              <span className="w-5 text-sm font-bold text-tinta-600">{k + 1}</span>
              <input value={p.a} onChange={(e) => cambiar({ pares: pares.map((x, m) => (m === k ? { ...x, a: e.target.value } : x)) })} placeholder={tr.columnaA} className={`${campo} mt-0 flex-1`} />
              <span aria-hidden className="text-slate-400">↔</span>
              <input value={p.b} onChange={(e) => cambiar({ pares: pares.map((x, m) => (m === k ? { ...x, b: e.target.value } : x)) })} placeholder={tr.columnaB} className={`${campo} mt-0 flex-1`} />
              <BotonIcono titulo={t.manual.editor.quitar} onClick={() => cambiar({ pares: pares.filter((_, m) => m !== k) })} disabled={pares.length <= 2}>
                ✕
              </BotonIcono>
            </div>
          ))}
          <button type="button" disabled={pares.length >= MAX_OPCIONES} onClick={() => cambiar({ pares: [...pares, { a: "", b: "" }] })} className="text-xs font-medium text-tinta-700 hover:underline disabled:opacity-30">
            {tr.agregarPar}
          </button>
        </fieldset>
      )}

      {(r.tipo === "verdadero_falso" || r.tipo === "si_no") && (
        <div className="text-xs font-medium text-slate-600">
          {tr.respuestaCorrecta}
          <div className="mt-1 flex gap-2">
            {(r.tipo === "verdadero_falso"
              ? [
                  ["V", tr.verdadero],
                  ["F", tr.falso],
                ]
              : [
                  ["Sí", tr.si],
                  ["No", tr.no],
                ]
            ).map(([v, texto]) => (
              <button
                key={v}
                type="button"
                aria-pressed={r.respuesta === v}
                onClick={() => cambiar({ respuesta: v })}
                className={`rounded-lg px-4 py-1.5 text-sm font-semibold ring-1 ${r.respuesta === v ? "bg-tinta-600 text-white ring-tinta-600" : "bg-white text-slate-700 ring-slate-300"}`}
              >
                {texto}
              </button>
            ))}
          </div>
        </div>
      )}

      {r.tipo === "numerica" && (
        <div className="flex flex-wrap gap-3">
          <label className="block w-40 text-xs font-medium text-slate-600">
            {tr.numero}
            <input value={r.respuesta ?? ""} onChange={(e) => cambiar({ respuesta: e.target.value })} inputMode="decimal" className={campo} />
          </label>
          <label className="block w-40 text-xs font-medium text-slate-600">
            {tr.tolerancia}
            <input type="number" min={0} step="any" value={r.tolerancia ?? ""} onChange={(e) => cambiar({ tolerancia: Number(e.target.value) || undefined })} className={campo} />
          </label>
        </div>
      )}

      {(r.tipo === "abierto" || r.tipo === "desarrollo" || r.tipo === "carga_archivo") && (
        <div className="space-y-2">
          {r.tipo === "carga_archivo" && <p className="text-xs text-slate-500">{tr.archivoAyuda}</p>}
          <label className="block text-xs font-medium text-slate-600">
            {tr.esperada}
            <textarea value={r.respuesta ?? ""} onChange={(e) => cambiar({ respuesta: e.target.value })} rows={2} className={`${campo} font-normal`} />
            <span className="mt-0.5 block font-normal text-slate-500">{tr.esperadaAyuda}</span>
          </label>
          {formato === "manuscrita" && r.tipo !== "carga_archivo" && (
            <label className="block w-56 text-xs font-medium text-slate-600">
              {tr.renglones}
              <input type="number" min={1} max={45} value={r.lineas ?? ""} onChange={(e) => cambiar({ lineas: Math.max(1, Math.min(45, Math.round(Number(e.target.value)) || 1)) })} className={campo} />
            </label>
          )}
        </div>
      )}
    </div>
  );
}

/** Llena el espacio: cómo verá el alumno el texto y la respuesta de cada espacio. */
function VistaCompletar({ texto }: { texto: string }) {
  const tr = useTextos().t.manual.editor.reactivo;
  const { enunciado, respuestas } = espaciosDeTexto(texto);
  if (!texto.trim()) return null;
  if (!respuestas.length) return <p className="rounded-lg bg-aviso-suave px-3 py-2 text-xs text-aviso">{tr.sinEspacios}</p>;
  return (
    <div className="space-y-2 rounded-lg bg-white p-3 text-sm ring-1 ring-slate-200">
      <p className="text-xs font-medium text-slate-500">{tr.vistaAlumno}</p>
      <p className="whitespace-pre-line text-slate-800">
        <TextoMat texto={enunciado} />
      </p>
      <p className="text-xs font-medium text-slate-500">{tr.espacios}</p>
      <ol className="flex flex-wrap gap-2">
        {respuestas.map((x, k) => (
          <li key={k} className="rounded-full bg-tinta-50 px-3 py-1 text-xs font-semibold text-tinta-800 ring-1 ring-tinta-200">
            {k + 1}) {x}
          </li>
        ))}
      </ol>
    </div>
  );
}

type ParManual = NonNullable<ReactivoManual["pares"]>[number];

/** Relación con imágenes: cada elemento (texto) con la imagen que le corresponde. */
function ParesImagenes({ actividadId, pares, onCambio }: { actividadId: string; pares: ParManual[]; onCambio: (p: ParManual[]) => void }) {
  const { t } = useTextos();
  const tr = t.manual.editor.reactivo;
  const cambiarPar = (k: number, c: Partial<ParManual>) => onCambio(pares.map((x, m) => (m === k ? { ...x, ...c } : x)));
  return (
    <fieldset className="space-y-2">
      <legend className="text-xs font-medium text-slate-600">
        {tr.elemento} ↔ {tr.imagenPareja} · <span className="font-normal text-slate-500">{tr.imagenesAyuda}</span>
      </legend>
      {pares.map((p, k) => (
        <ParImagen key={k} actividadId={actividadId} numero={k + 1} par={p} onCambio={(c) => cambiarPar(k, c)} onQuitar={pares.length > 2 ? () => onCambio(pares.filter((_, m) => m !== k)) : undefined} />
      ))}
      <button type="button" disabled={pares.length >= MAX_OPCIONES} onClick={() => onCambio([...pares, { a: "", b: "" }])} className="text-xs font-medium text-tinta-700 hover:underline disabled:opacity-30">
        {tr.agregarPar}
      </button>
    </fieldset>
  );
}

function ParImagen({ actividadId, numero, par, onCambio, onQuitar }: { actividadId: string; numero: number; par: ParManual; onCambio: (c: Partial<ParManual>) => void; onQuitar?: () => void }) {
  const { t } = useTextos();
  const tr = t.manual.editor.reactivo;
  const { subir, subiendo, error } = useSubir(actividadId);
  return (
    <div className="flex flex-wrap items-start gap-3 rounded-lg bg-white p-2.5 ring-1 ring-slate-200">
      <span className="mt-2 w-5 text-sm font-bold text-tinta-600">{numero}</span>
      <div className="min-w-[10rem] flex-1 space-y-2">
        <input value={par.a} onChange={(e) => onCambio({ a: e.target.value })} placeholder={tr.elemento} aria-label={`${tr.elemento} ${numero}`} className={`${campo} mt-0`} />
        <input value={par.b} onChange={(e) => onCambio({ b: e.target.value })} placeholder={tr.descripcionImagen} aria-label={`${tr.descripcionImagen} ${numero}`} className={`${campo} mt-0 text-xs`} />
      </div>
      <div className="w-40 shrink-0">
        {par.archivo && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={srcImagen(`/api/archivos/${par.archivo}`)} alt={par.b || par.nombre || ""} className="mb-1.5 aspect-[4/3] w-full rounded-md bg-slate-50 object-contain ring-1 ring-slate-200" />
        )}
        <ElegirArchivo
          acepta={ACEPTA_FOTOS}
          texto={par.archivo ? tr.cambiarImagen : tr.elegirImagen}
          subiendo={subiendo}
          error={error}
          onArchivo={async (f) => {
            const r = await subir(f);
            if (r) onCambio({ archivo: r.archivo, nombre: r.nombre });
          }}
        />
      </div>
      {onQuitar && (
        <BotonIcono titulo={t.manual.editor.quitar} onClick={onQuitar}>
          ✕
        </BotonIcono>
      )}
    </div>
  );
}
