import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Boton, Logo } from "@/components/ui";
import { leerConsulta } from "@/lib/consultas-servidor";
import { textos } from "@/lib/i18n/servidor";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await textos();
  return { title: t.consultas.alumno.meta };
}

async function entrar(form: FormData) {
  "use server";
  const codigo = String(form.get("codigo") ?? "").replace(/\D/g, "");
  if (codigo.length === 6 && leerConsulta(codigo)) redirect(`/consulta/${codigo}`);
  redirect("/consulta?error=1");
}

/** Entrada a una consulta en vivo escribiendo el código de 6 dígitos (para quien no escanea el QR). */
export default async function EntrarConsulta({ searchParams }: PageProps<"/consulta">) {
  const { error } = await searchParams;
  const { t } = await textos();
  const ta = t.consultas.alumno;
  return (
    <main className="mx-auto w-full max-w-md flex-1 px-4 py-8">
      <Logo />
      <form action={entrar} className="mt-6 space-y-4 rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
        <h1 className="text-lg font-semibold text-slate-900">📊 {ta.meta}</h1>
        <label className="block text-sm text-slate-600">
          {ta.codigo}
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
        <p className="text-xs text-slate-500">{ta.pista}</p>
        {error && <p className="rounded-lg bg-error-suave px-3 py-2 text-sm text-error">{ta.noExiste}</p>}
        <Boton type="submit" className="w-full py-3 text-base">
          {ta.entrar}
        </Boton>
      </form>
    </main>
  );
}
