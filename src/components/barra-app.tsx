"use client";

// Marco de las vistas de trabajo (profesor, alumno y administración) a pantalla completa:
// encabezado fijo arriba con el logo al extremo izquierdo, franja izquierda fija con las secciones
// y las herramientas de la página, y al centro el contenido, que es lo único que se desplaza.
// En el teléfono la franja se abre como cajón con el botón de menú.
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Fragment, useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import type { Idioma } from "@/lib/i18n/idiomas";
import { BotonSalir } from "./boton-salir";
import { FechaClima } from "./fecha-clima";
import { DestinoDerecho, DestinoLateral, DestinoLateralMedio, type MarcoDerecho } from "./franja-lateral";
import { useTextos } from "./proveedor-textos";
import { SelectorIdioma } from "./selector-idioma";
import { NombreApp } from "./ui";
import { CuadriculaIconos } from "./cuadricula-iconos";
import { IconoPlaneacion } from "./iconos";
import { enlaceNuevaActividad, useUnidadElegida } from "./unidad-elegida";

export type IconoMenu =
  | "panel"
  | "calendario"
  | "temporizador"
  | "consultas"
  | "juego"
  | "avisos"
  | "nueva"
  | "proyecto"
  | "curso"
  | "asignaturas"
  | "creditos"
  | "admin"
  | "cuentas"
  | "actividades"
  | "profesor"
  | "asesorias"
  | "calificaciones"
  | "ia";

export interface EnlaceMenu {
  href: string;
  texto: string;
  exacto?: boolean;
  /** Lo pinta como botón azul. */
  destacado?: boolean;
  icono?: IconoMenu;
  /** Número del aviso rojo sobre el ícono (p. ej. invitaciones nuevas en el calendario). */
  aviso?: number;
  /** Texto del aviso para lectores de pantalla. */
  avisoTexto?: string;
  /** Rótulo del grupo al que pertenece: al cambiar de grupo se dibuja una línea y el rótulo. */
  seccion?: string;
  /** Ruta que también lo marca como activo (p. ej. toda la sección de asignaturas). */
  activoEn?: string;
  /**
   * Antes de este enlace (y de su rótulo) queda un hueco donde una vista pone herramientas con
   * <LateralMedio> (p. ej. la sección Alumnos del curso entre Herramientas y Crear).
   */
  ranuraAntes?: boolean;
  /** Los enlaces seguidos con `compacto` del mismo grupo van como cuadrícula de íconos con globo de nombre. */
  compacto?: boolean;
  /** En la cuadrícula, empieza un renglón nuevo en esta columna (1-4). */
  columna?: number;
  /** En la cuadrícula, va solo en su renglón y centrado. */
  centrado?: boolean;
  /** Marca del ícono para la guía de primer ingreso (`data-guia`). */
  guia?: string;
  /** En el primero de una serie: marca del grupo completo (rótulo y cuadrícula) para la guía. */
  guiaSeccion?: string;
}

const trazo = {
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.8,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  "aria-hidden": true,
  className: "h-[18px] w-[18px] shrink-0",
};

