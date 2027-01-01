import type { Metadata } from "next";
import Link from "next/link";
import { duplicarJuego, eliminarJuego, nuevoJuego } from "@/app/acciones-juegos";
import { BotonBorrarConsulta } from "@/components/consultas/borrar";
import { Pascal } from "@/components/juegos/comun";
import { Boton, BotonLink, Encabezado, Insignia, fechaLarga } from "@/components/ui";
import { codigoLegibleJuego, PUNTOS_ACIERTO, PUNTOS_ESFUERZO } from "@/lib/juegos";
import { juegosDe } from "@/lib/juegos-servidor";
import { textos } from "@/lib/i18n/servidor";
import { requerirProfesor } from "@/lib/sesion";

export const metadata: Metadata = { title: "Juega con Pascal" };

/** Juegos de preguntas del profesor (Herramientas → Juega con Pascal): crear, editar, jugar y borrar. */
export default async function PaginaJuegos() {
  const profesor = await requerirProfesor();
  const { t, locale } = await textos();
  const lista = juegosDe(profesor.id);
  return (
    <>
      <Encabezado
        migas={[{ texto: t.profesor.comun.panel, href: "/profesor" }]}
        rutaEtiqueta={t.profesor.comun.ruta}
        titulo="⚽ Juega con Pascal"
        subtitulo="Concurso de preguntas en vivo: los alumnos entran con el QR y un apodo, y avanzan por la cancha hacia la portería."
        acciones={
          <form action={nuevoJuego}>
            <Boton type="submit">+ Nuevo juego</Boton>
          </form>
        }
      />
      <section className="mb-5 flex flex-col items-center gap-4 rounded-2xl bg-gradient-to-r from-emerald-50 to-sky-50 p-4 ring-1 ring-emerald-200 sm:flex-row">
        <Pascal pose="corre" className="h-24 w-24 shrink-0" alt="Pascal con el balón" />
        <div className="text-sm text-slate-700">
          <p className="font-semibold text-slate-900">¿Cómo se ganan los puntos?</p>
          <ul className="mt-1 list-disc space-y-0.5 pl-5">
            <li>
              <strong>{PUNTOS_ACIERTO}</strong> por cada respuesta correcta.
            </li>
            <li>
              <strong>Bono de esfuerzo de hasta {PUNTOS_ESFUERZO}</strong>: una curva normal centrada en el tiempo en que contestó el 40 % de la clase. Quien piensa con calma gana más que quien contesta al aventón.
            </li>
            <li>
              <strong>Racha</strong> opcional: +10, +20 y +30 por aciertos seguidos.
            </li>
          </ul>
        </div>
      </section>
      {lista.length === 0 ? (
        <p className="rounded-xl bg-white p-8 text-center text-sm text-slate-600 ring-1 ring-slate-200">Aún no tienes juegos. Crea el primero con «+ Nuevo juego».</p>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {lista.map((j) => (
            <li key={j.id} className="flex flex-col rounded-xl bg-white p-4 shadow-sm ring-1 ring-slate-200">
              <div className="flex items-start justify-between gap-2">
                <Link href={`/profesor/juegos/${j.id}`} className="min-w-0 font-semibold text-slate-900 hover:text-tinta-700">
                  {j.titulo || "Juego sin título"}
                </Link>
                {j.enVivo && (
                  <span className="shrink-0 whitespace-nowrap">
                    <Insignia tono="rojo">● En juego</Insignia>
                  </span>
                )}
              </div>
              <p className="mt-1 text-sm text-slate-600">
                {j.preguntas.length === 1 ? "1 pregunta" : `${j.preguntas.length} preguntas`} · <span className="font-mono">Código {codigoLegibleJuego(j.id)}</span>
              </p>
              <p className="text-xs text-slate-500">Actualizado el {fechaLarga(j.actualizado.slice(0, 10), locale)}</p>
              <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
                <BotonLink href={`/profesor/juegos/${j.id}/jugar`} variante="verde" className="px-3 py-1.5">
                  ▶ Jugar
                </BotonLink>
                <BotonLink href={`/profesor/juegos/${j.id}`} variante="secundario" className="px-3 py-1.5">
                  ✎ Editar
                </BotonLink>
                <form action={duplicarJuego.bind(null, j.id)}>
                  <Boton type="submit" variante="fantasma" className="px-2 py-1.5" title="Duplicar">
                    ⧉
                  </Boton>
                </form>
                <BotonBorrarConsulta accion={eliminarJuego.bind(null, j.id)} confirmar={`¿Borrar el juego «${j.titulo}»? Se pierden sus preguntas y resultados.`} texto="Borrar" />
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
