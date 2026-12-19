// Línea de tiempo de un proyecto: sus etapas en el calendario, del inicio de la primera a la
// entrega de la última, con el estado de cada una según la fecha de hoy (como las unidades del
// curso). Cada tramo mide lo que dura su etapa.
import type { EtapaProyecto } from "./tipos";
import type { EstadoUnidadTiempo } from "./linea-tiempo";

const DIA_MS = 86_400_000;

function aDia(fecha: string | undefined): number | null {
  const m = fecha ? /^(\d{4})-(\d{2})-(\d{2})$/.exec(fecha) : null;
  if (!m) return null;
  const t = Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  return Number.isNaN(t) ? null : Math.round(t / DIA_MS);
}

export interface EtapaEnTiempo {
  indice: number;
  /** Fechas AAAA-MM-DD (ambas incluidas). */
  desde: string;
  hasta: string;
  /** Días que dura la etapa (al menos 1): el ancho de su tramo en la barra. */
  dias: number;
  /** Cerrada por el profesor: completa aunque su fecha no haya pasado. */
  estado: EstadoUnidadTiempo | "cerrada";
}

export interface LineaProyecto {
  inicio: string;
  fin: string;
  etapas: EtapaEnTiempo[];
  /** % del periodo del proyecto transcurrido hoy (0 a 100). */
  transcurrido: number;
}

/**
 * Etapas del proyecto en el tiempo. Una etapa sin fecha de inicio empieza al día siguiente de la
 * entrega anterior (o el mismo día de su entrega, si es la primera). Devuelve null si alguna etapa
 * no tiene fecha de entrega o si no hay etapas.
 */
export function lineaTiempoProyecto(etapas: Pick<EtapaProyecto, "fechaInicio" | "fecha" | "cerradaEn">[], hoy: string): LineaProyecto | null {
  if (!etapas.length) return null;
  const h = aDia(hoy);
  if (h === null) return null;
  const tramos: { desde: number; hasta: number }[] = [];
  for (const [i, e] of etapas.entries()) {
    const hasta = aDia(e.fecha);
    if (hasta === null) return null;
    const previa = tramos[i - 1]?.hasta;
    let desde = aDia(e.fechaInicio) ?? (previa !== undefined ? previa + 1 : hasta);
    if (desde > hasta) desde = hasta;
    tramos.push({ desde, hasta });
  }
  const a = Math.min(...tramos.map((x) => x.desde));
  const b = Math.max(...tramos.map((x) => x.hasta));
  const fecha = (d: number) => new Date(d * DIA_MS).toISOString().slice(0, 10);
  return {
    inicio: fecha(a),
    fin: fecha(b),
    transcurrido: h < a ? 0 : h > b ? 100 : Math.round(((h - a + 1) / (b - a + 1)) * 100),
    etapas: tramos.map((x, i) => ({
      indice: i,
      desde: fecha(x.desde),
      hasta: fecha(x.hasta),
      dias: x.hasta - x.desde + 1,
      estado: etapas[i].cerradaEn ? "cerrada" : h > x.hasta ? "cubierta" : h >= x.desde ? "en_curso" : "pendiente",
    })),
  };
}
