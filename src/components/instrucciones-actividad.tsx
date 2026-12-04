// "Instrucciones para la actividad" que escribe el profesor en el alta: van después del nombre y
// la matrícula del alumno, con la tipografía de la hoja (hoja impresa, PDF y ficha web).
import { renglonesInstrucciones } from "@/lib/alta-reactivos";
import { TextoMat } from "./texto-mat";

/**
 * "Instrucciones para la actividad" del profesor, después del nombre y la matrícula. Respeta los
 * saltos de línea que escribió, sin espacio extra entre renglones; un renglón en blanco deja una
 * separación pequeña.
 */
export function InstruccionesActividad({ texto, titulo, className = "" }: { texto?: string; titulo: string; className?: string }) {
  const renglones = renglonesInstrucciones(texto);
  if (!renglones.length) return null;
  return (
    <section className={`sin-cortar ${className}`}>
      <h2 className="text-[13px] font-bold uppercase tracking-[0.2em] text-tinta-600">{titulo}</h2>
      <div className="mt-1 text-[14.5px] leading-snug text-slate-800 [overflow-wrap:anywhere]">
        {renglones.map((p, i) =>
          p ? (
            <p key={i}>
              <TextoMat texto={p} />
            </p>
          ) : (
            <div key={i} className="h-1.5" aria-hidden />
          ),
        )}
      </div>
    </section>
  );
}
