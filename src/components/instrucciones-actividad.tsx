// "Instrucciones para la actividad" que escribe el profesor en el alta: van después del nombre y
// la matrícula del alumno, con la tipografía de la hoja (hoja impresa, PDF y ficha web).
import { renglonesInstrucciones, resaltarClaves } from "@/lib/alta-reactivos";
import { TextoMat } from "./texto-mat";

/**
 * "Instrucciones para la actividad" del profesor, después del nombre y la matrícula. Respeta los
 * saltos de línea que escribió, sin espacio extra entre renglones; un renglón en blanco deja una
 * separación pequeña.
 */
export function InstruccionesActividad({
  texto,
  titulo,
  claves = [],
  className = "",
}: {
  texto?: string;
  titulo: string;
  /** Palabras clave de la actividad (título, rúbrica, temas): se muestran en negritas. */
  claves?: string[];
  className?: string;
}) {
  const renglones = renglonesInstrucciones(resaltarClaves(texto ?? "", claves));
  if (!renglones.length) return null;
  return (
    <section className={`sin-cortar ${className}`}>
      <h2 className="text-[13px] font-bold uppercase tracking-[0.2em] text-tinta-600">{titulo}</h2>
      <div className="mt-1 text-justify text-[14.5px] leading-snug text-slate-800 [hyphens:auto] [overflow-wrap:anywhere]">
        {renglones.map((p, i) =>
          p ? (
            <p key={i}>
              <TextoMat texto={p} negritas="font-semibold text-slate-900" />
            </p>
          ) : (
            <div key={i} className="h-1.5" aria-hidden />
          ),
        )}
      </div>
    </section>
  );
}
