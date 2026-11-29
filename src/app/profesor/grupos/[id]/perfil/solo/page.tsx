import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BarraDistribucion, ChipSolo, EscaleraSolo, LeyendaSolo } from "@/components/solo";
import { tarjetaTablero } from "@/components/tablero-perfil";
import { Encabezado } from "@/components/ui";
import { grupoDe, leer } from "@/lib/almacen";
import { asignaturaDelCurso } from "@/lib/asignaturas";
import { perfilActivo } from "@/lib/banderas";
import { formato } from "@/lib/i18n/idiomas";
import { textos } from "@/lib/i18n/servidor";
import type { NivelSolo } from "@/lib/perfil/crear";
import { datosPerfilGrupo, filasDiagnostico } from "@/lib/perfil/diagnostico-inicial";
import { indiceSolo, tableroSolo } from "@/lib/perfil/solo";
import { datosProfesor } from "@/lib/sesion";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await textos();
  return { title: t.perfil.solo.tituloGrupo };
}

/**
 * Tablero SOLO del grupo: caracteriza el curso, cada unidad, cada actividad y a cada estudiante con
 * la taxonomía SOLO. Solo cuentan los alumnos con consentimiento.
 */
export default async function TableroSoloGrupo({ params }: PageProps<"/profesor/grupos/[id]/perfil/solo">) {
  const { id } = await params;
  const { db } = await datosProfesor();
  if (!perfilActivo()) notFound();
  const grupo = grupoDe(db, id);
  if (!grupo) notFound();
  const { t } = await textos();
  const tp = t.perfil;
  const ts = tp.solo;
  const nombres = tp.crear.solo;
  const ab = ts.abreviaturas;
  const asignatura = asignaturaDelCurso(db, grupo);
  const unidades = asignatura?.unidades.map((u) => u.nombre) ?? [];
  const completa = await leer();
  const filas = filasDiagnostico(datosPerfilGrupo(completa, grupo), grupo, asignatura?.id, new Date()).filter((f) => f.alumnoId && f.diagnostico?.consentimiento);
  const nombreDe = new Map(filas.map((f) => [f.alumnoId!, f]));
  const actividades = db.actividades.filter((a) => a.grupoId === grupo.id).sort((a, b) => a.fechaAplicacion.localeCompare(b.fechaAplicacion));
  const tablero = tableroSolo(completa.intentosPerfil ?? [], filas.map((f) => f.alumnoId!), grupo.id, actividades, unidades);
  const titulo = new Map(actividades.map((a) => [a.id, a.titulo]));
  const conteo = (n: NivelSolo, c: number) => formato(ts.conteo, { nivel: nombres[n], n: c });
  const alcanzan = (exige: NivelSolo | undefined, d: Record<NivelSolo, number>) =>
    exige ? (Object.entries(d) as [NivelSolo, number][]).filter(([n]) => indiceSolo(n) >= indiceSolo(exige)).reduce((s, [, c]) => s + c, 0) : 0;
  const base = `/profesor/grupos/${grupo.id}/perfil`;
  const th = "py-2 pr-3 font-medium";

  return (
    <>
      <Encabezado
        migas={[
          { texto: t.profesor.comun.panel, href: "/profesor" },
          { texto: `${grupo.materia} · ${grupo.nombre}`, href: `/profesor/grupos/${grupo.id}` },
          { texto: tp.profesor.titulo, href: base },
        ]}
        rutaEtiqueta={t.profesor.comun.ruta}
        titulo={ts.tituloGrupo}
        subtitulo={ts.subtituloGrupo}
      />
      {tablero.curso.n === 0 ? (
        <p className={`${tarjetaTablero} text-sm text-slate-600`}>{ts.sinDatos}</p>
      ) : (
        <div className="space-y-4">
          <section className={`${tarjetaTablero} grid gap-6 lg:grid-cols-[1fr_1fr]`}>
            <div>
              <h2 className="text-base font-semibold text-slate-900">{ts.curso}</h2>
              <p className="mb-3 text-xs text-slate-500">
                {ts.nivelGrupo} · {formato(ts.alumnosConDatos, { n: tablero.curso.n })}
              </p>
              <EscaleraSolo nivel={tablero.curso.nivel} abreviaturas={ab} nombres={nombres} descripciones={ts.descripciones} />
            </div>
            <div className="space-y-4">
              <div>
                <p className="mb-1.5 text-xs font-medium text-slate-600">{ts.columnas.distribucion}</p>
                <BarraDistribucion distribucion={tablero.curso.distribucion} abreviaturas={ab} texto={conteo} />
              </div>
              <LeyendaSolo titulo={ts.leyenda} abreviaturas={ab} nombres={nombres} />
            </div>
          </section>

          {unidades.length > 0 && (
            <section className={tarjetaTablero}>
              <h2 className="mb-3 text-base font-semibold text-slate-900">{ts.unidades}</h2>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[36rem] text-left text-sm">
                  <thead className="text-xs text-slate-500">
                    <tr className="border-b border-slate-200">
                      <th className={th}>{ts.columnas.unidad}</th>
                      <th className={th}>{ts.columnas.nivel}</th>
                      <th className={`${th} w-1/2`}>{ts.columnas.distribucion}</th>
                      <th className="py-2 text-right font-medium">{ts.columnas.alumnos}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {tablero.unidades.map((u) => (
                      <tr key={u.unidad}>
                        <td className="py-2 pr-3 font-medium text-slate-900">{u.unidad}</td>
                        <td className="py-2 pr-3">
                          <ChipSolo nivel={u.nivel} abreviatura={u.nivel && ab[u.nivel]} nombre={u.nivel && nombres[u.nivel]} />
                        </td>
                        <td className="py-2 pr-3">
                          <BarraDistribucion distribucion={u.distribucion} abreviaturas={ab} texto={conteo} />
                        </td>
                        <td className="py-2 text-right tabular-nums">{u.n}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          <section className={tarjetaTablero}>
            <h2 className="text-base font-semibold text-slate-900">{ts.actividades}</h2>
            <p className="mb-3 text-xs text-slate-500">{ts.exigeNota}</p>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[44rem] text-left text-sm">
                <thead className="text-xs text-slate-500">
                  <tr className="border-b border-slate-200">
                    <th className={th}>{ts.columnas.actividad}</th>
                    <th className={th}>{ts.columnas.exige}</th>
                    <th className={th}>{ts.columnas.nivel}</th>
                    <th className={`${th} w-2/5`}>{ts.columnas.distribucion}</th>
                    <th className="py-2 text-right font-medium">{ts.columnas.alcanzado}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {tablero.actividades.map((a) => (
                    <tr key={a.actividadId}>
                      <td className="py-2 pr-3">
                        <p className="font-medium text-slate-900">{titulo.get(a.actividadId)}</p>
                        <p className="text-xs text-slate-500">{a.unidad ?? ts.sinUnidad}</p>
                      </td>
                      <td className="py-2 pr-3">
                        <ChipSolo nivel={a.exige} abreviatura={a.exige && ab[a.exige]} nombre={a.exige && nombres[a.exige]} soloAbreviatura />
                      </td>
                      <td className="py-2 pr-3">
                        <ChipSolo nivel={a.nivel} abreviatura={a.nivel && ab[a.nivel]} nombre={a.nivel && nombres[a.nivel]} />
                      </td>
                      <td className="py-2 pr-3">
                        <BarraDistribucion distribucion={a.distribucion} abreviaturas={ab} texto={conteo} />
                      </td>
                      <td className="py-2 text-right text-xs whitespace-nowrap text-slate-600 tabular-nums">{a.exige ? formato(ts.alcanzan, { n: alcanzan(a.exige, a.distribucion), t: a.n }) : "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className={tarjetaTablero}>
            <h2 className="mb-3 text-base font-semibold text-slate-900">{ts.estudiantes}</h2>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="text-xs text-slate-500">
                  <tr className="border-b border-slate-200">
                    <th className={th}>{ts.columnas.estudiante}</th>
                    <th className={th}>{ts.columnas.curso}</th>
                    {unidades.map((u, i) => (
                      <th key={u} className="py-2 pr-2 text-center font-medium" title={u}>
                        U{i + 1}
                      </th>
                    ))}
                    {tablero.actividades.map((a, i) => (
                      <th key={a.actividadId} className="py-2 pr-2 text-center font-medium" title={titulo.get(a.actividadId)}>
                        A{i + 1}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {[...tablero.estudiantes]
                    .sort((x, y) => indiceSolo(y.curso!) - indiceSolo(x.curso!))
                    .map((f) => {
                      const fila = nombreDe.get(f.alumnoId)!;
                      const celda = (columna: string, n?: NivelSolo) => (
                        <ChipSolo nivel={n} abreviatura={n && ab[n]} soloAbreviatura titulo={n ? formato(ts.celda, { fila: fila.nombre, columna, nivel: nombres[n] }) : undefined} />
                      );
                      return (
                        <tr key={f.alumnoId}>
                          <td className="py-2 pr-3 font-medium whitespace-nowrap">
                            <Link className="text-tinta-700 underline-offset-2 hover:underline" href={`${base}/alumnos/${encodeURIComponent(fila.matricula)}`}>
                              {fila.nombre}
                            </Link>
                          </td>
                          <td className="py-2 pr-3">
                            <ChipSolo nivel={f.curso} abreviatura={f.curso && ab[f.curso]} nombre={f.curso && nombres[f.curso]} />
                          </td>
                          {unidades.map((u, i) => (
                            <td key={u} className="py-2 pr-2 text-center">
                              {celda(u, f.unidades[i])}
                            </td>
                          ))}
                          {tablero.actividades.map((a) => (
                            <td key={a.actividadId} className="py-2 pr-2 text-center">
                              {celda(titulo.get(a.actividadId) ?? "", f.actividades[a.actividadId])}
                            </td>
                          ))}
                        </tr>
                      );
                    })}
                </tbody>
              </table>
            </div>
            <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500">
              {unidades.map((u, i) => (
                <span key={u}>
                  U{i + 1}: {u}
                </span>
              ))}
              {tablero.actividades.map((a, i) => (
                <span key={a.actividadId}>
                  A{i + 1}: {titulo.get(a.actividadId)}
                </span>
              ))}
            </div>
          </section>
        </div>
      )}
    </>
  );
}
