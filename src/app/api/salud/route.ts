import { connection } from "next/server";
import { comprobarSalud } from "@/lib/salud";

// GET /api/salud → 200 si el servidor puede atender, 503 si no. Lo consultan el HEALTHCHECK de
// Docker, el script de despliegue y el monitoreo externo. Nunca se guarda en caché.
export async function GET() {
  await connection();
  const salud = comprobarSalud();
  return Response.json(salud, {
    status: salud.estado === "ok" ? 200 : 503,
    headers: { "Cache-Control": "no-store" },
  });
}

// HEAD responde igual, sin cuerpo (algunos monitores externos usan HEAD).
export async function HEAD() {
  await connection();
  const salud = comprobarSalud();
  return new Response(null, { status: salud.estado === "ok" ? 200 : 503, headers: { "Cache-Control": "no-store" } });
}
