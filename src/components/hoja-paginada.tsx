"use client";

// Vista por páginas de la hoja imprimible: cada página es una hoja carta (8.5 × 11 in) con el
// margen de impresión (12 mm), separada de la siguiente y con su número arriba a la derecha. Los
// bloques (encabezado, cada problema, pie) que no caben en lo que queda de una página pasan a la
// siguiente, igual que al imprimir; al imprimir, esos saltos se fuerzan con break-before.
import { useCallback, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { formato } from "@/lib/i18n/idiomas";

/** Medidas en px CSS (96 por pulgada): hoja carta y margen de 12 mm de @page. */
const ANCHO = 816;
const ALTO = 1056;
const MARGEN = 45;
const SEPARACION = 28;

export function HojaPaginada({ children, etiqueta }: { children: ReactNode; /** "Página {i} de {n}". */ etiqueta: string }) {
  const contenido = useRef<HTMLDivElement>(null);
  const [paginas, setPaginas] = useState(1);

  const medir = useCallback(() => {
    const c = contenido.current;
    if (!c) return;
    const bloques = [...c.querySelectorAll<HTMLElement>("[data-bloque]")];
    // Se quitan los saltos anteriores para medir el alto natural.
    bloques.forEach((b) => {
      b.style.marginTop = "";
      b.removeAttribute("data-salto");
    });
    // Zona de escritura de la página k (desde el borde superior de la primera hoja).
    const inicio = (k: number) => k * (ALTO + SEPARACION) + MARGEN;
    const limite = (k: number) => k * (ALTO + SEPARACION) + ALTO - MARGEN;
    let pagina = 0;
    for (const b of bloques) {
      const base = c.getBoundingClientRect().top;
      const r = b.getBoundingClientRect();
      const arriba = r.top - base;
      const abajo = r.bottom - base;
      // data-pagina-nueva: el bloque siempre empieza hoja (páginas extra de la solución).
      const forzado = b.hasAttribute("data-pagina-nueva");
      if ((forzado || abajo > limite(pagina) + 0.5) && arriba > inicio(pagina) + 0.5) {
        // No cabe en lo que queda: se recorre al inicio de la página siguiente.
        const destino = inicio(pagina + 1);
        const margen = parseFloat(getComputedStyle(b).marginTop) || 0;
        b.style.marginTop = `${destino - arriba + margen}px`;
        // El margen puede colapsar con el del bloque anterior: se corrige con lo medido.
        const desfase = destino - (b.getBoundingClientRect().top - base);
        if (Math.abs(desfase) > 0.5) b.style.marginTop = `${destino - arriba + margen + desfase}px`;
        b.setAttribute("data-salto", "");
        pagina += 1;
      }
      // Un bloque más alto que una página se desborda a las siguientes.
      const fin = b.getBoundingClientRect().bottom - base;
      while (fin > limite(pagina) + 0.5) pagina += 1;
    }
    setPaginas(pagina + 1);
  }, []);

  useLayoutEffect(() => {
    medir();
    const c = contenido.current;
    if (!c) return;
    // Se vuelve a medir siempre que cambie el alto de un bloque o el contenido: al cargar las
    // imágenes, la letra o las fórmulas, y cuando la hoja se actualiza sin recargar la página
    // (por ejemplo tras "Mejorar o reeditar la hoja con IA"), que reusa los mismos elementos.
    let cuadro = 0;
    const pedir = () => {
      cancelAnimationFrame(cuadro);
      cuadro = requestAnimationFrame(medir);
    };
    // El alto de un bloque no incluye su margen, así que los saltos que pone medir() no lo disparan.
    const tamanos = new ResizeObserver(pedir);
    const observarBloques = () => {
      tamanos.disconnect();
      c.querySelectorAll<HTMLElement>("[data-bloque]").forEach((b) => tamanos.observe(b));
    };
    observarBloques();
    // Solo cambios de contenido (no de atributos ni estilos, que son los que escribe medir()).
    const cambios = new MutationObserver(() => {
      observarBloques();
      pedir();
    });
    cambios.observe(c, { childList: true, subtree: true, characterData: true });
    // "load" no burbujea: se escucha en captura para las imágenes que lleguen después.
    c.addEventListener("load", pedir, true);
    document.fonts?.ready.then(pedir).catch(() => {});
    window.addEventListener("resize", pedir);
    return () => {
      cancelAnimationFrame(cuadro);
      tamanos.disconnect();
      cambios.disconnect();
      c.removeEventListener("load", pedir, true);
      window.removeEventListener("resize", pedir);
    };
  }, [medir]);

  return (
    <div className="hoja-paginada overflow-x-auto pb-2">
      <div className="relative mx-auto" style={{ width: ANCHO, minHeight: paginas * (ALTO + SEPARACION) - SEPARACION }}>
        {/* Hojas de fondo (solo en pantalla), con el número de página arriba a la derecha. */}
        <div aria-hidden className="no-imprimir pointer-events-none absolute inset-0">
          {Array.from({ length: paginas }, (_, i) => (
            <div
              key={i}
              className="absolute inset-x-0 rounded-sm bg-white shadow-md ring-1 ring-slate-200"
              style={{ top: i * (ALTO + SEPARACION), height: ALTO }}
            >
              <span className="absolute top-3 right-5 rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-500">
                {formato(etiqueta, { i: i + 1, n: paginas })}
              </span>
            </div>
          ))}
        </div>
        <div ref={contenido} className="relative" style={{ padding: MARGEN }}>
          {children}
        </div>
      </div>
    </div>
  );
}
