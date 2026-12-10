import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";

type Variante = "primario" | "secundario" | "fantasma" | "paso" | "verde";

const estilosBoton: Record<Variante, string> = {
  primario: "bg-tinta-600 text-white hover:bg-tinta-700 shadow-sm",
  secundario: "bg-white text-slate-800 ring-1 ring-slate-300 hover:bg-slate-50",
  fantasma: "text-tinta-700 hover:bg-tinta-50",
  /** Botón del paso que sigue en el flujo de una actividad: verde y destellando. */
  paso: "paso-siguiente bg-emerald-600 text-white hover:bg-emerald-700 shadow-sm",
  /** Verde sin destello (p. ej. "Editar proyecto"). */
  verde: "bg-emerald-600 text-white hover:bg-emerald-700 shadow-sm",
};

const baseBoton =
  "inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-tinta-500 disabled:opacity-50";

/** Clase de los campos de formulario. */
export const campo =
  "mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-tinta-500 focus:ring-2 focus:ring-tinta-100";

export function BotonLink({
  variante = "primario",
  className = "",
  ...props
}: ComponentProps<typeof Link> & { variante?: Variante }) {
  return <Link className={`${baseBoton} ${estilosBoton[variante]} ${className}`} {...props} />;
}

export function Boton({
  variante = "primario",
  className = "",
  ...props
}: ComponentProps<"button"> & { variante?: Variante }) {
  return <button className={`${baseBoton} ${estilosBoton[variante]} ${className}`} {...props} />;
}

export function Tarjeta({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <section className={`rounded-xl bg-white p-5 shadow-sm ring-1 ring-slate-200 ${className}`}>
      {children}
    </section>
  );
}

export type Tono = "gris" | "azul" | "verde" | "rojo" | "ambar";
const tonos: Record<Tono, string> = {
  gris: "bg-slate-100 text-slate-700",
  azul: "bg-tinta-50 text-tinta-700",
  verde: "bg-acierto-suave text-acierto",
  rojo: "bg-error-suave text-error",
  ambar: "bg-aviso-suave text-aviso",
};

export function Insignia({ tono = "gris", children }: { tono?: Tono; children: ReactNode }) {
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${tonos[tono]}`}>
      {children}
    </span>
  );
}

export { InsigniaActividad, InsigniaEntrega, InsigniaNivel } from "./insignias";

export function colorCalificacion(cal: number, escala: 10 | 100 = 10) {
  const sobre10 = (cal * 10) / escala;
  if (sobre10 >= 8.5) return "text-acierto";
  if (sobre10 >= 7) return "text-aviso";
  return "text-error";
}

/** Barra horizontal de porcentaje (0 a 100). */
export function Barra({ valor, tono }: { valor: number; tono?: "auto" | "azul" }) {
  const color =
    tono === "azul"
      ? "bg-tinta-500"
      : valor >= 85
        ? "bg-acierto"
        : valor >= 70
          ? "bg-amber-500"
          : "bg-error";
  return (
    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100" role="presentation">
      <div className={`h-full rounded-full ${color}`} style={{ width: `${Math.max(2, valor)}%` }} />
    </div>
  );
}

export function Encabezado({
  titulo,
  subtitulo,
  migas,
  acciones,
  rutaEtiqueta = "Ruta",
}: {
  titulo: string;
  subtitulo?: ReactNode;
  migas?: { texto: string; href: string }[];
  acciones?: ReactNode;
  rutaEtiqueta?: string;
}) {
  return (
    <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        {migas && (
          <nav className="mb-1 flex flex-wrap gap-1 text-sm text-slate-500" aria-label={rutaEtiqueta}>
            {migas.map((m, i) => (
              <span key={m.href}>
                <Link href={m.href} className="hover:text-tinta-700">
                  {m.texto}
                </Link>
                {i < migas.length - 1 && <span className="mx-1">/</span>}
              </span>
            ))}
          </nav>
        )}
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">{titulo}</h1>
        {subtitulo && <p className="mt-1 text-sm text-slate-600">{subtitulo}</p>}
      </div>
      {acciones && <div className="no-imprimir flex flex-wrap gap-2 sm:shrink-0 sm:justify-end">{acciones}</div>}
    </div>
  );
}

/** Color de "eskola" en el nombre de la app: naranja del foco del logo, que contrasta con "iEureka" en negro. */
export const COLOR_ESKOLA = "#ea580c";

/**
 * Nombre de la app con dos tonos: "iEureka" en el color del texto (negro) y "eskola" en naranja
 * degradado. `columna` lo pone en dos líneas (encabezados con logo grande).
 */
export function NombreApp({ columna = false, className = "" }: { columna?: boolean; className?: string }) {
  const eskola = (
    <span className="bg-linear-to-r from-amber-500 to-orange-600 bg-clip-text text-transparent print:bg-none print:text-[#ea580c]">
      eskola
    </span>
  );
  if (columna) {
    return (
      <span className={`flex flex-col ${className}`}>
        <span>iEureka</span>
        {eskola}
      </span>
    );
  }
  return (
    <span className={className}>
      iEureka {eskola}
    </span>
  );
}

/** Logo con el nombre; `src` cambia la imagen (por ejemplo, el logo propio del profesor). */
export function Logo({ claro = false, grande = false, src = "/logo.png" }: { claro?: boolean; grande?: boolean; src?: string }) {
  const color = claro ? "text-white" : "text-slate-900";
  if (grande) {
    // Versión grande: logo y nombre en dos líneas que miden juntas el 60 % del alto del logo.
    return (
      <span className={`flex items-center gap-3 font-bold tracking-tight md:gap-5 ${color}`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={src} alt="" width={330} height={382} className="h-24 w-auto max-w-[9rem] object-contain md:h-40 md:max-w-[14rem]" />
        <NombreApp columna className="text-[26px] leading-[29px] md:text-[43px] md:leading-[48px]" />
      </span>
    );
  }
  return (
    <span className={`flex items-center gap-2 font-semibold ${color}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt="" width={36} height={42} className="h-10 w-auto max-w-[5rem] object-contain" />
      <NombreApp />
    </span>
  );
}

export function fechaLarga(iso: string, locale?: string) {
  const [a, m, d] = iso.split("-").map(Number);
  if (locale && !locale.startsWith("es")) {
    return new Date(Date.UTC(a, m - 1, d)).toLocaleDateString(locale, { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
  }
  const meses = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
  return `${d} ${meses[m - 1]} ${a}`;
}
