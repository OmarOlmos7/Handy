// Iconografía de insignias y premios: glifos de línea (24×24) que van en blanco sobre la medalla de
// color, o en el color del tema sobre fondo claro. Propios de iEureka, temática de Pascal.
import type { ReactNode } from "react";
import { COLORES_INSIGNIA, COLOR_NIVEL, NOMBRES_NIVEL } from "@/lib/logros";

const GLIFOS: Record<string, ReactNode> = {
  huella: (
    <>
      <path d="M12 13.2c-2.6 0-5 2.3-5 4.4 0 1.5 1.2 2.4 2.6 2.4 1 0 1.6-.5 2.4-.5s1.4.5 2.4.5c1.4 0 2.6-.9 2.6-2.4 0-2.1-2.4-4.4-5-4.4Z" fill="currentColor" stroke="none" />
      <ellipse cx="6" cy="10.5" rx="1.7" ry="2.2" fill="currentColor" stroke="none" />
      <ellipse cx="18" cy="10.5" rx="1.7" ry="2.2" fill="currentColor" stroke="none" />
      <ellipse cx="9.3" cy="6.4" rx="1.7" ry="2.3" fill="currentColor" stroke="none" />
      <ellipse cx="14.7" cy="6.4" rx="1.7" ry="2.3" fill="currentColor" stroke="none" />
    </>
  ),
  hueso: <path d="M7.5 9.5 14.5 16.5M6.2 5.2a2 2 0 0 0-2.8 2.8 2 2 0 0 0 2 3.3l1.6-1.6 1.7-1.7 1.6-1.6a2 2 0 0 0-3.3-2 2 2 0 0 0-.8.8ZM17.8 18.8a2 2 0 0 0 2.8-2.8 2 2 0 0 0-2-3.3L17 14.3l-1.7 1.7-1.6 1.6a2 2 0 0 0 3.3 2 2 2 0 0 0 .8-.8Z" />,
  cohete: (
    <>
      <path d="M14.5 4.5c2.5-1 4.6-1 5-.5s.5 2.5-.5 5c-1 2.7-3.5 5.3-6.5 7l-3-3c1.7-3 4.3-5.5 5-8.5Z" />
      <circle cx="15.5" cy="8.5" r="1.4" />
      <path d="M9.5 13 6 12.4l2.5-3h3M11 14.5l.6 3.5 3-2.5v-3M7.5 16.5c-1.5.5-2.5 2-2.5 3 1 0 2.5-1 3-2.5" />
    </>
  ),
  reloj: (
    <>
      <circle cx="12" cy="13" r="7.5" />
      <path d="M12 9v4.2l2.8 1.8M9.5 2.8h5M12 2.8v2.7" />
    </>
  ),
  reloj_mas: (
    <>
      <path d="M19.4 11.2A7.5 7.5 0 1 0 12 20.5" />
      <path d="M12 9v4l2.5 1.5M18 15.5v6M15 18.5h6" />
    </>
  ),
  sol: (
    <>
      <path d="M5 17h14M7.5 17a4.5 4.5 0 0 1 9 0" />
      <path d="M12 6.5v2.5M5.2 9.7l1.8 1.8M18.8 9.7 17 11.5M3 14h2M19 14h2M8 20.5h8" />
    </>
  ),
  estrella: <path d="m12 3.5 2.6 5.3 5.9.9-4.3 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.3-4.1 5.9-.9Z" />,
  diana: (
    <>
      <circle cx="11" cy="13" r="7" />
      <circle cx="11" cy="13" r="3.5" />
      <path d="m11 13 8-8M16 5h3v3" />
    </>
  ),
  fenix: (
    <>
      <path d="M12 21c-2.8 0-4.5-2-4.5-4.5 0-2.8 2.5-4.2 2.5-7 1.5 1 2.4 2.5 2.4 4 .9-.6 1.6-1.8 1.6-3 1.8 1.5 2.5 3.8 2.5 6 0 2.5-1.7 4.5-4.5 4.5Z" />
      <path d="M7.5 14C5 13.5 3 11 3 8c2 1.5 3.5 1.5 4.5 1M16.5 14c2.5-.5 4.5-3 4.5-6-2 1.5-3.5 1.5-4.5 1" />
    </>
  ),
  presente: (
    <>
      <circle cx="10" cy="7" r="3" />
      <path d="M4 20c0-3.4 2.7-6 6-6 1.2 0 2.3.3 3.2.9M14.5 17.5l2 2 4-4.5" />
    </>
  ),
  llama: <path d="M12 21.5c-3.6 0-6-2.5-6-5.8 0-4.3 4-6 4.5-10.2 2.5 1.5 3.6 4.3 3.3 6.8 1-.5 1.8-1.6 2-2.8 1.6 1.6 2.2 3.8 2.2 6.2 0 3.3-2.4 5.8-6 5.8Z M12 21.5c-1.5 0-2.5-1-2.5-2.4 0-1.8 1.6-2.4 2-4.1 1.6 1 3 2.6 3 4.1 0 1.4-1 2.4-2.5 2.4Z" />,
  libro: <path d="M12 6.5C10 5 7 4.5 3.5 5v13c3.5-.5 6.5 0 8.5 1.5 2-1.5 5-2 8.5-1.5V5C17 4.5 14 5 12 6.5Zm0 0v13" />,
  pascal: (
    <>
      <path d="M8 5.5c-2.5-.5-4.5 1.5-4.5 4.5 0 2 .8 3.5 2 4M16 5.5c2.5-.5 4.5 1.5 4.5 4.5 0 2-.8 3.5-2 4" />
      <path d="M8 5.5c1.2-.7 2.5-1 4-1s2.8.3 4 1c1.6 1.3 2.5 3.4 2.5 6 0 4.5-2.8 8-6.5 8s-6.5-3.5-6.5-8c0-2.6.9-4.7 2.5-6Z" />
      <circle cx="9.5" cy="11" r=".9" fill="currentColor" />
      <circle cx="14.5" cy="11" r=".9" fill="currentColor" />
      <path d="M10.8 14.2h2.4L12 15.6Z" fill="currentColor" />
      <path d="M12 15.6v1M10.5 17.2c.9.6 2.1.6 3 0" />
    </>
  ),
  brujula: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="m15.5 8.5-2 5-5 2 2-5Z" />
    </>
  ),
  calendario: (
    <>
      <rect x="4" y="5" width="16" height="15" rx="2" />
      <path d="M4 9.5h16M8.5 3v4M15.5 3v4" />
      <path d="M12 12.5c-1-.9-2.6-.3-2.6 1 0 1.2 2.6 3 2.6 3s2.6-1.8 2.6-3c0-1.3-1.6-1.9-2.6-1Z" fill="currentColor" stroke="none" />
    </>
  ),
  manos: (
    <>
      <path d="M3 12.5 7 8.5l3.5 1 2-1.5" />
      <path d="M21 12.5 17 8.5h-3.5L9.8 11.6a1.3 1.3 0 0 0 1.8 1.9l2.4-1.8 4.5 4.3" />
      <path d="m3 12.5 6.5 6c.7.6 1.7.6 2.3 0l.4-.4M12.2 18.1l.6.4c.7.5 1.6.4 2.2-.2l3.5-3.6M14.5 16 11.8 13.5" />
    </>
  ),
  chispa: <path d="M10 3.5 11.5 8.5 16.5 10l-5 1.5L10 16.5 8.5 11.5 3.5 10l5-1.5ZM17.5 13.5l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8ZM17 3.5l.5 1.5 1.5.5-1.5.5-.5 1.5-.5-1.5L15 5.5l1.5-.5Z" />,
  corona: (
    <>
      <path d="m3.5 8 4 3.5L12 5l4.5 6.5 4-3.5-1.8 10H5.3Z" />
      <path d="M5.5 20.5h13" />
    </>
  ),
  corazon: <path d="M12 20s-7.5-4.6-7.5-10A4.2 4.2 0 0 1 12 7.4 4.2 4.2 0 0 1 19.5 10c0 5.4-7.5 10-7.5 10Z" />,
  rayo: <path d="M13.5 2.5 5 13.5h6l-1 8 8.5-11h-6Z" />,
  escudo: (
    <>
      <path d="M12 3 4.5 6v5.5c0 4.5 3.2 8 7.5 9.5 4.3-1.5 7.5-5 7.5-9.5V6Z" />
      <path d="m8.8 12 2.2 2.2 4.2-4.4" />
    </>
  ),
  trofeo: (
    <>
      <path d="M7.5 4h9v5a4.5 4.5 0 0 1-9 0Z" />
      <path d="M7.5 6H4.5c0 3 1.2 4.5 3.3 4.8M16.5 6h3c0 3-1.2 4.5-3.3 4.8M12 13.5V17M8.5 20.5h7l-.8-3.5H9.3Z" />
    </>
  ),
  montana: (
    <>
      <path d="m2.5 20 7-11.5 3.5 5.5 2-3 6.5 9Z" />
      <path d="M9.5 8.5V3.5l4 1.5-4 1.5" />
    </>
  ),
  foco: (
    <>
      <path d="M9 17.5h6M10 20.5h4M12 3.5a6 6 0 0 0-3.6 10.8c.4.3.6.8.6 1.3v1.9h6v-1.9c0-.5.2-1 .6-1.3A6 6 0 0 0 12 3.5Z" />
      <path d="M12 7.5a2.5 2.5 0 0 1 2.5 2.5" />
    </>
  ),
  nariz: (
    <>
      <path d="M12 16.5c-3.2 0-5.5-1.6-5.5-3.6S9 9.5 12 9.5s5.5 1.4 5.5 3.4-2.3 3.6-5.5 3.6Z" fill="currentColor" stroke="none" />
      <path d="M12 16.5v3M3 7c1.2-.8 2.3-1 3.5-.7M21 7c-1.2-.8-2.3-1-3.5-.7M5 3.5c1 0 2 .5 2.5 1.2M19 3.5c-1 0-2 .5-2.5 1.2" />
    </>
  ),
  medalla: (
    <>
      <path d="m8 3 3 6M16 3l-3 6M6.5 3h4M13.5 3h4" />
      <circle cx="12" cy="15" r="6" />
      <path d="m12 12 .9 1.9 2 .3-1.5 1.4.4 2-1.8-1-1.8 1 .4-2-1.5-1.4 2-.3Z" fill="currentColor" stroke="none" />
    </>
  ),
  boleto: (
    <>
      <path d="M3.5 7.5h17v3a2 2 0 0 0 0 3v3h-17v-3a2 2 0 0 0 0-3Z" />
      <path d="M14.5 7.5v9" strokeDasharray="1.6 1.6" />
      <path d="M7 12h4M9 10v4" />
    </>
  ),
  mas: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 8v8M8 12h8" />
    </>
  ),
  comodin: (
    <>
      <rect x="5.5" y="3" width="13" height="18" rx="2" />
      <path d="m12 8.2 1.2 2.4 2.6.4-1.9 1.8.5 2.6-2.4-1.3-2.4 1.3.5-2.6-1.9-1.8 2.6-.4Z" />
      <path d="M8 5.5h.01M16 18.5h.01" />
    </>
  ),
  musica: (
    <>
      <path d="M9 17.5V5.5l10-2v12" />
      <circle cx="6.5" cy="17.5" r="2.5" />
      <circle cx="16.5" cy="15.5" r="2.5" />
      <path d="m9 9.5 10-2" />
    </>
  ),
  megafono: (
    <>
      <path d="M4 10v4h3l8 4.5V5.5L7 10Z" />
      <path d="M7 14v4.5h2.5V15M18 9.5a3.5 3.5 0 0 1 0 5M20 7a7 7 0 0 1 0 10" />
    </>
  ),
};

