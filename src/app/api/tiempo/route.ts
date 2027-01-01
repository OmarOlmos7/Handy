import { actividadDe, grupoDe, leer, modificar } from "@/lib/almacen";
import { registrarAcceso, sumarSegundosAcceso, type ClaveAcceso } from "@/lib/accesos";
import { alumnoActual, matriculaEnCurso } from "@/lib/sesion";
import { registrarPulso } from "@/lib/tiempo";

// Pulso de tiempo: el alumno (con su sesión) tiene abierta una actividad de su curso o una de sus
// autoasignadas. Con `abrir` cuenta una visita (frecuencia de acceso); con `segundos` suma tiempo.
// Solo se guardan conteos; no recibe ni manda datos personales.
export async function POST(req: Request) {
  const cuenta = await alumnoActual();
  if (!cuenta) return Response.json({ ok: false }, { status: 401 });
  let cuerpo: { actividadId?: unknown; segundos?: unknown; abrir?: unknown; propia?: unknown } = {};
  try {
    cuerpo = await req.json();
  } catch {
    // sendBeacon puede mandar texto: se intenta abajo.
  }
  if (typeof cuerpo.actividadId !== "string") return Response.json({ ok: false }, { status: 400 });
  const db = await leer();
  const ahora = new Date();
  const segundos = typeof cuerpo.segundos === "number" && Number.isFinite(cuerpo.segundos) ? cuerpo.segundos : 0;

  // Autoactividad del propio alumno: solo cuenta la visita y el tiempo del día.
  if (cuerpo.propia === true) {
    const auto = (db.autoactividades ?? []).find((a) => a.id === cuerpo.actividadId && a.alumnoId === cuenta.id);
    if (!auto) return Response.json({ ok: false }, { status: 404 });
    const clave: ClaveAcceso = { grupoId: auto.grupoId, matricula: auto.matricula, actividadId: auto.id, propia: true };
    modificar((d) => {
      if (cuerpo.abrir === true) registrarAcceso(d, clave, ahora);
      sumarSegundosAcceso(d, clave, Math.min(60, Math.max(0, segundos)), ahora);
    });
    return Response.json({ ok: true });
  }

  const actividad = actividadDe(db, cuerpo.actividadId);
  const grupo = actividad && grupoDe(db, actividad.grupoId);
  const matricula = grupo ? matriculaEnCurso(cuenta, grupo.id) : undefined;
  if (!actividad || !matricula) return Response.json({ ok: false }, { status: 404 });
  const clave: ClaveAcceso = { grupoId: actividad.grupoId, matricula, actividadId: actividad.id };
  let contados = 0;
  modificar((d) => {
    if (cuerpo.abrir === true) registrarAcceso(d, clave, ahora);
    if (cuerpo.segundos !== undefined) contados = registrarPulso(d, actividad.id, matricula, cuerpo.segundos, ahora);
    sumarSegundosAcceso(d, clave, contados, ahora);
  });
  return Response.json({ ok: true, segundos: contados });
}
