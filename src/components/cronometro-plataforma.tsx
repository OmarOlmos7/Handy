"use client";

// Tiempo total del alumno en la plataforma, desde que entra hasta que sale, en cualquier página.
// Cuenta mientras la pestaña está visible y hubo uso en los últimos 10 minutos (leer un documento
// largo sin tocar nada sigue contando un rato) y lo manda cada 30 s. Vive en el marco del alumno,
// así que no se reinicia al cambiar de página. No muestra nada.
import { useEffect } from "react";

const CADA = 30_000;
const INACTIVO = 600_000;
const RUTA = "/api/tiempo/plataforma";

export function CronometroPlataforma() {
  useEffect(() => {
    let acumulado = 0;
    let ultimoUso = Date.now();
    let ultimoTic = Date.now();
    const uso = () => (ultimoUso = Date.now());
    const tic = () => {
      const ahora = Date.now();
      if (document.visibilityState === "visible" && ahora - ultimoUso < INACTIVO) acumulado += (ahora - ultimoTic) / 1000;
      ultimoTic = ahora;
    };
    const enviar = (alSalir = false) => {
      tic();
      const segundos = Math.round(acumulado);
      if (segundos < 1) return;
      acumulado = 0;
      const cuerpo = JSON.stringify({ segundos });
      if (alSalir && navigator.sendBeacon) navigator.sendBeacon(RUTA, new Blob([cuerpo], { type: "application/json" }));
      else fetch(RUTA, { method: "POST", headers: { "Content-Type": "application/json" }, body: cuerpo, keepalive: true }).catch(() => {});
    };
    const visibilidad = () => {
      if (document.visibilityState === "hidden") enviar(true);
      else {
        ultimoTic = Date.now();
        ultimoUso = Date.now();
      }
    };
    const eventos = ["keydown", "pointerdown", "pointermove", "scroll", "touchstart"] as const;
    eventos.forEach((e) => window.addEventListener(e, uso, { passive: true }));
    document.addEventListener("visibilitychange", visibilidad);
    const salir = () => enviar(true);
    window.addEventListener("pagehide", salir);
    const intervalo = window.setInterval(() => enviar(), CADA);
    return () => {
      window.clearInterval(intervalo);
      eventos.forEach((e) => window.removeEventListener(e, uso));
      document.removeEventListener("visibilitychange", visibilidad);
      window.removeEventListener("pagehide", salir);
      enviar(true);
    };
  }, []);
  return null;
}
