import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { GlifoLogro, IconoPremio, Medalla } from "@/components/iconos-logros";
import { CancelarCanje, CelebracionPascal, PremiosAlumno } from "@/components/logros-alumno";
import { TarjetaRango } from "@/components/logros-vista";
import { Encabezado, Tarjeta } from "@/components/ui";
import { leer } from "@/lib/almacen";
import {
  DISPARADORES,
  EVENTOS_PUNTOS,
  NOMBRES_NIVEL,
  actividadesParaIntento,
  consejoPascal,
  logrosDe,
  marcadorAlumno,
  motivoNoCanje,
  porCelebrar,
  vecesCanjeado,
} from "@/lib/logros";
import { imagenPascal } from "@/lib/pascal";
import { alumnoActual } from "@/lib/sesion";
import type { EventoPuntos } from "@/lib/tipos";

export const metadata: Metadata = { title: "Mis insignias" };

function fechaCorta(iso: string) {
  return new Date(iso).toLocaleDateString("es-MX", { day: "numeric", month: "short", timeZone: "America/Mexico_City" });
}

const ESTADO_CANJE = { solicitado: "Esperando a tu profe", entregado: "¡Entregado!", rechazado: "No aprobado (puntos devueltos)" };

/**
 * Marcador personal del alumno en un curso: rango, puntos, vitrina de insignias con su avance,
 * premios para canjear y Pascal celebrando o sugiriendo la siguiente meta. Solo sus propios datos.
 */
