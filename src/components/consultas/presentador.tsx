"use client";

// Presentador de una consulta en vivo: la diapositiva en grande con el QR y el código para entrar,
// las miniaturas de las preguntas a la izquierda (como el modo presentador de PowerPoint) y una
// barra con Anterior/Siguiente, recibir respuestas, mostrar resultados y pantalla completa.
// Los resultados se actualizan solos cada 2 segundos.
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, type ComponentProps } from "react";
import { imagenDeOpcion, opcionesDe, urlImagen, type Consulta, type EstadoEnVivo, type Resultados } from "@/lib/consultas";
import { formato } from "@/lib/i18n/idiomas";
import { useTextos } from "../proveedor-textos";
import { Escenario, Miniatura, type Union } from "./escenario";

type Accion = "iniciar" | "ir" | "abrir" | "cerrar" | "mostrar" | "ocultar" | "reiniciar" | "terminar";

interface Datos {
  enVivo: EstadoEnVivo | null;
  participantes: number;
  porPregunta: Record<string, number>;
  diapositivaId: string | null;
  resultados: Resultados | null;
}

// Cada 2 segundos, para que el salón vea llegar las respuestas casi en vivo.
const CADA_MS = 2000;

export function Presentador({ consulta, union }: { consulta: Consulta; union: Union }) {
  const { t } = useTextos();
  const tc = t.consultas;
  const tp = tc.presentador;
  const router = useRouter();
  const marco = useRef<HTMLDivElement>(null);
  const [enVivo, setEnVivo] = useState<EstadoEnVivo | null>(consulta.enVivo ?? null);
  const [datos, setDatos] = useState<Datos | null>(null);
  const [miniaturas, setMiniaturas] = useState(true);
  const [completa, setCompleta] = useState(false);
  const [qrGrande, setQrGrande] = useState(false);
  const indice = Math.min(enVivo?.indice ?? 0, consulta.diapositivas.length - 1);
  const d = consulta.diapositivas[indice];

  const controlar = useCallback(
    async (accion: Accion, extra: Record<string, unknown> = {}) => {
      const r = await fetch(`/api/consultas/${consulta.id}/control`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ accion, ...extra }) }).catch(() => undefined);
      const j = (await r?.json().catch(() => undefined)) as { enVivo?: EstadoEnVivo | null } | undefined;
      if (j && "enVivo" in j) setEnVivo(j.enVivo ?? null);
    },
    [consulta.id],
  );

  // Al abrir el presentador, la consulta queda en vivo (si ya lo estaba, sigue donde iba).
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- el estado llega cuando responde el servidor
    void controlar("iniciar");
  }, [controlar]);

  // Resultados de la pregunta en pantalla, cada 2 segundos.
  const idActual = d?.id;
  useEffect(() => {
    let vivo = true;
    const traer = async () => {
      const r = await fetch(`/api/consultas/${consulta.id}/resultados?d=${idActual ?? ""}`, { cache: "no-store" }).catch(() => undefined);
      if (!vivo || !r?.ok) return;
      const j = (await r.json()) as Datos;
      if (vivo) setDatos(j);
    };
    void traer();
    const id = window.setInterval(traer, CADA_MS);
    return () => {
      vivo = false;
      window.clearInterval(id);
    };
  }, [consulta.id, idActual]);

  const ir = useCallback(
    (i: number) => {
      if (i < 0 || i >= consulta.diapositivas.length) return;
      setEnVivo((e) => (e ? { ...e, indice: i, abierta: true } : e));
      setDatos(null);
      void controlar("ir", { indice: i });
    },
    [consulta.diapositivas.length, controlar],
  );

  const alternarCompleta = useCallback(() => {
    if (document.fullscreenElement) void document.exitFullscreen();
    else void marco.current?.requestFullscreen?.();
  }, []);
  useEffect(() => {
    const cambio = () => setCompleta(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", cambio);
    return () => document.removeEventListener("fullscreenchange", cambio);
  }, []);

  const resultadosVisibles = enVivo?.resultados ?? true;
  const alternarResultados = useCallback(() => {
    const accion = resultadosVisibles ? "ocultar" : "mostrar";
    setEnVivo((e) => (e ? { ...e, resultados: !resultadosVisibles } : e));
    void controlar(accion);
  }, [controlar, resultadosVisibles]);

  // Teclado: flechas, Av Pág/Re Pág y espacio cambian de pregunta (también el control remoto de
  // presentaciones); R muestra u oculta resultados; F, pantalla completa.
  useEffect(() => {
    const tecla = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLElement && e.target.closest("input, textarea, select")) return;
      if (["ArrowRight", "ArrowDown", "PageDown", " "].includes(e.key)) {
        e.preventDefault();
        ir(indice + 1);
      } else if (["ArrowLeft", "ArrowUp", "PageUp"].includes(e.key)) {
        e.preventDefault();
        ir(indice - 1);
      } else if (e.key.toLowerCase() === "r") alternarResultados();
      else if (e.key.toLowerCase() === "f") alternarCompleta();
    };
    window.addEventListener("keydown", tecla);
    return () => window.removeEventListener("keydown", tecla);
  }, [alternarCompleta, alternarResultados, indice, ir]);

  if (!d) return <p className="text-sm text-slate-600">{tp.sinPreguntas}</p>;

  const abierta = enVivo?.abierta ?? true;
  const resultados = datos?.diapositivaId === d.id ? datos.resultados : null;
  const src = (x: typeof d) => (x.imagen ? urlImagen(consulta.id, x.imagen) : undefined);
  const srcOpciones = (x: typeof d) => (x.imagenesOpciones?.some(Boolean) ? x.opciones.map((_, i) => (imagenDeOpcion(x, i) ? urlImagen(consulta.id, imagenDeOpcion(x, i)) : "")) : undefined);
  const n = datos?.participantes ?? 0;

  return (
    <div ref={marco} className={`flex flex-col bg-slate-900 ${completa ? "h-screen" : "h-[calc(100vh-9rem)] min-h-[28rem] overflow-hidden rounded-xl"}`}>
      <div className="flex min-h-0 flex-1">
        {miniaturas && (
          <aside className="hidden w-44 shrink-0 overflow-y-auto border-r border-slate-700 bg-slate-800 p-2 md:block">
            <ol className="space-y-2">
              {consulta.diapositivas.map((x, i) => (
                <li key={x.id} className="[&_span.text-slate-500]:text-slate-400">
                  <Miniatura
                    numero={i + 1}
                    activa={i === indice}
                    diapositiva={x}
                    opciones={opcionesDe(x, tc.fijas)}
                    imagen={src(x)}
                    imagenesOpciones={srcOpciones(x)}
                    onClick={() => ir(i)}
                    insignia={
                      datos?.porPregunta[x.id] ? <span className="rounded-full bg-tinta-600 px-1.5 text-[10px] font-semibold text-white">{datos.porPregunta[x.id]}</span> : undefined
                    }
                  />
                </li>
              ))}
            </ol>
          </aside>
        )}
        <div className="flex min-w-0 flex-1 items-center justify-center p-3" style={{ containerType: "size" }}>
          <div className="overflow-hidden rounded-lg shadow-2xl" style={{ width: "min(100cqw, calc(100cqh * 16 / 9))" }}>
            <Escenario
              diapositiva={d}
              opciones={opcionesDe(d, tc.fijas)}
              imagen={src(d)}
              imagenesOpciones={srcOpciones(d)}
              resultados={resultados}
              mostrarResultados={resultadosVisibles}
              cerrada={!abierta}
              union={union}
              alAmpliarQr={() => setQrGrande(true)}
              pie={<span>👥 {n === 1 ? tp.unParticipante : formato(tp.participantes, { n })}</span>}
            />
          </div>
        </div>
      </div>

      {/* Barra del presentador */}
      <div className="flex flex-wrap items-center gap-1.5 border-t border-slate-700 bg-slate-800 px-3 py-2 text-sm text-slate-100">
        <BotonBarra onClick={() => setMiniaturas((m) => !m)} activo={miniaturas} className="hidden md:inline-flex" title={miniaturas ? tp.ocultarMiniaturas : tp.miniaturas} aria-label={miniaturas ? tp.ocultarMiniaturas : tp.miniaturas}>
          ▤
        </BotonBarra>
        <div className="mx-auto flex items-center gap-1.5">
          <BotonBarra onClick={() => ir(indice - 1)} disabled={indice === 0}>
            ◀ {tp.anterior}
          </BotonBarra>
          <span className="min-w-16 text-center tabular-nums text-slate-300">{formato(tp.deN, { i: indice + 1, n: consulta.diapositivas.length })}</span>
          <BotonBarra onClick={() => ir(indice + 1)} disabled={indice === consulta.diapositivas.length - 1}>
            {tp.siguiente} ▶
          </BotonBarra>
        </div>
        <BotonBarra
          onClick={() => {
            setEnVivo((e) => (e ? { ...e, abierta: !abierta } : e));
            void controlar(abierta ? "cerrar" : "abrir");
          }}
          activo={abierta}
        >
          {abierta ? `🔓 ${tp.cerrar}` : `🔒 ${tp.abrir}`}
        </BotonBarra>
        <BotonBarra onClick={alternarResultados} activo={resultadosVisibles}>
          {resultadosVisibles ? `🙈 ${tp.ocultar}` : `📊 ${tp.mostrar}`}
        </BotonBarra>
        <BotonBarra
          onClick={() => {
            if (window.confirm(tp.confirmarReiniciar)) {
              setDatos(null);
              void controlar("reiniciar", { diapositivaId: d.id });
            }
          }}
        >
          ↺ {tp.reiniciar}
        </BotonBarra>
        <BotonBarra onClick={alternarCompleta}>⛶ {completa ? tp.salirPantalla : tp.pantallaCompleta}</BotonBarra>
        {!completa && (
          <>
            <BotonBarra onClick={() => router.push(`/profesor/consultas/${consulta.id}`)} title={tp.editar} aria-label={tp.editar}>
              ✎
            </BotonBarra>
            <BotonBarra
              className="bg-red-600/80 hover:bg-red-600"
              onClick={async () => {
                if (!window.confirm(tp.confirmarTerminar)) return;
                await controlar("terminar");
                router.push("/profesor/consultas");
              }}
            >
              ■ {tp.terminar}
            </BotonBarra>
          </>
        )}
      </div>
      {!completa && <p className="bg-slate-900 px-3 pb-1.5 text-center text-[11px] text-slate-400">{tp.teclas}</p>}

      {qrGrande && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/90 p-6" onClick={() => setQrGrande(false)} role="dialog" aria-modal="true">
          <div className="flex flex-col items-center gap-4 rounded-2xl bg-white p-8 text-center shadow-2xl">
            {/* eslint-disable-next-line @next/next/no-img-element -- QR generado como data URL */}
            <img src={union.qr} alt="" className="h-[min(60vh,60vw)] w-[min(60vh,60vw)]" />
            <p className="text-xl text-slate-700">
              {tp.entra} <b>{union.url}</b> {tp.escribe}
            </p>
            <p className="font-mono text-6xl font-bold tracking-widest text-tinta-700">{union.codigo}</p>
            <button type="button" className="rounded-lg bg-slate-100 px-4 py-2 text-sm text-slate-700 hover:bg-slate-200">
              {tp.cerrarQr}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function BotonBarra({ activo, className = "", ...props }: ComponentProps<"button"> & { activo?: boolean }) {
  return (
    <button
      type="button"
      className={`inline-flex items-center gap-1 whitespace-nowrap rounded-md px-2 py-1.5 text-[13px] font-medium transition disabled:opacity-40 ${activo ? "bg-slate-600 text-white" : "bg-slate-700 text-slate-100 hover:bg-slate-600"} ${className}`}
      {...props}
    />
  );
}
