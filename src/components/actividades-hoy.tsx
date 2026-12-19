import Link from "next/link";
import { diaMes, type ItemHoy } from "@/lib/agenda-hoy";
import { hora } from "@/lib/asesorias";
import type { Diccionario } from "@/lib/i18n/diccionario";
import { EMOJI_BLOQUE } from "@/lib/colores-agenda";

const PUNTO: Partial<Record<ItemHoy["tipo"], string>> = {
  clase: "bg-tinta-500",
  comida: "bg-amber-400",
  proyecto: "bg-violet-400",
  reunion: "bg-rose-400",
  evento: "bg-fuchsia-400",
  vacaciones: "bg-teal-400",
  asueto: "bg-red-400",
  cita: "bg-tinta-700",
  entrega: "bg-orange-500",
};

/**
 * "Actividades de hoy" y "Actividades próximas" (los siguientes 3 días) juntas en una tarjeta
 * blanca, con títulos centrados, una línea negra entre las dos y "Ver mi agenda" al final (panel
 * del profesor y del alumno).
 */
export function AgendaHoyProximas({
  hoy,
  proximas,
  t,
  agendaHref,
  llenar = false,
}: {
  hoy: ItemHoy[];
  proximas: ItemHoy[];
  t: Diccionario;
  agendaHref?: string;
  llenar?: boolean;
}) {
  return (
    <div className={`rounded-xl bg-white p-4 shadow-sm ring-1 ring-slate-200 ${llenar ? "flex h-full flex-col" : ""}`}>
      <div className={llenar ? "min-h-0 flex-1" : ""}>
        <ActividadesHoy items={hoy} t={t} llenar={llenar} sinMarco />
      </div>
      <hr className="my-3 border-slate-900" />
      <div className={llenar ? "min-h-0 flex-1" : ""}>
        <ActividadesHoy items={proximas} t={t} proximas llenar={llenar} sinMarco />
      </div>
      {agendaHref && (
        <Link href={agendaHref} className="mt-3 inline-block text-sm font-medium text-tinta-700 hover:underline">
          🗓️ {t.asesorias.hoy.verAgenda} →
        </Link>
      )}
    </div>
  );
}

/**
 * "Actividades de hoy": lista corta (hora y nombre) de lo que toca hoy, para verla de un vistazo
 * a la derecha del panel (arriba en el teléfono).
 */
export function ActividadesHoy({
  items,
  t,
  fecha,
  agendaHref,
  proximas = false,
  llenar = false,
  sinMarco = false,
}: {
  items: ItemHoy[];
  t: Diccionario;
  /** Fecha escrita junto al título (sin ella, el título va solo y centrado). */
  fecha?: string;
  agendaHref?: string;
  /** "Actividades próximas" (los siguientes días, cada una con su día/mes) en lugar de las de hoy. */
  proximas?: boolean;
  /** Ocupa toda la altura de su caja (alineada con una fila de tarjetas de curso). */
  llenar?: boolean;
  /** Sin fondo ni borde propios: va dentro de otra tarjeta (la verde del panel del profesor). */
  sinMarco?: boolean;
}) {
  const ta = t.asesorias;
  const th = ta.hoy;
  const idTitulo = proximas ? "actividades-proximas" : "actividades-hoy";
  const nombreTipo = (tipo: ItemHoy["tipo"]) => (tipo === "cita" ? th.cita : tipo === "entrega" ? th.entrega : ta.tipos[tipo]);
  const emoji = (tipo: ItemHoy["tipo"]) => (tipo === "cita" ? "🙋" : tipo === "entrega" ? "📥" : EMOJI_BLOQUE[tipo]);
  return (
    <section
      aria-labelledby={idTitulo}
      className={`${sinMarco ? "" : "rounded-xl bg-white p-4 shadow-sm ring-1 ring-slate-200"} ${llenar ? "flex h-full min-h-0 flex-col overflow-hidden" : ""}`}
    >
      {fecha ? (
        <div className="flex items-baseline justify-between gap-2">
          <h2 id={idTitulo} className="font-semibold text-slate-900">
            {proximas ? th.proximas : th.titulo}
          </h2>
          <span className="text-xs text-slate-500 first-letter:uppercase">{fecha}</span>
        </div>
      ) : (
        <h2 id={idTitulo} className="text-center font-semibold text-slate-900">
          {proximas ? th.proximas : th.titulo}
        </h2>
      )}
      {items.length === 0 ? (
        <p className={`mt-2 text-sm text-slate-500 ${llenar ? "flex-1" : ""}`}>{proximas ? th.vacioProximas : th.vacio}</p>
      ) : (
        <ol className={`mt-2 divide-y divide-slate-100 ${llenar ? "min-h-0 flex-1 overflow-y-auto" : ""}`}>
          {items.map((it, i) => {
            const nombre = it.texto || nombreTipo(it.tipo);
            const contenido = (
              <>
                {it.fecha ? (
                  // Próximas: el día/mes de la entrega y enseguida el título.
                  <span className="w-12 shrink-0 pt-0.5 text-xs font-semibold text-slate-700 tabular-nums">{diaMes(it.fecha)}</span>
                ) : (
                  <span className="w-[4.5rem] shrink-0 pt-0.5 text-xs font-semibold text-slate-700 tabular-nums">
                    {it.tipo === "asueto" ? "—" : hora(it.inicio)}
                    {it.fin && it.tipo !== "asueto" && it.tipo !== "entrega" && <span className="block font-normal text-slate-400">{hora(it.fin)}</span>}
                  </span>
                )}
                <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${PUNTO[it.tipo] ?? "bg-slate-400"}`} aria-hidden />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium text-slate-900" title={nombre}>
                    <span aria-hidden>{emoji(it.tipo)} </span>
                    {nombre}
                  </span>
                  <span className="block truncate text-xs text-slate-500">
                    {[it.texto ? nombreTipo(it.tipo) : undefined, it.detalle].filter(Boolean).join(" · ")}
                  </span>
                </span>
              </>
            );
            return (
              <li key={i}>
                {it.href ? (
                  <Link href={it.href} className="-mx-2 flex items-start gap-2 rounded-lg px-2 py-2 hover:bg-slate-50">
                    {contenido}
                  </Link>
                ) : (
                  <div className="flex items-start gap-2 py-2">{contenido}</div>
                )}
              </li>
            );
          })}
        </ol>
      )}
      {agendaHref && (
        <Link href={agendaHref} className="mt-2 inline-block text-sm font-medium text-tinta-700 hover:underline">
          🗓️ {th.verAgenda} →
        </Link>
      )}
    </section>
  );
}
