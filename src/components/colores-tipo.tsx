"use client";

// Configuración → Colores por tipo de actividad (pedido de Omar, 2026-12-12): un renglón por tipo,
// con su ícono y el círculo de color para cambiarlo. Se usan en la vista del curso y en el calendario.
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { guardarColorTipo, restablecerColoresTipo } from "@/app/acciones-configuracion";
import { formato } from "@/lib/i18n/idiomas";
import { CLASES_TIPO, COLOR_TIPO_PREDETERMINADO, type ClaseTipo } from "@/lib/iconos-tipo";
import { useTextos } from "./proveedor-textos";
import { SelectorColor } from "./selector-color";

const ICONO: Record<ClaseTipo, string> = {
  contenido: "📎",
  modulo: "🗂️",
  examen: "📝",
  quiz: "❓",
  reto: "🏆",
  video: "🎬",
  tarea: "🏠",
  ensayo: "🖋️",
  proyecto: "🛠️",
  practica: "🔬",
  ejercicio: "🧮",
  lectura: "📖",
  exposicion: "🎤",
  participacion: "🙋",
  actividad: "✏️",
  otro: "🏷️",
};

export function ColoresTipo({ propios }: { propios: Record<string, string> }) {
  const router = useRouter();
  const { t } = useTextos();
  const tf = t.profesor.filaActividad;
  const [pendiente, iniciar] = useTransition();
  const cambiar = (accion: () => Promise<unknown>) =>
    iniciar(async () => {
      await accion();
      router.refresh();
    });
  return (
    <div className={pendiente ? "opacity-60" : ""}>
      <ul className="mt-4 grid gap-x-6 gap-y-1 sm:grid-cols-2">
        {CLASES_TIPO.map((clase) => {
          const nombre = tf.tipos[clase];
          return (
            <li key={clase} className="flex items-center gap-3 rounded-lg px-2 py-1 hover:bg-slate-50">
              <span aria-hidden className="w-6 text-center text-lg">
                {ICONO[clase]}
              </span>
              <span className="flex-1 text-sm text-slate-800">{nombre}</span>
              <SelectorColor
                valor={propios[clase] ?? COLOR_TIPO_PREDETERMINADO[clase]}
                etiqueta={formato(tf.colorDe, { tipo: nombre })}
                onElegir={(c) => cambiar(() => guardarColorTipo(clase, c || null))}
                disabled={pendiente}
              />
            </li>
          );
        })}
      </ul>
      {Object.keys(propios).length > 0 && (
        <button type="button" onClick={() => cambiar(() => restablecerColoresTipo())} className="mt-3 text-sm font-medium text-tinta-700 hover:underline">
          {tf.coloresRestablecer}
        </button>
      )}
    </div>
  );
}
