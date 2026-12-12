import { cookies, headers } from "next/headers";
import { COOKIE_CIUDAD_CLIMA, ciudadPorId } from "@/lib/ciudades-clima";
import { climaDeIp, climaEn } from "@/lib/clima-servidor";
import { ipDeCabeceras, textos } from "@/lib/i18n/servidor";

// Clima del encabezado. Si el usuario fijó su ciudad (cookie de este navegador), se usa esa;
// si no, la ciudad según su IP (Caddy la pone en X-Forwarded-For), juntando cada zona
// metropolitana en su ciudad principal. La IP solo se usa aquí, en el servidor; no se guarda ni
// se manda fuera. Sin datos responde { clima: null } y el encabezado muestra solo fecha y hora.
export async function GET() {
  const fija = ciudadPorId((await cookies()).get(COOKIE_CIUDAD_CLIMA)?.value);
  let clima = null;
  if (fija) {
    const c = await climaEn(fija.lat, fija.lon);
    clima = c ? { ciudad: fija.nombre, ...c } : null;
  } else {
    const { idioma } = await textos();
    clima = (await climaDeIp(ipDeCabeceras(await headers()), idioma)) ?? null;
  }
  return Response.json(
    { clima, ciudadFija: fija?.id ?? "" },
    // Cada visitante tiene su propia ciudad: solo el navegador lo guarda, 10 minutos.
    { headers: { "Cache-Control": "private, max-age=600" } },
  );
}