function Icono({ nombre }: { nombre: IconoMenu }) {
  switch (nombre) {
    case "panel":
      return (
        <svg {...trazo}>
          <rect x="3" y="3" width="7" height="9" rx="1.5" />
          <rect x="14" y="3" width="7" height="5" rx="1.5" />
          <rect x="14" y="12" width="7" height="9" rx="1.5" />
          <rect x="3" y="16" width="7" height="5" rx="1.5" />
        </svg>
      );
    case "calendario":
      return (
        <svg {...trazo}>
          <rect x="3" y="5" width="18" height="16" rx="2" />
          <path d="M3 10h18M8 3v4M16 3v4" />
        </svg>
      );
    case "temporizador":
      // Cronómetro: carátula con la manecilla y el botón de arriba.
      return (
        <svg {...trazo}>
          <circle cx="12" cy="13.5" r="7.5" />
          <path d="M12 13.5V9.5M10 2.5h4M12 2.5V6M18.5 6.5l1.5-1.5" />
        </svg>
      );
    case "avisos":
      return (
        <svg {...trazo}>
          <rect x="3" y="5" width="18" height="14" rx="2" />
          <path d="m3.5 6.5 8.5 6.5 8.5-6.5" />
        </svg>
      );
    case "nueva":
      return (
        <svg {...trazo}>
          <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8Z" />
          <path d="M14 3v5h5M12 11v6M9 14h6" />
        </svg>
      );
    case "proyecto":
      // Trofeo: el reto o proyecto por etapas del curso.
      return (
        <svg {...trazo}>
          <path d="M8 21h8M12 16.5V21M7 4h10v5a5 5 0 0 1-10 0Z" />
          <path d="M17 5.5h3v1.5a3.5 3.5 0 0 1-3.2 3.5M7 5.5H4v1.5a3.5 3.5 0 0 0 3.2 3.5" />
        </svg>
      );
    case "curso":
      return (
        <svg {...trazo}>
          <path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z" />
          <path d="M12 10v6M9 13h6" />
        </svg>
      );
    case "asignaturas":
      return (
        <svg {...trazo}>
          <path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2Z" />
          <path d="M4 21a2 2 0 0 1 2-2h13M9 7h6" />
        </svg>
      );
    case "creditos":
      return (
        <svg {...trazo}>
          <circle cx="12" cy="12" r="9" />
          <path d="M14.5 9.5c-.4-.9-1.4-1.5-2.5-1.5-1.5 0-2.5.8-2.5 2s1 1.7 2.5 2 2.5.8 2.5 2-1 2-2.5 2c-1.1 0-2.1-.6-2.5-1.5M12 6.5v1.5M12 16v1.5" />
        </svg>
      );
    case "admin":
      return (
        <svg {...trazo}>
          <path d="M12 3 4 6v6c0 4.5 3.4 8.3 8 9 4.6-.7 8-4.5 8-9V6Z" />
          <path d="m9 12 2 2 4-4" />
        </svg>
      );
    case "cuentas":
      return (
        <svg {...trazo}>
          <circle cx="9" cy="8" r="3.2" />
          <path d="M3 19.5c0-3.3 2.7-6 6-6s6 2.7 6 6" />
          <path d="M16 5.2a3 3 0 0 1 0 5.6M18 13.8c1.8.8 3 2.6 3 4.7" />
        </svg>
      );
    case "actividades":
      return (
        <svg {...trazo}>
          <path d="M9 6h11M9 12h11M9 18h11" />
          <path d="m3.5 6 1 1 2-2M3.5 12l1 1 2-2M3.5 18l1 1 2-2" />
        </svg>
      );
    case "asesorias":
      return (
        <svg {...trazo}>
          <circle cx="9" cy="8" r="3" />
          <path d="M3.5 19c0-3 2.5-5.5 5.5-5.5s5.5 2.5 5.5 5.5" />
          <path d="M14 4.5h6.5v5H17l-2 1.8V9.5h-1Z" />
        </svg>
      );
    case "calificaciones":
      return (
        <svg {...trazo}>
          <path d="M4 20V10M10 20V4M16 20v-7M21 20H3" />
        </svg>
      );
    case "consultas":
      // Consultas en vivo: globo de diálogo con barras de resultados.
      return (
        <svg {...trazo}>
          <path d="M4 4h16v12H10l-5 4v-4H4Z" />
          <path d="M8.5 12.5V10M12 12.5V7.5M15.5 12.5V9" />
        </svg>
      );
    case "juego":
      // Juega con Pascal: balón de futbol.
      return (
        <svg {...trazo}>
          <circle cx="12" cy="12" r="8.5" />
          <path d="m12 8.2 3.3 2.4-1.3 3.9h-4l-1.3-3.9Z" />
          <path d="M12 3.5v4.7M15.3 10.6l4.3-1.4M14 14.5l2.7 3.6M10 14.5l-2.7 3.6M8.7 10.6 4.4 9.2" />
        </svg>
      );
    case "ia":
      // Planeación académica con IA: tabla como la de la planeación.
      return <IconoPlaneacion />;
    case "profesor":
      return (
        <svg {...trazo}>
          <circle cx="12" cy="8" r="3.5" />
          <path d="M5 20c0-3.9 3.1-7 7-7s7 3.1 7 7" />
        </svg>
      );
  }
}

