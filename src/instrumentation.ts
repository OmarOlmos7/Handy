// Se ejecuta una vez al arrancar el servidor. Prende el reloj de los recordatorios de asesoría.
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  // El reconocimiento facial se eliminó: se borran del disco las huellas de rostro que quedaran.
  const { purgarRostros } = await import("./lib/almacen");
  try {
    if (purgarRostros()) console.log("Se borraron las huellas de rostro guardadas (reconocimiento facial eliminado).");
  } catch (e) {
    console.error("No se pudieron borrar las huellas de rostro:", e instanceof Error ? e.message : e);
  }
  const { iniciarRelojRecordatorios } = await import("./lib/reloj-recordatorios");
  iniciarRelojRecordatorios();
}
