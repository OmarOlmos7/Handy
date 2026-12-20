import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Presentador } from "@/components/consultas/presentador";
import { codigoLegible } from "@/lib/consultas";
import { consultaDelProfesor } from "@/lib/consultas-servidor";
import { textos } from "@/lib/i18n/servidor";
import { qrDataUrl, urlBase } from "@/lib/qr";
import { requerirProfesor } from "@/lib/sesion";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await textos();
  return { title: t.consultas.presentar };
}

/** Presentador de la consulta en vivo: diapositiva en grande con QR, miniaturas y controles. */
export default async function PaginaPresentarConsulta({ params }: PageProps<"/profesor/consultas/[codigo]/presentar">) {
  const { codigo } = await params;
  const profesor = await requerirProfesor();
  const consulta = consultaDelProfesor(codigo, profesor.id);
  if (!consulta) notFound();
  const base = await urlBase();
  const union = {
    url: `${base.replace(/^https?:\/\//, "")}/consulta`,
    codigo: codigoLegible(consulta.id),
    qr: await qrDataUrl(`${base}/consulta/${consulta.id}`),
  };
  return <Presentador consulta={consulta} union={union} />;
}
