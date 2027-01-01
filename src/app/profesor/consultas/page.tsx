import type { Metadata } from "next";
import Link from "next/link";
import { duplicarConsulta, eliminarConsulta, nuevaConsulta } from "@/app/acciones-consultas";
import { BotonBorrarConsulta } from "@/components/consultas/borrar";
import { IconoTipo } from "@/components/consultas/iconos";
import { Boton, BotonLink, Encabezado, Insignia, fechaLarga } from "@/components/ui";
import { codigoLegible, TIPOS_PREGUNTA } from "@/lib/consultas";
import { consultasDe } from "@/lib/consultas-servidor";
import { formato } from "@/lib/i18n/idiomas";
import { textos } from "@/lib/i18n/servidor";
import { requerirProfesor } from "@/lib/sesion";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await textos();
  return { title: t.consultas.titulo };
}

/** Consultas en vivo del profesor (Herramientas → Consultas): crear, editar, presentar y borrar. */
export default async function PaginaConsultas() {
  const profesor = await requerirProfesor();
  const { t, locale } = await textos();
  const tc = t.consultas;
  const lista = consultasDe(profesor.id);
  return (
    <>
      <Encabezado
        migas={[{ texto: t.profesor.comun.panel, href: "/profesor" }]}
        rutaEtiqueta={t.profesor.comun.ruta}
        titulo={`📊 ${tc.titulo}`}
        subtitulo={tc.subtitulo}
        acciones={
          <form action={nuevaConsulta}>
            <Boton type="submit">+ {tc.nueva}</Boton>
          </form>
        }
      />
      {/* Tipos de pregunta disponibles, como recordatorio. */}
      <ul className="mb-5 flex flex-wrap gap-2">
        {TIPOS_PREGUNTA.map((tipo) => (
          <li key={tipo} className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 text-xs font-medium text-slate-700 ring-1 ring-slate-200" title={tc.ayudaTipos[tipo]}>
            <IconoTipo tipo={tipo} />
            {tc.tipos[tipo]}
          </li>
        ))}
      </ul>
      {lista.length === 0 ? (
        <p className="rounded-xl bg-white p-8 text-center text-sm text-slate-600 ring-1 ring-slate-200">{tc.vacia}</p>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {lista.map((c) => (
            <li key={c.id} className="flex flex-col rounded-xl bg-white p-4 shadow-sm ring-1 ring-slate-200">
              <div className="flex items-start justify-between gap-2">
                <Link href={`/profesor/consultas/${c.id}`} className="min-w-0 font-semibold text-slate-900 hover:text-tinta-700">
                  {c.titulo || tc.tituloOmision}
                </Link>
                {c.enVivo && <span className="shrink-0 whitespace-nowrap"><Insignia tono="rojo">● {tc.enVivo}</Insignia></span>}
              </div>
              <p className="mt-1 text-sm text-slate-600">
                {c.diapositivas.length === 1 ? tc.unaPregunta : formato(tc.preguntas, { n: c.diapositivas.length })} · <span className="font-mono">{formato(tc.codigo, { c: codigoLegible(c.id) })}</span>
              </p>
              <p className="text-xs text-slate-500">{formato(tc.actualizada, { fecha: fechaLarga(c.actualizada.slice(0, 10), locale) })}</p>
              <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
                <BotonLink href={`/profesor/consultas/${c.id}/presentar`} variante="verde" className="px-3 py-1.5">
                  ▶ {tc.presentar}
                </BotonLink>
                <BotonLink href={`/profesor/consultas/${c.id}`} variante="secundario" className="px-3 py-1.5">
                  ✎ {tc.editar}
                </BotonLink>
                <form action={duplicarConsulta.bind(null, c.id)}>
                  <Boton type="submit" variante="fantasma" className="px-2 py-1.5" title={tc.editor.duplicar}>
                    ⧉
                  </Boton>
                </form>
                <BotonBorrarConsulta accion={eliminarConsulta.bind(null, c.id)} confirmar={formato(tc.confirmarBorrar, { titulo: c.titulo })} texto={tc.borrar} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
