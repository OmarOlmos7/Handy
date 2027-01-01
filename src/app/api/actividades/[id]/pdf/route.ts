import { actividadDe, grupoDe, leer } from "@/lib/almacen";
import { esDelProfesor } from "@/lib/cuentas";
import { textos, textosDeActividad } from "@/lib/i18n/servidor";
import { bytesLogo } from "@/lib/logo";
import { nombreArchivo } from "@/lib/pdf";
import { pdfActividad } from "@/lib/pdf-actividad";
import { pdfHojaEscaneada } from "@/lib/pdf-hoja";
import { ligaImpresion } from "@/lib/firma-impresion";
import { actividadVisible } from "@/lib/periodo";
import { versionDeAlumno } from "@/lib/plataforma";
import { urlBase } from "@/lib/qr";
import { alumnoActual, matriculaEnCurso, profesorActual } from "@/lib/sesion";
import { versionValida } from "@/lib/versiones";
import { intentoDe, primeraVersion, puedeOtroIntento, versionDelIntento } from "@/lib/intentos";

// PDF de la actividad para el alumno del curso (su versión) o el profesor dueño: para imprimirla
// o trabajarla en digital. Si el servidor no puede imprimir, manda a la página para imprimir.
export async function GET(req: Request, ctx: RouteContext<"/api/actividades/[id]/pdf">) {
  const { id } = await ctx.params;
  const { t } = await textos();
  const db = await leer();
  const actividad = actividadDe(db, id);
  const grupo = actividad && grupoDe(db, actividad.grupoId);
  if (!actividad || !grupo) return new Response(t.alumno.errores.noAutorizado, { status: 404 });
  const profesor = await profesorActual();
  const comoProfesor = Boolean(profesor && esDelProfesor(db, id, profesor.id));
  const matricula = comoProfesor ? undefined : matriculaEnCurso(await alumnoActual(), grupo.id);
  if (!comoProfesor && !(matricula && actividadVisible(actividad))) return new Response(t.alumno.errores.noAutorizado, { status: 403 });

  // La versión del alumno (la de su entrega, o la que le toca); el profesor elige con ?v=.
  const entrega = matricula ? db.entregas.find((e) => e.actividadId === id && e.matricula === matricula && e.estado !== "sin_entregar") : undefined;
  // En un intento nuevo (hoja ya calificada), la siguiente versión: nunca una que ya contestó.
  const nuevoIntento = !comoProfesor && new URL(req.url).searchParams.get("intento") === "nuevo" && puedeOtroIntento(actividad, entrega);
  const version = comoProfesor
    ? versionValida(actividad, new URL(req.url).searchParams.get("v"))
    : nuevoIntento
      ? versionDelIntento(actividad, primeraVersion(entrega!), intentoDe(entrega) + 1)
      : versionValida(actividad, entrega?.version) ?? versionDeAlumno(actividad, grupo, matricula!);
  const base = await urlBase();
  const duenio = grupo.profesorId ? db.profesores.find((p) => p.id === grupo.profesorId) : undefined;
  const nombre = `${nombreArchivo(actividad.titulo)}${version ? `-${version}` : ""}.pdf`;
  const pdf = actividad.archivos?.length
    ? await pdfHojaEscaneada(
        actividad,
        { curso: `${grupo.materia} · ${grupo.nombre}`, enlace: `${base}/entregar/${id}` },
        (await textosDeActividad(actividad)).t.profesor.hojaImpresa,
        bytesLogo(duenio),
      )
    : await pdfActividad(actividad, { id, version, base }, duenio?.config?.logo ?? "");
  if (!pdf) return Response.redirect(new URL(ligaImpresion({ id, version, base }, { auto: "1" }), base), 303);
  return new Response(new Uint8Array(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${nombre}"`,
      "Cache-Control": "private, no-store",
    },
  });
}
