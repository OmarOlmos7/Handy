// Instrucciones por tipo de actividad de la planeación (sección 5 del alta): la IA las lee y el
// código las valida y las pone como cantidades y opciones en la columna "Actividades IA" de cada
// renglón. El profesor las revisa y presiona "iA Generar" (no se generan solas).
import "server-only";
import { TIPOS_CATALOGO, leerCatalogo, pedidosDeInstrucciones, pedidosSinIA, type PedidoInstruccion, type PedidoInstruccionIA } from "./catalogo-planeacion";
import { diccionarioDe } from "./i18n/diccionario";
import type { Idioma } from "./i18n/idiomas";
import { interpretarInstrucciones } from "./ia-planeacion";
import type { UsoIA } from "./ia";
import { puntosTemario } from "./planeacion";
import type { UnidadAsignatura } from "./tipos";

export async function pedidosDeTexto(
  instrucciones: string,
  unidades: Pick<UnidadAsignatura, "nombre" | "temas">[],
  catalogo: string[],
  idioma: Idioma,
  uso: UsoIA,
): Promise<{ pedidos: PedidoInstruccion[]; catalogo: string[] }> {
  if (!instrucciones.trim()) return { pedidos: [], catalogo };
  const puntos = puntosTemario(unidades);
  const nombres = diccionarioDe(idioma).planeacion.catalogo.tipos;
  // La IA entiende cualquier redacción; si falla o no halla nada, se leen las frases sencillas con código.
  let crudos: PedidoInstruccionIA[] = [];
  try {
    crudos = (await interpretarInstrucciones({ instrucciones, puntos, tipos: TIPOS_CATALOGO.map((clave) => ({ clave, nombre: nombres[clave] })) }, uso)).pedidos;
  } catch (e) {
    console.error("instrucciones de la planeación:", e);
  }
  let pedidos = pedidosDeInstrucciones(crudos, puntos);
  if (!pedidos.length) pedidos = pedidosDeInstrucciones(pedidosSinIA(instrucciones), puntos);
  // Los tipos que pidió quedan en el catálogo aunque no los hubiera marcado.
  return { pedidos, catalogo: leerCatalogo([...catalogo, ...pedidos.map((p) => p.tipo)]) };
}
