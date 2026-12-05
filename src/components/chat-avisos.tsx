"use client";

// Avisos como chat: a la izquierda, las conversaciones con un LED de estado (azul, amarillo o rojo);
// a la derecha, la conversación completa en globos (los propios en verde claro, del lado derecho),
// con los anexos para ver o descargar, emojis, calcomanías de Pascal e imágenes (memes). Al abrir una
// conversación se marcan como leídos sus mensajes.
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, useTransition, type ClipboardEvent, type KeyboardEvent } from "react";
import { borrarAviso, marcarAvisosLeidos } from "@/app/acciones-avisos";
import { MAX_ANEXOS_AVISO, MAX_ASUNTO, MAX_TEXTO } from "@/lib/avisos";
import type { AvisoVista } from "@/lib/avisos-vista";
import { ACEPTA_ARCHIVOS, claseDeArchivo } from "@/lib/contenido";
import {
  CALCOMANIAS,
  agruparConversaciones,
  destinoRespuesta,
  diaLocal,
  leerCalcomania,
  textoCalcomania,
  type Calcomania,
  type Conversacion,
  type EstadoConversacion,
} from "@/lib/conversaciones";
import { formato } from "@/lib/i18n/idiomas";
import { ZONA_HORARIA } from "@/lib/resultados";
import type { AnexoContenido } from "@/lib/tipos";
import { useErrorArchivos } from "./alta-contenido";
import { useTextos } from "./proveedor-textos";

type Rol = "alumno" | "profesor";
type TextosAvisos = ReturnType<typeof useTextos>["t"]["avisos"];

const COLOR_LED: Record<EstadoConversacion, string> = {
  contestado: "bg-blue-500 shadow-[0_0_6px_1px_rgba(59,130,246,0.7)]",
  leido: "bg-amber-400 shadow-[0_0_6px_1px_rgba(251,191,36,0.8)]",
  sinLeer: "bg-red-500 shadow-[0_0_6px_1px_rgba(239,68,68,0.7)]",
};

/** LED de estado de una conversación. */
export function LedEstado({ estado, className = "" }: { estado: EstadoConversacion; className?: string }) {
  const te = useTextos().t.avisos.chat.estados;
  const texto = estado === "contestado" ? te.contestado : estado === "leido" ? te.leido : te.sinLeer;
  return <span role="img" aria-label={texto} title={texto} className={`inline-block h-3 w-3 shrink-0 rounded-full ring-2 ring-white ${COLOR_LED[estado]} ${className}`} />;
}

