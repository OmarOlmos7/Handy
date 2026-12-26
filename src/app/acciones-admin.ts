"use server";

import { redirect } from "next/navigation";
import { after } from "next/server";
import { movimientoAjuste } from "@/lib/admin";
import { ErrorCorreo, enviarCorreo } from "@/lib/correo";
import { modificar } from "@/lib/almacen";
import { reanudarEvaluaciones } from "@/lib/reanudar-evaluaciones";
import { requerirAdmin } from "@/lib/sesion";

/** Suma o resta créditos a un profesor (cortesía, corrección o devolución). Solo administradores. */
export async function ajustarCreditos(form: FormData) {
  const admin = await requerirAdmin();
  const profesorId = String(form.get("profesor") ?? "");
  const cantidad = Math.trunc(Number(form.get("cantidad")));
  const motivo = String(form.get("motivo") ?? "");
  if (!Number.isFinite(cantidad) || cantidad === 0 || Math.abs(cantidad) > 100_000) {
    redirect(`/admin?aviso=${encodeURIComponent("Escribe una cantidad distinta de cero (usa negativo para restar).")}#creditos`);
  }
  const nombre = modificar((db) => {
    const p = db.profesores.find((x) => x.id === profesorId);
    if (!p) return undefined;
    db.movimientos.unshift(movimientoAjuste(profesorId, cantidad, `${motivo.trim() || "sin motivo"} (por ${admin.correo})`));
    return p.nombre;
  });
  // Con saldo nuevo, las evaluaciones que esperaban créditos se terminan solas.
  if (nombre && cantidad > 0) after(() => reanudarEvaluaciones(profesorId).catch((e) => console.error("[evaluaciones] Reanudar", e)));
  const aviso = nombre ? `Se ${cantidad > 0 ? "sumaron" : "restaron"} ${Math.abs(cantidad)} créditos a ${nombre}.` : "No se encontró al profesor.";
  redirect(`/admin?aviso=${encodeURIComponent(aviso)}#creditos`);
}

/** Manda un correo de prueba al administrador y dice exactamente en qué paso falla el SMTP. */
export async function probarCorreo() {
  const admin = await requerirAdmin();
  let aviso: string;
  try {
    await enviarCorreo(
      admin.correo,
      "Prueba de correo de iEureka eskola",
      `Hola, ${admin.nombre.split(" ")[0] || admin.nombre}:\n\nEste es un correo de prueba enviado desde Administración. Si lo recibiste, el envío de correos (recuperar contraseña y avisos) funciona.\n`,
    );
    aviso = `Correo de prueba enviado a ${admin.correo}. Revisa también la carpeta de spam.`;
  } catch (e) {
    const detalle = e instanceof Error ? e.message : String(e);
    console.error("[correo] Prueba fallida:", detalle);
    aviso = e instanceof ErrorCorreo ? `No se pudo enviar: ${e.explicacion} (Detalle: ${detalle})` : `No se pudo enviar: ${detalle}`;
  }
  redirect(`/admin?correo=${encodeURIComponent(aviso)}#correo`);
}
