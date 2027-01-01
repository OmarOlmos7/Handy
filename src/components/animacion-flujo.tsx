"use client";

// Animación de la ruta de pasos de una actividad (Alta · Solución · Rúbrica · Entregas · Evaluación).
// Cuando un paso se termina desde la última vez que el profesor vio la ruta en este navegador, la
// línea que sale de ese paso se llena de verde poco a poco hasta el siguiente y, al llegar, el paso
// nuevo destella. Lo ya visto se recuerda en localStorage para no repetir la animación.
import { useEffect } from "react";
import { pasosNuevos } from "@/lib/flujo";

const CLAVE = "flujo-hechos-";
/** Lo que tarda la línea en llegar al siguiente paso (igual que en globals.css). */
const MS_LINEA = 1100;

function leer(id: string): number[] | null {
  try {
    const v = localStorage.getItem(CLAVE + id);
    if (!v) return null;
    const lista = JSON.parse(v);
    return Array.isArray(lista) ? lista.filter((n) => typeof n === "number") : null;
  } catch {
    return null;
  }
}

function guardar(id: string, hechos: number[]) {
  try {
    localStorage.setItem(CLAVE + id, JSON.stringify(hechos));
  } catch {
    // Sin almacenamiento: la animación se repite, nada más.
  }
}

export function AnimacionFlujo({ actividadId, hechos, enCurso }: { actividadId: string; hechos: number[]; enCurso?: number }) {
  const firma = hechos.join(",");
  useEffect(() => {
    const ahora = firma ? firma.split(",").map(Number) : [];
    const nuevos = pasosNuevos(leer(actividadId), ahora);
    guardar(actividadId, ahora);
    if (!nuevos.length || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const nav = document.querySelector<HTMLElement>(`[data-flujo="${CSS.escape(actividadId)}"]`);
    if (!nav) return;
    const animados: HTMLElement[] = [];
    for (const n of nuevos) {
      // Escritorio: línea vertical dentro del paso; teléfono: línea horizontal del paso siguiente.
      nav.querySelectorAll<HTMLElement>(`[data-paso="${n}"] [data-linea-paso]`).forEach((l) => {
        l.classList.add("linea-crece");
        animados.push(l);
      });
      nav.querySelectorAll<HTMLElement>(`[data-linea-movil="${n}"]`).forEach((l) => {
        l.classList.add("linea-crece-h");
        animados.push(l);
      });
    }
    // El paso que sigue espera en gris a que llegue la línea y entonces destella.
    if (enCurso && nuevos.some((n) => n < enCurso)) {
      nav.querySelectorAll<HTMLElement>(`[data-paso="${enCurso}"] [data-circulo]`).forEach((c) => {
        c.classList.add("paso-llega");
        animados.push(c);
      });
    }
    const fin = window.setTimeout(() => {
      animados.forEach((el) => el.classList.remove("linea-crece", "linea-crece-h"));
    }, MS_LINEA + 100);
    return () => window.clearTimeout(fin);
  }, [actividadId, firma, enCurso]);
  return null;
}
