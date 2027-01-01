import { degradadoCurso } from "@/lib/colores";

/**
 * Franja de imagen de la tarjeta: degradado del claro al oscuro del color del curso, con trazos
 * suaves como de lápiz de color. Con imagen, la imagen queda debajo teñida por el degradado.
 */
export function FranjaImagen({ color, src, className = "" }: { color?: string; src?: string; className?: string }) {
  return (
    <div className={`relative overflow-hidden ${className}`} style={{ background: degradadoCurso(color) }} aria-hidden>
      {src && (
        <>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={src} alt="" className="absolute inset-0 h-full w-full object-cover" loading="lazy" />
          <div className="absolute inset-0 mix-blend-multiply" style={{ background: degradadoCurso(color, true) }} />
        </>
      )}
      <div
        className="absolute inset-0 opacity-25 mix-blend-soft-light"
        style={{ backgroundImage: "repeating-linear-gradient(115deg, #fff 0 1px, transparent 1px 5px)" }}
      />
    </div>
  );
}
