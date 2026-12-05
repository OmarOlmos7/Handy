// Reanuda las evaluaciones que se detuvieron porque el profesor se quedó sin créditos. Corre sola:
// al sumar créditos (ajuste del administrador, pago de licencias), cada 10 minutos con el reloj del
// servidor (así cubre cualquier otra forma de recargar, como la renovación del plan) y cuando el
// profesor abre su panel. Solo toma entregas aún sin evaluar, así que nada se cobra dos veces.
import "server-only";
import { leerAhora } from "./almacen";
import { saldoDe } from "./cuentas";
import { pendientesPorReanudar } from "./espera-creditos";
import { evaluarVarias, marcarEnFila } from "./evaluacion";

/** Profesores con una reanudación en curso (no se lanzan dos a la vez). */
const enCurso = new Set<string>();
/**
 * Saldo que tenía el profesor la última vez que la reanudación se detuvo por falta de créditos:
 * mientras no cambie, no se vuelve a intentar (no alcanzaría). Vive en memoria; tras reiniciar el
 * servidor se intenta una vez más, lo que no cuesta nada si sigue sin alcanzar.
 */
const saldoSinAlcanzar = new Map<string, number>();

/**
 * Reanuda las entregas en espera del profesor indicado (o de todos). Devuelve cuántas entregas se
 * mandaron a evaluar. Corre las evaluaciones en el mismo proceso, una a la vez, en la fila general.
 */
export async function reanudarEvaluaciones(profesorId?: string): Promise<number> {
  const db = leerAhora();
  let enviadas = 0;
  for (const [pid, actividades] of pendientesPorReanudar(db)) {
    if ((profesorId && pid !== profesorId) || enCurso.has(pid)) continue;
    const saldo = saldoDe(db, pid);
    if (saldo <= 0 || saldoSinAlcanzar.get(pid) === saldo) continue;
    enCurso.add(pid);
    try {
      let sinSaldo = false;
      for (const [actividadId, matriculas] of actividades) {
        console.log(`[evaluaciones] Se reanudan ${matriculas.length} entregas de la actividad ${actividadId} (saldo ${saldo}).`);
        marcarEnFila(actividadId, matriculas);
        enviadas += matriculas.length;
        const r = await evaluarVarias(actividadId, matriculas);
        if (r.sinSaldo) {
          sinSaldo = true;
          break;
        }
      }
      if (sinSaldo) saldoSinAlcanzar.set(pid, saldoDe(leerAhora(), pid));
      else saldoSinAlcanzar.delete(pid);
    } catch (e) {
      console.error("[evaluaciones] No se pudo reanudar", pid, e);
    } finally {
      enCurso.delete(pid);
    }
  }
  return enviadas;
}
