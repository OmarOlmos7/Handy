"use client";

// Avisos como chat: a la izquierda, las conversaciones con un LED de estado (azul, amarillo o rojo);
// a la derecha, la conversación completa en globos (los propios en verde claro, del lado derecho),
// con los anexos para ver o descargar, emojis, calcomanías de Pascal e imágenes (memes). Al abrir una
// conversación se marcan como leídos sus mensajes.
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, useTransition, type ClipboardEvent, type KeyboardEvent, type ReactNode } from "react";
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
export function LeyendaEstados({ compacta = false }: { compacta?: boolean }) {
  const te = useTextos().t.avisos.chat.estados;
  const filas: [EstadoConversacion, string, string][] = [
    ["contestado", te.contestado, te.contestadoAyuda],
    ["leido", te.leido, te.leidoAyuda],
    ["sinLeer", te.sinLeer, te.sinLeerAyuda],
  ];
  return (
    <div className={compacta ? "" : "mb-4 rounded-xl bg-white px-4 py-3 shadow-sm ring-1 ring-slate-200"}>
      <p className="mb-2 text-xs font-semibold tracking-wide text-slate-500 uppercase">{te.titulo}</p>
      <ul className={`grid gap-2 ${compacta ? "" : "sm:grid-cols-3"}`}>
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

/** Cursos a los que el profesor puede escribir un aviso nuevo, con sus alumnos y equipos. */
export interface CursoDestino {
  id: string;
  nombre: string;
  alumnos: { matricula: string; nombre: string }[];
  equipos: { valor: string; nombre: string; proyecto: string; n: number }[];
}

/** Destinatario de la franja de arriba: un grupo, un equipo, un alumno o el profesor. */
interface Contacto {
  clave: string;
  nombre: string;
  detalle?: string;
  icono?: string;
  sinLeer: number;
  ultimo: string;
}

/** A quién va (o de quién viene) cada conversación, para agruparlas como contactos. */
function contactosDe(c: Conversacion, rol: Rol, ta: TextosAvisos): Omit<Contacto, "sinLeer" | "ultimo">[] {
  const g = c.grupoId;
  if (rol === "alumno") return [{ clave: `p:${g}`, nombre: contraparte(c, rol, ta), detalle: c.curso, icono: "👩‍🏫" }];
  const raiz = c.mensajes[0];
  if (!raiz.mio) return [{ clave: `a:${g}:${raiz.autor}`, nombre: raiz.autor, detalle: c.curso }];
  const d = raiz.destino;
  if (d.tipo === "grupo") return [{ clave: `g:${g}`, nombre: c.curso ?? ta.chat.redactar.todoGrupoDe, detalle: c.curso ? ta.chat.redactar.todoGrupoDe : undefined, icono: "👥" }];
  if (d.tipo === "equipo") return [{ clave: `e:${g}:${d.nombre}`, nombre: d.nombre, detalle: c.curso, icono: "🧩" }];
  if (d.tipo === "alumnos") return d.nombres.map((n) => ({ clave: `a:${g}:${n}`, nombre: n, detalle: c.curso }));
  return [];
}

/**
 * Chat de avisos. `rol` dice quién mira (el alumno siempre escribe a su profesor). Arriba, los
 * destinatarios como contactos; a la izquierda, las conversaciones; a la derecha, la conversación
 * abierta o, sin ninguna, la línea para escribir un aviso nuevo (Para, mensaje y +). El profesor manda
 * `destinos` (sus cursos con alumnos y equipos); el alumno, `cursos`.
 */
export function ChatAvisos({
  avisos,
  rol,
  vacio,
  cursos = [],
  destinos = [],
  inicial,
}: {
  avisos: AvisoVista[];
  rol: Rol;
  vacio: string;
  cursos?: { id: string; nombre: string }[];
  destinos?: CursoDestino[];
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
  const [contacto, setContacto] = useState<string | null>(null);
  const [, iniciar] = useTransition();
  const hoy = diaLocal(new Date().toISOString(), ZONA_HORARIA);

  const actual = seleccion && seleccion !== "nuevo" ? conversaciones.find((c) => c.id === seleccion || c.mensajes.some((m) => m.id === seleccion)) : undefined;

  // Destinatarios (como contactos) y a qué conversaciones pertenece cada uno.
  const { contactos, clavesDe } = useMemo(() => {
    const mapa = new Map<string, Contacto>();
    const claves = new Map<string, string[]>();
    for (const c of conversaciones) {
      const lista = contactosDe(c, rol, ta);
      claves.set(
        c.id,
        lista.map((x) => x.clave),
      );
      for (const x of lista) {
        const previo = mapa.get(x.clave);
        if (previo) {
          previo.sinLeer += c.sinLeer;
          if (c.ultimo.enviadoEn > previo.ultimo) previo.ultimo = c.ultimo.enviadoEn;
        } else mapa.set(x.clave, { ...x, sinLeer: c.sinLeer, ultimo: c.ultimo.enviadoEn });
      }
    }
    return { contactos: [...mapa.values()].sort((a, b) => b.ultimo.localeCompare(a.ultimo)), clavesDe: claves };
  }, [conversaciones, rol, ta]);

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
      (!soloSinLeer || c.estado === "sinLeer") &&
      (!contacto || (clavesDe.get(c.id) ?? []).includes(contacto)) &&
      (!q || [c.asunto, c.curso ?? "", ...c.mensajes.map((m) => `${m.texto} ${m.autor}`)].some((x) => x.toLowerCase().includes(q))),
  );
  const sinLeer = conversaciones.filter((c) => c.estado === "sinLeer").length;
  const puedeNuevo = rol === "alumno" ? cursos.length > 0 : destinos.length > 0;
  const panelAbierto = Boolean(actual) || seleccion === "nuevo";

  return (
    <div>
      {contactos.length > 0 && (
        <FranjaContactos
          contactos={contactos}
          elegido={contacto}
          onElegir={(clave) => {
            setContacto(clave);
            if (panelAbierto) setSeleccion(null);
          }}
        />
      )}
      <div className="grid h-[calc(100dvh-19rem)] min-h-[28rem] grid-cols-[minmax(0,1fr)] overflow-hidden rounded-xl bg-white shadow-sm ring-1 ring-slate-200 lg:grid-cols-[22rem_minmax(0,1fr)]">
        {/* Lista de conversaciones */}
        <aside className={`flex min-h-0 min-w-0 flex-col border-slate-200 lg:border-r ${panelAbierto ? "hidden lg:flex" : "flex"}`}>
          <div className="space-y-2 border-b border-slate-100 p-3">
            <div className="flex items-center gap-1.5">
              <input
                type="search"
                value={busqueda}
                onChange={(e) => setBusqueda(e.target.value)}
                placeholder={tc.buscar}
                aria-label={tc.buscar}
                className="min-w-0 flex-1 rounded-full bg-slate-100 px-4 py-2 text-sm outline-none focus:bg-white focus:ring-2 focus:ring-[#1fa855]"
              />
              {puedeNuevo && (
                <button
                  type="button"
                  onClick={() => setSeleccion("nuevo")}
                  title={rol === "alumno" ? tc.nuevo : tc.redactar.nuevoAviso}
                  aria-label={rol === "alumno" ? tc.nuevo : tc.redactar.nuevoAviso}
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#1fa855] text-white shadow-sm transition hover:bg-[#178f47]"
                >
                  <svg viewBox="0 0 24 24" className="h-4.5 w-4.5" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                    <path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z" />
                  </svg>
                </button>
              )}
            </div>
            <div className="flex items-center gap-1.5">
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
              <details className="relative ml-auto">
                <summary
                  className="flex h-7 w-7 cursor-pointer list-none items-center justify-center rounded-full text-sm text-slate-500 hover:bg-slate-100 [&::-webkit-details-marker]:hidden"
                  title={tc.redactar.colores}
                  aria-label={tc.redactar.colores}
                >
                  ⓘ
                </summary>
                <div className="absolute right-0 z-20 mt-1 w-64 rounded-xl bg-white p-3 shadow-lg ring-1 ring-slate-200">
                  <LeyendaEstados compacta />
                </div>
              </details>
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

        {/* Conversación abierta o, sin ninguna, un aviso nuevo */}
        <section className={`min-h-0 min-w-0 flex-col ${panelAbierto ? "flex" : "hidden lg:flex"}`}>
          {actual ? (
            <PanelConversacion key={actual.id} c={actual} rol={rol} hoy={hoy} onVolver={() => setSeleccion(null)} />
          ) : puedeNuevo ? (
            <NuevoMensaje rol={rol} cursos={cursos} destinos={destinos} onVolver={() => setSeleccion(null)} onEnviado={(id) => setSeleccion(id)} />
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

/** Franja de destinatarios, como los contactos de un chat: al tocar uno, la lista muestra solo sus conversaciones. */
function FranjaContactos({ contactos, elegido, onElegir }: { contactos: Contacto[]; elegido: string | null; onElegir: (clave: string | null) => void }) {
  const tc = useTextos().t.avisos.chat;
  const ficha = (activo: boolean) =>
    `flex w-24 shrink-0 flex-col items-center gap-0.5 rounded-xl px-1 py-1 text-center transition ${activo ? "bg-[#d9fdd3]" : "hover:bg-slate-100"}`;
  return (
    <nav aria-label={tc.redactar.destinatarios} className="mb-3 flex items-center gap-2 rounded-xl bg-white px-2 py-1.5 shadow-sm ring-1 ring-slate-200">
      <p className="hidden shrink-0 pl-2 text-[11px] font-semibold tracking-wide text-slate-500 uppercase sm:block">{tc.redactar.destinatarios}</p>
      <ul className="flex min-w-0 flex-1 gap-1 overflow-x-auto">
        <li>
          <button type="button" aria-pressed={!elegido} onClick={() => onElegir(null)} className={ficha(!elegido)}>
            <span className="flex h-11 w-11 items-center justify-center rounded-full bg-slate-200 text-xl" aria-hidden>
              💬
            </span>
            <span className="w-full truncate text-xs font-medium text-slate-700">{tc.redactar.todosContactos}</span>
          </button>
        </li>
        {contactos.map((x) => (
          <li key={x.clave}>
            <button
              type="button"
              aria-pressed={elegido === x.clave}
              onClick={() => onElegir(elegido === x.clave ? null : x.clave)}
              className={ficha(elegido === x.clave)}
              title={x.detalle ? `${x.nombre} · ${x.detalle}` : x.nombre}
            >
              <span className="relative">
                {x.icono ? (
                  <span className="flex h-11 w-11 items-center justify-center rounded-full bg-gradient-to-br from-tinta-100 to-tinta-200 text-xl" aria-hidden>
                    {x.icono}
                  </span>
                ) : (
                  <span className="flex h-11 w-11 items-center justify-center rounded-full bg-gradient-to-br from-tinta-500 to-tinta-700 text-sm font-semibold text-white" aria-hidden>
                    {iniciales(x.nombre)}
                  </span>
                )}
                {x.sinLeer > 0 && (
                  <span className="absolute -top-0.5 -right-1 min-w-[1.15rem] rounded-full bg-[#1fa855] px-1 text-center text-[11px] leading-[1.15rem] font-semibold text-white ring-2 ring-white">
                    {x.sinLeer}
                  </span>
                )}
              </span>
              <span className="w-full truncate text-xs font-medium text-slate-800">{x.nombre}</span>
              {x.detalle && <span className="-mt-1 w-full truncate text-[10px] text-slate-500">{x.detalle}</span>}
            </button>
          </li>
        ))}
      </ul>
    </nav>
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

type Modo = "grupo" | "equipo" | "alumnos";

/**
 * Aviso nuevo, como un chat nuevo: la pared vacía y, abajo, la línea para escribir con "Para" (curso y
 * a quién va), el asunto opcional, el mensaje y el + para anexar. El alumno siempre escribe a su profesor.
 */
function NuevoMensaje({
  rol,
  cursos,
  destinos,
  onVolver,
  onEnviado,
}: {
  rol: Rol;
  cursos: { id: string; nombre: string }[];
  destinos: CursoDestino[];
  onVolver: () => void;
  onEnviado: (id: string) => void;
}) {
  const ta = useTextos().t.avisos;
  const tc = ta.chat;
  const tr = tc.redactar;
  const listaCursos = rol === "alumno" ? cursos : destinos;
  const [cursoId, setCursoId] = useState(listaCursos[0]?.id ?? "");
  const [modo, setModo] = useState<Modo>("grupo");
  const [equipo, setEquipo] = useState("");
  const [elegidos, setElegidos] = useState<string[]>([]);
  const [busqueda, setBusqueda] = useState("");
  const [asunto, setAsunto] = useState("");
  const [abiertoPara, setAbiertoPara] = useState(false);
  const opciones = destinos.find((d) => d.id === cursoId);
  const curso = listaCursos.find((c) => c.id === cursoId);
  const varios = listaCursos.length > 1;
  const equipoElegido = equipo || opciones?.equipos[0]?.valor || "";

  const destino =
    rol === "alumno" ? "profesor" : modo === "grupo" ? "grupo" : modo === "equipo" ? equipoElegido : elegidos.length ? `alumnos:${elegidos.join(",")}` : "";

  let resumen: string;
  if (rol === "alumno") resumen = `👩‍🏫 ${ta.alProfesor}`;
  else if (modo === "grupo") resumen = `👥 ${ta.todoGrupo} (${opciones?.alumnos.length ?? 0})`;
  else if (modo === "equipo") resumen = `🧩 ${opciones?.equipos.find((e) => e.valor === equipoElegido)?.nombre ?? ta.unEquipo}`;
  else {
    const nombres = (opciones?.alumnos ?? []).filter((a) => elegidos.includes(a.matricula)).map((a) => a.nombre);
    resumen = `👤 ${nombres.length === 0 ? ta.algunos : nombres.length <= 2 ? nombres.join(", ") : formato(ta.paraAlumnosN, { n: nombres.length })}`;
  }

  const visibles = (opciones?.alumnos ?? []).filter((a) => {
    const q = busqueda.trim().toLowerCase();
    return !q || a.nombre.toLowerCase().includes(q) || a.matricula.toLowerCase().includes(q);
  });

  function cambiarCurso(id: string) {
    setCursoId(id);
    setEquipo("");
    setElegidos([]);
  }

  const chip = (activo: boolean) =>
    `rounded-full px-3 py-1.5 text-sm font-medium ring-1 transition ${activo ? "bg-tinta-600 text-white ring-tinta-600" : "bg-white text-slate-700 ring-slate-300 hover:bg-slate-50"}`;
  const puedeElegir = rol === "profesor" || varios;

  const para = (
    <>
      {abiertoPara && puedeElegir && (
        <div className="mx-3 mt-2 max-h-72 space-y-3 overflow-y-auto rounded-xl bg-white p-3 shadow-sm ring-1 ring-slate-200">
          {varios && (
            <label className="block text-sm">
              <span className="font-medium text-slate-700">{tr.eligeCurso}</span>
              <select value={cursoId} onChange={(e) => cambiarCurso(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm">
                {listaCursos.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.nombre}
                  </option>
                ))}
              </select>
            </label>
          )}
          {rol === "profesor" && opciones && (
            <>
              <div className="flex flex-wrap gap-2" role="radiogroup" aria-label={ta.para}>
                <button type="button" role="radio" aria-checked={modo === "grupo"} className={chip(modo === "grupo")} onClick={() => setModo("grupo")}>
                  👥 {ta.todoGrupo} ({opciones.alumnos.length})
                </button>
                <button type="button" role="radio" aria-checked={modo === "equipo"} className={chip(modo === "equipo")} onClick={() => setModo("equipo")}>
                  🧩 {ta.unEquipo}
                </button>
                <button type="button" role="radio" aria-checked={modo === "alumnos"} className={chip(modo === "alumnos")} onClick={() => setModo("alumnos")}>
                  👤 {ta.algunos}
                </button>
              </div>
              {modo === "equipo" &&
                (opciones.equipos.length ? (
                  <label className="block text-sm">
                    <span className="text-slate-600">{ta.elegirEquipo}</span>
                    <select value={equipoElegido} onChange={(e) => setEquipo(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm">
                      {opciones.equipos.map((e) => (
                        <option key={e.valor} value={e.valor}>
                          {formato(ta.equipoDe, { equipo: e.nombre, proyecto: e.proyecto, n: e.n })}
                        </option>
                      ))}
                    </select>
                  </label>
                ) : (
                  <p className="rounded-lg bg-slate-50 p-3 text-sm text-slate-500">{ta.sinEquipos}</p>
                ))}
              {modo === "alumnos" && (
                <div className="rounded-lg ring-1 ring-slate-200">
                  <div className="flex flex-wrap items-center gap-2 border-b border-slate-100 p-2">
                    <input
                      type="search"
                      value={busqueda}
                      onChange={(e) => setBusqueda(e.target.value)}
                      placeholder={ta.buscar}
                      aria-label={ta.buscar}
                      className="min-w-0 flex-1 rounded-md border border-slate-300 px-2 py-1.5 text-sm"
                    />
                    <span className="text-xs text-slate-500">{formato(ta.elegidos, { n: elegidos.length })}</span>
                    <button type="button" className="text-xs font-medium text-tinta-700 hover:underline" onClick={() => setElegidos([...new Set([...elegidos, ...visibles.map((a) => a.matricula)])])}>
                      {ta.marcarTodos}
                    </button>
                    <button type="button" className="text-xs font-medium text-tinta-700 hover:underline" onClick={() => setElegidos([])}>
                      {ta.marcarNinguno}
                    </button>
                  </div>
                  <ul className="max-h-40 overflow-y-auto p-1">
                    {visibles.map((a) => (
                      <li key={a.matricula}>
                        <label className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-sm hover:bg-slate-50">
                          <input
                            type="checkbox"
                            checked={elegidos.includes(a.matricula)}
                            onChange={(e) => setElegidos(e.target.checked ? [...elegidos, a.matricula] : elegidos.filter((m) => m !== a.matricula))}
                          />
                          <span className="min-w-0 flex-1 truncate">{a.nombre}</span>
                        </label>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </>
          )}
          <div className="flex justify-end">
            <button type="button" onClick={() => setAbiertoPara(false)} className="rounded-full bg-[#1fa855] px-4 py-1.5 text-sm font-semibold text-white hover:bg-[#178f47]">
              {tr.listo}
            </button>
          </div>
        </div>
      )}
      <div className="mx-2 mt-2 flex flex-wrap items-center gap-2 text-sm">
        <span className="pl-1 font-semibold text-slate-600">{tr.para}</span>
        {puedeElegir ? (
          <button
            type="button"
            onClick={() => setAbiertoPara(!abiertoPara)}
            aria-expanded={abiertoPara}
            title={tr.cambiarPara}
            className="inline-flex max-w-full min-w-0 items-center gap-1.5 rounded-full bg-white px-3 py-1 font-medium text-slate-800 shadow-sm ring-1 ring-slate-200 hover:ring-[#1fa855]"
          >
            <span className="truncate">{resumen}</span>
            {varios && curso && <span className="truncate text-xs text-slate-500">· {curso.nombre}</span>}
            <span className="text-xs text-slate-400" aria-hidden>
              ▾
            </span>
          </button>
        ) : (
          <span className="rounded-full bg-white px-3 py-1 font-medium text-slate-800 shadow-sm ring-1 ring-slate-200">{resumen}</span>
        )}
        <input
          value={asunto}
          maxLength={MAX_ASUNTO}
          onChange={(e) => setAsunto(e.target.value)}
          placeholder={tr.asunto}
          aria-label={tr.asunto}
          className="min-w-[10rem] flex-1 rounded-full border-0 bg-white px-3 py-1 text-sm shadow-sm ring-1 ring-slate-200 outline-none focus:ring-2 focus:ring-[#1fa855]"
        />
      </div>
    </>
  );

  return (
    <>
      <header className="flex items-center gap-3 border-b border-slate-200 bg-slate-50 px-3 py-2">
        <button type="button" onClick={onVolver} className="rounded-full p-1.5 text-slate-600 hover:bg-slate-200 lg:hidden" aria-label={tc.volver}>
          ←
        </button>
        <p className="font-semibold text-slate-900">✏️ {rol === "alumno" ? tc.nuevo : tr.nuevoAviso}</p>
      </header>
      <div
        className="flex min-h-0 flex-1 flex-col items-center justify-center gap-3 p-8 text-center text-sm text-slate-500"
        style={{ backgroundImage: PARED, backgroundColor: "#efeae2" }}
      >
        <span className="text-5xl" aria-hidden>
          💬
        </span>
        <p className="max-w-xs rounded-lg bg-white/80 px-4 py-2 shadow-sm">{rol === "alumno" ? tr.empiezaAlumno : tr.empieza}</p>
      </div>
      <Redactor
        grupoId={cursoId}
        destino={destino}
        asunto={asunto}
        cabecera={para}
        onSinDestino={() => setAbiertoPara(true)}
        onEnviado={(id) => {
          setAsunto("");
          setElegidos([]);
          setAbiertoPara(false);
          if (id) onEnviado(id);
        }}
      />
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
  cabecera,
  onSinDestino,
}: {
  grupoId: string;
  destino: string;
  respondeA?: string;
  asunto: string;
  respondiendo?: string;
  citaTexto?: string;
  onCancelarRespuesta?: () => void;
  onEnviado?: (id?: string) => void;
  /** Lo que va arriba de la línea de escritura (en un aviso nuevo: "Para" y asunto). */
  cabecera?: ReactNode;
  /** Se llama si se intenta enviar sin destino elegido. */
  onSinDestino?: () => void;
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
    if (!destino) {
      setError(ta.errores.destino);
      onSinDestino?.();
      return;
    }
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
      {cabecera}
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
        <button
          type="button"
          className={`${boton(false)} text-slate-600`}
          onClick={() => archivo.current?.click()}
          aria-label={tc.redactar.agregar}
          title={`${tc.redactar.agregar}. ${tc.pegaImagen}`}
        >
          <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" aria-hidden>
            <path d="M12 5v14M5 12h14" />
          </svg>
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
