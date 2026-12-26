import type { Metadata } from "next";
import { ManualAyuda } from "@/components/manual-ayuda";
import { manualAlumno } from "@/lib/ayuda";

export const metadata: Metadata = { title: "Ayuda" };

/** Ayuda del alumno (signo ? junto al engrane): cómo entrar, entregar y estudiar con Pascal. */
export default function PaginaAyudaAlumno() {
  return (
    <ManualAyuda
      partes={manualAlumno}
      titulo="Ayuda"
      subtitulo="Cómo crear tu cuenta, entregar tus actividades, ver tus resultados y estudiar con Pascal."
    />
  );
}
