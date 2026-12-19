"use server";

import { cookies } from "next/headers";
import { COOKIE_CIUDAD_CLIMA, ciudadPorId } from "@/lib/ciudades-clima";

const UN_ANIO = 365 * 86_400;

/** Fija la ciudad del clima en este navegador; "" (o una ciudad desconocida) vuelve a la automática. */
export async function elegirCiudadClima(id: string) {
  const almacen = await cookies();
  const ciudad = ciudadPorId(id);
  if (ciudad) almacen.set(COOKIE_CIUDAD_CLIMA, ciudad.id, { path: "/", maxAge: UN_ANIO, sameSite: "lax" });
  else almacen.delete(COOKIE_CIUDAD_CLIMA);
}
