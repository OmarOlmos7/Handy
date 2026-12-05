import type { Metadata } from "next";
import { Temporizador } from "@/components/temporizador";
import { Encabezado } from "@/components/ui";
import { textos } from "@/lib/i18n/servidor";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await textos();
  return { title: t.marco.temporizador.titulo };
}

/** Temporizador del salón: herramienta de la franja izquierda del profesor. */
export default async function PaginaTemporizador() {
  const { t } = await textos();
  return (
    <>
      <Encabezado migas={[{ texto: t.profesor.comun.panel, href: "/profesor" }]} rutaEtiqueta={t.profesor.comun.ruta} titulo={`⏱️ ${t.marco.temporizador.titulo}`} subtitulo={t.marco.temporizador.subtitulo} />
      <Temporizador />
    </>
  );
}
