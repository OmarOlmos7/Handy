import type { Metadata } from "next";
import Link from "next/link";
import { BitacoraAsesorias } from "@/components/asesorias";
import { IconoCalendario } from "@/components/iconos";
import { BotonLink, Encabezado, Tarjeta } from "@/components/ui";
import { asesoriasDelCurso, duracionTexto, resumenAsesorias } from "@/lib/asesorias";
import { textoPeriodo, vistaAsesoria } from "@/lib/asesorias-vista";
import { textos } from "@/lib/i18n/servidor";
import { datosProfesor } from "@/lib/sesion";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await textos();
  return { title: t.asesorias.meta };
}

/**
 * Herramienta "Asesorías" del profesor: las asesorías de todos sus cursos activos. Arriba, los
 * totales; un basculante elige "Todos los cursos" o uno; abajo, la bitácora (registrar lo revisado)
 * y, a la derecha, cada curso con su LED rojo si tiene asesorías solicitadas y el enlace a su vista.
 */
export default async function AsesoriasProfesor({ searchParams }: PageProps<"/profesor/asesorias">) {
  const q = await searchParams;
  const { db } = await datosProfesor();
  const { t, locale } = await textos();
  const ta = t.asesorias;
  const tc = ta.curso;
  const tg = ta.general;
  const ahora = new Date();
  const agenda = (db.agendas ?? [])[0];
  const asesorias = db.asesorias ?? [];
  const cursos = db.grupos.filter((g) => !g.archivado);
  const pedido = typeof q.curso === "string" ? q.curso : undefined;
  const elegido = cursos.find((g) => g.id === pedido);
  const enSeleccion = elegido ? [elegido] : cursos;
  const resumenes = cursos.map((g) => ({ g, r: resumenAsesorias(asesorias, g, undefined, ahora) }));
  const sel = resumenes.filter((x) => enSeleccion.includes(x.g));
  const suma = (k: "realizadas" | "minutos" | "proximas" | "porRegistrar") => sel.reduce((s, x) => s + x.r[k], 0);
  const vistas = enSeleccion.flatMap((g) => asesoriasDelCurso(asesorias, g.id).map((a) => vistaAsesoria(a, { grupo: g, locale, agenda, paraProfesor: true }, ahora)));
  const nombre = (g: { materia: string; nombre: string }) => `${g.materia} · ${g.nombre}`;
  const chip = (activo: boolean) =>
    `inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-sm font-medium ring-1 ${activo ? "bg-tinta-600 text-white ring-tinta-600" : "bg-white text-slate-700 ring-slate-300 hover:ring-tinta-300"}`;
  const led = <span aria-hidden className="luz-en-curso inline-block h-2.5 w-2.5 shrink-0 rounded-full bg-red-600" />;

  return (
    <>
      <Encabezado
        migas={[{ texto: t.profesor.comun.panel, href: "/profesor" }]}
        rutaEtiqueta={t.profesor.comun.ruta}
        titulo={`🙋 ${ta.meta}`}
        subtitulo={tg.subtitulo}
        acciones={
          <BotonLink href={`/profesor/agenda?vista=editar${elegido ? `&curso=${elegido.id}` : ""}`}>
            <IconoCalendario /> {ta.profesor.abrirAgenda}
          </BotonLink>
        }
      />
      {cursos.length === 0 ? (
        <Tarjeta className="text-sm text-slate-600">{tg.sinCursos}</Tarjeta>
      ) : (
        <>
          <nav aria-label={tg.porCurso} className="mb-4 flex flex-wrap gap-2">
            <Link href="/profesor/asesorias" aria-current={!elegido ? "page" : undefined} className={chip(!elegido)}>
              {tg.todos}
            </Link>
            {resumenes.map(({ g, r }) => (
              <Link key={g.id} href={`/profesor/asesorias?curso=${g.id}`} aria-current={elegido?.id === g.id ? "page" : undefined} className={chip(elegido?.id === g.id)}>
                {r.proximas > 0 && led}
                {nombre(g)}
              </Link>
            ))}
          </nav>
          <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
            {[
              { titulo: tg.solicitadas, valor: String(suma("proximas")), clase: suma("proximas") ? "text-red-700" : "text-slate-900" },
              { titulo: ta.estado.porRegistrar, valor: String(suma("porRegistrar")), clase: suma("porRegistrar") ? "text-aviso" : "text-slate-900" },
              { titulo: tc.realizadas, valor: String(suma("realizadas")), clase: "text-acierto" },
              { titulo: tc.tiempo, valor: duracionTexto(suma("minutos")), clase: "text-slate-900" },
            ].map((x) => (
              <Tarjeta key={x.titulo} className="!p-4">
                <p className="text-xs text-slate-500">{x.titulo}</p>
                <p className={`mt-1 text-2xl font-semibold ${x.clase}`}>{x.valor}</p>
              </Tarjeta>
            ))}
          </div>
          <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
            <section>
              <h2 className="mb-3 text-lg font-semibold">{tc.bitacora}</h2>
              <BitacoraAsesorias asesorias={vistas} mostrarCurso={!elegido} />
            </section>
            <aside>
              <h2 className="mb-3 text-lg font-semibold">{tg.porCurso}</h2>
              <ul className="space-y-2">
                {sel.map(({ g, r }) => (
                  <li key={g.id} className="rounded-xl bg-white p-3 shadow-sm ring-1 ring-slate-200">
                    <p className="flex items-center gap-2 font-medium text-slate-900">
                      {r.proximas > 0 && led}
                      <span className="min-w-0 truncate">{nombre(g)}</span>
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500">{textoPeriodo(ta, g.inicio, g.fin, locale) ?? ta.sinPeriodo}</p>
                    <p className="mt-1 flex flex-wrap gap-x-3 text-xs text-slate-600">
                      <span>
                        {tg.solicitadas}: <b className={r.proximas ? "text-red-700" : ""}>{r.proximas}</b>
                      </span>
                      <span>
                        {tc.realizadas}: <b>{r.realizadas}</b>
                      </span>
                      <span>{duracionTexto(r.minutos)}</span>
                    </p>
                    <Link href={`/profesor/grupos/${g.id}/asesorias`} className="mt-2 inline-block text-sm font-medium text-tinta-700 hover:underline">
                      {tg.verCurso} →
                    </Link>
                  </li>
                ))}
              </ul>
            </aside>
          </div>
        </>
      )}
    </>
  );
}
