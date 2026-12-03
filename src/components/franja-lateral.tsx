"use client";

// Herramientas de una página en la franja izquierda del marco. Una vista (o su layout) las pone
// con <Lateral>…</Lateral> y aparecen debajo de las secciones, en la franja fija de la computadora
// o en el cajón del menú del teléfono.
// Columna derecha: una vista pone ahí un panel con <ColumnaDerecha> (por ejemplo, Pascal). Se abre
// y se oculta con su botón; abierta oculta la franja izquierda y al ocultarla la franja regresa.
import { createContext, useContext, useEffect, useRef } from "react";
import { createPortal } from "react-dom";

export const DestinoLateral = createContext<HTMLElement | null>(null);

export function Lateral({ children }: { children: React.ReactNode }) {
  const destino = useContext(DestinoLateral);
  return destino ? createPortal(children, destino) : null;
}

/** Hueco a media franja (entre secciones del menú general, p. ej. entre Herramientas y Crear). */
export const DestinoLateralMedio = createContext<HTMLElement | null>(null);

/** Como <Lateral>, pero en el hueco a media franja; si el menú no tiene hueco, va abajo. */
export function LateralMedio({ children }: { children: React.ReactNode }) {
  const medio = useContext(DestinoLateralMedio);
  const abajo = useContext(DestinoLateral);
  const destino = medio ?? abajo;
  return destino ? createPortal(children, destino) : null;
}

export interface MarcoDerecho {
  /** Donde va el panel abierto. */
  panel: HTMLElement | null;
  /** Donde va el botón para abrirlo (columna angosta o botón redondo en el teléfono). */
  riel: HTMLElement | null;
  abierta: boolean;
  abrir: () => void;
  cerrar: () => void;
  /** La vista avisa que tiene columna derecha; devuelve con qué quitarla. */
  registrar: () => () => void;
}

export const DestinoDerecho = createContext<MarcoDerecho | null>(null);

export function ColumnaDerecha({
  titulo,
  icono,
  riel,
  textos,
  abrirAlMontar = false,
  children,
}: {
  titulo: string;
  icono?: React.ReactNode;
  /** Lo que se ve en la columna angosta cuando está oculta (p. ej. la cara de Pascal). */
  riel: React.ReactNode;
  textos: { abrir: string; ocultar: string };
  /** Se abre sola al llegar (p. ej. con un tema elegido desde la ruta de aprendizaje). */
  abrirAlMontar?: boolean;
  children: React.ReactNode;
}) {
  const marco = useContext(DestinoDerecho);
  const registrar = marco?.registrar;
  const abrir = marco?.abrir;
  useEffect(() => registrar?.(), [registrar]);
  // Solo al montar: después el alumno la abre o la oculta a su gusto.
  const pedirApertura = useRef(abrirAlMontar);
  useEffect(() => {
    if (!pedirApertura.current || !abrir) return;
    pedirApertura.current = false;
    abrir();
  }, [abrir]);
  if (!marco) return null;
  return (
    <>
      {/* El panel siempre está montado (oculto si está cerrada): así no se pierde, p. ej., la conversación. */}
      {marco.panel &&
        createPortal(
          <div className="flex min-h-full flex-col">
            <div className="sticky top-0 z-10 flex items-center gap-2 bg-amber-400 px-3 py-2 text-sm font-semibold text-amber-950">
              {icono}
              <span className="min-w-0 flex-1 truncate">{titulo}</span>
              <button
                type="button"
                onClick={marco.cerrar}
                title={textos.ocultar}
                aria-label={textos.ocultar}
                aria-expanded
                className="flex h-7 w-7 items-center justify-center rounded-md text-lg leading-none hover:bg-amber-300"
              >
                »
              </button>
            </div>
            <div className="p-3">{children}</div>
          </div>,
          marco.panel,
        )}
      {marco.riel &&
        createPortal(
          <button
            type="button"
            onClick={marco.abrir}
            title={textos.abrir}
            aria-label={textos.abrir}
            aria-expanded={false}
            className="group flex flex-col items-center gap-2 rounded-2xl p-1.5 text-amber-900 hover:bg-amber-50 max-lg:bg-white max-lg:shadow-[0_8px_30px_rgba(15,23,42,0.22)] max-lg:ring-1 max-lg:ring-amber-300"
          >
            <span className="hidden text-lg leading-none text-slate-400 group-hover:text-amber-700 lg:block">«</span>
            {riel}
            <span className="hidden text-xs font-semibold [writing-mode:vertical-rl] lg:block">{titulo}</span>
          </button>,
          marco.riel,
        )}
    </>
  );
}
