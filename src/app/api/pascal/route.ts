import { precisionPascal } from "@/lib/configuracion";
import { grupoDe, leer, modificar } from "@/lib/almacen";
import { senalesDeRiesgo, sinDatosPersonales } from "@/lib/autoestudio";
import { perfilActivo } from "@/lib/banderas";
import { sumarCreditos } from "@/lib/configuracion";
import { saldoDe } from "@/lib/cuentas";
import { ErrorIA, iaDisponible } from "@/lib/ia";
import { responderPascal } from "@/lib/ia-pascal";
import { idiomaPublico, textos } from "@/lib/i18n/servidor";
import { licenciasObligatorias } from "@/lib/licencias";
import { LARGO_PREGUNTA, consultasRestantes, contextoActividad, costoConsulta, esModoPascal, historialValido } from "@/lib/pascal-chat";
import { cobrarAlumno, saldoAlumno } from "@/lib/perfil/bolsa";
import { actividadVisible } from "@/lib/periodo";
import { versionDeAlumno } from "@/lib/plataforma";
import { alumnoActual } from "@/lib/sesion";
import { actividadDeVersion } from "@/lib/versiones";

export const maxDuration = 120;

/** Concepto del movimiento diario del profesor (una sola línea por día para todas las consultas). */
const CONCEPTO_PROFESOR = "Pascal · consultas de alumnos";

// El alumno le pregunta a Pascal sobre una actividad de su curso o sobre la materia. Responde con
// datos técnicos o con preguntas guía (socrático). Se paga como el autoestudio: con los créditos
// del profesor (o, con el perfil CREAR, de la bolsa del alumno). No se guarda la conversación.
export async function POST(req: Request) {
  const { t } = await textos();
  const te = t.autoestudio.errores;
  const tc = t.autoestudio.companero.chat;
  const cuenta = await alumnoActual();
  if (!cuenta) return Response.json({ error: te.sinSesion }, { status: 401 });
  let datos: Record<string, unknown> = {};
  try {
    datos = await req.json();
  } catch {
    return Response.json({ error: tc.error }, { status: 400 });
  }
  const curso = cuenta.cursos.find((c) => c.grupo.id === String(datos.grupoId ?? ""));
  if (!curso) return Response.json({ error: t.autoestudio.alta.sinCurso }, { status: 400 });
  const modo = esModoPascal(datos.modo) ? datos.modo : "socratico";
  const preguntaCruda = String(datos.pregunta ?? "").trim().slice(0, LARGO_PREGUNTA);
  if (!preguntaCruda) return Response.json({ error: tc.vacia }, { status: 400 });
  // Textos agresivos, de tristeza profunda, enojo o violencia: no se mandan a la IA.
  if (senalesDeRiesgo(preguntaCruda)) return Response.json({ bloqueado: true });

  const db = await leer();
  const grupo = grupoDe(db, curso.grupo.id);
  if (!grupo?.profesorId) return Response.json({ error: te.sinCreditos }, { status: 402 });
  if (consultasRestantes(db.consultasPascal ?? [], cuenta.id) <= 0) return Response.json({ error: tc.limite }, { status: 429 });
  const config = db.profesores.find((p) => p.id === grupo.profesorId)?.config;
  const costo = costoConsulta(config);
  const pagaAlumno = perfilActivo();
  if (pagaAlumno ? saldoAlumno(db, cuenta.id, licenciasObligatorias()).total < costo : saldoDe(db, grupo.profesorId) < costo) {
    return Response.json({ error: pagaAlumno ? t.perfil.bolsa.sinCreditos : te.sinCreditos }, { status: 402 });
  }
  if (!iaDisponible()) return Response.json({ error: te.ia }, { status: 503 });

  // La actividad (si eligió una): del curso, visible y en la versión del alumno.
  const matricula = curso.alumno.matricula;
  const actividad = db.actividades.find((a) => a.id === String(datos.actividadId ?? "") && a.grupoId === grupo.id && actividadVisible(a));
  const contexto = actividad ? contextoActividad(actividadDeVersion(actividad, versionDeAlumno(actividad, grupo, matricula))) : "";

  // A la IA nunca van el nombre, la matrícula ni el correo del alumno.
  const privados = { nombre: cuenta.nombre, matricula, correo: cuenta.correo };
  const historial = historialValido(datos.historial).map((x) => ({ ...x, texto: sinDatosPersonales(x.texto, privados) }));
  try {
    const r = await responderPascal(
      { modo, materia: grupo.materia, contexto, historial, pregunta: sinDatosPersonales(preguntaCruda, privados) },
      { profesorId: grupo.profesorId, actividadId: actividad?.id, idioma: await idiomaPublico(), precision: precisionPascal(config) },
    );
    const ahora = new Date();
    modificar((d) => {
      (d.consultasPascal ??= []).push({ alumnoId: cuenta.id, grupoId: grupo.id, fecha: ahora.toISOString(), creditos: costo });
      if (pagaAlumno) {
        cobrarAlumno(d, { alumnoId: cuenta.id, cantidad: costo, concepto: "pascal:consulta", grupoId: grupo.id }, licenciasObligatorias(), ahora);
        return;
      }
      // Una sola línea por día en el historial de créditos del profesor, sin datos del alumno.
      const fecha = ahora.toISOString().slice(0, 10);
      const linea = d.movimientos.find((m) => m.profesorId === grupo.profesorId && m.fecha === fecha && m.concepto === CONCEPTO_PROFESOR);
      if (linea) linea.cantidad = sumarCreditos(linea.cantidad, -costo);
      else d.movimientos.unshift({ profesorId: grupo.profesorId, fecha, concepto: CONCEPTO_PROFESOR, cantidad: -costo });
    });
    const restantes = consultasRestantes([...(db.consultasPascal ?? []), { alumnoId: cuenta.id, fecha: ahora.toISOString() }], cuenta.id, ahora);
    if (r.inapropiado) return Response.json({ respuesta: r.respuesta || tc.redirige, practica: "", restantes });
    return Response.json({ respuesta: r.respuesta, practica: r.practica, restantes });
  } catch (e) {
    console.error(e);
    return Response.json({ error: e instanceof ErrorIA ? e.message : tc.error }, { status: 502 });
  }
}
