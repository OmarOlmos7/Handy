// Conversaciones de avisos al estilo de un chat: cada aviso que responde a otro se junta con él
// (siguiendo `respondeA` hasta el primero que ve quien mira) y la conversación lleva un estado de
// lectura para quien mira. Sin nada del servidor: lo usan las páginas y el componente del chat.
import type { AvisoVista } from "./avisos-vista";

/**
 * Estado de una conversación para quien mira:
 * - "sinLeer": tiene mensajes que le llegaron y aún no abre (LED rojo).
 * - "leido": ya leyó todo, pero el último mensaje es de la otra persona (LED amarillo).
 * - "contestado": ya leyó todo y el último mensaje es suyo (LED azul).
 */
export type EstadoConversacion = "contestado" | "leido" | "sinLeer";

export interface Conversacion {
  /** Id del primer aviso de la conversación (el que no responde a otro visible). */
  id: string;
  grupoId: string;
  curso?: string;
  cursoHref?: string;
  /** Asunto del primer aviso (o vacío). */
  asunto: string;
  /** Mensajes en orden de envío (el más viejo primero). */
  mensajes: AvisoVista[];
  ultimo: AvisoVista;
  sinLeer: number;
  estado: EstadoConversacion;
}

/** Id del primer aviso visible de la cadena de respuestas (cuida que no haya ciclos). */
function raiz(a: AvisoVista, porId: Map<string, AvisoVista>): string {
  let actual = a;
  const vistos = new Set<string>([a.id]);
  while (actual.respondeAId && porId.has(actual.respondeAId) && !vistos.has(actual.respondeAId)) {
    vistos.add(actual.respondeAId);
    actual = porId.get(actual.respondeAId)!;
  }
  return actual.id;
}

export function estadoDe(mensajes: AvisoVista[]): EstadoConversacion {
  if (mensajes.some((m) => m.sinLeer)) return "sinLeer";
  return mensajes.at(-1)?.mio ? "contestado" : "leido";
}

/** Junta los avisos en conversaciones, con la de actividad más reciente primero. */
export function agruparConversaciones(avisos: AvisoVista[]): Conversacion[] {
  const porId = new Map(avisos.map((a) => [a.id, a]));
  const grupos = new Map<string, AvisoVista[]>();
  for (const a of avisos) {
    const r = raiz(a, porId);
    const lista = grupos.get(r);
    if (lista) lista.push(a);
    else grupos.set(r, [a]);
  }
  return [...grupos.entries()]
    .map(([id, lista]) => {
      const mensajes = [...lista].sort((x, y) => x.enviadoEn.localeCompare(y.enviadoEn));
      const primero = porId.get(id)!;
      const ultimo = mensajes.at(-1)!;
      return {
        id,
        grupoId: primero.grupoId,
        ...(primero.curso ? { curso: primero.curso } : {}),
        ...(primero.cursoHref ? { cursoHref: primero.cursoHref } : {}),
        asunto: primero.asunto,
        mensajes,
        ultimo,
        sinLeer: mensajes.filter((m) => m.sinLeer).length,
        estado: estadoDe(mensajes),
      };
    })
    .sort((x, y) => y.ultimo.enviadoEn.localeCompare(x.ultimo.enviadoEn));
}

/**
 * A quién va la respuesta que se escribe al pie de la conversación. Con `mensaje`, se responde a ese
 * globo; si no, al último mensaje de la otra persona que se pueda responder y, si no hay (por ejemplo,
 * un aviso del profesor que nadie ha contestado), al mismo destino del primer aviso.
 */
export function destinoRespuesta(
  c: Pick<Conversacion, "mensajes">,
  mensaje?: AvisoVista,
  /** Destino de quien siempre escribe al mismo lugar (el alumno: "profesor"). */
  porOmision?: string,
): { destino: string; respondeA: string; a?: AvisoVista } | undefined {
  if (mensaje?.responder)
    return {
      destino: mensaje.responder.destino,
      respondeA: mensaje.id,
      a: mensaje,
    };
  if (mensaje?.reenviar) return { destino: mensaje.reenviar, respondeA: mensaje.id, a: mensaje };
  const ultimoAjeno = [...c.mensajes].reverse().find((m) => !m.mio && m.responder);
  if (ultimoAjeno?.responder)
    return {
      destino: ultimoAjeno.responder.destino,
      respondeA: ultimoAjeno.id,
      a: ultimoAjeno,
    };
  const propio = [...c.mensajes].reverse().find((m) => m.mio && m.reenviar);
  if (propio?.reenviar) return { destino: propio.reenviar, respondeA: propio.id, a: propio };
  const ultimo = c.mensajes.at(-1);
  return porOmision && ultimo ? { destino: porOmision, respondeA: (mensaje ?? ultimo).id } : undefined;
}

/** Calcomanías propias de la app (las poses de Pascal) que se mandan como mensaje. */
export const CALCOMANIAS = ["saluda", "alegre", "guino", "idea", "duda", "senala", "ladea", "corre", "dormido"] as const;
export type Calcomania = (typeof CALCOMANIAS)[number];

const PATRON_CALCOMANIA = /^\[\[pascal:([a-z]+)\]\]$/;

/** Texto que guarda una calcomanía como mensaje. */
export function textoCalcomania(c: Calcomania): string {
  return `[[pascal:${c}]]`;
}

/** ¿El mensaje es solo una calcomanía? Devuelve cuál (o undefined). */
export function leerCalcomania(texto: string): Calcomania | undefined {
  const m = texto.trim().match(PATRON_CALCOMANIA);
  return m && (CALCOMANIAS as readonly string[]).includes(m[1]) ? (m[1] as Calcomania) : undefined;
}

/** Fecha local (AAAA-MM-DD) de un ISO en la zona dada, para separar los mensajes por día. */
export function diaLocal(iso: string, zona = "America/Mexico_City"): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: zona,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(iso));
}
