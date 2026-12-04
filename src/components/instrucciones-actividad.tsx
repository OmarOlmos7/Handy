// "Instrucciones para la actividad" que escribe el profesor en el alta: van después del nombre y
// la matrícula del alumno, con la tipografía de la hoja (hoja impresa, PDF y ficha web).
import { parrafosInstrucciones } from "@/lib/alta-reactivos";
import { TextoMat } from "./texto-mat";

/** "Instrucciones para la actividad" del profesor, después del nombre y la matrícula. */
export function InstruccionesActividad({ texto, titulo, className = "" }: { texto?: string; titulo: string; className?: string }) {
  const parrafos = parrafosInstrucciones(texto);
  if (!parrafos.length) return null;
  return (
    <section className={`sin-cortar ${className}`}>
      <h2 className="text-[13px] font-bold uppercase tracking-[0.2em] text-tinta-600">{titulo}</h2>
      <div className="mt-1.5 space-y-1.5 text-[14.5px] leading-relaxed text-slate-800 [overflow-wrap:anywhere]">
        {parrafos.map((p, i) => (
          <p key={i}>
            <TextoMat texto={p} />
          </p>
        ))}
      </div>
    </section>
  );
}