/** Glifo de una insignia o premio (en currentColor). */
export function GlifoLogro({ icono, className = "h-6 w-6" }: { icono: string; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden className={className}>
      {GLIFOS[icono] ?? GLIFOS.medalla}
    </svg>
  );
}

const TAMANOS = {
  chica: { caja: "h-10 w-10", glifo: "h-5 w-5", estrella: "h-2.5 w-2.5" },
  media: { caja: "h-16 w-16", glifo: "h-8 w-8", estrella: "h-3 w-3" },
  grande: { caja: "h-28 w-28", glifo: "h-14 w-14", estrella: "h-4 w-4" },
};

/**
 * Medalla de una insignia: círculo con el degradado de su color, anillo y glifo en blanco. Abajo,
 * una estrella por nivel (bronce, plata, oro, diamante): llenas las alcanzadas. Bloqueada, en gris.
 */
export function Medalla({
  icono,
  color,
  nivel = 0,
  niveles = 1,
  bloqueada = false,
  tamano = "media",
  brillo = false,
  className = "",
}: {
  icono: string;
  color: string;
  nivel?: number;
  niveles?: number;
  bloqueada?: boolean;
  tamano?: keyof typeof TAMANOS;
  /** Destello giratorio (insignia recién ganada). */
  brillo?: boolean;
  className?: string;
}) {
  const c = COLORES_INSIGNIA[color] ?? COLORES_INSIGNIA.azul;
  const t = TAMANOS[tamano];
  const gris = bloqueada || nivel === 0;
  const borde = nivel > 0 ? COLOR_NIVEL[Math.min(nivel, 4) - 1] : "#cbd5e1";
  return (
    <span className={`inline-flex flex-col items-center gap-1 ${className}`}>
      <span className={`relative inline-flex ${t.caja}`}>
        {brillo && <span aria-hidden className="logro-destello absolute -inset-3 rounded-full" />}
        <span
          className={`relative inline-flex h-full w-full items-center justify-center rounded-full text-white shadow-md ${gris ? "grayscale-[85%] opacity-55" : ""}`}
          style={{ background: `radial-gradient(circle at 35% 30%, ${c.de}, ${c.a} 70%)`, boxShadow: `0 0 0 3px ${borde}, inset 0 -4px 0 ${c.anillo}55` }}
        >
          <span className="absolute inset-[12%] rounded-full border-2 border-white/40" aria-hidden />
          <GlifoLogro icono={icono} className={`relative ${t.glifo} drop-shadow`} />
          {bloqueada && (
            <span className="absolute -right-1 -bottom-1 inline-flex h-5 w-5 items-center justify-center rounded-full bg-slate-500 text-white ring-2 ring-white" aria-hidden>
              <svg viewBox="0 0 24 24" className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round">
                <rect x="5" y="11" width="14" height="9" rx="2" />
                <path d="M8 11V8a4 4 0 0 1 8 0v3" />
              </svg>
            </span>
          )}
        </span>
      </span>
      {niveles > 1 && (
        <span className="flex gap-0.5" aria-label={nivel ? `Nivel ${NOMBRES_NIVEL[nivel - 1]}` : "Sin nivel"}>
          {Array.from({ length: niveles }, (_, i) => (
            <svg key={i} viewBox="0 0 24 24" className={t.estrella} aria-hidden>
              <path d="m12 2 3 6.5 7 .9-5.1 4.8 1.3 7L12 17.8 5.8 21.2l1.3-7L2 9.4l7-.9Z" fill={i < nivel ? COLOR_NIVEL[i] : "#e2e8f0"} />
            </svg>
          ))}
        </span>
      )}
    </span>
  );
}

/** Ícono de un premio: boleto redondeado con su glifo. */
export function IconoPremio({ icono, apagado = false, className = "h-12 w-12" }: { icono: string; apagado?: boolean; className?: string }) {
  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center rounded-2xl text-white shadow-sm ${className} ${apagado ? "opacity-50 grayscale" : ""}`}
      style={{ background: "linear-gradient(135deg, #f59e0b, #ea580c)" }}
    >
      <GlifoLogro icono={icono} className="h-1/2 w-1/2" />
    </span>
  );
}

/** Ícono de la franja: medalla con listón (Insignias y puntos). */
export function IconoInsignias({ className = "h-[18px] w-[18px]" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden className={className}>
      <path d="m8 3 3 6M16 3l-3 6M6.5 3h4M13.5 3h4" />
      <circle cx="12" cy="15" r="6" />
      <path d="m12 12 .9 1.9 2 .3-1.5 1.4.4 2-1.8-1-1.8 1 .4-2-1.5-1.4 2-.3Z" />
    </svg>
  );
}
