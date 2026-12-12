"use client";

// Arrastre de actividades en la vista del curso con la actividad flotando (pedido de Omar, 2026-12-12):
// al tomarla (clic sostenido o mover el puntero) se despega una copia que sigue al cursor con sombra;
// al soltarla en un subtema, tema o unidad, la copia viaja hasta el lugar nuevo del renglón y ahí se
// asienta. Funciona con ratón y con el dedo (pulsación larga). Solo maneja lo visual: el cambio de
// temario lo hace la zona con su acción.

/** Zona para soltar registrada (un subtema, el título de un tema o el encabezado de una unidad). */
export interface ZonaRegistrada {
  el: HTMLElement;
  /** Mueve la actividad aquí; rechaza si no se pudo. */
  soltar: (id: string) => Promise<void>;
  marcar: (encima: boolean) => void;
}

const zonas = new Set<ZonaRegistrada>();

export function registrarZona(zona: ZonaRegistrada): () => void {
  zonas.add(zona);
  return () => {
    zonas.delete(zona);
  };
}

/** La zona más interna bajo el punto (las de subtema están dentro de la de su unidad, por ejemplo). */
function zonaEn(x: number, y: number): ZonaRegistrada | null {
  const bajo = document.elementFromPoint(x, y);
  if (!bajo) return null;
  let mejor: ZonaRegistrada | null = null;
  for (const z of zonas) {
    if (z.el.contains(bajo) && (!mejor || mejor.el.contains(z.el))) mejor = z;
  }
  return mejor;
}

const UMBRAL_PX = 6;
const ESPERA_RATON_MS = 300;
const ESPERA_DEDO_MS = 380;
const ABRIR_SUBTEMA_MS = 500;

function movimientoReducido(): boolean {
  return typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
}

function duracion(ms: number): number {
  return movimientoReducido() ? 1 : ms;
}

/** Lleva la copia flotante a un rectángulo con animación y resuelve al terminar. */
function volar(copia: HTMLElement, destino: DOMRect, opciones: { desvanecer?: boolean; ms?: number } = {}): Promise<void> {
  // La copia está fija en su lugar de origen (left/top) y se desplaza con transform: el destino se
  // calcula respecto a ese origen, no a donde se ve ahora.
  const dx = destino.left - parseFloat(copia.style.left);
  const dy = destino.top - parseFloat(copia.style.top);
  const escala = 0.6;
  const base = copia.style.transform;
  const animacion = copia.animate(
    [
      { transform: base, opacity: 1 },
      { transform: `translate(${dx}px, ${dy}px) scale(${opciones.desvanecer ? escala : 1}) rotate(0deg)`, opacity: opciones.desvanecer ? 0 : 1, boxShadow: "0 1px 2px rgb(15 23 42 / 0.08)" },
    ],
    { duration: duracion(opciones.ms ?? 380), easing: "cubic-bezier(0.22, 1, 0.36, 1)", fill: "forwards" },
  );
  return animacion.finished.then(() => undefined, () => undefined);
}

/** Destello suave sobre el renglón que acaba de llegar. */
function asentar(el: HTMLElement) {
  el.animate([{ backgroundColor: "rgb(219 234 254)" }, { backgroundColor: "transparent" }], { duration: duracion(1100), easing: "ease-out" });
}

/** Espera a que el renglón aparezca en su lugar nuevo (otro nodo, tras refrescar la página). */
function esperarRenglon(id: string, original: HTMLElement, limiteMs = 4000): Promise<HTMLElement | null> {
  const inicio = performance.now();
  return new Promise((resolver) => {
    const buscar = () => {
      const nuevos = Array.from(document.querySelectorAll<HTMLElement>(`[data-actividad="${CSS.escape(id)}"]`)).filter((el) => el !== original && el.isConnected);
      const visible = nuevos.find((el) => el.getClientRects().length > 0);
      if (visible) return resolver(visible);
      if (performance.now() - inicio > limiteMs) return resolver(null);
      requestAnimationFrame(buscar);
    };
    buscar();
  });
}

