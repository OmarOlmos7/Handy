import { modificar } from "@/lib/almacen";
import { alumnoActual } from "@/lib/sesion";
import { registrarPulsoPlataforma } from "@/lib/tiempo-plataforma";

// Pulso del tiempo en la plataforma: el alumno (con su sesión) tiene abierta cualquier página.
// Solo recibe los segundos; no guarda qué página ni datos personales.
export async function POST(req: Request) {
  const cuenta = await alumnoActual();
  if (!cuenta) return Response.json({ ok: false }, { status: 401 });
  let cuerpo: { segundos?: unknown } = {};
  try {
    cuerpo = await req.json();
  } catch {
    return Response.json({ ok: false }, { status: 400 });
  }
  let contados = 0;
  modificar((d) => {
    contados = registrarPulsoPlataforma(d, cuenta.id, cuerpo.segundos);
  });
  return Response.json({ ok: true, segundos: contados });
}