// Franja izquierda plegada o no en la computadora; se recuerda en este navegador.
const CLAVE_PLEGADA = "marco-franja-plegada";
const avisosPlegada = new Set<() => void>();
function suscribirPlegada(aviso: () => void) {
  avisosPlegada.add(aviso);
  return () => avisosPlegada.delete(aviso);
}
function leerPlegada() {
  try {
    return localStorage.getItem(CLAVE_PLEGADA) === "1";
  } catch {
    return false;
  }
}
function guardarPlegada(valor: boolean) {
  try {
    localStorage.setItem(CLAVE_PLEGADA, valor ? "1" : "0");
  } catch {
    // Sin almacenamiento (modo privado): solo dura mientras la página siga abierta.
  }
  avisosPlegada.forEach((a) => a());
}

// Columna derecha abierta o no en la computadora; se recuerda en este navegador.
const CLAVE_DERECHA = "marco-derecha-abierta";
const avisosDerecha = new Set<() => void>();
function suscribirDerecha(aviso: () => void) {
  avisosDerecha.add(aviso);
  return () => avisosDerecha.delete(aviso);
}
function leerDerecha() {
  try {
    return localStorage.getItem(CLAVE_DERECHA) === "1";
  } catch {
    return false;
  }
}
function guardarDerecha(valor: boolean) {
  try {
    localStorage.setItem(CLAVE_DERECHA, valor ? "1" : "0");
  } catch {
    // Sin almacenamiento: solo dura mientras la página siga abierta.
  }
  avisosDerecha.forEach((a) => a());
}
const COMPUTADORA = "(min-width: 1024px)";
function suscribirAncho(aviso: () => void) {
  const m = window.matchMedia(COMPUTADORA);
  m.addEventListener("change", aviso);
  return () => m.removeEventListener("change", aviso);
}
const esComputadora = () => window.matchMedia(COMPUTADORA).matches;

/** Curso de la vista actual (/profesor/grupos/<id>/…), para que "Nueva actividad" y "Nuevo proyecto" lleguen con él. */
function cursoDeRuta(ruta: string) {
  const m = /^\/profesor\/grupos\/([^/]+)/.exec(ruta);
  return m && m[1] !== "nuevo" ? m[1] : undefined;
}

/** Altas que, desde un curso, llegan con ese curso ya elegido. */
const CON_CURSO = new Set(["/profesor/actividades/nueva", "/profesor/proyectos/nuevo"]);

