"use client";

// Guía de primer ingreso (pedido de Omar, 2026-12-21): cuadros de indicaciones paso a paso sobre una
// cortina de humo que cubre la pantalla y deja ver solo el elemento que el paso señala (marcado con
// `data-guia`). Arranca en el panel (Mis cursos); el último paso del panel entra al primer curso y
// ahí sigue con sus herramientas. Se apaga al terminar, con "Salir de la guía" o con el interruptor
// del primer cuadro; se vuelve a encender en Configuración (profesor) o Ajustes (alumno).
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, useTransition } from "react";
import { cambiarGuia } from "@/app/acciones-guia";
import { INICIO_GUIA, pasosDeEtapa, rutaCursoGuia, tramosNegritas, type EtapaGuia, type PasoGuia, type RolGuia } from "@/lib/guia";
import { Interruptor } from "./interruptor";

// Estado de esta pestaña del navegador: "ahora no" (pausa hasta la próxima sesión) y si ya entró al curso.
const avisos = new Set<() => void>();
function suscribir(aviso: () => void) {
  avisos.add(aviso);
  return () => avisos.delete(aviso);
}
function leerSesion(clave: string) {
  try {
    return sessionStorage.getItem(clave) ?? "";
  } catch {
    return "";
  }
}
function guardarSesion(clave: string, valor: string | null) {
  try {
    if (valor === null) sessionStorage.removeItem(clave);
    else sessionStorage.setItem(clave, valor);
  } catch {
    // Sin almacenamiento (modo privado): dura mientras la página siga abierta.
  }
  avisos.forEach((a) => a());
}

/** Quita el "ahora no" de esta pestaña para que la guía vuelva a salir desde el principio. */
export function reiniciarGuia(rol: RolGuia) {
  guardarSesion(`guia-curso-${rol}`, null);
  guardarSesion(`guia-pausa-${rol}`, null);
}

/** Elemento señalado por el paso (el primero que se vea en pantalla). */
function buscarObjetivo(objetivo: string | undefined): HTMLElement | null {
  if (!objetivo) return null;
  const selector = objetivo === "tarjeta-curso" ? '[data-guia="cursos"] [data-tarjeta-curso]' : `[data-guia="${objetivo}"]`;
  for (const el of document.querySelectorAll<HTMLElement>(selector)) {
    const r = el.getBoundingClientRect();
    if (r.width > 0 && r.height > 0) return el;
  }
  return null;
}

