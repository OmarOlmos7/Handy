import { actividadDe, leer, modificar } from "@/lib/almacen";
import { admiteClaveManual, claveDeSeleccion, type SeleccionClave } from "@/lib/clave-manual";
import { esDelProfesor } from "@/lib/cuentas";
import { esPlataforma } from "@/lib/plataforma";
import { profesorActual } from "@/lib/sesion";

// Paso 2 (Solución) de una actividad en plataforma: el profesor marca a mano la respuesta correcta
// de los reactivos cerrados. La clave se guarda en el formato con que se califica por código y la
// IA ya no la cambia al generar la solución.
export async function POST(req: Request, ctx: RouteContext<"/api/actividades/[id]/claves">) {
  const { id } = await ctx.params;
  const profesor = await profesorActual();
  if (!profesor) return Response.json({ error: "Inicia sesión" }, { status: 401 });
  const db = await leer();
  const actividad = actividadDe(db, id);
  if (!actividad || !esDelProfesor(db, id, profesor.id)) return Response.json({ error: "Actividad no encontrada" }, { status: 404 });
  if (!esPlataforma(actividad)) return Response.json({ error: "Solo las actividades en plataforma tienen esta opción." }, { status: 409 });
  if (db.entregas.some((e) => e.actividadId === id && e.estado !== "sin_entregar")) {
    return Response.json({ error: "Ya hay respuestas de alumnos: cambia la clave desde Reeditar rúbrica para recalificarlas." }, { status: 409 });
  }

  const { claves } = (await req.json().catch(() => ({}))) as { claves?: ({ numero?: unknown } & Partial<SeleccionClave>)[] };
  if (!Array.isArray(claves) || !claves.length) return Response.json({ error: "No hay respuestas por guardar" }, { status: 400 });
  const nuevas = new Map<number, string>();
  for (const c of claves.slice(0, 200)) {
    const r = actividad.reactivos.find((x) => x.numero === Number(c.numero));
    if (!r || !admiteClaveManual(r)) continue;
    const seleccion = Array.isArray(c.seleccion) ? c.seleccion.map((x) => String(x ?? "")).slice(0, 30) : [];
    const clave = claveDeSeleccion(r, { seleccion, texto: typeof c.texto === "string" ? c.texto : undefined });
    if (clave === null) return Response.json({ error: `Completa la respuesta del reactivo ${r.numero}`, numero: r.numero }, { status: 400 });
    nuevas.set(r.numero, clave);
  }
  if (!nuevas.size) return Response.json({ error: "No hay reactivos cerrados por guardar" }, { status: 400 });

  const cambiados = modificar((d) => {
    const a = actividadDe(d, id)!;
    let n = 0;
    for (const r of a.reactivos) {
      const clave = nuevas.get(r.numero);
      if (clave === undefined) continue;
      if (r.respuesta !== clave) {
        r.respuesta = clave;
        // Los pasos que explicaban la clave anterior ya no corresponden.
        r.solucionPasos = undefined;
        n++;
      }
      r.claveManual = true;
    }
    // Con otra clave, la rúbrica se vuelve a confirmar (como al rehacer la solución).
    if (n) a.rubricaConfirmada = false;
    return n;
  });
  return Response.json({ ok: true, guardados: nuevas.size, cambiados });
}
