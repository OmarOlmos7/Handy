import { timingSafeEqual } from "node:crypto";
import { after } from "next/server";
import { leerAhora } from "@/lib/almacen";
import { pendientesPorReanudar } from "@/lib/espera-creditos";
import { reanudarEvaluaciones } from "@/lib/reanudar-evaluaciones";

export const maxDuration = 300;

function igual(a: string, b: string) {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

// Reanuda las evaluaciones detenidas por falta de créditos de los profesores que ya tienen saldo.
// Lo llama el reloj interno del servidor (src/lib/reloj-recordatorios.ts) cada 10 minutos con la
// misma clave que los recordatorios. Responde de inmediato; las evaluaciones siguen después.
export async function POST(req: Request) {
  const clave = process.env.RECORDATORIOS_TOKEN;
  const recibida = req.headers.get("x-recordatorios") ?? "";
  if (!clave || !recibida || !igual(clave, recibida)) return Response.json({ error: "No autorizado" }, { status: 401 });
  const profesores = pendientesPorReanudar(leerAhora()).size;
  if (profesores) after(() => reanudarEvaluaciones().catch((e) => console.error("[evaluaciones] Reanudar", e)));
  return Response.json({ ok: true, profesores });
}
