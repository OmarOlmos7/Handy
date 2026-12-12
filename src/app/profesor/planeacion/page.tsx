import Link from "next/link";
import { NuevaPlaneacion } from "@/components/nueva-planeacion";
import { Encabezado, fechaLarga } from "@/components/ui";
import { formato } from "@/lib/i18n/idiomas";
import { textos } from "@/lib/i18n/servidor";
import { datosProfesor } from "@/lib/sesion";

/** Planeación Didáctica iA: las planeaciones del profesor y el alta de una nueva. */
export default async function PaginaPlaneaciones() {
  const { profesor, db } = await datosProfesor();
  const { t, locale } = await textos();
  const tp = t.planeacion;
  const todas = (db.planeaciones ?? []).filter((p) => p.profesorId === profesor.id);
  return (
    <>
      <Encabezado migas={[{ texto: t.profesor.comun.panel, href: "/profesor" }]} titulo={tp.titulo} subtitulo={tp.subtitulo} />
      <div className="mx-auto max-w-4xl space-y-8">
        {todas.length > 0 && (
          <section>
            <h2 className="mb-3 text-lg font-semibold text-slate-900">{tp.lista.titulo}</h2>
            <ul className="grid gap-3 sm:grid-cols-2">
              {todas.map((p) => {
                const grupo = db.grupos.find((g) => g.id === p.grupoId);
                const asignatura = db.asignaturas?.find((a) => a.id === p.asignaturaId);
                const leidas = p.unidades.filter((u) => u.analizada).length;
                const generadas = p.unidades.reduce((s, u) => s + u.generadas.filter((id) => db.actividades.some((a) => a.id === id)).length, 0);
                return (
                  <li key={p.id}>
                    <Link href={`/profesor/planeacion/${p.id}`} className="block rounded-xl bg-white p-4 shadow-sm ring-1 ring-slate-200 transition hover:ring-tinta-400">
                      <p className="font-semibold text-slate-900">{asignatura?.nombre ?? grupo?.materia ?? "—"}</p>
                      <p className="text-sm text-slate-600">
                        {grupo?.nombre}
                        {grupo?.inicio && grupo.fin ? ` · ${fechaLarga(grupo.inicio, locale)} – ${fechaLarga(grupo.fin, locale)}` : ""}
                      </p>
                      <p className="mt-2 text-xs text-slate-500">
                        {formato(tp.lista.unidades, { a: leidas, b: p.unidades.length })} · {formato(tp.lista.actividades, { n: generadas })}
                      </p>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>
        )}
        <section>
          <h2 className="mb-3 text-lg font-semibold text-slate-900">{todas.length ? tp.lista.nueva : tp.lista.vacia}</h2>
          <NuevaPlaneacion />
        </section>
      </div>
    </>
  );
}
