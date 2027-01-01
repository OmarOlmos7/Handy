// Piezas comunes de "Juega con Pascal": colores de las opciones (como camisetas de equipo),
// el balón y la imagen de Pascal.
/* eslint-disable @next/next/no-img-element -- poses de Pascal: webp locales pequeños */
import type { CSSProperties } from "react";
import { imagenPascal, type GestoPascal } from "@/lib/pascal";

/** Color de cada opción: A azul, B naranja, C verde, D morado. */
export const COLORES_OPCION = ["#2554e8", "#ea580c", "#059669", "#9333ea"];
export const LETRAS = ["A", "B", "C", "D"];

/** Balón de futbol dibujado (pentágonos negros sobre blanco). */
export function Balon({ className = "h-8 w-8", style }: { className?: string; style?: CSSProperties }) {
  return (
    <svg viewBox="0 0 64 64" className={className} style={style} aria-hidden>
      <circle cx="32" cy="32" r="30" fill="#fff" stroke="#0f172a" strokeWidth="3" />
      <path d="M32 20 43 28 39 41H25L21 28Z" fill="#0f172a" />
      <path d="M32 20V6M43 28l13-5M39 41l8 12M25 41l-8 12M21 28 8 23" stroke="#0f172a" strokeWidth="2.5" />
      <path d="M26 4.5 32 6l6-1.5M53 17l3 6 4 3M58 41l-6 7-5 5M37 60l-5-2-5 2M12 53l-5-5-3-7M4 26l4-3 3-6" fill="none" stroke="#0f172a" strokeWidth="3" strokeLinejoin="round" />
    </svg>
  );
}

export function Pascal({ pose, className = "h-28 w-28", alt = "" }: { pose: GestoPascal; className?: string; alt?: string }) {
  return <img src={imagenPascal(pose)} alt={alt} className={`object-contain drop-shadow-md ${className}`} />;
}

/** Puntos con separador de miles. */
export const pts = (n: number) => n.toLocaleString("es-MX");
