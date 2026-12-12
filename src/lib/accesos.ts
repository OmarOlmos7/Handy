// Frecuencia con que el alumno entra a las actividades de su curso. Cada vez que abre una actividad
// (del profesor o propia) se cuenta una visita en el día; si regresa antes de 30 minutos, es la misma
// visita. El cronómetro de la actividad suma además los segundos activos del día. Solo se guarda el
// conteo: ni qué escribió ni datos personales.
import { ahoraEnMexico, diaSemana, sumarDias } from "./asesorias";
import type { AccesoActividad, BaseDeDatos } from "./tipos";

/** Minutos dentro de los que volver a abrir la actividad sigue siendo la misma visita. */
export const MISMA_VISITA_MIN = 30;
/** Días de historial que se guardan por alumno (lo demás se borra al registrar). */
export const DIAS_HISTORIAL = 400;

/** Franjas del día en que se cuentan las visitas, en este orden. */
export const FRANJAS = ["manana", "tarde", "noche", "madrugada"] as const;
export type Franja = (typeof FRANJAS)[number];

/** Índice de la franja (0 mañana 6-12, 1 tarde 12-19, 2 noche 19-24, 3 madrugada 0-6) por minuto del día. */
export function franjaDeMinuto(minutos: number): number {
  const h = Math.floor(minutos / 60);
  return h < 6 ? 3 : h < 12 ? 0 : h < 19 ? 1 : 2;
}

export interface ClaveAcceso {
  grupoId: string;
  matricula: string;
  actividadId: string;
  propia?: boolean;
}

function registroDelDia(db: Pick<BaseDeDatos, "accesos">, c: ClaveAcceso, dia: string) {
  db.accesos ??= [];
  return db.accesos.find((a) => a.dia === dia && a.actividadId === c.actividadId && a.matricula === c.matricula && a.grupoId === c.grupoId);
}

/** Último momento en que el alumno tocó esta actividad (cualquier día). */
function ultimaVez(db: Pick<BaseDeDatos, "accesos">, c: ClaveAcceso): number {
  let ultima = 0;
  for (const a of db.accesos ?? []) {
    if (a.actividadId === c.actividadId && a.matricula === c.matricula && a.grupoId === c.grupoId) ultima = Math.max(ultima, Date.parse(a.ultima) || 0);
  }
  return ultima;
}

/** Cuenta una visita a la actividad. Devuelve true si fue una visita nueva. */
export function registrarAcceso(db: Pick<BaseDeDatos, "accesos">, c: ClaveAcceso, ahora = new Date()): boolean {
  const { fecha: dia, minutos } = ahoraEnMexico(ahora);
  const nueva = ahora.getTime() - ultimaVez(db, c) >= MISMA_VISITA_MIN * 60_000;
  let r = registroDelDia(db, c, dia);
  if (!r) {
    r = { grupoId: c.grupoId, matricula: c.matricula, actividadId: c.actividadId, ...(c.propia ? { propia: true } : {}), dia, veces: 0, segundos: 0, ultima: ahora.toISOString() };
    db.accesos!.push(r);
  }
  // Si la visita empezó ayer y sigue hoy, el día nuevo cuenta una visita.
  if (nueva || r.veces === 0) {
    r.veces += 1;
    // Franja del día en que empezó la visita (para la barra apilada de la frecuencia).
    r.franjas ??= [0, 0, 0, 0];
    r.franjas[franjaDeMinuto(minutos)] += 1;
  }
  r.ultima = ahora.toISOString();
  depurar(db, ahora);
  return nueva;
}

/** Suma segundos activos del día (del pulso del cronómetro). Abre la visita si no la había. */
export function sumarSegundosAcceso(db: Pick<BaseDeDatos, "accesos">, c: ClaveAcceso, segundos: number, ahora = new Date()) {
  if (!(segundos > 0)) return;
  const dia = ahoraEnMexico(ahora).fecha;
  if (!registroDelDia(db, c, dia) || ahora.getTime() - ultimaVez(db, c) >= MISMA_VISITA_MIN * 60_000) registrarAcceso(db, c, ahora);
  const r = registroDelDia(db, c, dia)!;
  r.segundos += Math.round(segundos);
  r.ultima = ahora.toISOString();
}

/** Borra el historial más viejo que DIAS_HISTORIAL. */
function depurar(db: Pick<BaseDeDatos, "accesos">, ahora: Date) {
  const limite = sumarDias(ahoraEnMexico(ahora).fecha, -DIAS_HISTORIAL);
  if ((db.accesos ?? []).some((a) => a.dia < limite)) db.accesos = db.accesos!.filter((a) => a.dia >= limite);
}

