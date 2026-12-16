// Envío de los avisos del detonador de actividades (ver detonadores.ts): llegan a la herramienta de
// Avisos del curso y al correo de los alumnos (si el servidor tiene SMTP). Lo llama el reloj interno
// del servidor cada 10 minutos y también el alta de una actividad, para que el aviso salga enseguida.
import "server-only";
import { randomUUID } from "node:crypto";
import { modificar } from "./almacen";
import { notificarAviso } from "./avisos-correo";
import { disparosPendientes, type Disparo } from "./detonadores";
import { diccionarioDe } from "./i18n/diccionario";
import { LOCALE, esIdioma, formato, type Idioma } from "./i18n/idiomas";
import { fechaHoraLarga } from "./resultados";
import type { Aviso, BaseDeDatos } from "./tipos";

function base() {
  return (process.env.APP_URL ?? "http://localhost:3000").replace(/\/$/, "");
}

interface Mensaje {
  aviso: Aviso;
  asunto: string;
  cuerpo: string;
}

/** Idioma del aviso: el de la actividad o, si no tiene, el del profesor; español por omisión. */
function idiomaDe(db: BaseDeDatos, d: Disparo): Idioma {
  if (esIdioma(d.actividad.idioma)) return d.actividad.idioma;
  const p = db.profesores.find((x) => x.id === d.grupo.profesorId)?.config?.idioma;
  return esIdioma(p) ? p : "es";
}

/** Arma el aviso del disparo (sin guardarlo). Sin nombres ni datos de alumnos en el texto. */
export function mensajeDisparo(db: BaseDeDatos, d: Disparo, ahora: Date): Mensaje {
  const idioma = idiomaDe(db, d);
  const tm = diccionarioDe(idioma).detonadores.mensajes;
  const { actividad: a, grupo } = d;
  const cierre = d.cierre ? fechaHoraLarga(d.cierre, LOCALE[idioma]) : "";
  const valores = {
    titulo: a.titulo,
    tipo: a.etiqueta?.trim() || tm.tipoSin,
    cierre,
    entrega: cierre ? formato(tm.entrega, { cierre }) : "",
  };
  const asunto = formato(d.clase === "publicacion" ? tm.publicacionAsunto : tm.recordatorioAsunto, valores);
  const texto = formato(d.clase === "publicacion" ? tm.publicacionTexto : tm.recordatorioTexto, valores);
  const url = `${base()}/alumno/cursos/${grupo.id}`;
  const todoElGrupo = d.clase === "publicacion";
  const aviso: Aviso = {
    id: randomUUID().replace(/-/g, "").slice(0, 16),
    grupoId: grupo.id,
    autor: { tipo: "profesor", profesorId: grupo.profesorId ?? "" },
    destino: todoElGrupo ? { tipo: "grupo" } : { tipo: "alumnos", matriculas: d.destinatarios },
    destinatarios: d.destinatarios,
    asunto,
    texto: `${texto}\n\n${formato(tm.abrir, { url })}`,
    anexos: [],
    enviadoEn: ahora.toISOString(),
    leidos: {},
    automatico: true,
  };
  const cuerpo = [texto, "", formato(tm.abrir, { url }), "", "—", tm.pie].join("\n");
  return { aviso, asunto: `${grupo.materia} · ${grupo.nombre} · ${asunto}`, cuerpo };
}

/**
 * Manda los avisos que tocan. Marca cada actividad y guarda sus avisos en el mismo cambio de la
 * base, así dos corridas a la vez no mandan doble. Devuelve cuántos avisos salieron.
 */
export async function enviarDetonadores(ahora: Date = new Date()): Promise<number> {
  const mensajes = modificar((db) => {
    const lista: Mensaje[] = [];
    const marca = ahora.toISOString();
    for (const d of disparosPendientes(db, ahora)) {
      const a = db.actividades.find((x) => x.id === d.actividad.id);
      if (!a) continue;
      a.avisosAuto = { ...a.avisosAuto, [d.clase]: marca, ...(d.omitirRecordatorio ? { recordatorio: marca } : {}) };
      const m = mensajeDisparo(db, d, ahora);
      (db.avisos ??= []).push(m.aviso);
      lista.push(m);
    }
    return lista;
  });
  for (const m of mensajes) await notificarAviso(m.aviso.id, { asunto: m.asunto, cuerpoAlumno: m.cuerpo, cuerpoProfesor: m.cuerpo });
  return mensajes.length;
}
