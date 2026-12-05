// PDF de una actividad para que el alumno la imprima o la trabaje en digital. Chromium (sin
// interfaz) imprime la página /imprimir/[id] del propio servidor, con su firma; el PDF queda
// guardado junto a la actividad y se vuelve a imprimir solo si la actividad cambia.
import "server-only";
import { execFile } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { promisify } from "node:util";
import { guardarArchivo, leerArchivo, rutaAbsoluta } from "./almacen";
import { chromium, marcarFallaChromium } from "./chromium";
import { ligaImpresion, type DatosImpresion } from "./firma-impresion";
import type { Actividad } from "./tipos";

const ejecutar = promisify(execFile);

/** Dirección del propio servidor para Chromium (el contenedor escucha en PORT). */
const servidorLocal = () => `http://127.0.0.1:${process.env.PORT || "3000"}`;

/**
 * PDF de la actividad en la versión indicada. Devuelve undefined si no hay Chromium o falla la
 * impresión (quien lo pide manda entonces a la página para imprimir desde el navegador).
 */
export async function pdfActividad(actividad: Actividad, datos: DatosImpresion, extraHuella = ""): Promise<Uint8Array | undefined> {
  if (/[\\/]|^\.\.?$/.test(actividad.id)) return undefined;
  const huella = crypto
    .createHash("sha1")
    .update(JSON.stringify([actividad, datos.version ?? "", datos.base, extraHuella]))
    .digest("hex")
    .slice(0, 12);
  const carpeta = `actividades/${actividad.id}/pdf`;
  const ruta = `${carpeta}/actividad-${datos.version || "A"}-${huella}.pdf`;
  try {
    return new Uint8Array(leerArchivo(ruta));
  } catch {
    // aún no existe: se imprime
  }
  const navegador = chromium();
  if (!navegador) return undefined;
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "actividad-"));
  try {
    const salida = path.join(tmp, "actividad.pdf");
    await ejecutar(
      navegador,
      [
        "--headless",
        `--user-data-dir=${path.join(tmp, "perfil")}`,
        "--no-sandbox",
        "--disable-gpu",
        "--disable-dev-shm-usage",
        "--no-pdf-header-footer",
        "--run-all-compositor-stages-before-draw",
        "--virtual-time-budget=8000",
        `--print-to-pdf=${salida}`,
        `${servidorLocal()}${ligaImpresion(datos)}`,
      ],
      { timeout: 30_000 },
    );
    const pdf = fs.readFileSync(salida);
    if (pdf.length < 800) throw new Error("PDF vacío");
    // Borra las impresiones anteriores de esta versión y guarda la nueva.
    try {
      const prefijo = `actividad-${datos.version || "A"}-`;
      for (const f of fs.readdirSync(rutaAbsoluta(carpeta))) if (f.startsWith(prefijo)) fs.rmSync(rutaAbsoluta(`${carpeta}/${f}`), { force: true });
    } catch {
      // la carpeta aún no existe
    }
    guardarArchivo(ruta, pdf);
    return new Uint8Array(pdf);
  } catch (e) {
    marcarFallaChromium();
    console.error("No se pudo imprimir la actividad con Chromium", e);
    return undefined;
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
}
