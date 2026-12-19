import { timingSafeEqual } from "node:crypto";
import { enviarDetonadores } from "@/lib/detonadores-avisos";

export const maxDuration = 120;

function igual(a: string, b: string) {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

// Detonador de actividades: avisos al publicar cada actividad y un día antes de su entrega. Lo llama
// el reloj interno del servidor (src/lib/reloj-recordatorios.ts) cada 10 minutos con su clave;
// también puede llamarlo un cron externo con RECORDATORIOS_TOKEN.
export async function POST(req: Request) {
  const clave = process.env.RECORDATORIOS_TOKEN;
  const recibida = req.headers.get("x-recordatorios") ?? "";
  if (!clave || !recibida || !igual(clave, recibida)) return Response.json({ error: "No autorizado" }, { status: 401 });
  const enviados = await enviarDetonadores();
  return Response.json({ ok: true, enviados });
}
