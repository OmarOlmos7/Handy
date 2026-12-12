import { VistaPlaneacion } from "@/components/vista-planeacion";

/** Planeación didáctica (tabla por unidad), abierta desde Planeación Didáctica iA. */
export default async function PaginaPlaneacion({ params }: PageProps<"/profesor/planeacion/[id]">) {
  const { id } = await params;
  return <VistaPlaneacion planId={id} />;
}
