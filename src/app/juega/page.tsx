import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Pascal } from "@/components/juegos/comun";
import { Boton, Logo } from "@/components/ui";
import { leerJuego } from "@/lib/juegos-servidor";

export const metadata: Metadata = { title: "Juega con Pascal" };

async function entrar(form: FormData) {
  "use server";
  const codigo = String(form.get("codigo") ?? "").replace(/\D/g, "");
  if (codigo.length === 6 && leerJuego(codigo)) redirect(`/juega/${codigo}`);
  redirect("/juega?error=1");
}

/** Entrada a un juego escribiendo el código de 6 dígitos (para quien no escanea el QR). */
export default async function EntrarJuego({ searchParams }: PageProps<"/juega">) {
  const { error } = await searchParams;
  return (
    <main className="mx-auto w-full max-w-md flex-1 px-4 py-8">
      <Logo />
      <form action={entrar} className="mt-6 space-y-4 rounded-2xl bg-white p-5 text-center shadow-sm ring-1 ring-slate-200">
        <Pascal pose="corre" className="mx-auto h-28 w-28" alt="Pascal con el balón" />
        <h1 className="text-xl font-black text-slate-900">⚽ Juega con Pascal</h1>
        <label className="block text-left text-sm text-slate-600">
          Código del juego
          <input
            name="codigo"
            inputMode="numeric"
            autoComplete="off"
            pattern="[0-9 ]{6,7}"
            maxLength={7}
            required
            placeholder="123 456"
            className="mt-1 w-full rounded-xl border border-slate-300 px-4 py-3 text-center font-mono text-3xl tracking-widest outline-none focus:border-tinta-500"
          />
        </label>
        <p className="text-xs text-slate-500">Está en la pantalla del salón, debajo del QR.</p>
        {error && <p className="rounded-lg bg-error-suave px-3 py-2 text-sm text-error">No encontramos ese juego. Revisa el código.</p>}
        <Boton type="submit" variante="verde" className="w-full py-3 text-base">
          Entrar
        </Boton>
      </form>
    </main>
  );
}
