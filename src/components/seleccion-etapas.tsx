"use client";

// Etapas del proyecto en "Actividades proyecto" (alumno y profesor). Las actividades de cada etapa
// van en secciones plegables que funcionan como acordeón: al dar clic en una etapa de la línea de
// tiempo (o en su encabezado) se abre solo esa y las demás quedan plegadas. Un basculante, igual que
// el de las unidades del curso, cambia entre "Todas las etapas" y "Etapa activa" (la de hoy).
import { createContext, useContext, useEffect, useRef, useState } from "react";
import { Basculante } from "./basculante";
import { formato } from "@/lib/i18n/idiomas";
import { useTextos } from "./proveedor-textos";

const PREFIJO = "etapa-curso-";
const MARCA = ["outline-3", "outline-offset-2", "outline-tinta-500"];

type Vista = "todas" | "activa";

interface Estado {
  vista: Vista;
  /** Etapa abierta (su id), o null con todas plegadas. */
  abierta: string | null;
  /** Etapa que se desarrolla hoy, si hay. */
  activa?: string;
  abrir: (id: string | null, llevar?: boolean) => void;
  cambiarVista: (v: Vista) => void;
}

const Contexto = createContext<Estado | null>(null);

function useEtapas(): Estado {
  return (
    useContext(Contexto) ?? {
      vista: "todas",
      abierta: null,
      abrir: () => {},
      cambiarVista: () => {},
    }
  );
}

/** Envuelve el proyecto (línea de tiempo y secciones). Empieza en la etapa activa, si la hay. */
export function SeleccionEtapas({ activa, children }: { activa?: string; children: React.ReactNode }) {
  const [vista, setVista] = useState<Vista>(activa ? "activa" : "todas");
  const [abierta, setAbierta] = useState<string | null>(activa ?? null);
  const caja = useRef<HTMLDivElement>(null);
  const llevarA = useRef<string | null>(null);

  function abrir(id: string | null, llevar = false) {
    setAbierta(id);
    // Otra etapa que no es la de hoy: se ven todas para que no se esconda la elegida.
    if (id && id !== activa) setVista("todas");
    if (id && llevar) llevarA.current = id;
  }

  function cambiarVista(v: Vista) {
    setVista(v);
    setAbierta(v === "activa" ? (activa ?? null) : abierta);
  }

  // Los cuadros de la línea de tiempo son vínculos #etapa-curso-<id>: abren su etapa (y cierran las demás).
  useEffect(() => {
    const el = caja.current;
    if (!el) return;
    const clic = (e: MouseEvent) => {
      const a = (e.target as Element | null)?.closest?.(`a[href^="#${PREFIJO}"]`);
      if (!a || !el.contains(a)) return;
      e.preventDefault();
      abrir(decodeURIComponent(a.getAttribute("href")!.slice(1 + PREFIJO.length)), true);
    };
    el.addEventListener("click", clic);
    // Al llegar con el ancla en la dirección, se abre esa etapa.
    const id = decodeURIComponent(location.hash.slice(1));
    if (id.startsWith(PREFIJO) && el.querySelector(`#${CSS.escape(id)}`)) abrir(id.slice(PREFIJO.length), true);
    return () => el.removeEventListener("click", clic);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Marca el cuadro de la etapa abierta y lleva la vista a su sección.
  useEffect(() => {
    const el = caja.current;
    if (!el) return;
    el.querySelectorAll<HTMLAnchorElement>(`a[href^="#${PREFIJO}"]`).forEach((a) => {
      const suya = a.getAttribute("href") === `#${PREFIJO}${abierta}`;
      MARCA.forEach((c) => a.classList.toggle(c, suya));
      if (suya) a.setAttribute("aria-current", "true");
      else a.removeAttribute("aria-current");
    });
    if (llevarA.current) {
      const destino = document.getElementById(`${PREFIJO}${llevarA.current}`);
      llevarA.current = null;
      requestAnimationFrame(() => destino?.scrollIntoView({ behavior: "smooth", block: "start" }));
    }
  }, [abierta, vista]);

  return (
    <Contexto.Provider value={{ vista, abierta, activa, abrir, cambiarVista }}>
      <div ref={caja}>{children}</div>
    </Contexto.Provider>
  );
}

/** Encabezado de las actividades por entrega: qué etapa se ve y el basculante Todas / Etapa activa. */
export function BarraEtapas({ titulo, etapas }: { titulo: string; etapas: { id: string; nombre: string }[] }) {
  const { vista, abierta, activa, cambiarVista } = useEtapas();
  const tp = useTextos().t.marco.proyectoCurso;
  const i = etapas.findIndex((e) => e.id === abierta);
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
      <h3 className="text-base font-semibold text-slate-800">{titulo}</h3>
      {i >= 0 ? (
        <span className="rounded-full bg-tinta-50 px-3 py-1 text-sm font-medium text-tinta-800">{formato(tp.mostrandoEtapa, { n: i + 1, nombre: etapas[i].nombre })}</span>
      ) : (
        <span className="text-sm text-slate-500">{tp.pistaEtapa}</span>
      )}
      {activa && (
        <Basculante
          etiqueta={tp.vistaEtapas}
          className="ml-auto [&>p]:sr-only"
          valor={vista}
          onCambio={(v) => cambiarVista(v === "activa" ? "activa" : "todas")}
          opciones={[
            { valor: "todas", texto: tp.todasEtapas },
            { valor: "activa", texto: tp.etapaActiva },
          ]}
        />
      )}
    </div>
  );
}

/**
 * Sección plegable de una etapa. Abierta solo si es la elegida; al abrir una con su encabezado se
 * cierran las demás. Con "Etapa activa" solo se ve la etapa de hoy.
 */
export function DetallesEtapa({ id, className, children }: { id: string; className?: string; children: React.ReactNode }) {
  const { vista, abierta, activa, abrir } = useEtapas();
  if (vista === "activa" && activa && id !== activa) return null;
  return (
    <details
      id={`${PREFIJO}${id}`}
      open={abierta === id}
      onToggle={(e) => {
        const abiertaAhora = e.currentTarget.open;
        if (abiertaAhora && abierta !== id) abrir(id);
        else if (!abiertaAhora && abierta === id) abrir(null);
      }}
      className={className}
    >
      {children}
    </details>
  );
}
