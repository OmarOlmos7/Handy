import type { Metadata } from "next";
import { ManualAyuda } from "@/components/manual-ayuda";
import { manualProfesor } from "@/lib/ayuda";

export const metadata: Metadata = { title: "Ayuda y manual de usuario" };

/** Ayuda del profesor (signo ? junto al engrane): su manual completo y, al final, la guía del alumno. */
export default function PaginaAyudaProfesor() {
  return (
    <ManualAyuda
      partes={manualProfesor}
      titulo="Ayuda y manual de usuario"
      subtitulo="Cómo usar cada herramienta paso a paso, en el orden del menú de la izquierda: herramientas, creación (asignatura, curso, planeación didáctica y actividades), seguridad y la guía del alumno."
    />
  );
}