export default async function MisInsignias({ params }: PageProps<"/alumno/cursos/[id]/insignias">) {
  const { id } = await params;
  const alumno = await alumnoActual();
  if (!alumno) redirect("/alumno");
  const curso = alumno.cursos.find((c) => c.grupo.id === id);
  if (!curso) notFound();
  const { grupo } = curso;
  const matricula = curso.alumno.matricula;
  const db = await leer();
  const l = logrosDe(db, grupo.id);
  const nombreCurso = `${grupo.materia} · ${grupo.nombre}`;
  const migas = [
    { texto: "Mis cursos", href: "/alumno" },
    { texto: nombreCurso, href: `/alumno/cursos/${grupo.id}` },
  ];

  if (!l.activo) {
    return (
      <>
        <Encabezado migas={migas} titulo="Mis insignias" />
        <Tarjeta className="flex items-end gap-4">
          {/* eslint-disable-next-line @next/next/no-img-element -- pose pequeña ya optimizada (webp) */}
          <img src={imagenPascal("dormido")} alt="Pascal dormido" className="h-28 w-28 object-contain object-bottom" />
          <p className="mb-4 text-sm text-slate-600">Zzz… Tu profesor aún no activa las insignias y los puntos en este curso. ¡Pascal te despierta en cuanto empiecen!</p>
        </Tarjeta>
      </>
    );
  }

  const m = marcadorAlumno(db, l, matricula, alumno.id);
  const nuevas = porCelebrar(m, l.vistas[matricula]);
  const premios = l.premios.filter((p) => p.activo);
  const paraIntento = actividadesParaIntento(db, grupo.id, matricula);
  // Pascal solo sugiere premios que de verdad puede usar (el intento extra pide un quiz en plataforma ya calificado).
  const alAlcance = premios.find((p) => !motivoNoCanje(p, m, l.canjes, matricula) && (p.tipo !== "intento_extra" || paraIntento.length > 0));
  const consejo = consejoPascal(m, nuevas.length, alAlcance);
  const misCanjes = l.canjes.filter((c) => c.matricula === matricula).sort((a, b) => (a.fecha < b.fecha ? 1 : -1));
  const premioDe = new Map(l.premios.map((p) => [p.id, p]));
  const misAjustes = l.ajustes.filter((a) => a.matricula === matricula);
  const misOtorgadas = l.otorgadas.filter((o) => o.matricula === matricula && o.nota);
  // Primero las ganadas (más nivel primero), luego las que tienen avance y al final las bloqueadas.
  const vitrina = [...m.insignias].sort((a, b) => b.nivel - a.nivel || b.avance / (b.siguiente ?? 1) - a.avance / (a.siguiente ?? 1));

  return (
    <>
      <CelebracionPascal
        grupoId={grupo.id}
        nuevas={nuevas.map((a) => ({
          id: a.insignia.id,
          nombre: a.insignia.nombre,
          lema: a.insignia.lema,
          icono: a.insignia.icono,
          color: a.insignia.color,
          nivel: a.nivel,
          niveles: a.insignia.niveles.length,
          puntos: a.insignia.niveles[a.nivel - 1]?.puntos ?? 0,
        }))}
      />
      <Encabezado migas={migas} titulo="Mis insignias" subtitulo={`Tu marcador personal en ${nombreCurso}. Solo tú lo ves.`} />

      <div className="mb-6 grid gap-4 lg:grid-cols-[1.1fr_1fr_1.2fr]">
        <TarjetaRango marcador={m} />
        <div className="grid grid-cols-2 gap-3">
          {[
            { titulo: "Puntos ganados", valor: m.puntos.ganados, clase: "text-slate-900" },
            { titulo: "Para canjear", valor: m.puntos.disponibles, clase: "text-orange-600" },
            { titulo: "Insignias", valor: `${m.ganadas} / ${m.insignias.length}`, clase: "text-slate-900" },
            { titulo: "Niveles", valor: m.niveles, clase: "text-slate-900" },
          ].map((x) => (
            <Tarjeta key={x.titulo} className="!p-3">
              <p className="text-xs text-slate-500">{x.titulo}</p>
              <p className={`mt-0.5 text-2xl font-extrabold tabular-nums ${x.clase}`}>{x.valor}</p>
            </Tarjeta>
          ))}
        </div>
        {/* Pascal: celebra, avisa de un premio al alcance o señala la siguiente meta. */}
        <div className="flex items-end gap-2 rounded-2xl bg-amber-50 p-3 ring-1 ring-amber-200" data-pascal-logros="">
          {/* eslint-disable-next-line @next/next/no-img-element -- pose pequeña ya optimizada (webp) */}
          <img src={imagenPascal(consejo.pose)} alt="Pascal" className="h-28 w-28 shrink-0 object-contain object-bottom" />
          <div className="mb-3 min-w-0">
            <p className="text-xs font-bold tracking-wide text-amber-700 uppercase">Pascal dice</p>
            <p className="mt-0.5 text-sm font-medium text-amber-950">{consejo.mensaje}</p>
          </div>
        </div>
      </div>

      <section className="mb-8">
        <h2 className="text-lg font-semibold">Mi vitrina de insignias</h2>
        <p className="mb-3 text-sm text-slate-600">Cada insignia tiene niveles: bronce, plata, oro y diamante. Las grises aún te esperan.</p>
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {vitrina.map((a) => {
            const meta = a.siguiente ?? a.insignia.niveles.at(-1)!.meta;
            const pct = a.siguiente ? Math.round((a.avance / a.siguiente) * 100) : 100;
            const manual = a.insignia.disparador === "manual";
            return (
              <li key={a.insignia.id} className={`flex flex-col items-center rounded-2xl p-3 text-center ring-1 ${a.nivel ? "bg-white ring-amber-200 shadow-sm" : "bg-slate-50 ring-slate-200"}`}>
                <Medalla icono={a.insignia.icono} color={a.insignia.color} nivel={a.nivel} niveles={a.insignia.niveles.length} bloqueada={a.nivel === 0} />
                <p className="mt-2 text-sm font-bold text-slate-900">{a.insignia.nombre}</p>
                {a.nivel > 0 && <p className="text-[11px] font-semibold text-amber-700">{NOMBRES_NIVEL[a.nivel - 1]} · {fechaCorta(a.fechas.at(-1)!)}</p>}
                <p className="mt-1 text-xs text-slate-500">{a.insignia.lema}</p>
                <div className="mt-auto w-full pt-2">
                  <div className="h-1.5 overflow-hidden rounded-full bg-slate-200">
                    <div className="h-full rounded-full bg-gradient-to-r from-amber-400 to-orange-500" style={{ width: `${Math.max(3, pct)}%` }} />
                  </div>
                  <p className="mt-1 text-[11px] text-slate-500">
                    {a.siguiente
                      ? manual
                        ? `La otorga tu profe · ${a.avance} de ${meta}`
                        : `${a.avance} de ${meta} ${DISPARADORES[a.insignia.disparador].unidad}`
                      : "¡Completa!"}
                  </p>
                </div>
              </li>
            );
          })}
        </ul>
      </section>

      <section className="mb-8">
        <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="text-lg font-semibold">Premios</h2>
            <p className="text-sm text-slate-600">Canjea tus puntos. Tu profe entrega el premio; si no lo aprueba, tus puntos regresan.</p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-orange-100 px-3 py-1 text-sm font-bold text-orange-700">
            <GlifoLogro icono="estrella" className="h-4 w-4" /> {m.puntos.disponibles} pts para canjear
          </span>
        </div>
        <PremiosAlumno
          grupoId={grupo.id}
          disponibles={m.puntos.disponibles}
          actividades={paraIntento.map((a) => ({ id: a.id, titulo: a.titulo }))}
          premios={premios.map((p) => {
            const motivo = motivoNoCanje(p, m, l.canjes, matricula);
            return {
              id: p.id,
              nombre: p.nombre,
              descripcion: p.descripcion,
              icono: p.icono,
              costo: p.costo,
              tipo: p.tipo,
              bloqueo: motivo === "actividad" ? undefined : motivo,
              usados: vecesCanjeado(l.canjes, p.id, matricula),
              max: p.maxPorAlumno,
            };
          })}
        />
        {misCanjes.length > 0 && (
          <ul className="mt-4 divide-y divide-slate-100 rounded-2xl bg-white text-sm ring-1 ring-slate-200">
            {misCanjes.map((c) => {
              const p = premioDe.get(c.premioId);
              return (
                <li key={c.id} className="flex items-center gap-3 px-3 py-2">
                  <IconoPremio icono={p?.icono ?? "estrella"} className="h-8 w-8" apagado={c.estado === "rechazado"} />
                  <span className="min-w-0 flex-1">
                    <span className="font-medium text-slate-800">{p?.nombre ?? "Premio"}</span>
                    <span className="text-slate-500"> · {c.costo} pts · {fechaCorta(c.fecha)}</span>
                  </span>
                  <span className={`text-xs font-semibold ${c.estado === "entregado" ? "text-acierto" : c.estado === "rechazado" ? "text-slate-500" : "text-aviso"}`}>{ESTADO_CANJE[c.estado]}</span>
                  {c.estado === "solicitado" && <CancelarCanje grupoId={grupo.id} id={c.id} />}
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section className="grid gap-4 lg:grid-cols-2">
        <Tarjeta>
          <h2 className="text-lg font-semibold">¿De dónde vienen mis puntos?</h2>
          <ul className="mt-2 divide-y divide-slate-100 text-sm">
            {(Object.keys(EVENTOS_PUNTOS) as EventoPuntos[])
              .filter((k) => m.porEvento[k].veces > 0)
              .map((k) => (
                <li key={k} className="flex justify-between gap-2 py-1.5">
                  <span className="text-slate-700">
                    {EVENTOS_PUNTOS[k].nombre} <span className="text-slate-400">× {m.porEvento[k].veces}</span>
                  </span>
                  <span className="font-semibold tabular-nums">+{m.porEvento[k].puntos}</span>
                </li>
              ))}
            <li className="flex justify-between gap-2 py-1.5">
              <span className="text-slate-700">Niveles de insignias</span>
              <span className="font-semibold tabular-nums">+{m.puntos.insignias}</span>
            </li>
            {misAjustes.map((a) => (
              <li key={a.id} className="flex justify-between gap-2 py-1.5">
                <span className="text-slate-700">
                  Tu profe: {a.motivo} <span className="text-slate-400">· {fechaCorta(a.fecha)}</span>
                </span>
                <span className={`font-semibold tabular-nums ${a.puntos < 0 ? "text-error" : ""}`}>
                  {a.puntos > 0 ? "+" : ""}
                  {a.puntos}
                </span>
              </li>
            ))}
            {m.puntos.gastados > 0 && (
              <li className="flex justify-between gap-2 py-1.5">
                <span className="text-slate-700">Canjeados en premios</span>
                <span className="font-semibold tabular-nums text-orange-600">−{m.puntos.gastados}</span>
              </li>
            )}
          </ul>
        </Tarjeta>
        <Tarjeta>
          <h2 className="text-lg font-semibold">Mensajes de tu profe</h2>
          {misOtorgadas.length ? (
            <ul className="mt-2 space-y-2 text-sm">
              {misOtorgadas.map((o) => {
                const ins = l.insignias.find((i) => i.id === o.insigniaId);
                return (
                  <li key={o.id} className="flex items-start gap-2">
                    {ins && <Medalla icono={ins.icono} color={ins.color} nivel={1} tamano="chica" />}
                    <span>
                      <span className="font-semibold">{ins?.nombre}</span> · <span className="text-slate-600">“{o.nota}”</span>
                    </span>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="mt-2 text-sm text-slate-500">Cuando tu profe te dé una insignia especial con mensaje, aparecerá aquí.</p>
          )}
        </Tarjeta>
      </section>
    </>
  );
}
