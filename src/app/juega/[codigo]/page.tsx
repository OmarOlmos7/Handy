import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { JugadorJuego } from "@/components/juegos/jugador";
import { Logo } from "@/components/ui";
import { leerJuego } from "@/lib/juegos-servidor";

export const metadata: Metadata = { title: "Juega con Pascal" };

/** Página que abre el QR del juego: el alumno entra con un apodo, sin cuenta. */
export default async function PaginaJugador({ params }: PageProps<"/juega/[codigo]">) {
  await connection();
  const { codigo } = await params;
  if (!leerJuego(codigo)) redirect("/juega?error=1");
  return (
    <main className="mx-auto w-full max-w-md flex-1 px-4 py-6">
      <div className="mb-4 flex justify-center">
        <Logo />
      </div>
      <JugadorJuego codigo={codigo} />
    </main>
  );
}