/**
 * Empieza a vigilar un posible arrastre desde un renglón. Se llama en su `pointerdown`.
 * Con ratón arranca al mover unos píxeles o al sostener el clic; con el dedo, tras una pulsación larga
 * (moverse antes cuenta como desplazar la página).
 */
export function vigilarArrastre(e: PointerEvent, renglon: HTMLElement, id: string) {
  if (e.button !== 0) return;
  const objetivo = e.target as HTMLElement | null;
  if (objetivo?.closest("button, input, select, textarea, label, [data-sin-arrastre]")) return;
  const esDedo = e.pointerType === "touch" || e.pointerType === "pen";
  const x0 = e.clientX;
  const y0 = e.clientY;
  let x = x0;
  let y = y0;
  let activo = false;
  let copia: HTMLElement | null = null;
  let zona: ZonaRegistrada | null = null;
  let rect0: DOMRect | null = null;
  let temporizadorSubtema: ReturnType<typeof setTimeout> | undefined;
  let desplazo: number | undefined;
  const temporizador = setTimeout(() => activar(), esDedo ? ESPERA_DEDO_MS : ESPERA_RATON_MS);

  function activar() {
    if (activo) return;
    activo = true;
    rect0 = renglon.getBoundingClientRect();
    const c = renglon.cloneNode(true) as HTMLElement;
    c.removeAttribute("data-actividad");
    c.setAttribute("aria-hidden", "true");
    Object.assign(c.style, {
      position: "fixed",
      left: `${rect0.left}px`,
      top: `${rect0.top}px`,
      width: `${rect0.width}px`,
      height: `${rect0.height}px`,
      margin: "0",
      zIndex: "70",
      pointerEvents: "none",
      listStyle: "none",
      background: "white",
      borderRadius: "12px",
      boxShadow: "0 18px 40px -12px rgb(15 23 42 / 0.35), 0 0 0 1px rgb(148 163 184 / 0.35)",
      cursor: "grabbing",
      willChange: "transform",
    } satisfies Partial<CSSStyleDeclaration>);
    document.body.appendChild(c);
    copia = c;
    colocar();
    // Se despega con un pequeño salto.
    c.animate([{ transform: "translate(0px, 0px) scale(1) rotate(0deg)" }, { transform: c.style.transform }], { duration: duracion(160), easing: "ease-out" });
    renglon.style.opacity = "0.35";
    renglon.style.outline = "2px dashed rgb(148 163 184)";
    renglon.style.outlineOffset = "-4px";
    document.documentElement.style.userSelect = "none";
    document.documentElement.style.cursor = "grabbing";
    navigator.vibrate?.(15);
    elegirZona();
  }

  function colocar() {
    if (!copia || !rect0) return;
    copia.style.transform = `translate(${x - x0}px, ${y - y0}px) scale(1.03) rotate(-1.2deg)`;
  }

  function elegirZona() {
    const nueva = zonaEn(x, y);
    if (nueva === zona) return;
    zona?.marcar(false);
    clearTimeout(temporizadorSubtema);
    zona = nueva;
    zona?.marcar(true);
    // Un subtema cerrado se abre si la actividad se queda encima un momento.
    const cerrado = zona?.el.querySelector("details:not([open])") as HTMLDetailsElement | null;
    if (cerrado) temporizadorSubtema = setTimeout(() => (cerrado.open = true), ABRIR_SUBTEMA_MS);
  }

  // Desplaza la página si la actividad llega al borde de la ventana.
  function autodesplazar() {
    const margen = 70;
    const paso = y < margen ? -Math.ceil((margen - y) / 4) : y > window.innerHeight - margen ? Math.ceil((y - (window.innerHeight - margen)) / 4) : 0;
    if (paso) {
      window.scrollBy(0, paso);
      elegirZona();
    }
    desplazo = activo ? requestAnimationFrame(autodesplazar) : undefined;
  }

  function mover(ev: PointerEvent) {
    if (ev.pointerId !== e.pointerId) return;
    x = ev.clientX;
    y = ev.clientY;
    if (!activo) {
      const lejos = Math.hypot(x - x0, y - y0) > UMBRAL_PX;
      if (!lejos) return;
      if (esDedo) return terminar(); // el dedo se movió antes de tiempo: es desplazar la página
      clearTimeout(temporizador);
      activar();
    }
    colocar();
    elegirZona();
    if (desplazo === undefined) desplazo = requestAnimationFrame(autodesplazar);
  }

  function bloquearToque(ev: TouchEvent) {
    if (activo) ev.preventDefault();
  }

  function bloquearMenu(ev: Event) {
    if (activo) ev.preventDefault();
  }

  function quitarEscuchas() {
    clearTimeout(temporizador);
    clearTimeout(temporizadorSubtema);
    if (desplazo !== undefined) cancelAnimationFrame(desplazo);
    desplazo = undefined;
    window.removeEventListener("pointermove", mover);
    window.removeEventListener("pointerup", soltarAqui);
    window.removeEventListener("pointercancel", cancelar);
    window.removeEventListener("touchmove", bloquearToque);
    window.removeEventListener("contextmenu", bloquearMenu);
    window.removeEventListener("keydown", tecla);
  }

  function restaurar() {
    renglon.style.opacity = "";
    renglon.style.outline = "";
    renglon.style.outlineOffset = "";
    document.documentElement.style.userSelect = "";
    document.documentElement.style.cursor = "";
  }

  function terminar() {
    quitarEscuchas();
    restaurar();
    copia?.remove();
  }

  // Tras arrastrar, el clic que sigue no debe abrir la actividad.
  function evitarClic() {
    const bloquear = (ev: MouseEvent) => {
      ev.preventDefault();
      ev.stopPropagation();
    };
    window.addEventListener("click", bloquear, { capture: true, once: true });
    setTimeout(() => window.removeEventListener("click", bloquear, { capture: true }), 400);
  }

  async function regresar() {
    if (copia && rect0) await volar(copia, rect0, { ms: 300 });
    terminar();
  }

  async function soltarAqui(ev: PointerEvent) {
    if (ev.pointerId !== e.pointerId) return;
    if (!activo) return terminar();
    quitarEscuchas();
    evitarClic();
    const destino = zona;
    destino?.marcar(false);
    if (!destino || destino.el.contains(renglon)) return regresar();
    // Abre el subtema de destino para que se vea llegar la actividad.
    const cerrado = destino.el.querySelector("details:not([open])") as HTMLDetailsElement | null;
    if (cerrado) cerrado.open = true;
    // Si se soltó en el encabezado de una unidad plegada, se despliega la unidad.
    const unidad = destino.el.closest("details");
    if (unidad && !unidad.open) unidad.open = true;
    const c = copia!;
    c.animate([{ opacity: 1 }, { opacity: 0.85 }, { opacity: 1 }], { duration: 900, iterations: Infinity });
    try {
      await destino.soltar(id);
    } catch {
      return regresar();
    }
    const nuevo = await esperarRenglon(id, renglon);
    c.getAnimations().forEach((a) => a.cancel());
    if (nuevo) {
      nuevo.style.opacity = "0";
      await volar(c, nuevo.getBoundingClientRect());
      nuevo.style.opacity = "";
      asentar(nuevo);
    } else {
      // El lugar nuevo no está a la vista (otra unidad, por ejemplo): se va hacia la zona y se desvanece.
      await volar(c, destino.el.getBoundingClientRect(), { desvanecer: true });
    }
    restaurar();
    c.remove();
  }

  function cancelar(ev: PointerEvent) {
    if (ev.pointerId !== e.pointerId) return;
    zona?.marcar(false);
    if (activo) void regresar();
    else terminar();
  }

  function tecla(ev: KeyboardEvent) {
    if (ev.key !== "Escape" || !activo) return;
    zona?.marcar(false);
    zona = null;
    quitarEscuchas();
    evitarClic();
    void regresar();
  }

  window.addEventListener("pointermove", mover);
  window.addEventListener("pointerup", soltarAqui);
  window.addEventListener("pointercancel", cancelar);
  window.addEventListener("touchmove", bloquearToque, { passive: false });
  window.addEventListener("contextmenu", bloquearMenu);
  window.addEventListener("keydown", tecla);
}