/** Curso de la tarjeta que señala la guía (la primera de Mis cursos). */
function cursoDeTarjeta(rol: RolGuia): string | undefined {
  const tarjeta = buscarObjetivo("tarjeta-curso");
  const patron = rol === "profesor" ? /^\/profesor\/grupos\/([^/?#]+)$/ : /^\/alumno\/cursos\/([^/?#]+)$/;
  for (const a of tarjeta?.querySelectorAll<HTMLAnchorElement>("a[href]") ?? []) {
    const m = patron.exec(new URL(a.href, window.location.href).pathname);
    if (m && m[1] !== "nuevo") return decodeURIComponent(m[1]);
  }
  return undefined;
}

interface Caja {
  x: number;
  y: number;
  w: number;
  h: number;
}

const HOLGURA = 6;
const SEPARACION = 14;
const MARGEN = 12;

/** Dónde va el cuadro: a la derecha del elemento, a la izquierda, abajo, arriba o (si no cabe) adentro, abajo a la derecha. */
function lugarDelCuadro(caja: Caja | null, ancho: number, alto: number, vw: number, vh: number) {
  const limitar = (v: number, min: number, max: number) => Math.max(min, Math.min(v, max));
  if (!caja) return { left: (vw - ancho) / 2, top: Math.max(MARGEN, (vh - alto) / 2) };
  const derecha = caja.x + caja.w + SEPARACION;
  if (derecha + ancho <= vw - MARGEN) return { left: derecha, top: limitar(caja.y, MARGEN, vh - alto - MARGEN) };
  const izquierda = caja.x - SEPARACION - ancho;
  if (izquierda >= MARGEN) return { left: izquierda, top: limitar(caja.y, MARGEN, vh - alto - MARGEN) };
  const abajo = caja.y + caja.h + SEPARACION;
  if (abajo + alto <= vh - MARGEN) return { left: limitar(caja.x, MARGEN, vw - ancho - MARGEN), top: abajo };
  const arriba = caja.y - SEPARACION - alto;
  if (arriba >= MARGEN) return { left: limitar(caja.x, MARGEN, vw - ancho - MARGEN), top: arriba };
  return { left: vw - ancho - MARGEN * 2, top: vh - alto - MARGEN * 2 };
}

function Texto({ texto }: { texto: string }) {
  return (
    <>
      {tramosNegritas(texto).map((t, i) => (t.negrita ? <strong key={i} className="font-semibold text-slate-900">{t.texto}</strong> : <span key={i}>{t.texto}</span>))}
    </>
  );
}

export function GuiaPrimerIngreso({
  rol,
  activa,
  hayCurso,
  textoAjustes,
}: {
  rol: RolGuia;
  /** Guía encendida en la cuenta. */
  activa: boolean;
  /** Tiene algún curso a la vista; sin curso, todo se explica en el panel. */
  hayCurso: boolean;
  /** "Configuración" o "Ajustes": dónde se vuelve a encender. */
  textoAjustes: string;
}) {
  const ruta = usePathname();
  const router = useRouter();
  const clavePausa = `guia-pausa-${rol}`;
  const claveCurso = `guia-curso-${rol}`;
  const pausa = useSyncExternalStore(suscribir, () => leerSesion(clavePausa), () => "1");
  const enCurso = useSyncExternalStore(suscribir, () => leerSesion(claveCurso), () => "");
  const [indices, setIndices] = useState<Record<EtapaGuia, number>>({ panel: 0, curso: 0 });
  // Al volver a encenderla (Configuración/Ajustes) empieza desde el primer paso.
  const [pausaPrevia, setPausaPrevia] = useState(pausa);
  if (pausa !== pausaPrevia) {
    setPausaPrevia(pausa);
    if (!pausa) setIndices({ panel: 0, curso: 0 });
  }
  const [, iniciar] = useTransition();

  const etapa: EtapaGuia | null =
    ruta === INICIO_GUIA[rol] ? "panel" : enCurso && ruta === rutaCursoGuia(rol, enCurso) ? "curso" : null;
  const visible = activa && !pausa && etapa !== null;

  const pasosPanel = pasosDeEtapa(rol, "panel", hayCurso);
  const pasosCurso = hayCurso ? pasosDeEtapa(rol, "curso", true) : [];
  const pasos = etapa === "curso" ? pasosCurso : pasosPanel;
  const indice = etapa ? Math.min(indices[etapa], pasos.length - 1) : 0;
  const paso: PasoGuia | undefined = pasos[indice];
  const total = pasosPanel.length + pasosCurso.length;
  const numero = (etapa === "curso" ? pasosPanel.length : 0) + indice + 1;

  // Caja del elemento señalado, medida en cada cuadro de animación (sigue al desplazar o cambiar el tamaño).
  const [caja, setCaja] = useState<Caja | null>(null);
  const [vista, setVista] = useState({ w: 1280, h: 800 });
  useEffect(() => {
    if (!visible || !paso) return;
    const el = buscarObjetivo(paso.objetivo);
    el?.scrollIntoView({ block: "nearest", inline: "nearest" });
    let cuadro = 0;
    const medir = () => {
      const actual = buscarObjetivo(paso.objetivo);
      const r = actual?.getBoundingClientRect();
      const nueva = r ? { x: r.left - HOLGURA, y: r.top - HOLGURA, w: r.width + HOLGURA * 2, h: r.height + HOLGURA * 2 } : null;
      setCaja((c) => (c === nueva || (c && nueva && c.x === nueva.x && c.y === nueva.y && c.w === nueva.w && c.h === nueva.h) ? c : nueva));
      setVista((v) => (v.w === window.innerWidth && v.h === window.innerHeight ? v : { w: window.innerWidth, h: window.innerHeight }));
      cuadro = requestAnimationFrame(medir);
    };
    cuadro = requestAnimationFrame(medir);
    return () => cancelAnimationFrame(cuadro);
  }, [visible, paso]);

  // Tamaño del cuadro para acomodarlo junto al elemento.
  const cuadroRef = useRef<HTMLDivElement>(null);
  const [altoCuadro, setAltoCuadro] = useState(220);
  useLayoutEffect(() => {
    const el = cuadroRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setAltoCuadro(el.offsetHeight));
    ro.observe(el);
    return () => ro.disconnect();
  }, [visible]);
  // El foco va al cuadro en cada paso (teclado y lectores de pantalla).
  useEffect(() => {
    if (visible) cuadroRef.current?.focus({ preventScroll: true });
  }, [visible, paso?.id]);

  const apagar = useCallback(() => {
    // Se oculta de inmediato; la cuenta la guarda apagada.
    guardarSesion(clavePausa, "1");
    guardarSesion(claveCurso, null);
    iniciar(() => cambiarGuia(rol, false));
  }, [clavePausa, claveCurso, rol]);
  const ahoraNo = useCallback(() => guardarSesion(clavePausa, "1"), [clavePausa]);

  const mover = useCallback(
    (paso: number) => {
      if (!etapa) return;
      setIndices((x) => ({ ...x, [etapa]: Math.max(0, x[etapa] + paso) }));
    },
    [etapa],
  );

  function siguiente() {
    if (!paso || !etapa) return;
    const destino = paso.irAlCurso ? cursoDeTarjeta(rol) : undefined;
    if (destino) {
      guardarSesion(claveCurso, destino);
      setIndices((x) => ({ ...x, curso: 0 }));
      router.push(rutaCursoGuia(rol, destino));
      return;
    }
    if (indice >= pasos.length - 1) return apagar();
    mover(1);
  }
  function anterior() {
    if (etapa === "curso" && indice === 0) {
      // Regresa al panel, al paso que entra al curso.
      guardarSesion(claveCurso, null);
      router.push(INICIO_GUIA[rol]);
      return;
    }
    mover(-1);
  }

  useEffect(() => {
    if (!visible) return;
    const tecla = (e: KeyboardEvent) => {
      if (e.key === "Escape") ahoraNo();
    };
    window.addEventListener("keydown", tecla);
    return () => window.removeEventListener("keydown", tecla);
  }, [visible, ahoraNo]);

  if (!visible || !paso) return null;

  const ancho = Math.min(360, vista.w - MARGEN * 2);
  const lugar = lugarDelCuadro(caja, ancho, altoCuadro, vista.w, vista.h);
  const primero = numero === 1;
  const ultimo = indice === pasos.length - 1 && !paso.irAlCurso;
  // Cortina con un hueco rectangular donde está el elemento (lo de adentro sí se puede usar).
  const hueco = caja
    ? `polygon(evenodd, 0 0, 100% 0, 100% 100%, 0 100%, 0 0, ${caja.x}px ${caja.y}px, ${caja.x + caja.w}px ${caja.y}px, ${caja.x + caja.w}px ${caja.y + caja.h}px, ${caja.x}px ${caja.y + caja.h}px, ${caja.x}px ${caja.y}px)`
    : undefined;

  return (
    <div className="no-imprimir pointer-events-none fixed inset-0 z-[100]" data-guia-activa="">
      {/* Cortina de humo: oscurece y difumina todo lo demás. */}
      <div aria-hidden className="pointer-events-auto absolute inset-0 bg-slate-900/65 backdrop-blur-[3px] transition-[clip-path] duration-300" style={{ clipPath: hueco }} />
      {caja && (
        <div
          aria-hidden
          className="pointer-events-none absolute rounded-xl ring-4 ring-amber-400 shadow-[0_0_0_6px_rgba(251,191,36,0.25),0_0_32px_rgba(251,191,36,0.55)] transition-all duration-300"
          style={{ left: caja.x, top: caja.y, width: caja.w, height: caja.h }}
        />
      )}
      <div
        ref={cuadroRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="guia-titulo"
        aria-describedby="guia-texto"
        tabIndex={-1}
        className="pointer-events-auto absolute rounded-2xl bg-white p-5 text-sm shadow-2xl ring-1 ring-slate-200 outline-none transition-[left,top] duration-300"
        style={{ left: lugar.left, top: lugar.top, width: ancho }}
      >
        <div className="flex items-center justify-between gap-2 text-xs font-semibold text-tinta-700">
          <span>
            {rol === "profesor" ? "Guía del profesor" : "Guía del alumno"}
            {paso.orden && <span className="ml-1.5 rounded-full bg-amber-100 px-2 py-0.5 text-amber-900">{paso.orden}</span>}
          </span>
          <span className="text-slate-400">
            {numero} de {total}
          </span>
        </div>
        <h2 id="guia-titulo" className="mt-2 text-base font-bold text-slate-900">
          {paso.titulo}
        </h2>
        <p id="guia-texto" className="mt-1.5 leading-relaxed text-slate-600">
          <Texto texto={paso.texto} />
        </p>
        {paso.objetivo && !caja && (
          <p className="mt-2 rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-500">
            En esta pantalla ese elemento está en el menú ☰ de arriba a la izquierda.
          </p>
        )}

        {primero && (
          <div className="mt-4 rounded-xl bg-slate-50 p-3">
            <Interruptor
              etiqueta="Guía de primer ingreso"
              ayuda={`Apágala si no la necesitas; la vuelves a encender en ${textoAjustes}.`}
              activo
              onCambio={(v) => !v && apagar()}
              textoSi="Activada"
              textoNo="Desactivada"
            />
          </div>
        )}

        {/* Barra de avance. */}
        <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-slate-100" aria-hidden>
          <div className="h-full rounded-full bg-tinta-600 transition-all duration-300" style={{ width: `${(numero / total) * 100}%` }} />
        </div>

        <div className="mt-4 flex items-center gap-2">
          {primero ? (
            <button type="button" onClick={ahoraNo} className="rounded-lg px-3 py-2 font-medium text-slate-600 hover:bg-slate-100">
              Ahora no
            </button>
          ) : (
            <button type="button" onClick={apagar} className="rounded-lg px-2 py-2 text-xs font-medium text-slate-500 hover:bg-slate-100 hover:text-slate-700">
              Salir de la guía
            </button>
          )}
          <span className="flex-1" />
          {!primero && (
            <button type="button" onClick={anterior} aria-label="Anterior" title="Anterior" className="rounded-lg px-3 py-2 font-medium text-slate-700 ring-1 ring-slate-200 hover:bg-slate-50">
              ←
            </button>
          )}
          <button type="button" onClick={siguiente} className="whitespace-nowrap rounded-lg bg-tinta-600 px-4 py-2 font-semibold text-white shadow-sm hover:bg-tinta-700">
            {primero ? "Comenzar" : paso.irAlCurso ? "Entrar al curso →" : ultimo ? "Terminar" : "Siguiente →"}
          </button>
        </div>
      </div>
    </div>
  );
}
