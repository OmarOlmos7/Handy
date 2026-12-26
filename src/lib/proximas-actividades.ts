// Próximas actividades del alumno: lo que abre, se aplica o vence en la semana siguiente a la actual
// (de lunes a domingo, hora del centro de México). Las que ya entregó no aparecen.
import { ahoraEnMexico, diaSemana, sumarDias } from "./asesorias";
import type { ActividadDelAlumno } from "./portal-alumno";

export type MotivoProxima = "vence" | "abre" | "aplica";

export interface ProximaActividad extends ActividadDelAlumno {
  /** Fecha AAAA-MM-DD (centro de México) por la que aparece. */
  fecha: string;
  motivo: MotivoProxima;
}

/** Lunes y domingo de la semana siguiente a la de `hoy` (AAAA-MM-DD). */
export function semanaSiguiente(hoy: string): { desde: string; hasta: string } {
  const desde = sumarDias(hoy, 8 - diaSemana(hoy));
  return { desde, hasta: sumarDias(desde, 6) };
}

const fechaLocal = (iso: string) => ahoraEnMexico(new Date(iso)).fecha;

/** Actividades sin entregar con cierre, apertura o aplicación en la semana siguiente, por fecha. */
export function proximasActividades(items: ActividadDelAlumno[], hoy: string): ProximaActividad[] {
  const { desde, hasta } = semanaSiguiente(hoy);
  const dentro = (f: string | undefined) => (f && f >= desde && f <= hasta ? f : undefined);
  const r: ProximaActividad[] = [];
  for (const item of items) {
    if (item.entrega && item.entrega.estado !== "sin_entregar") continue;
    const a = item.actividad;
    const vence = dentro(a.envioHasta && fechaLocal(a.envioHasta));
    const abre = dentro(a.envioDesde && fechaLocal(a.envioDesde));
    const aplica = dentro(a.fechaAplicacion?.slice(0, 10));
    if (vence) r.push({ ...item, fecha: vence, motivo: "vence" });
    else if (abre) r.push({ ...item, fecha: abre, motivo: "abre" });
    else if (aplica) r.push({ ...item, fecha: aplica, motivo: "aplica" });
  }
  return r.sort((x, y) => x.fecha.localeCompare(y.fecha) || x.actividad.titulo.localeCompare(y.actividad.titulo));
}
