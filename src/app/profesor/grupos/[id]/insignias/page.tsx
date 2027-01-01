import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { GlifoLogro, Medalla } from "@/components/iconos-logros";
import { ActivarLogros, AjustarPuntos, OtorgarInsignia, PremiosPorEntregar, QuitarOtorgamiento } from "@/components/logros-profesor";
import { BotonLink, Encabezado, Tarjeta } from "@/components/ui";
import { grupoDe, leer } from "@/lib/almacen";
import { normalizarCorreo } from "@/lib/cuentas";
import { COLORES_INSIGNIA, COLOR_NIVEL, NOMBRES_NIVEL, logrosDe, marcadorAlumno, siguienteMeta, tableroGrupo } from "@/lib/logros";
import { imagenPascal } from "@/lib/pascal";
import { datosProfesor } from "@/lib/sesion";

export const metadata: Metadata = { title: "Insignias y puntos del grupo" };

const MEDALLAS_LUGAR = ["🥇", "🥈", "🥉"];

function fechaCorta(iso: string) {
  return new Date(iso).toLocaleDateString("es-MX", { day: "numeric", month: "short", timeZone: "America/Mexico_City" });
}

/** Tablero del grupo: ranking de puntos, matriz alumnos × insignias, premios por entregar y reconocimientos manuales. */
export default async function TableroInsignias({ params }: PageProps<"/profesor/grupos/[id]/insignias">) {
  const { id } = await params;
  const { db } = await datosProfesor();
  const grupo = grupoDe(db, id);
  if (!grupo) notFound();
  const l = logrosDe(db, grupo.id);
  // Cuenta de cada alumno (solo para contar sus preguntas a Pascal en este curso).
  const cuentas = (await leer()).cuentasAlumno;
  const cuentaDe = (correo: string) => (correo ? cuentas.find((c) => c.correo === normalizarCorreo(correo))?.id : undefined);
  const filas = tableroGrupo(grupo.alumnos.map((a) => ({ matricula: a.matricula, nombre: a.nombre, marcador: marcadorAlumno(db, l, a.matricula, cuentaDe(a.correo)) })));
  const nombre = new Map(grupo.alumnos.map((a) => [a.matricula, a.nombre]));
  const activas = l.insignias.filter((i) => i.activa);
  const manuales = activas.filter((i) => i.disparador === "manual");
  const porEntregar = l.canjes.filter((c) => c.estado === "solicitado");
  const totalPuntos = filas.reduce((s, f) => s + f.marcador.puntos.ganados, 0);
  const totalNiveles = filas.reduce((s, f) => s + f.marcador.niveles, 0);
  const sinInsignias = filas.filter((f) => f.marcador.ganadas === 0);
  // Pascal le cuenta al profesor quién está a un paso de una insignia.
  const casi = filas.flatMap((f) => {
    const s = siguienteMeta(f.marcador);
    return s && s.siguiente! - s.avance === 1 ? [{ nombre: f.nombre, insignia: s.insignia.nombre }] : [];
  });
  const premioDe = new Map(l.premios.map((p) => [p.id, p]));
  const actividad = new Map(db.actividades.map((a) => [a.id, a.titulo]));
  const historial = [
    ...l.otorgadas.map((o) => {
      const ins = l.insignias.find((i) => i.id === o.insigniaId);
      return { id: o.id, fecha: o.fecha, texto: `🏅 «${ins?.nombre ?? "Insignia"}» para ${nombre.get(o.matricula) ?? o.matricula}`, nota: o.nota, quitar: true };
    }),
    ...l.ajustes.map((a) => ({ id: a.id, fecha: a.fecha, texto: `${a.puntos > 0 ? "+" : ""}${a.puntos} pts para ${nombre.get(a.matricula) ?? a.matricula}`, nota: a.motivo, quitar: false })),
    ...l.canjes
      .filter((c) => c.estado !== "solicitado")
      .map((c) => ({ id: c.id, fecha: c.resueltoEn ?? c.fecha, texto: `🎁 «${premioDe.get(c.premioId)?.nombre ?? "Premio"}» ${c.estado === "entregado" ? "entregado a" : "rechazado para"} ${nombre.get(c.matricula) ?? c.matricula}`, nota: undefined, quitar: false })),
  ]
    .sort((a, b) => (a.fecha < b.fecha ? 1 : -1))
    .slice(0, 15);

  return (
    <>
      <Encabezado
        migas={[
          { texto: "Mis cursos", href: "/profesor" },
          { texto: `${grupo.materia} · ${grupo.nombre}`, href: `/profesor/grupos/${grupo.id}` },
        ]}
        titulo={`Insignias y puntos · ${grupo.materia} · ${grupo.nombre}`}
        subtitulo="Los puntos premian el esfuerzo diario; las insignias, los logros. Todo se calcula con lo que pasa en la plataforma."
        acciones={<BotonLink href={`/profesor/grupos/${grupo.id}/insignias/catalogo`}>🏅 Personalizar catálogo</BotonLink>}
      />

      <div className="mb-6 grid gap-3 lg:grid-cols-[1.3fr_1fr_1fr_1fr_1fr]">
        <Tarjeta className="!p-4">
          <ActivarLogros grupoId={grupo.id} activo={l.activo} />
        </Tarjeta>
        {[
          { titulo: "Puntos del grupo", valor: totalPuntos.toLocaleString("es-MX"), icono: "estrella" },
          { titulo: "Niveles de insignia ganados", valor: String(totalNiveles), icono: "medalla" },
          { titulo: "Premios por entregar", valor: String(porEntregar.length), icono: "boleto" },
          { titulo: "Alumnos sin insignias", valor: `${sinInsignias.length} / ${filas.length}`, icono: "huella" },
        ].map((x) => (
          <Tarjeta key={x.titulo} className="!p-4">
            <p className="flex items-center gap-1.5 text-xs text-slate-500">
              <GlifoLogro icono={x.icono} className="h-4 w-4 text-amber-600" /> {x.titulo}
            </p>
            <p className="mt-1 text-2xl font-semibold tabular-nums text-slate-900">{x.valor}</p>
          </Tarjeta>
        ))}
      </div>

      {/* Pascal le da al profesor una pista para reconocer a tiempo. */}
      <div className="mb-6 flex items-end gap-3">
        {/* eslint-disable-next-line @next/next/no-img-element -- pose pequeña ya optimizada (webp) */}
        <img src={imagenPascal(casi.length ? "senala" : sinInsignias.length ? "idea" : "alegre")} alt="Pascal" className="h-24 w-24 shrink-0 object-contain object-bottom" />
        <div className="relative mb-4 rounded-2xl bg-amber-50 px-4 py-3 text-sm text-amber-950 ring-1 ring-amber-200">
          <span aria-hidden className="absolute bottom-3 -left-2 h-4 w-4 rotate-45 bg-amber-50 ring-1 ring-amber-200 [clip-path:polygon(0_0,0_100%,100%_100%)]" />
          {!l.activo
            ? "¡Guau! La gamificación está apagada. Actívala y yo les cuento a tus alumnos cada insignia que ganen."
            : casi.length
              ? `${casi
                  .slice(0, 3)
                  .map((c) => `${c.nombre} está a 1 de «${c.insignia}»`)
                  .join("; ")}${casi.length > 3 ? ` y ${casi.length - 3} más` : ""}. ¡Un empujoncito y lo logran!`
              : sinInsignias.length
                ? `${sinInsignias.length} alumno${sinInsignias.length === 1 ? " aún no tiene" : "s aún no tienen"} insignias. Una insignia manual como «Buen compañero» puede animarlos.`
                : "¡Toda la manada tiene al menos una insignia! Sigue reconociendo su esfuerzo."}
        </div>
      </div>

      <section className="mb-8">
        <h2 className="mb-2 text-lg font-semibold">Premios por entregar</h2>
        <PremiosPorEntregar
          grupoId={grupo.id}
          canjes={porEntregar.map((c) => {
            const p = premioDe.get(c.premioId);
            return {
              id: c.id,
              alumno: nombre.get(c.matricula) ?? c.matricula,
              premio: p?.nombre ?? "Premio",
              icono: p?.icono ?? "estrella",
              costo: c.costo,
              fecha: fechaCorta(c.fecha),
              detalle: [c.actividadId ? `en «${actividad.get(c.actividadId) ?? "actividad"}»` : "", c.nota ? `“${c.nota}”` : ""].filter(Boolean).join(" · ") || undefined,
            };
          })}
        />
      </section>

      <section className="mb-8">
        <h2 className="mb-2 text-lg font-semibold">Tablero de puntos</h2>
        {filas.length === 0 ? (
          <p className="rounded-xl bg-white p-4 text-sm text-slate-500 ring-1 ring-slate-200">El curso aún no tiene alumnos.</p>
        ) : (
          <div className="overflow-x-auto rounded-2xl bg-white ring-1 ring-slate-200">
            <table className="w-full min-w-[44rem] text-sm">
              <thead className="bg-slate-50 text-xs text-slate-500">
                <tr>
                  <th className="px-3 py-2 text-left font-medium">Lugar</th>
                  <th className="px-3 py-2 text-left font-medium">Alumno</th>
                  <th className="px-3 py-2 text-left font-medium">Rango</th>
                  <th className="px-3 py-2 text-right font-medium">Puntos ganados</th>
                  <th className="px-3 py-2 text-right font-medium">Por canjear</th>
                  <th className="px-3 py-2 text-left font-medium">Insignias</th>
                </tr>
              </thead>
              <tbody>
                {filas.map((f) => (
                  <tr key={f.matricula} className="border-t border-slate-100">
                    <td className="px-3 py-2 text-lg font-bold tabular-nums text-slate-700">{MEDALLAS_LUGAR[f.lugar - 1] ?? f.lugar}</td>
                    <td className="max-w-[14rem] truncate px-3 py-2 font-medium text-slate-900">{f.nombre}</td>
                    <td className="px-3 py-2">
                      <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-amber-50 px-2 py-0.5 text-xs font-semibold text-amber-800 ring-1 ring-amber-200">
                        <GlifoLogro icono={f.marcador.rango.icono} className="h-3.5 w-3.5" /> {f.marcador.rango.nombre}
                      </span>
                    </td>
                    <td className="px-3 py-2 text-right text-base font-bold tabular-nums text-slate-900">{f.marcador.puntos.ganados}</td>
                    <td className="px-3 py-2 text-right tabular-nums text-slate-600">{f.marcador.puntos.disponibles}</td>
                    <td className="px-3 py-2">
                      <span className="flex flex-wrap items-center gap-1">
                        {f.marcador.insignias
                          .filter((i) => i.nivel > 0)
                          .map((i) => (
                            <span key={i.insignia.id} title={`${i.insignia.nombre} · ${NOMBRES_NIVEL[i.nivel - 1]}`}>
                              <Medalla icono={i.insignia.icono} color={i.insignia.color} nivel={i.nivel} tamano="chica" className="scale-75" />
                            </span>
                          ))}
                        {f.marcador.ganadas === 0 && <span className="text-xs text-slate-400">Aún ninguna</span>}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {filas.length > 0 && activas.length > 0 && (
        <section className="mb-8">
          <h2 className="text-lg font-semibold">Matriz del grupo</h2>
          <p className="mb-2 text-sm text-slate-600">Cada celda: nivel alcanzado (estrellas de color) y avance hacia el siguiente.</p>
          <div className="overflow-x-auto rounded-2xl bg-white ring-1 ring-slate-200">
            <table className="border-separate border-spacing-0 text-xs">
              <thead>
                <tr>
                  <th className="sticky left-0 z-10 min-w-[10rem] border-b border-slate-200 bg-slate-50 px-3 py-2 text-left font-medium text-slate-500">Alumno</th>
                  {activas.map((i) => (
                    <th key={i.id} className="border-b border-slate-200 bg-slate-50 px-1.5 py-2 font-medium text-slate-600" title={i.lema}>
                      <span className="flex w-16 flex-col items-center gap-1">
                        <Medalla icono={i.icono} color={i.color} nivel={1} tamano="chica" />
                        <span className="line-clamp-2 text-center leading-tight">{i.nombre}</span>
                      </span>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filas.map((f) => (
                  <tr key={f.matricula}>
                    <td className="sticky left-0 z-10 max-w-[12rem] truncate border-b border-slate-100 bg-white px-3 py-1.5 font-medium text-slate-800">{f.nombre}</td>
                    {f.marcador.insignias.map((a) => {
                      const c = COLORES_INSIGNIA[a.insignia.color] ?? COLORES_INSIGNIA.azul;
                      return (
                        <td
                          key={a.insignia.id}
                          className="border-b border-slate-100 px-1 py-1.5 text-center"
                          style={a.nivel ? { background: `${c.de}55` } : undefined}
                          title={`${a.insignia.nombre}: ${a.avance}${a.siguiente ? ` de ${a.siguiente}` : ""}${a.nivel ? ` · ${NOMBRES_NIVEL[a.nivel - 1]}` : ""}`}
                        >
                          {a.nivel ? (
                            <span className="inline-flex gap-px">
                              {Array.from({ length: a.nivel }, (_, k) => (
                                <svg key={k} viewBox="0 0 24 24" className="h-3 w-3" aria-hidden>
                                  <path d="m12 2 3 6.5 7 .9-5.1 4.8 1.3 7L12 17.8 5.8 21.2l1.3-7L2 9.4l7-.9Z" fill={COLOR_NIVEL[k]} />
                                </svg>
                              ))}
                            </span>
                          ) : (
                            <span className="text-slate-400 tabular-nums">{a.avance ? `${a.avance}/${a.siguiente}` : "·"}</span>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      <div className="mb-8 grid gap-4 lg:grid-cols-2">
        <Tarjeta>
          <h2 className="text-lg font-semibold">Otorgar insignia</h2>
          <p className="mb-3 text-sm text-slate-600">Reconoce lo que la plataforma no ve: ayudar a un compañero, una idea brillante, liderazgo…</p>
          <OtorgarInsignia
            grupoId={grupo.id}
            insignias={manuales.map((i) => ({ id: i.id, nombre: i.nombre, lema: i.lema, icono: i.icono, color: i.color }))}
            alumnos={grupo.alumnos.map((a) => ({ matricula: a.matricula, nombre: a.nombre }))}
          />
        </Tarjeta>
        <Tarjeta>
          <h2 className="text-lg font-semibold">Dar puntos</h2>
          <p className="mb-3 text-sm text-slate-600">Suma puntos por participación o esfuerzo (con un número negativo, los restas). El alumno ve el motivo.</p>
          <AjustarPuntos grupoId={grupo.id} alumnos={grupo.alumnos.map((a) => ({ matricula: a.matricula, nombre: a.nombre }))} />
        </Tarjeta>
      </div>

      {historial.length > 0 && (
        <section>
          <h2 className="mb-2 text-lg font-semibold">Movimientos recientes</h2>
          <ul className="divide-y divide-slate-100 rounded-2xl bg-white text-sm ring-1 ring-slate-200">
            {historial.map((h) => (
              <li key={h.id} className="flex items-center gap-3 px-3 py-2">
                <span className="w-16 shrink-0 text-xs text-slate-500">{fechaCorta(h.fecha)}</span>
                <span className="min-w-0 flex-1">
                  {h.texto}
                  {h.nota && <span className="text-slate-500"> · {h.nota}</span>}
                </span>
                {h.quitar && <QuitarOtorgamiento grupoId={grupo.id} id={h.id} texto={h.texto.replace("🏅 ", "")} />}
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
