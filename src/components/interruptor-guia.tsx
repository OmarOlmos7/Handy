"use client";

// Interruptor de la guía de primer ingreso en Configuración (profesor) y Ajustes (alumno).
import Link from "next/link";
import { useState, useTransition } from "react";
import { cambiarGuia } from "@/app/acciones-guia";
import { INICIO_GUIA, type RolGuia } from "@/lib/guia";
import { reiniciarGuia } from "./guia-primer-ingreso";
import { Interruptor } from "./interruptor";

export function InterruptorGuia({ rol, activa }: { rol: RolGuia; activa: boolean }) {
  const [valor, setValor] = useState(activa);
  const [guardando, iniciar] = useTransition();
  function cambiar(v: boolean) {
    setValor(v);
    if (v) reiniciarGuia(rol);
    iniciar(() => cambiarGuia(rol, v));
  }
  return (
    <div className="mt-4 space-y-3">
      <Interruptor
        etiqueta="Guía de primer ingreso"
        ayuda={
          rol === "profesor"
            ? "Cuadros paso a paso sobre la pantalla: distribución de la pantalla y el orden para activar un curso (asignatura, curso, planeación, actividades, proyecto y administración del curso)."
            : "Cuadros paso a paso sobre la pantalla: dónde está cada cosa y cómo entrar a tus cursos, actividades y aprendizaje."
        }
        activo={valor}
        deshabilitado={guardando}
        onCambio={cambiar}
        textoSi="Activada"
        textoNo="Desactivada"
      />
      {valor && (
        <Link
          href={INICIO_GUIA[rol]}
          onClick={() => reiniciarGuia(rol)}
          className="inline-flex items-center gap-1.5 rounded-lg bg-tinta-600 px-3 py-2 text-sm font-semibold text-white shadow-sm hover:bg-tinta-700"
        >
          Ver la guía ahora →
        </Link>
      )}
    </div>
  );
}
