// Íconos de línea para acciones (editar, borrar). SVG en línea, sin dependencias.
const base = {
  width: 18,
  height: 18,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.8,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  "aria-hidden": true,
};

export function IconoLapiz() {
  return (
    <svg {...base}>
      <path d="M12 20h9" />
      <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" />
    </svg>
  );
}

/** Hojas apiladas con renglones (vista Actividades del curso). */
export function IconoActividades() {
  return (
    <svg {...base}>
      <path d="M8 3h9l3 3v12a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1Z" />
      <path d="M4 7v13a1 1 0 0 0 1 1h10M10.5 9h6M10.5 12.5h6M10.5 16h4" />
    </svg>
  );
}

/** Dos personas (lista de alumnos). */
export function IconoAlumnos() {
  return (
    <svg {...base}>
      <circle cx="9" cy="8" r="3.2" />
      <path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6" />
      <circle cx="17" cy="9" r="2.5" />
      <path d="M16 14.2c2.9 0 5 2.4 5 5.3" />
    </svg>
  );
}

/** Tabla con palomas (lista de asistencia). */
export function IconoAsistencia() {
  return (
    <svg {...base}>
      <rect x="4" y="3" width="16" height="18" rx="2" />
      <path d="m7.5 8.5 1.5 1.5 2.5-3" />
      <path d="M14 9h3" />
      <path d="m7.5 15 1.5 1.5 2.5-3" />
      <path d="M14 15.5h3" />
    </svg>
  );
}

/** Espina con ramas (ruta de aprendizaje). */
export function IconoRuta() {
  return (
    <svg {...base}>
      <path d="M3 12h18M7 12l3-5M7 12l3 5M13 12l3-5M13 12l3 5" />
      <circle cx="3.5" cy="12" r="1.5" />
      <circle cx="20.5" cy="12" r="1.5" />
    </svg>
  );
}

/**
 * Mis actividades del alumno: perfil de una persona con varios documentos apilados detrás
 * (pedido de Omar, 2026-12-15).
 */
export function IconoMisActividades() {
  return (
    <svg {...base}>
      <path d="M9 2.5h9.5a1.5 1.5 0 0 1 1.5 1.5v11" />
      <rect x="6" y="5" width="11" height="14" rx="1.5" />
      <path d="M9 9h5M9 12h3" />
      <circle cx="6.5" cy="15" r="2.3" fill="#fff" />
      <path d="M2 21.5c0-2.6 2-4.4 4.5-4.4s4.5 1.8 4.5 4.4Z" fill="#fff" />
    </svg>
  );
}

/** Mapa de nodos unidos (mapa del temario). */
export function IconoMapa() {
  return (
    <svg {...base}>
      <circle cx="6" cy="6" r="2.5" />
      <circle cx="18" cy="8" r="2.5" />
      <circle cx="10" cy="18" r="2.5" />
      <path d="M8.3 7.1 15.6 7.6M7.2 8.2l1.9 7.5M16.6 10.1l-5 6" />
    </svg>
  );
}

export function IconoGrafica() {
  return (
    <svg {...base}>
      <path d="M3 3v18h18" />
      <path d="M8 16v-4M13 16V8M18 16v-7" />
    </svg>
  );
}

export function IconoCuaderno() {
  return (
    <svg {...base}>
      <rect x="4" y="3" width="16" height="18" rx="2" />
      <path d="M4 9h16M4 15h16M10 3v18" />
    </svg>
  );
}

export function IconoBasura() {
  return (
    <svg {...base}>
      <path d="M3 6h18" />
      <path d="M8 6V4h8v2" />
      <path d="M19 6l-1 14H6L5 6" />
      <path d="M10 11v6M14 11v6" />
    </svg>
  );
}

/** Caja de archivo (archivar un curso). */
export function IconoArchivar() {
  return (
    <svg {...base}>
      <rect x="3" y="4" width="18" height="4" rx="1" />
      <path d="M5 8v11a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V8" />
      <path d="M10 12h4" />
    </svg>
  );
}

/** Dos hojas encimadas ("Copiar elemento"). */
export function IconoCopiar() {
  return (
    <svg {...base}>
      <rect x="9" y="9" width="12" height="12" rx="2" />
      <path d="M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1" />
    </svg>
  );
}

/** Dos tarjetas encimadas con un "+" (duplicar un curso). */
export function IconoDuplicar() {
  return (
    <svg {...base}>
      <rect x="8" y="8" width="13" height="13" rx="2" />
      <path d="M4 16a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h11a1 1 0 0 1 1 1" />
      <path d="M14.5 11.5v6M11.5 14.5h6" />
    </svg>
  );
}

/** Caja con flecha hacia arriba (desarchivar o restaurar). */
export function IconoDesarchivar() {
  return (
    <svg {...base}>
      <rect x="3" y="4" width="18" height="4" rx="1" />
      <path d="M5 8v11a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V8" />
      <path d="M12 18v-6M9.5 14.5 12 12l2.5 2.5" />
    </svg>
  );
}

/** Sobre (avisos del curso). */
export function IconoSobre() {
  return (
    <svg {...base}>
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <path d="m3.5 6.5 8.5 6.5 8.5-6.5" />
    </svg>
  );
}

/** Calendario (agenda de asesorías). */
export function IconoCalendario() {
  return (
    <svg {...base}>
      <rect x="3" y="5" width="18" height="16" rx="2" />
      <path d="M3 10h18M8 3v4M16 3v4" />
      <path d="M7.5 14h2M11 14h2M14.5 14h2M7.5 17.5h2M11 17.5h2" />
    </svg>
  );
}

