"use client";

// Unidades del temario como botones en la vista del curso: al dar clic en la tarjeta de una unidad
// de la línea de tiempo se muestran solo sus actividades. Al entrar se ve solo la unidad vigente (la
// que se desarrolla hoy); un basculante cambia entre "Todas las unidades" y "Ver unidad activa".
// Con todas, se agrupan por unidad en el orden del temario, en secciones plegables.
import { createContext, useContext, useEffect, useState, type ComponentProps } from "react";
import { Basculante } from "./basculante";
import { BotonLink } from "./ui";
import { enlaceNuevaActividad, publicarUnidadElegida, useUnidadElegida } from "./unidad-elegida";
import { formato } from "@/lib/i18n/idiomas";
import { useTextos } from "./proveedor-textos";

/** Unidad elegida: su índice, "sin" para las actividades sin unidad, o null para ver todas. */
type Eleccion = number | "sin" | null;

const Contexto = createContext<{ elegida: Eleccion; elegir: (e: Eleccion) => void; activa?: number } | null>(null);

const ANCLA = "actividades-por-unidad";

/**
 * Con `curso` (vista del profesor), la unidad elegida se publica para que "Nueva actividad" llegue
 * con ella preseleccionada. `activa` es la unidad vigente (la de hoy): con ella se empieza.
 */
export function SeleccionUnidades({ children, curso, activa }: { children: React.ReactNode; curso?: string; activa?: number }) {
  const [elegida, setElegida] = useState<Eleccion>(activa ?? null);
  useEffect(() => {
    if (!curso) return;
    publicarUnidadElegida(typeof elegida === "number" ? { curso, indice: elegida } : null);
  }, [curso, elegida]);
  // Al salir del curso se olvida la unidad elegida.
  useEffect(() => (curso ? () => publicarUnidadElegida(null) : undefined), [curso]);
  return <Contexto.Provider value={{ elegida, elegir: setElegida, activa }}>{children}</Contexto.Provider>;
}

function useEleccion() {
  return useContext(Contexto) ?? { elegida: null as Eleccion, elegir: () => {}, activa: undefined };
}

/** Tarjeta de la línea de tiempo convertida en botón: muestra (o deja de mostrar) solo su unidad. */
export function BotonUnidad({ indice, nombre, children }: { indice: number; nombre: string; children: React.ReactNode }) {
  const { elegida, elegir } = useEleccion();
  const tu = useTextos().t.marco.unidades;
  const activa = elegida === indice;
  function alternar() {
    elegir(activa ? null : indice);
    // Lleva la vista a las actividades (en el teléfono quedan debajo de la línea de tiempo).
    requestAnimationFrame(() => document.getElementById(ANCLA)?.scrollIntoView({ behavior: "smooth", block: "start" }));
  }
  return (
    <div
      role="button"
      tabIndex={0}
      aria-pressed={activa}
      title={activa ? tu.verTodas : formato(tu.verUnidad, { nombre })}
      onClick={alternar}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          alternar();
        }
      }}
      className={`h-full cursor-pointer rounded-2xl transition hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-tinta-500 ${
        activa ? "outline-3 outline-offset-2 outline-tinta-500" : ""
      } ${elegida !== null && !activa ? "opacity-60 hover:opacity-100" : ""}`}
    >
      {children}
    </div>
  );
}

/**
 * Encabezado de la lista: qué unidad se está viendo y, si hay unidad vigente, el basculante
 * "Todas las unidades" / "Ver unidad activa" (sin unidad vigente, un botón para volver a todas).
 */
export function BarraUnidades({ nombres }: { nombres: string[] }) {
  const { elegida, elegir, activa } = useEleccion();
  const tu = useTextos().t.marco.unidades;
  return (
    <div id={ANCLA} className="flex scroll-mt-4 flex-wrap items-center gap-x-3 gap-y-2">
      <h2 className="text-base font-semibold text-slate-900">{tu.titulo}</h2>
      {elegida === null ? (
        <span className="text-sm text-slate-500">{tu.pista}</span>
      ) : (
        <span className="rounded-full bg-tinta-50 px-3 py-1 text-sm font-medium text-tinta-800">
          {elegida === "sin" ? tu.sinUnidad : formato(tu.mostrando, { n: elegida + 1, nombre: nombres[elegida] ?? "" })}
        </span>
      )}
      {activa !== undefined ? (
        <Basculante
          etiqueta={tu.vista}
          className="ml-auto [&>p]:sr-only"
          valor={elegida === null ? "todas" : elegida === activa ? "activa" : ""}
          onCambio={(v) => elegir(v === "todas" ? null : activa)}
          opciones={[
            { valor: "todas", texto: tu.todas },
            { valor: "activa", texto: tu.activa },
          ]}
        />
      ) : (
        elegida !== null && (
          <button type="button" onClick={() => elegir(null)} className="text-sm font-medium text-tinta-700 hover:underline">
            ← {tu.verTodas}
          </button>
        )
      )}
    </div>
  );
}

/**
 * Sección plegable de una unidad. Con una unidad elegida solo se ve la suya, ya abierta; con todas,
 * cada una abre según `abierta` (la de hoy o las que tienen actividades en proceso).
 */
export function SeccionUnidad({
  indice,
  abierta,
  encabezado,
  children,
}: {
  indice: number | null;
  abierta: boolean;
  encabezado: React.ReactNode;
  children: React.ReactNode;
}) {
  const { elegida } = useEleccion();
  const propia: Eleccion = indice === null ? "sin" : indice;
  if (elegida !== null && elegida !== propia) return null;
  const sola = elegida === propia;
  return (
    <details
      // Al elegir o soltar una unidad la sección se vuelve a montar con su estado inicial.
      key={sola ? "sola" : "todas"}
      open={sola || abierta}
      className="group rounded-xl bg-white shadow-sm ring-1 ring-slate-200"
    >
      <summary className="flex cursor-pointer list-none flex-wrap items-center gap-x-3 gap-y-2 rounded-xl px-4 py-3 hover:bg-slate-50 sm:px-5 [&::-webkit-details-marker]:hidden">
        <span aria-hidden className="text-slate-400 transition group-open:rotate-90">
          ▸
        </span>
        {encabezado}
      </summary>
      <div className="border-t border-slate-100">{children}</div>
    </details>
  );
}

/** Botón "Nueva actividad" del curso (teléfono): llega con la unidad elegida en la línea de tiempo. */
export function BotonNuevaActividad({ curso, ...props }: Omit<ComponentProps<typeof BotonLink>, "href"> & { curso: string }) {
  const unidad = useUnidadElegida(curso);
  return <BotonLink {...props} href={enlaceNuevaActividad("/profesor/actividades/nueva", curso, unidad)} />;
}

/**
 * Fila de una unidad en la vista del alumno (corredera de postales): con una unidad elegida en la
 * línea de tiempo solo se ve la suya; con todas, se ven todas, una debajo de otra.
 */
export function FilaUnidad({ indice, children }: { indice: number | null; children: React.ReactNode }) {
  const { elegida } = useEleccion();
  const propia: Eleccion = indice === null ? "sin" : indice;
  if (elegida !== null && elegida !== propia) return null;
  return <section className="mt-2">{children}</section>;
}
