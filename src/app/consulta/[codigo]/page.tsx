import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { ResponderConsulta } from "@/components/consultas/responder";
import { Logo } from "@/components/ui";
import { vistaAlumno } from "@/lib/consultas";
import { leerConsulta } from "@/lib/consultas-servidor";
import { textos } from "@/lib/i18n/servidor";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await textos();
  return { title: t.consultas.alumno.meta };
}

/** Página que abre el QR de una consulta en vivo: el alumno contesta sin cuenta y sin dar su nombre. */
export default async function PaginaConsultaAlumno({ params }: PageProps<"/consulta/[codigo]">) {
  await connection();
  const { codigo } = await params;
  const c = leerConsulta(codigo);
  if (!c) redirect("/consulta?error=1");
  const { t } = await textos();
  const inicial = vistaAlumno(c, t.consultas.fijas);
  return (
    <main className="mx-auto w-full max-w-md flex-1 px-4 py-6">
      <div className="mb-4 flex justify-center">
        <Logo />
      </div>
      <ResponderConsulta codigo={c.id} inicial={inicial} />
    </main>
  );
}