/** Leyenda de los tres LED con lo que quiere decir cada uno. */
export function LeyendaEstados() {
  const te = useTextos().t.avisos.chat.estados;
  const filas: [EstadoConversacion, string, string][] = [
    ["contestado", te.contestado, te.contestadoAyuda],
    ["leido", te.leido, te.leidoAyuda],
    ["sinLeer", te.sinLeer, te.sinLeerAyuda],
  ];
  return (
    <div className="mb-4 rounded-xl bg-white px-4 py-3 shadow-sm ring-1 ring-slate-200">
      <p className="mb-2 text-xs font-semibold tracking-wide text-slate-500 uppercase">{te.titulo}</p>
      <ul className="grid gap-2 sm:grid-cols-3">
        {filas.map(([estado, titulo, ayuda]) => (
          <li key={estado} className="flex items-start gap-2.5">
            <LedEstado estado={estado} className="mt-1" />
            <span className="text-sm">
              <span className="font-medium text-slate-800">{titulo}</span>
              <span className="block text-xs text-slate-500">{ayuda}</span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

const EMOJIS = [
  "😀",
  "😃",
  "😄",
  "😁",
  "😆",
  "😅",
  "🤣",
  "😂",
  "🙂",
  "😉",
  "😊",
  "😇",
  "🥰",
  "😍",
  "🤩",
  "😘",
  "😋",
  "😜",
  "🤪",
  "🤓",
  "😎",
  "🥳",
  "🤔",
  "🤨",
  "😐",
  "😶",
  "🙄",
  "😏",
  "😬",
  "😌",
  "😴",
  "🤯",
  "😮",
  "😲",
  "🥺",
  "😢",
  "😭",
  "😤",
  "😱",
  "😳",
  "🤗",
  "🤭",
  "🫡",
  "🤫",
  "😷",
  "🤒",
  "🥲",
  "🫠",
  "👍",
  "👎",
  "👏",
  "🙌",
  "🙏",
  "💪",
  "👌",
  "✌️",
  "🤞",
  "🤙",
  "👋",
  "✋",
  "☝️",
  "👀",
  "🧠",
  "🫶",
  "❤️",
  "🧡",
  "💛",
  "💚",
  "💙",
  "💜",
  "🤍",
  "💯",
  "✨",
  "⭐",
  "🌟",
  "🔥",
  "🎉",
  "🎊",
  "🏆",
  "🥇",
  "📚",
  "📖",
  "✏️",
  "📝",
  "📐",
  "📏",
  "🧮",
  "🔬",
  "🧪",
  "💡",
  "🖥️",
  "📎",
  "📅",
  "⏰",
  "✅",
  "❌",
  "❓",
  "❗",
  "⚠️",
  "➕",
  "➖",
  "✖️",
  "➗",
  "🟰",
  "π",
  "∞",
  "√",
  "≈",
  "🍕",
  "☕",
  "⚽",
  "🎵",
];

const ICONO_ARCHIVO: Record<string, string> = {
  pdf: "📕",
  word: "📘",
  excel: "📗",
  powerpoint: "📙",
  audio: "🎵",
  video: "🎬",
  imagen: "🖼️",
};

function tamano(bytes?: number) {
  if (!bytes) return "";
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

function hora(iso: string, locale: string) {
  return new Date(iso).toLocaleTimeString(locale, {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: ZONA_HORARIA,
  });
}

function etiquetaDia(dia: string, hoy: string, ayer: string, tc: TextosAvisos["chat"], locale: string) {
  if (dia === hoy) return tc.hoy;
  if (dia === ayer) return tc.ayer;
  return new Date(`${dia}T12:00:00Z`).toLocaleDateString(locale, {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}

/** Hora corta para la lista: hoy, la hora; antes, la fecha. */
function cuando(iso: string, locale: string, hoy: string, tc: TextosAvisos["chat"]) {
  const dia = diaLocal(iso, ZONA_HORARIA);
  if (dia === hoy) return hora(iso, locale);
  if (dia === diaAnterior(hoy)) return tc.ayer;
  return new Date(iso).toLocaleDateString(locale, {
    day: "numeric",
    month: "short",
    timeZone: ZONA_HORARIA,
  });
}

function diaAnterior(dia: string) {
  const d = new Date(`${dia}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() - 1);
  return d.toISOString().slice(0, 10);
}

/** Texto con ligas (http/https) que se pueden abrir. */
function ConLigas({ texto }: { texto: string }) {
  const partes = texto.split(/(https?:\/\/[^\s<>"]+)/g);
  return (
    <>
      {partes.map((p, i) =>
        /^https?:\/\//.test(p) ? (
          <a key={i} href={p} target="_blank" rel="noopener noreferrer" className="break-all text-sky-700 underline">
            {p}
          </a>
        ) : (
          <span key={i}>{p}</span>
        ),
      )}
    </>
  );
}

function Palomitas({ leido, parcial }: { leido: boolean; parcial?: boolean }) {
  const doble = leido || parcial;
  return (
    <svg
      viewBox="0 0 18 12"
      className={`inline-block h-3 w-4 ${leido ? "text-sky-500" : "text-slate-400"}`}
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d="m1 6.5 3.2 3.2L10 2.5" />
      {doble && <path d="m7.2 9.7.2.2L13.8 2.5" />}
    </svg>
  );
}

/** Pared del chat: un patrón suave de útiles escolares (dibujo propio). */
const PARED =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='120' height='120' viewBox='0 0 120 120'%3E%3Cg fill='none' stroke='%23c9bfae' stroke-width='1.2' stroke-linecap='round' stroke-linejoin='round' opacity='.4'%3E%3Cpath d='M14 30l18-18 5 5-18 18-7 2z'/%3E%3Ccircle cx='86' cy='22' r='7'/%3E%3Cpath d='M86 12v-3M86 35v-3M76 22h-3M99 22h-3'/%3E%3Cpath d='M70 78h26v18H70zM83 78v18'/%3E%3Cpath d='M20 84l6-12 6 12m-10-4h8'/%3E%3Cpath d='M52 50l3 6 6 1-4.5 4 1 6-5.5-3-5.5 3 1-6-4.5-4 6-1z'/%3E%3Cpath d='M100 104c3-6 9-6 12 0'/%3E%3C/g%3E%3C/svg%3E\")";

/**
 * Chat de avisos. `rol` dice quién mira (el alumno siempre escribe a su profesor). Con `cursos`, el
 * alumno puede empezar una conversación nueva en el curso que elija.
 */
export function ChatAvisos({
  avisos,
  rol,
  vacio,
  cursos = [],
  inicial,
}: {
  avisos: AvisoVista[];
  rol: Rol;
  vacio: string;
  cursos?: { id: string; nombre: string }[];
  /** Conversación que se abre al llegar (por ejemplo, desde un correo). */
  inicial?: string;
}) {
  const { t } = useTextos();
  const ta = t.avisos;
  const tc = ta.chat;
  const router = useRouter();
  const [leidosLocal, setLeidosLocal] = useState<Set<string>>(new Set());
  const vistas = useMemo(() => avisos.map((a) => (leidosLocal.has(a.id) && a.sinLeer ? { ...a, sinLeer: false } : a)), [avisos, leidosLocal]);
  const conversaciones = useMemo(() => agruparConversaciones(vistas), [vistas]);
  const [seleccion, setSeleccion] = useState<string | null>(() =>
    inicial && conversaciones.some((c) => c.id === inicial || c.mensajes.some((m) => m.id === inicial)) ? inicial : null,
  );
  const [busqueda, setBusqueda] = useState("");
  const [soloSinLeer, setSoloSinLeer] = useState(false);
  const [, iniciar] = useTransition();
  const hoy = diaLocal(new Date().toISOString(), ZONA_HORARIA);

  const actual = seleccion && seleccion !== "nuevo" ? conversaciones.find((c) => c.id === seleccion || c.mensajes.some((m) => m.id === seleccion)) : undefined;

  // Al abrir una conversación con mensajes sin leer, se marcan como leídos.
  function marcar(c: Conversacion | undefined) {
    const ids = c?.mensajes.filter((m) => m.sinLeer).map((m) => m.id) ?? [];
    if (!ids.length) return;
    setLeidosLocal((s) => new Set([...s, ...ids]));
    iniciar(async () => {
      await marcarAvisosLeidos(ids).catch(() => undefined);
      router.refresh();
    });
  }
  function abrir(c: Conversacion) {
    setSeleccion(c.id);
    marcar(c);
  }
  // La conversación que llega abierta desde la dirección también se marca como leída.
  const primera = useRef(actual);
  useEffect(() => {
    const ids = primera.current?.mensajes.filter((m) => m.sinLeer).map((m) => m.id) ?? [];
    if (ids.length)
      marcarAvisosLeidos(ids).then(
        () => router.refresh(),
        () => undefined,
      );
  }, [router]);

  const q = busqueda.trim().toLowerCase();
  const lista = conversaciones.filter(
    (c) =>
      (!soloSinLeer || c.estado === "sinLeer") && (!q || [c.asunto, c.curso ?? "", ...c.mensajes.map((m) => `${m.texto} ${m.autor}`)].some((x) => x.toLowerCase().includes(q))),
  );
  const sinLeer = conversaciones.filter((c) => c.estado === "sinLeer").length;
  const puedeNuevo = rol === "alumno" && cursos.length > 0;
  const panelAbierto = Boolean(actual) || seleccion === "nuevo";

  return (
    <div>
      <div className={panelAbierto ? "hidden lg:block" : ""}>
        <LeyendaEstados />
      </div>
      <div className="grid h-[calc(100dvh-12rem)] min-h-[32rem] grid-cols-[minmax(0,1fr)] overflow-hidden rounded-xl bg-white shadow-sm ring-1 ring-slate-200 lg:grid-cols-[22rem_minmax(0,1fr)]">
        {/* Lista de conversaciones */}
        <aside className={`flex min-h-0 min-w-0 flex-col border-slate-200 lg:border-r ${panelAbierto ? "hidden lg:flex" : "flex"}`}>
          <div className="space-y-2 border-b border-slate-100 p-3">
            {puedeNuevo && (
              <button
                type="button"
                onClick={() => setSeleccion("nuevo")}
                className="flex w-full items-center justify-center gap-2 rounded-full bg-[#1fa855] px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-[#178f47]"
              >
                ✏️ {tc.nuevo}
              </button>
            )}
            <input
              type="search"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              placeholder={tc.buscar}
              aria-label={tc.buscar}
              className="w-full rounded-full bg-slate-100 px-4 py-2 text-sm outline-none focus:bg-white focus:ring-2 focus:ring-[#1fa855]"
            />
            <div className="flex gap-1.5">
              {[false, true].map((solo) => (
                <button
                  key={String(solo)}
                  type="button"
                  aria-pressed={soloSinLeer === solo}
                  onClick={() => setSoloSinLeer(solo)}
                  className={`rounded-full px-3 py-1 text-xs font-medium transition ${soloSinLeer === solo ? "bg-[#d9fdd3] text-[#0b5c2c]" : "bg-slate-100 text-slate-600 hover:bg-slate-200"}`}
                >
                  {solo ? `${ta.filtros.sinLeer}${sinLeer ? ` (${sinLeer})` : ""}` : ta.filtros.todos}
                </button>
              ))}
            </div>
          </div>
          <ul className="min-h-0 flex-1 overflow-y-auto">
            {conversaciones.length === 0 ? (
              <li className="p-5 text-sm text-slate-500">{vacio}</li>
            ) : lista.length === 0 ? (
              <li className="p-5 text-sm text-slate-500">{tc.ningunaBusqueda}</li>
            ) : (
              lista.map((c) => (
                <li key={c.id}>
                  <FilaConversacion c={c} activa={actual?.id === c.id} onAbrir={() => abrir(c)} hoy={hoy} rol={rol} />
                </li>
              ))
            )}
          </ul>
        </aside>

        {/* Conversación abierta */}
        <section className={`min-h-0 min-w-0 flex-col ${panelAbierto ? "flex" : "hidden lg:flex"}`}>
          {actual ? (
            <PanelConversacion key={actual.id} c={actual} rol={rol} hoy={hoy} onVolver={() => setSeleccion(null)} />
          ) : seleccion === "nuevo" ? (
            <NuevaConversacion cursos={cursos} onVolver={() => setSeleccion(null)} onEnviado={(id) => setSeleccion(id)} />
          ) : (
            <div
              className="flex flex-1 flex-col items-center justify-center gap-3 p-8 text-center text-sm text-slate-500"
              style={{ backgroundImage: PARED, backgroundColor: "#efeae2" }}
            >
              <span className="text-5xl" aria-hidden>
                💬
              </span>
              <p className="max-w-xs rounded-lg bg-white/80 px-4 py-2 shadow-sm">{tc.elige}</p>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

function iniciales(texto: string) {
  return (
    texto
      .replace(/[^\p{L}\p{N} ]/gu, " ")
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase())
      .join("") || "•"
  );
}

function Avatar({ texto, chico = false }: { texto: string; chico?: boolean }) {
  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-tinta-500 to-tinta-700 font-semibold text-white ${chico ? "h-9 w-9 text-xs" : "h-11 w-11 text-sm"}`}
      aria-hidden
    >
      {iniciales(texto)}
    </span>
  );
}

/** Con quién es la conversación, según quién mira. */
function contraparte(c: Conversacion, rol: Rol, ta: TextosAvisos): string {
  if (rol === "alumno") return c.mensajes.find((m) => !m.mio)?.autor || ta.tuProfesor;
  const autores = [...new Set(c.mensajes.filter((m) => !m.mio).map((m) => m.autor))];
  if (autores.length) return autores.join(", ");
  const d = c.mensajes[0].destino;
  if (d.tipo === "grupo") return ta.chat.paraTodos;
  if (d.tipo === "equipo") return formato(ta.paraEquipo, { nombre: d.nombre });
  if (d.tipo === "alumnos") return d.nombres.length <= 2 ? d.nombres.join(", ") : formato(ta.paraAlumnosN, { n: d.nombres.length });
  return ta.paraProfesor;
}

function resumenMensaje(m: AvisoVista, ta: TextosAvisos) {
  const calcomania = leerCalcomania(m.texto);
  if (calcomania) return `🐶 ${ta.chat.calcomania}`;
  if (m.texto) return m.texto.replace(/\s+/g, " ");
  const n = m.anexos.length;
  const imagen = m.anexos.every((x) => x.clase === "imagen");
  return `${imagen ? "📷" : "📎"} ${formato(n === 1 ? ta.anexos1 : ta.anexosN, { n })}`;
}

function FilaConversacion({ c, activa, onAbrir, hoy, rol }: { c: Conversacion; activa: boolean; onAbrir: () => void; hoy: string; rol: Rol }) {
  const { t, locale } = useTextos();
  const ta = t.avisos;
  const quien = contraparte(c, rol, ta);
  const titulo = c.asunto || quien;
  const u = c.ultimo;
  return (
    <button
      type="button"
      onClick={onAbrir}
      aria-current={activa ? "true" : undefined}
      className={`flex w-full items-center gap-3 border-b border-slate-100 px-3 py-2.5 text-left transition ${activa ? "bg-slate-100" : "hover:bg-slate-50"}`}
    >
      <span className="relative">
        <Avatar texto={c.curso ?? quien} />
        <LedEstado estado={c.estado} className="absolute -right-0.5 -bottom-0.5" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-baseline gap-2">
          <span className={`min-w-0 flex-1 truncate text-[15px] ${c.sinLeer ? "font-semibold text-slate-900" : "font-medium text-slate-800"}`}>{titulo}</span>
          <span className={`shrink-0 text-[11px] ${c.sinLeer ? "font-semibold text-[#1fa855]" : "text-slate-400"}`}>{cuando(u.enviadoEn, locale, hoy, ta.chat)}</span>
        </span>
        <span className="block truncate text-[11px] text-slate-500">
          {c.curso && <span className="font-semibold tracking-wide text-tinta-600 uppercase">{c.curso}</span>}
          {c.curso && c.asunto && " · "}
          {c.asunto ? quien : ""}
        </span>
        <span className="mt-0.5 flex items-center gap-2">
          <span className="min-w-0 flex-1 truncate text-sm text-slate-500">
            {u.mio && (
              <>
                <Palomitas
                  leido={Boolean(u.leidoProfesor) || (u.lectura ? u.lectura.leidos === u.lectura.total && u.lectura.total > 0 : false)}
                  parcial={Boolean(u.lectura?.leidos)}
                />{" "}
              </>
            )}
            {u.automatico && "🔔 "}
            {resumenMensaje(u, ta)}
          </span>
          {c.sinLeer > 0 && (
            <span className="min-w-[1.25rem] shrink-0 rounded-full bg-[#1fa855] px-1.5 text-center text-[11px] leading-5 font-semibold text-white">{c.sinLeer}</span>
          )}
        </span>
      </span>
    </button>
  );
}

function PanelConversacion({ c, rol, hoy, onVolver }: { c: Conversacion; rol: Rol; hoy: string; onVolver: () => void }) {
  const { t, locale } = useTextos();
  const ta = t.avisos;
  const tc = ta.chat;
  const fin = useRef<HTMLDivElement>(null);
  const [respuesta, setRespuesta] = useState<AvisoVista | undefined>();
  const quien = contraparte(c, rol, ta);
  const ayer = diaAnterior(hoy);
  const destino = destinoRespuesta(c, respuesta, rol === "alumno" ? "profesor" : undefined);
  const nombres = new Set(c.mensajes.filter((m) => !m.mio).map((m) => m.autor));
  const variosAutores = rol === "profesor" && nombres.size > 1;
  const estadoTexto = c.estado === "contestado" ? tc.estados.contestado : c.estado === "leido" ? tc.estados.leido : tc.estados.sinLeer;

  useEffect(() => {
    // Se baja al último mensaje sin mover la página (scrollIntoView también movería la ventana).
    const caja = fin.current;
    if (caja) caja.scrollTop = caja.scrollHeight;
  }, [c.mensajes.length]);

  return (
    <>
      <header className="flex items-center gap-3 border-b border-slate-200 bg-slate-50 px-3 py-2">
        <button type="button" onClick={onVolver} className="rounded-full p-1.5 text-slate-600 hover:bg-slate-200 lg:hidden" aria-label={tc.volver}>
          ←
        </button>
        <Avatar texto={c.curso ?? quien} chico />
        <div className="min-w-0 flex-1">
          <p className="truncate font-semibold text-slate-900">{c.asunto || quien}</p>
          <p className="truncate text-xs text-slate-500">
            {c.curso ? `${c.curso} · ` : ""}
            {quien}
          </p>
        </div>
        <span className="flex shrink-0 items-center gap-1.5 rounded-full bg-white px-2.5 py-1 text-[11px] font-medium text-slate-600 ring-1 ring-slate-200">
          <LedEstado estado={c.estado} />
          <span className="hidden sm:inline">{estadoTexto}</span>
        </span>
      </header>
      <div ref={fin} className="min-h-0 flex-1 overflow-x-hidden overflow-y-auto px-3 py-4 sm:px-8" style={{ backgroundImage: PARED, backgroundColor: "#efeae2" }}>
        <ol className="space-y-1.5">
          {c.mensajes.map((m, i) => {
            const dia = diaLocal(m.enviadoEn, ZONA_HORARIA);
            const previo = c.mensajes[i - 1];
            const separador = !previo || diaLocal(previo.enviadoEn, ZONA_HORARIA) !== dia;
            const seguido = !separador && previo && previo.mio === m.mio && previo.autor === m.autor;
            const citado = m.respondeAId && m.respondeAId !== previo?.id ? c.mensajes.find((x) => x.id === m.respondeAId) : undefined;
            return (
              <li key={m.id}>
                {separador && (
                  <p className="my-3 text-center">
                    <span className="rounded-lg bg-white/90 px-3 py-1 text-xs font-medium text-slate-600 shadow-sm">{etiquetaDia(dia, hoy, ayer, tc, locale)}</span>
                  </p>
                )}
                <Globo m={m} seguido={Boolean(seguido)} citado={citado} raiz={i === 0} variosAutores={variosAutores} onResponder={setRespuesta} rol={rol} />
              </li>
            );
          })}
        </ol>
      </div>
      {destino ? (
        <Redactor
          grupoId={c.grupoId}
          destino={destino.destino}
          respondeA={destino.respondeA}
          asunto={c.asunto ? formato(ta.re, { asunto: c.asunto }).slice(0, MAX_ASUNTO) : ""}
          respondiendo={respuesta ? (respuesta.mio ? tc.tus : respuesta.autor) : undefined}
          citaTexto={respuesta ? resumenMensaje(respuesta, ta) : undefined}
          onCancelarRespuesta={() => setRespuesta(undefined)}
          onEnviado={() => setRespuesta(undefined)}
        />
      ) : (
        <p className="border-t border-slate-200 bg-slate-50 px-4 py-3 text-center text-xs text-slate-500">{tc.sinRespuesta}</p>
      )}
    </>
  );
}

function Globo({
  m,
  seguido,
  citado,
  raiz,
  variosAutores,
  onResponder,
  rol,
}: {
  m: AvisoVista;
  seguido: boolean;
  citado?: AvisoVista;
  raiz: boolean;
  variosAutores: boolean;
  onResponder: (m: AvisoVista) => void;
  rol: Rol;
}) {
  const { t, locale } = useTextos();
  const ta = t.avisos;
  const tc = ta.chat;
  const router = useRouter();
  const [pendiente, iniciar] = useTransition();
  const [error, setError] = useState("");
  const calcomania = !m.anexos.length ? leerCalcomania(m.texto) : undefined;
  const puedeResponder = !m.mio ? Boolean(m.responder) || rol === "alumno" : Boolean(m.reenviar);
  const leidoTodo = m.lectura ? m.lectura.total > 0 && m.lectura.leidos === m.lectura.total : Boolean(m.leidoProfesor);

  function borrar() {
    if (!window.confirm(ta.confirmarBorrar)) return;
    iniciar(async () => {
      try {
        await borrarAviso(m.id);
        router.refresh();
      } catch {
        setError(ta.noSeBorro);
      }
    });
  }

  const pie = (
    <span className="ml-3 inline-flex translate-y-1 items-center gap-1 float-right text-[11px] text-slate-500">
      {hora(m.enviadoEn, locale)}
      {m.mio && <Palomitas leido={leidoTodo} parcial={Boolean(m.lectura?.leidos)} />}
    </span>
  );

  return (
    <div className={`group flex ${m.mio ? "justify-end" : "justify-start"} ${seguido ? "" : "pt-1.5"} ${pendiente ? "opacity-60" : ""}`}>
      <div className={`flex max-w-[85%] items-end gap-1 sm:max-w-[70%] ${m.mio ? "flex-row-reverse" : ""}`}>
        {calcomania ? (
          <div className="relative">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`/pascal/${calcomania}.webp`} alt={tc.calcomania} className="h-32 w-32 object-contain drop-shadow" />
            <span className="absolute right-1 bottom-1 rounded-full bg-black/40 px-1.5 text-[11px] text-white">
              {hora(m.enviadoEn, locale)} {m.mio && <Palomitas leido={leidoTodo} parcial={Boolean(m.lectura?.leidos)} />}
            </span>
          </div>
        ) : (
          <div
            className={`relative min-w-[5rem] rounded-lg px-2.5 pt-1.5 pb-2 text-[15px] leading-snug text-slate-900 shadow-sm ${
              m.mio ? "bg-[#d9fdd3]" : "bg-white"
            } ${seguido ? "" : m.mio ? "rounded-tr-none" : "rounded-tl-none"}`}
          >
            {!seguido && (
              <svg viewBox="0 0 8 13" className={`absolute top-0 h-[13px] w-2 ${m.mio ? "-right-2 text-[#d9fdd3]" : "-left-2 -scale-x-100 text-white"}`} aria-hidden>
                <path d="M0 0h8L1 9.5C.4 10.3 0 9.8 0 9z" fill="currentColor" />
              </svg>
            )}
            {!m.mio && !seguido && (variosAutores || rol === "alumno") && m.autor && <p className="mb-0.5 text-xs font-semibold text-tinta-700">{m.autor}</p>}
            {m.automatico && (
              <p className="mb-1 inline-block rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-800">🔔 {t.asesorias.recordatorio.automatico}</p>
            )}
            {citado && (
              <div className={`mb-1.5 rounded-md border-l-4 px-2 py-1 text-xs ${m.mio ? "border-[#1fa855] bg-[#c6efc0]" : "border-tinta-500 bg-slate-100"}`}>
                <p className="font-semibold text-tinta-700">{citado.mio ? tc.tus : citado.autor}</p>
                <p className="line-clamp-2 text-slate-600">{resumenMensaje(citado, ta)}</p>
              </div>
            )}
            {raiz && m.asunto && <p className="mb-0.5 font-semibold">{m.asunto}</p>}
            {m.anexos.length > 0 && <Anexos anexos={m.anexos} />}
            {m.texto && (
              <p className="break-words whitespace-pre-wrap">
                <ConLigas texto={m.texto} />
              </p>
            )}
            {pie}
            {m.lectura && m.lectura.total > 0 && (
              <details className="clear-both mt-1 text-[11px] text-slate-600">
                <summary className="cursor-pointer list-none text-right font-medium text-sky-700 hover:underline [&::-webkit-details-marker]:hidden">
                  {formato(tc.leidoPorN, {
                    l: m.lectura.leidos,
                    n: m.lectura.total,
                  })}
                </summary>
                <div className="mt-1 grid gap-2 rounded-md bg-white/70 p-2 sm:grid-cols-2">
                  <div>
                    <p className="font-semibold text-acierto">✓ {ta.leyeron}</p>
                    <ul>
                      {m.lectura.quienLeyo.map((x, i) => (
                        <li key={i}>
                          {x.nombre} <span className="text-slate-400">· {x.fecha}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <p className="font-semibold text-aviso">○ {ta.faltan}</p>
                    <ul>
                      {m.lectura.pendientes.map((x, i) => (
                        <li key={i}>{x}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              </details>
            )}
            {error && <p className="clear-both mt-1 text-xs text-error">{error}</p>}
          </div>
        )}
        <div className="flex shrink-0 flex-col gap-0.5 opacity-60 transition group-hover:opacity-100 sm:opacity-0 sm:group-focus-within:opacity-100">
          {puedeResponder && (
            <button
              type="button"
              onClick={() => onResponder(m)}
              title={tc.responderEste}
              aria-label={tc.responderEste}
              className="rounded-full bg-white/80 p-1 text-xs text-slate-600 shadow-sm hover:bg-white"
            >
              ↩︎
            </button>
          )}
          {m.puedeBorrar && (
            <button
              type="button"
              onClick={borrar}
              disabled={pendiente}
              title={tc.borrar}
              aria-label={tc.borrar}
              className="rounded-full bg-white/80 p-1 text-xs text-error shadow-sm hover:bg-white"
            >
              🗑
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

/** Anexos dentro del globo: imágenes y video a la vista; el resto, con su ícono y la descarga. */
function Anexos({ anexos }: { anexos: AnexoContenido[] }) {
  const tc = useTextos().t.avisos.chat;
  return (
    <div className="mb-1 space-y-1.5">
      {anexos.map((x) => {
        const url = `/api/archivos/${x.ruta}`;
        if (x.clase === "imagen")
          return (
            <figure key={x.ruta} className="overflow-hidden rounded-md">
              <a href={url} target="_blank" rel="noopener" title={tc.verImagen}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={url} alt={x.nombre} loading="lazy" className="max-h-72 w-full rounded-md bg-slate-100 object-cover" />
              </a>
              <figcaption className="mt-0.5 flex justify-end">
                <a href={url} download={x.nombre} className="text-[11px] font-medium text-sky-700 hover:underline">
                  ⬇ {tc.descargar}
                </a>
              </figcaption>
            </figure>
          );
        if (x.clase === "video") return <video key={x.ruta} controls playsInline preload="metadata" src={url} className="max-h-72 w-full rounded-md bg-black" />;
        if (x.clase === "audio") return <audio key={x.ruta} controls preload="metadata" src={url} className="w-full min-w-[14rem]" />;
        return (
          <div key={x.ruta} className="flex items-center gap-2.5 rounded-md bg-black/5 p-2">
            <span className="text-2xl" aria-hidden>
              {ICONO_ARCHIVO[x.clase] ?? "📄"}
            </span>
            <a href={url} target="_blank" rel="noopener" className="min-w-0 flex-1 hover:underline">
              <span className="block truncate text-sm font-medium">{x.nombre}</span>
              <span className="block text-[11px] text-slate-500 uppercase">
                {x.nombre.split(".").at(-1)} {tamano(x.bytes) && `· ${tamano(x.bytes)}`}
              </span>
            </a>
            <a
              href={url}
              download={x.nombre}
              title={tc.descargar}
              aria-label={`${tc.descargar} ${x.nombre}`}
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full ring-1 ring-slate-300 hover:bg-white"
            >
              ⬇
            </a>
          </div>
        );
      })}
    </div>
  );
}

function NuevaConversacion({ cursos, onVolver, onEnviado }: { cursos: { id: string; nombre: string }[]; onVolver: () => void; onEnviado: (id: string) => void }) {
  const tc = useTextos().t.avisos.chat;
  const [curso, setCurso] = useState(cursos[0]?.id ?? "");
  const [asunto, setAsunto] = useState("");
  return (
    <>
      <header className="flex items-center gap-3 border-b border-slate-200 bg-slate-50 px-3 py-2">
        <button type="button" onClick={onVolver} className="rounded-full p-1.5 text-slate-600 hover:bg-slate-200" aria-label={tc.volver}>
          ←
        </button>
        <p className="font-semibold text-slate-900">✏️ {tc.nuevo}</p>
      </header>
      <div className="flex min-h-0 flex-1 flex-col justify-end gap-3 overflow-y-auto p-4" style={{ backgroundImage: PARED, backgroundColor: "#efeae2" }}>
        <div className="mx-auto w-full max-w-md space-y-3 rounded-xl bg-white/95 p-4 shadow-sm">
          <p className="text-sm text-slate-600">{tc.nuevoAyuda}</p>
          {cursos.length > 1 && (
            <label className="block text-sm">
              <span className="font-medium text-slate-700">{tc.nuevoCurso}</span>
              <select value={curso} onChange={(e) => setCurso(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm">
                {cursos.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.nombre}
                  </option>
                ))}
              </select>
            </label>
          )}
          <label className="block text-sm">
            <span className="font-medium text-slate-700">{tc.nuevoAsunto}</span>
            <input value={asunto} maxLength={MAX_ASUNTO} onChange={(e) => setAsunto(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
          </label>
        </div>
      </div>
      <Redactor grupoId={curso} destino="profesor" asunto={asunto} onEnviado={(id) => id && onEnviado(id)} />
    </>
  );
}

/** Barra para escribir: emojis, calcomanías, anexos (también pegando una imagen) y enviar. */
function Redactor({
  grupoId,
  destino,
  respondeA,
  asunto,
  respondiendo,
  citaTexto,
  onCancelarRespuesta,
  onEnviado,
}: {
  grupoId: string;
  destino: string;
  respondeA?: string;
  asunto: string;
  respondiendo?: string;
  citaTexto?: string;
  onCancelarRespuesta?: () => void;
  onEnviado?: (id?: string) => void;
}) {
  const ta = useTextos().t.avisos;
  const tc = ta.chat;
  const router = useRouter();
  const errorArchivos = useErrorArchivos();
  const area = useRef<HTMLTextAreaElement>(null);
  const archivo = useRef<HTMLInputElement>(null);
  const [texto, setTexto] = useState("");
  const [archivos, setArchivos] = useState<File[]>([]);
  const [panel, setPanel] = useState<"emojis" | "calcomanias" | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState("");
  const vistasPrevias = useMemo(() => archivos.map((f) => (f.type.startsWith("image/") ? URL.createObjectURL(f) : "")), [archivos]);
  useEffect(() => () => vistasPrevias.forEach((u) => u && URL.revokeObjectURL(u)), [vistasPrevias]);

  // Crece con el texto hasta 6 renglones.
  useEffect(() => {
    const el = area.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 150)}px`;
  }, [texto]);

  function agregar(lista: File[]) {
    if (!lista.length) return;
    setArchivos((a) => [...a, ...lista].slice(0, MAX_ANEXOS_AVISO + 1));
    setError("");
  }

  function ponerEmoji(e: string) {
    const el = area.current;
    const ini = el?.selectionStart ?? texto.length;
    const fin = el?.selectionEnd ?? texto.length;
    const nuevo = `${texto.slice(0, ini)}${e}${texto.slice(fin)}`.slice(0, MAX_TEXTO);
    setTexto(nuevo);
    requestAnimationFrame(() => {
      el?.focus();
      el?.setSelectionRange(ini + e.length, ini + e.length);
    });
  }

  async function enviar(contenido = texto, adjuntos = archivos) {
    if (enviando) return;
    if (!contenido.trim() && !adjuntos.length) return;
    const problema = adjuntos.length ? errorArchivos(adjuntos, MAX_ANEXOS_AVISO) : "";
    if (problema) {
      setError(problema);
      return;
    }
    setEnviando(true);
    setError("");
    const datos = new FormData();
    datos.set("grupoId", grupoId);
    datos.set("destino", destino);
    datos.set("asunto", asunto);
    datos.set("texto", contenido);
    if (respondeA) datos.set("respondeA", respondeA);
    adjuntos.forEach((f) => datos.append("archivos", f));
    try {
      const r = await fetch("/api/avisos", { method: "POST", body: datos });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.error || ta.noSeEnvio);
      setTexto("");
      setArchivos([]);
      setPanel(null);
      onEnviado?.(j.id);
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : ta.noSeEnvio);
    } finally {
      setEnviando(false);
    }
  }

  function teclas(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      enviar();
    }
  }

  function pegar(e: ClipboardEvent<HTMLTextAreaElement>) {
    const imagenes = Array.from(e.clipboardData.files).filter((f) => f.type.startsWith("image/"));
    if (imagenes.length) {
      e.preventDefault();
      agregar(imagenes);
    }
  }

  const boton = (activo: boolean) => `flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-xl transition ${activo ? "bg-slate-200" : "hover:bg-slate-200"}`;

  return (
    <div className="border-t border-slate-200 bg-[#f0f2f5]">
      {respondiendo && (
        <div className="mx-3 mt-2 flex items-start gap-2 rounded-lg border-l-4 border-[#1fa855] bg-white px-3 py-1.5 text-xs">
          <div className="min-w-0 flex-1">
            <p className="font-semibold text-[#0b5c2c]">{formato(tc.responderA, { nombre: respondiendo })}</p>
            {citaTexto && <p className="truncate text-slate-500">{citaTexto}</p>}
          </div>
          <button type="button" onClick={onCancelarRespuesta} aria-label={tc.cancelarRespuesta} title={tc.cancelarRespuesta} className="text-slate-500 hover:text-slate-800">
            ✕
          </button>
        </div>
      )}
      {panel && (
        <div className="mx-3 mt-2 max-h-56 overflow-y-auto rounded-xl bg-white p-2 shadow-sm ring-1 ring-slate-200">
          {panel === "emojis" ? (
            <div className="grid grid-cols-8 gap-0.5 sm:grid-cols-12">
              {EMOJIS.map((e) => (
                <button key={e} type="button" onClick={() => ponerEmoji(e)} className="rounded-md p-1 text-2xl leading-none hover:bg-slate-100" aria-label={e}>
                  {e}
                </button>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
              {CALCOMANIAS.map((c: Calcomania) => (
                <button
                  key={c}
                  type="button"
                  disabled={enviando}
                  onClick={() => enviar(textoCalcomania(c), [])}
                  className="rounded-lg p-1 hover:bg-slate-100"
                  title={tc.calcomania}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={`/pascal/${c}.webp`} alt={`${tc.calcomania}: ${c}`} className="mx-auto h-20 w-20 object-contain" />
                </button>
              ))}
            </div>
          )}
        </div>
      )}
      {archivos.length > 0 && (
        <ul className="mx-3 mt-2 flex flex-wrap gap-2">
          {archivos.map((f, i) => (
            <li key={`${f.name}-${i}`} className="relative flex items-center gap-2 rounded-lg bg-white p-1.5 pr-7 text-xs shadow-sm ring-1 ring-slate-200">
              {vistasPrevias[i] ? (
                <>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={vistasPrevias[i]} alt="" className="h-12 w-12 rounded object-cover" />
                </>
              ) : (
                <span className="text-2xl" aria-hidden>
                  {ICONO_ARCHIVO[claseDeArchivo(f.name, f.type) ?? ""] ?? "📄"}
                </span>
              )}
              <span className="max-w-[10rem] truncate">{f.name}</span>
              <button
                type="button"
                onClick={() => setArchivos(archivos.filter((_, j) => j !== i))}
                aria-label={`${tc.quitar} ${f.name}`}
                className="absolute top-1 right-1 rounded-full px-1 text-slate-500 hover:bg-slate-100 hover:text-slate-800"
              >
                ✕
              </button>
            </li>
          ))}
        </ul>
      )}
      {error && <p className="mx-3 mt-2 rounded-lg bg-error-suave px-3 py-1.5 text-xs text-error">{error}</p>}
      <div className="flex items-end gap-1 p-2">
        <button
          type="button"
          className={boton(panel === "emojis")}
          onClick={() => setPanel(panel === "emojis" ? null : "emojis")}
          aria-label={tc.emojis}
          title={tc.emojis}
          aria-pressed={panel === "emojis"}
        >
          😊
        </button>
        <button
          type="button"
          className={boton(panel === "calcomanias")}
          onClick={() => setPanel(panel === "calcomanias" ? null : "calcomanias")}
          aria-label={tc.calcomanias}
          title={tc.calcomanias}
          aria-pressed={panel === "calcomanias"}
        >
          🐶
        </button>
        <button type="button" className={boton(false)} onClick={() => archivo.current?.click()} aria-label={tc.adjuntar} title={`${tc.adjuntar}. ${tc.pegaImagen}`}>
          📎
        </button>
        <input
          ref={archivo}
          type="file"
          multiple
          accept={ACEPTA_ARCHIVOS}
          className="sr-only"
          tabIndex={-1}
          onChange={(e) => {
            agregar(Array.from(e.target.files ?? []));
            e.target.value = "";
          }}
        />
        <textarea
          ref={area}
          rows={1}
          value={texto}
          maxLength={MAX_TEXTO}
          onChange={(e) => setTexto(e.target.value)}
          onKeyDown={teclas}
          onPaste={pegar}
          placeholder={tc.escribe}
          aria-label={tc.escribe}
          className="max-h-[150px] min-h-10 min-w-0 flex-1 resize-none rounded-2xl border-0 bg-white px-4 py-2.5 text-[15px] leading-snug shadow-sm outline-none focus:ring-2 focus:ring-[#1fa855]"
        />
        <button
          type="button"
          onClick={() => enviar()}
          disabled={enviando || (!texto.trim() && !archivos.length)}
          aria-label={tc.enviar}
          title={tc.enviar}
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#1fa855] text-white shadow-sm transition hover:bg-[#178f47] disabled:opacity-50"
        >
          {enviando ? (
            <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" aria-hidden />
          ) : (
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor" aria-hidden>
              <path d="M3.4 20.4 21 12 3.4 3.6 3.4 10l12.6 2-12.6 2z" />
            </svg>
          )}
        </button>
      </div>
    </div>
  );
}