export interface DiaAcceso {
  dia: string;
  veces: number;
  /** Visitas por franja (mañana, tarde, noche, madrugada); las de registros viejos sin franja no entran. */
  franjas: [number, number, number, number];
  minutos: number;
  /** Actividades distintas que abrió. */
  actividades: number;
}

export interface SemanaAcceso {
  lunes: string;
  veces: number;
  minutos: number;
  diasActivos: number;
  /** Lunes a domingo de esa semana (para comparar semanas día por día). */
  dias: DiaAcceso[];
}

export interface FrecuenciaAcceso {
  /** Lunes a domingo de la semana de hoy. */
  semana: DiaAcceso[];
  /** Últimas `semanas` semanas, de la más vieja a la actual. */
  historial: SemanaAcceso[];
  estaSemana: SemanaAcceso;
  semanaPasada: SemanaAcceso;
  /** Días seguidos con al menos una visita, terminando hoy (o ayer si hoy aún no entra). */
  racha: number;
  /** Último día con visita, o null. */
  ultimoDia: string | null;
  /** Días desde la última visita (0 = hoy). */
  diasSinEntrar: number | null;
  /** Día de la semana (1 lunes … 7 domingo) en que más entra, si hay datos. */
  diaFavorito: number | null;
  total: number;
}

/** Lunes de la semana de la fecha (semana de lunes a domingo). */
export function lunesDeSemana(fecha: string): string {
  return sumarDias(fecha, 1 - diaSemana(fecha));
}

/** Frecuencia de acceso del alumno a las actividades del curso (registros ya filtrados). */
export function frecuenciaAcceso(registros: AccesoActividad[], hoy: string, semanas = 8): FrecuenciaAcceso {
  const porDia = new Map<string, { veces: number; segundos: number; actividades: Set<string>; franjas: [number, number, number, number] }>();
  for (const r of registros) {
    const d = porDia.get(r.dia) ?? { veces: 0, segundos: 0, actividades: new Set<string>(), franjas: [0, 0, 0, 0] as [number, number, number, number] };
    d.veces += r.veces;
    r.franjas?.forEach((n, i) => (d.franjas[i] += n));
    d.segundos += r.segundos;
    d.actividades.add(r.actividadId);
    porDia.set(r.dia, d);
  }
  const dia = (f: string): DiaAcceso => {
    const d = porDia.get(f);
    return { dia: f, veces: d?.veces ?? 0, franjas: d ? [...d.franjas] : [0, 0, 0, 0], minutos: d ? Math.round(d.segundos / 60) : 0, actividades: d?.actividades.size ?? 0 };
  };
  const semanaDe = (lunes: string): SemanaAcceso => {
    const dias = Array.from({ length: 7 }, (_, i) => dia(sumarDias(lunes, i)));
    return {
      lunes,
      veces: dias.reduce((s, d) => s + d.veces, 0),
      minutos: dias.reduce((s, d) => s + d.minutos, 0),
      diasActivos: dias.filter((d) => d.veces > 0).length,
      dias,
    };
  };
  const lunes = lunesDeSemana(hoy);
  const historial = Array.from({ length: semanas }, (_, i) => semanaDe(sumarDias(lunes, -7 * (semanas - 1 - i))));

  const conVisita = [...porDia.entries()].filter(([, d]) => d.veces > 0).map(([f]) => f).filter((f) => f <= hoy).sort();
  const ultimoDia = conVisita.at(-1) ?? null;
  let racha = 0;
  let cursor = porDia.get(hoy)?.veces ? hoy : sumarDias(hoy, -1);
  while (porDia.get(cursor)?.veces) {
    racha++;
    cursor = sumarDias(cursor, -1);
  }
  const porDiaSemana = new Array(8).fill(0) as number[];
  for (const f of conVisita) porDiaSemana[diaSemana(f)] += porDia.get(f)!.veces;
  const maximo = Math.max(...porDiaSemana);

  return {
    semana: Array.from({ length: 7 }, (_, i) => dia(sumarDias(lunes, i))),
    historial,
    estaSemana: historial.at(-1)!,
    semanaPasada: semanaDe(sumarDias(lunes, -7)),
    racha,
    ultimoDia,
    diasSinEntrar: ultimoDia ? Math.round((Date.parse(hoy) - Date.parse(ultimoDia)) / 86_400_000) : null,
    diaFavorito: maximo > 0 ? porDiaSemana.indexOf(maximo) : null,
    total: conVisita.reduce((s, f) => s + porDia.get(f)!.veces, 0),
  };
}
