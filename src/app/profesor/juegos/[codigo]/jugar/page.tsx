import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { PresentadorJuego } from "@/components/juegos/presentador";
import { codigoLegibleJuego, preguntasJugables } from "@/lib/juegos";
import { juegoDelProfesor } from "@/lib/juegos-servidor";
import { qrDataUrl, urlBase } from "@/lib/qr";
import { requerirProfesor } from "@/lib/sesion";

export const metadata: Metadata = { title: "Jugar · Juega con Pascal" };

/** Pantalla del salón: sala con QR, preguntas, respuesta con campana, carrera y podio. */
export default async function PaginaJugar({ params }: PageProps<"/profesor/juegos/[codigo]/jugar">) {
  const { codigo } = await params;
  const profesor = await requerirProfesor();
  const juego = juegoDelProfesor(codigo, profesor.id);
  if (!juego) notFound();
  // Con preguntas incompletas se regresa al editor, que dice qué falta.
  if (!juego.preguntas.length || preguntasJugables(juego.preguntas).length !== juego.preguntas.length) redirect(`/profesor/juegos/${juego.id}`);
  const base = await urlBase();
  const union = {
    url: `${base.replace(/^https?:\/\//, "")}/juega`,
    codigo: codigoLegibleJuego(juego.id),
    qr: await qrDataUrl(`${base}/juega/${juego.id}`),
  };
  return <PresentadorJuego juego={juego} union={union} />;
}