function Menu({ enlaces, ruta, titulo, ranura }: { enlaces: EnlaceMenu[]; ruta: string; titulo: string; ranura?: (nodo: HTMLElement | null) => void }) {
  const curso = cursoDeRuta(ruta);
  // Unidad elegida en la línea de tiempo del curso: "Nueva actividad" llega con ella.
  const unidad = useUnidadElegida(curso);
  return (
    <nav aria-label={titulo} className="space-y-0.5">
      {enlaces.map((e, i) => {
        const activo =
          (e.exacto ? ruta === e.href : ruta === e.href || ruta.startsWith(`${e.href}/`)) ||
          (!!e.activoEn && (ruta === e.activoEn || ruta.startsWith(`${e.activoEn}/`)));
        // Grupos con línea de separación y rótulo (como "Este curso" del alumno).
        const nuevaSeccion = !!e.seccion && e.seccion !== enlaces[i - 1]?.seccion;
        const previo = enlaces[i - 1];
        // Cuadrícula: el primero de la serie dibuja a todos; los demás ya quedaron dentro.
        if (e.compacto && previo?.compacto && previo.seccion === e.seccion) return null;
        if (e.compacto) {
          const serie: EnlaceMenu[] = [];
          for (let j = i; j < enlaces.length && enlaces[j].compacto && enlaces[j].seccion === e.seccion; j++) serie.push(enlaces[j]);
          return (
            <Fragment key={e.href}>
              {e.ranuraAntes && <div ref={ranura} className="empty:hidden" />}
              <div data-guia={e.guiaSeccion} className={nuevaSeccion ? "!mt-2" : undefined}>
              {nuevaSeccion && (
                <p className="border-t border-slate-200 px-3 pt-2 pb-1 text-[11px] font-semibold uppercase tracking-wide text-slate-400">{e.seccion}</p>
              )}
              <CuadriculaIconos
                etiqueta={e.seccion}
                iconos={serie.map((x) => ({
                  href: curso && CON_CURSO.has(x.href) ? enlaceNuevaActividad(x.href, curso, x.href === "/profesor/actividades/nueva" ? unidad : undefined) : x.href,
                  destacado: x.destacado,
                  columna: x.columna,
                  centrado: x.centrado,
                  texto: x.texto,
                  icono: x.icono ? <Icono nombre={x.icono} /> : null,
                  activo: (x.exacto ? ruta === x.href : ruta === x.href || ruta.startsWith(`${x.href}/`)) || (!!x.activoEn && (ruta === x.activoEn || ruta.startsWith(`${x.activoEn}/`))),
                  aviso: x.aviso,
                  avisoTexto: x.avisoTexto,
                  guia: x.guia,
                }))}
              />
              </div>
            </Fragment>
          );
        }
        return (
          <Fragment key={e.href}>
          {e.ranuraAntes && <div ref={ranura} className="empty:hidden" />}
          {nuevaSeccion && (
            <p className="!mt-2 border-t border-slate-200 px-3 pt-2 pb-1 text-[11px] font-semibold uppercase tracking-wide text-slate-400">{e.seccion}</p>
          )}
          <Link
            href={
              curso && CON_CURSO.has(e.href)
                ? enlaceNuevaActividad(e.href, curso, e.href === "/profesor/actividades/nueva" ? unidad : undefined)
                : e.href
            }
            aria-current={activo ? "page" : undefined}
            className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm ${
              e.destacado
                ? `bg-tinta-600 font-medium text-white shadow-sm hover:bg-tinta-700 ${activo ? "ring-2 ring-tinta-300" : ""}`
                : activo
                  ? "bg-tinta-50 font-medium text-tinta-700"
                  : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
            }`}
          >
            {e.icono && (
              <span className="relative flex">
                <Icono nombre={e.icono} />
                {!!e.aviso && (
                  <span aria-hidden className="absolute -top-1.5 -right-2 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-600 px-1 text-[10px] leading-none font-bold text-white ring-2 ring-white">
                    {e.aviso > 9 ? "9+" : e.aviso}
                  </span>
                )}
              </span>
            )}
            {!!e.aviso && e.avisoTexto && <span className="sr-only">{e.avisoTexto}</span>}
            <span className="min-w-0 flex-1 truncate">{e.texto}</span>
          </Link>
          </Fragment>
        );
      })}
    </nav>
  );
}

export function BarraApp({
  enlaces,
  usuario,
  extra,
  configuracion,
  ayuda,
  textoAyuda = "Ayuda y manual de usuario",
  idioma,
  textoConfiguracion = "Configuración",
  logo,
  salir,
  children,
}: {
  /** Secciones de la franja izquierda. */
  enlaces: EnlaceMenu[];
  /** Nombre, tipo de perfil (va debajo del nombre) y un dato extra, como el correo. */
  usuario: { nombre: string; rol: string; tipo?: string };
  extra?: React.ReactNode;
  /** Ruta de la configuración; muestra un engrane a la izquierda del nombre. */
  configuracion?: string;
  /** Ruta de la ayuda y el manual de usuario; muestra un signo de interrogación a la izquierda del engrane. */
  ayuda?: string;
  textoAyuda?: string;
  /** Selector de idioma (idioma actual y etiqueta). */
  idioma?: { actual: Idioma; etiqueta: string };
  textoConfiguracion?: string;
  /** Imagen del logo; sin ella, la de iEureka eskola. */
  logo?: string;
  /** Cerrar sesión: botón de encendido al fondo de la franja izquierda (y del cajón). */
  salir?: { accion: () => void | Promise<void>; texto: string };
  children: React.ReactNode;
}) {
  const ruta = usePathname();
  const { t } = useTextos();
  const tm = t.marco.menu;
  // El cajón del teléfono se cierra solo al cambiar de página: guarda en qué ruta se abrió.
  const [cajonEn, setCajonEn] = useState<string | null>(null);
  const cajon = cajonEn === ruta;
  const plegadaGuardada = useSyncExternalStore(suscribirPlegada, leerPlegada, () => false);
  // Columna derecha (p. ej. Pascal): solo existe si la vista puso una. Abierta en la computadora
  // se recuerda; en el teléfono es un cajón que se abre y se cierra en el momento.
  const computadora = useSyncExternalStore(suscribirAncho, esComputadora, () => true);
  const derechaGuardada = useSyncExternalStore(suscribirDerecha, leerDerecha, () => false);
  const [derechaMovil, setDerechaMovil] = useState(false);
  const [vistasDerecha, setVistasDerecha] = useState(0);
  const [nodoPanel, setNodoPanel] = useState<HTMLElement | null>(null);
  const [nodoRiel, setNodoRiel] = useState<HTMLElement | null>(null);
  const hayDerecha = vistasDerecha > 0;
  const derechaAbierta = hayDerecha && (computadora ? derechaGuardada : derechaMovil);
  // Con la columna derecha abierta, la franja izquierda se oculta (y regresa al cerrarla).
  const plegada = plegadaGuardada || (computadora && derechaAbierta);
  const registrar = useCallback(() => {
    setVistasDerecha((n) => n + 1);
    return () => setVistasDerecha((n) => n - 1);
  }, []);
  const marcoDerecho = useMemo<MarcoDerecho>(
    () => ({
      panel: nodoPanel,
      riel: nodoRiel,
      abierta: derechaAbierta,
      abrir: () => (esComputadora() ? guardarDerecha(true) : setDerechaMovil(true)),
      cerrar: () => (esComputadora() ? guardarDerecha(false) : setDerechaMovil(false)),
      registrar,
    }),
    [nodoPanel, nodoRiel, derechaAbierta, registrar],
  );
  // Donde las páginas ponen sus herramientas (<Lateral>): el cajón si está abierto, si no la franja.
  const [nodoFranja, setNodoFranja] = useState<HTMLElement | null>(null);
  const [nodoCajon, setNodoCajon] = useState<HTMLElement | null>(null);
  const destino = (cajon ? nodoCajon : null) ?? (plegada ? null : nodoFranja);
  // Hueco a media franja (antes del enlace con `ranuraAntes`), en la franja o en el cajón.
  const [medioFranja, setMedioFranja] = useState<HTMLElement | null>(null);
  const [medioCajon, setMedioCajon] = useState<HTMLElement | null>(null);
  const destinoMedio = (cajon ? medioCajon : null) ?? (plegada ? null : medioFranja);

  // Como el que se desplaza es el centro (no la ventana), al cambiar de página se regresa arriba.
  const centro = useRef<HTMLElement>(null);
  const rutaAnterior = useRef(ruta);
  useEffect(() => {
    if (rutaAnterior.current === ruta) return;
    rutaAnterior.current = ruta;
    if (!window.location.hash) centro.current?.scrollTo(0, 0);
  }, [ruta]);

  function alternar() {
    // En la computadora pliega o despliega la franja; en el teléfono abre o cierra el cajón.
    if (esComputadora()) {
      // Al mostrar la franja izquierda se oculta la columna derecha.
      if (plegada) {
        guardarDerecha(false);
        guardarPlegada(false);
      } else guardarPlegada(true);
    } else setCajonEn(cajon ? null : ruta);
  }

  const iniciales = usuario.nombre
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0])
    .join("");

  return (
    <DestinoLateral.Provider value={destino}>
    <DestinoLateralMedio.Provider value={destinoMedio}>
    <DestinoDerecho.Provider value={marcoDerecho}>
    <div data-marco className="flex h-dvh flex-col overflow-hidden print:block print:h-auto print:overflow-visible">
      {/* Encabezado fijo: logo al extremo izquierdo; fecha, clima y cuenta a la derecha. */}
      <header className="no-imprimir z-30 flex flex-none items-center gap-3 border-b border-[#0e233c] cintillo px-3 py-2 sm:px-4">
        <div className={`flex min-w-0 items-center gap-2 ${plegada ? "" : "lg:w-[15.5rem]"}`}>
          <Link href={enlaces[0]?.href ?? "/"} className="flex min-w-0 items-center gap-2.5 font-bold tracking-tight text-white">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={logo ?? "/logo.png"} alt="" width={400} height={400} className="h-11 w-auto max-w-[4.5rem] object-contain sm:h-14 sm:max-w-[6rem]" />
            <NombreApp columna className="text-[17px] leading-[19px] sm:text-[21px] sm:leading-[23px]" />
          </Link>
          <button
            type="button"
            onClick={alternar}
            aria-label={tm.abrir}
            title={plegada ? tm.desplegar : tm.plegar}
            aria-expanded={cajon}
            className="ml-auto flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-white/80 hover:bg-white/10 hover:text-white"
          >
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" aria-hidden>
              <path d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>
        </div>
        {/* Al centro: fecha corta, hora y clima. */}
        <div className="hidden min-w-0 flex-1 justify-center md:flex">
          <div data-guia="fecha">
            <FechaClima grande claro />
          </div>
        </div>
        <div data-guia="cuenta" className="ml-auto flex min-w-0 items-center gap-2 sm:gap-3 md:ml-0">
          {idioma && <SelectorIdioma actual={idioma.actual} etiqueta={idioma.etiqueta} claro />}
          <div className="hidden items-center gap-2 sm:flex">{extra}</div>
          {ayuda && (
            <Link
              href={ayuda}
              title={textoAyuda}
              aria-label={textoAyuda}
              aria-current={ruta.startsWith(ayuda) ? "page" : undefined}
              className={`flex h-8 w-8 items-center justify-center rounded-full transition ${
                ruta.startsWith(ayuda) ? "bg-white/20 text-white" : "text-white/80 hover:bg-white/10 hover:text-white"
              }`}
            >
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <circle cx="12" cy="12" r="9.5" />
                <path d="M9.3 9.2a2.8 2.8 0 0 1 5.4 1c0 1.9-2.7 2.4-2.7 4" />
                <circle cx="12" cy="17.4" r="0.6" fill="currentColor" />
              </svg>
            </Link>
          )}
          {configuracion && (
            <Link
              href={configuracion}
              title={textoConfiguracion}
              aria-label={textoConfiguracion}
              aria-current={ruta.startsWith(configuracion) ? "page" : undefined}
              className={`flex h-8 w-8 items-center justify-center rounded-full transition ${
                ruta.startsWith(configuracion) ? "bg-white/20 text-white" : "text-white/80 hover:bg-white/10 hover:text-white"
              }`}
            >
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <circle cx="12" cy="12" r="3" />
                <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z" />
              </svg>
            </Link>
          )}
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/15 text-xs font-semibold text-white ring-1 ring-white/30">{iniciales}</span>
          <span className="hidden max-w-[14rem] text-sm leading-tight md:block">
            <span className="block truncate font-medium">{usuario.nombre}</span>
            {usuario.tipo && <span className="block text-xs font-medium text-amber-300">{usuario.tipo}</span>}
            <span className="block truncate text-xs text-white/70">{usuario.rol}</span>
          </span>
        </div>
      </header>

      <div className="flex min-h-0 flex-1 print:block">
        {/* Franja izquierda fija (computadora). */}
        {!plegada && (
          <aside data-guia="franja" className="no-imprimir hidden w-64 flex-none overflow-y-auto border-r border-slate-200 bg-white px-3 py-4 lg:flex lg:flex-col">
            <Menu enlaces={enlaces} ruta={ruta} titulo={tm.secciones} ranura={setMedioFranja} />
            <div ref={setNodoFranja} className="mt-2 border-t border-slate-200 pt-2 empty:hidden" />
            {/* Salir al fondo de la barra de herramientas. */}
            {salir && (
              <div className="mt-auto flex justify-center border-t border-slate-200 px-2 pt-3">
                <BotonSalir accion={salir.accion} texto={salir.texto} />
              </div>
            )}
          </aside>
        )}

        {/* Contenido central: lo único que se desplaza. `relative` encierra aquí los elementos con
            posición absoluta (p. ej. los sr-only de los formularios), que si no alargaban la ventana y
            al llegar al final del centro la rueda seguía con la ventana y se llevaba encabezado y franja. */}
        <main ref={centro} id="contenido" data-guia="centro" className="relative min-w-0 flex-1 overflow-y-auto overscroll-contain print:static print:overflow-visible">
          <div className="px-4 py-6 sm:px-6 lg:px-8 print:p-0">{children}</div>
        </main>

        {/* Columna derecha fija (la pone la vista): abierta, su panel; oculta, una columna angosta
            con el botón para abrirla. En el teléfono: botón redondo abajo y cajón por la derecha. */}
        {hayDerecha && derechaAbierta && !computadora && (
          <button type="button" aria-hidden tabIndex={-1} className="no-imprimir fixed inset-0 z-40 bg-slate-900/40 lg:hidden" onClick={marcoDerecho.cerrar} />
        )}
        <aside
          ref={setNodoPanel}
          hidden={!derechaAbierta}
          className="no-imprimir flex-none overflow-y-auto bg-white max-lg:fixed max-lg:inset-y-0 max-lg:right-0 max-lg:z-50 max-lg:w-[min(23rem,92vw)] max-lg:shadow-xl lg:w-[23rem] lg:border-l lg:border-slate-200"
        />
        <div
          ref={setNodoRiel}
          hidden={!hayDerecha || derechaAbierta}
          className="no-imprimir flex-none max-lg:fixed max-lg:right-4 max-lg:bottom-4 max-lg:z-40 lg:flex lg:w-16 lg:flex-col lg:items-center lg:border-l lg:border-slate-200 lg:bg-white lg:py-3"
        />
      </div>

      {/* Cajón del teléfono y la tableta. */}
      {cajon && (
        <div className="no-imprimir fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label={tm.secciones}>
          <button type="button" aria-label={tm.cerrar} className="absolute inset-0 bg-slate-900/40" onClick={() => setCajonEn(null)} />
          <div className="absolute inset-y-0 left-0 flex w-[min(20rem,85vw)] flex-col overflow-y-auto bg-white px-3 py-4 shadow-xl">
            <div className="mb-3 flex items-center justify-between gap-2 px-1">
              <FechaClima />
              <button
                type="button"
                onClick={() => setCajonEn(null)}
                aria-label={tm.cerrar}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100"
              >
                ✕
              </button>
            </div>
            <div className="mb-3 flex flex-wrap items-center gap-2 px-1 sm:hidden">{extra}</div>
            <Menu enlaces={enlaces} ruta={ruta} titulo={tm.secciones} ranura={setMedioCajon} />
            <div ref={setNodoCajon} className="mt-2 border-t border-slate-200 pt-2 empty:hidden" />
            {salir && (
              <div className="mt-auto flex justify-center border-t border-slate-200 px-2 pt-3">
                <BotonSalir accion={salir.accion} texto={salir.texto} />
              </div>
            )}
          </div>
        </div>
      )}
    </div>
    </DestinoDerecho.Provider>
    </DestinoLateralMedio.Provider>
    </DestinoLateral.Provider>
  );
}