/** Engrane (ajustes del curso). */
export function IconoEngrane() {
  return (
    <svg {...base}>
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z" />
    </svg>
  );
}

/** Descargar archivo: hoja con flecha hacia abajo. */
export function IconoDescargar() {
  return (
    <svg {...base}>
      <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8Z" />
      <path d="M14 3v5h5M12 11v6M9 14.5l3 3 3-3" />
    </svg>
  );
}

/** Botón redondo con ícono para editar o borrar. */
export function BotonIcono({
  etiqueta,
  peligro = false,
  globo,
  ...props
}: React.ComponentProps<"button"> & { etiqueta: string; peligro?: boolean; globo?: LadoGlobo }) {
  const boton = (
    <button
      type="button"
      title={globo ? undefined : etiqueta}
      aria-label={etiqueta}
      className={`relative z-10 inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 transition disabled:opacity-40 ${
        peligro ? "hover:bg-error-suave hover:text-error" : "hover:bg-tinta-50 hover:text-tinta-700"
      }`}
      {...props}
    />
  );
  return globo ? (
    <Globo texto={etiqueta} lado={globo}>
      {boton}
    </Globo>
  ) : (
    boton
  );
}

/** Dónde aparece el globo de un ícono: arriba o abajo, centrado o pegado a un borde. */
export type LadoGlobo = "arriba" | "abajo" | "arriba-izq" | "arriba-der" | "abajo-izq" | "abajo-der";

const POSICION_GLOBO: Record<LadoGlobo, string> = {
  arriba: "bottom-full mb-1.5 left-1/2 -translate-x-1/2",
  abajo: "top-full mt-1.5 left-1/2 -translate-x-1/2",
  "arriba-izq": "bottom-full mb-1.5 left-0",
  "arriba-der": "bottom-full mb-1.5 right-0",
  "abajo-izq": "top-full mt-1.5 left-0",
  "abajo-der": "top-full mt-1.5 right-0",
};

/**
 * Globo (tooltip) con la etiqueta de un ícono: aparece al pasar el ratón o al llegar con el
 * teclado, sin esperar como el `title` del navegador.
 */
export function Globo({
  texto,
  lado = "arriba",
  activo = true,
  children,
}: {
  texto: string;
  lado?: LadoGlobo;
  /** Con false no aparece el globo (p. ej. mientras el menú del ícono está abierto). */
  activo?: boolean;
  children: React.ReactNode;
}) {
  return (
    <span className="group/globo relative z-10 inline-flex hover:z-30 focus-within:z-30">
      {children}
      <span
        role="tooltip"
        className={`pointer-events-none absolute z-50 hidden whitespace-nowrap rounded-md bg-slate-800 px-2 py-1 text-xs font-medium text-white shadow-lg ${activo ? "group-hover/globo:block group-has-[:focus-visible]/globo:block" : ""} ${POSICION_GLOBO[lado]}`}
      >
        {texto}
      </span>
    </span>
  );
}

/** Asesorías: persona con globo de diálogo (el mismo dibujo del menú Herramientas). */
export function IconoAsesorias() {
  return (
    <svg {...base}>
      <circle cx="9" cy="8" r="3" />
      <path d="M3.5 19c0-3 2.5-5.5 5.5-5.5s5.5 2.5 5.5 5.5" />
      <path d="M14 4.5h6.5v5H17l-2 1.8V9.5h-1Z" />
    </svg>
  );
}

/** Imagen: marco con montaña y sol. */
export function IconoImagen() {
  return (
    <svg {...base}>
      <rect x="3" y="4.5" width="18" height="15" rx="2" />
      <circle cx="8.5" cy="9.5" r="1.6" />
      <path d="m3.5 17 5-5 4 4 3-3 5 5" />
    </svg>
  );
}

/**
 * Perfil de aprendizaje: trío de personas en verde, azul y rojo (la del centro, azul, al frente).
 * Va en color aunque el texto de al lado sea gris.
 */
export function IconoPerfilTrio({ className = "h-[18px] w-[18px] shrink-0" }: { className?: string }) {
  return (
    <svg viewBox="0 0 30 24" className={className} aria-hidden>
      <circle cx="7" cy="8" r="3.2" fill="#16a34a" />
      <path d="M1.2 20.5c0-3.6 2.6-6.4 5.8-6.4s5.8 2.8 5.8 6.4Z" fill="#16a34a" />
      <circle cx="23" cy="8" r="3.2" fill="#dc2626" />
      <path d="M17.2 20.5c0-3.6 2.6-6.4 5.8-6.4s5.8 2.8 5.8 6.4Z" fill="#dc2626" />
      <circle cx="15" cy="6.6" r="3.8" fill="#2563eb" stroke="#fff" strokeWidth="1.2" />
      <path d="M8 21.5c0-4.3 3.1-7.6 7-7.6s7 3.3 7 7.6Z" fill="#2563eb" stroke="#fff" strokeWidth="1.2" />
    </svg>
  );
}

/**
 * Ícono de Planeación académica: la tabla de la planeación (encabezado relleno como la franja azul
 * de la tabla, columnas de unidad/temas/actividades). Sustituye a "PA+iA" (pedido de Omar, 2026-12-14).
 */
export function IconoPlaneacion({ className = "h-[18px] w-[18px]" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={`shrink-0 ${className}`} fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="3.5" width="18" height="17" rx="2" />
      <path d="M3 8.5h18" />
      <rect x="3.9" y="4.4" width="16.2" height="3.4" rx="1" fill="currentColor" stroke="none" />
      <path d="M9 8.5v12M3 14.5h18" />
      <path d="M12 11.5h6M12 17.5h4" strokeWidth={1.4} />
    </svg>
  );
}

