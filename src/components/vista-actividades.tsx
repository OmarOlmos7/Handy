// Botón basculante de la vista "Actividades" de un curso (profesor y alumno): cambia entre las
// actividades del curso (línea de tiempo y actividades por unidad) y las del proyecto (línea de
// tiempo del proyecto y actividades por entrega). Son enlaces (?vista=proyecto), con el mismo
// aspecto que el componente Basculante.
import Link from "next/link";
import type { Diccionario } from "@/lib/i18n/diccionario";

export type VistaActividades = "actividades" | "proyecto";

/** Lee la vista pedida en la dirección (por omisión, las actividades del curso). */
export function vistaPedida(v: string | string[] | undefined): VistaActividades {
  return v === "proyecto" ? "proyecto" : "actividades";
}

export function BasculanteVista({ base, activa, t }: { base: string; activa: VistaActividades; t: Diccionario }) {
  const tp = t.marco.proyectoCurso;
  const opciones: { valor: VistaActividades; texto: string; icono: string; href: string }[] = [
    { valor: "actividades", texto: tp.actividades, icono: "📚", href: base },
    { valor: "proyecto", texto: tp.proyecto, icono: "🏆", href: `${base}?vista=proyecto` },
  ];
  return (
    <nav aria-label={tp.etiqueta} className="inline-flex max-w-full gap-1 rounded-full bg-tinta-600 p-1 shadow-sm">
      {opciones.map((o) => {
        const activo = o.valor === activa;
        return (
          <Link
            key={o.valor}
            href={o.href}
            aria-current={activo ? "page" : undefined}
            className={`inline-flex min-w-0 items-center justify-center gap-1.5 rounded-full px-4 py-1.5 text-sm font-semibold whitespace-nowrap transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white ${
              activo ? "bg-white text-tinta-700 shadow" : "text-white/90 hover:bg-white/15 hover:text-white"
            }`}
          >
            {activo ? (
              <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <path d="m5 12.5 4.5 4.5L19 7.5" />
              </svg>
            ) : (
              <span aria-hidden className="shrink-0">
                {o.icono}
              </span>
            )}
            <span className="truncate">{o.texto}</span>
          </Link>
        );
      })}
    </nav>
  );
}

/**
 * Botón "Mis actividades" del alumno (arriba a la derecha): lleva al alta de sus actividades
 * propias de autoestudio, con el formulario de Pascal ya abierto.
 */
export function BotonMisActividades({ grupoId, t, className = "" }: { grupoId: string; t: Diccionario; className?: string }) {
  const tm = t.analiticasAlumno;
  return (
    <Link
      href={`/alumno/cursos/${grupoId}/autoestudio?nueva=1#estudiar`}
      title={tm.misActividadesAyuda}
      className={`inline-flex items-center justify-center gap-1.5 rounded-full bg-emerald-600 px-4 py-2 text-sm font-semibold whitespace-nowrap text-white shadow-sm transition hover:bg-emerald-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 ${className}`}
    >
      <span aria-hidden>✨</span>
      {tm.misActividades}
      <span aria-hidden className="text-base leading-none">+</span>
    </Link>
  );
}
