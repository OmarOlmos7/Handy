"use client";

// Aviso de permiso para subir fotos y archivos. Antes de que se abra por primera vez el selector
// de archivos o la cámara (en cualquier pantalla), explica qué se puede subir y que la app solo
// recibe lo que la persona elige: no puede ver su galería ni sus carpetas. Además, revisa lo
// elegido contra el atributo accept del campo y quita lo que no se permite (en computadora el
// selector deja cambiar el filtro a "Todos los archivos").
//
// Se monta una vez por idioma de interfaz (layout raíz y los de profesor y administración); el
// de nivel más alto es el que contesta, para que el aviso salga en el idioma de la persona.
import { useEffect, useRef, useState } from "react";
import { aceptaArchivo, clasesDeAccept } from "@/lib/firma-archivo";
import { formato } from "@/lib/i18n/idiomas";
import { useTextos } from "./proveedor-textos";
import { Boton } from "./ui";

/** Llave en el navegador: la persona ya leyó el aviso en este dispositivo. */
export const CLAVE_PERMISO = "ieureka-permiso-archivos-v1";

type Pedido = { tipo: "permiso"; campo: HTMLInputElement } | { tipo: "rechazo"; campo: HTMLInputElement; nombres: string[] };

interface Guardia {
  nivel: number;
  mostrar: (p: Pedido) => void;
}

const guardias: Guardia[] = [];
let instalado = false;

function yaPermitido(): boolean {
  try {
    return localStorage.getItem(CLAVE_PERMISO) === "1";
  } catch {
    return false;
  }
}

function guardarPermiso() {
  try {
    localStorage.setItem(CLAVE_PERMISO, "1");
  } catch {
    // Sin almacenamiento (ventana privada): el aviso vuelve a salir la próxima vez.
  }
}

function guardiaActiva(): Guardia | undefined {
  return guardias.reduce<Guardia | undefined>((a, g) => (!a || g.nivel >= a.nivel ? g : a), undefined);
}

function esCampoArchivo(el: EventTarget | null): el is HTMLInputElement {
  return el instanceof HTMLInputElement && el.type === "file";
}

/** Permiso que ya se dio en esta visita aunque el navegador no pueda guardarlo. */
let permitidoEnMemoria = false;

function instalar() {
  if (instalado) return;
  instalado = true;
  // Fase de captura: corre antes que React y que el propio selector del navegador.
  document.addEventListener(
    "click",
    (e) => {
      if (!esCampoArchivo(e.target) || permitidoEnMemoria || yaPermitido()) return;
      const g = guardiaActiva();
      if (!g) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      g.mostrar({ tipo: "permiso", campo: e.target });
    },
    true,
  );
  document.addEventListener(
    "change",
    (e) => {
      const campo = e.target;
      if (!esCampoArchivo(campo) || !campo.files?.length) return;
      const accept = campo.getAttribute("accept") ?? "";
      const todos = Array.from(campo.files);
      const fuera = todos.filter((f) => !aceptaArchivo(accept, f));
      if (fuera.length === 0) return;
      // Deja solo los permitidos; si no queda ninguno, el campo se vacía y la pantalla no se entera.
      const dt = new DataTransfer();
      for (const f of todos) if (!fuera.includes(f)) dt.items.add(f);
      campo.files = dt.files;
      if (dt.files.length === 0) e.stopImmediatePropagation();
      guardiaActiva()?.mostrar({ tipo: "rechazo", campo, nombres: fuera.map((f) => f.name) });
    },
    true,
  );
}

export function PermisoArchivos({ nivel = 0 }: { nivel?: number }) {
  const { t } = useTextos();
  const tp = t.permisoArchivos;
  const [pedido, setPedido] = useState<Pedido>();
  const boton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const g: Guardia = { nivel, mostrar: setPedido };
    guardias.push(g);
    instalar();
    return () => {
      guardias.splice(guardias.indexOf(g), 1);
    };
  }, [nivel]);

  useEffect(() => {
    if (!pedido) return;
    boton.current?.focus();
    const tecla = (e: KeyboardEvent) => e.key === "Escape" && setPedido(undefined);
    window.addEventListener("keydown", tecla);
    return () => window.removeEventListener("keydown", tecla);
  }, [pedido]);

  if (!pedido) return null;
  const { campo } = pedido;
  const conCamara = campo.hasAttribute("capture");
  const clases = clasesDeAccept(campo.getAttribute("accept") ?? "", conCamara);
  const listaTipos = clases.map((c) => tp.clases[c]);

  const permitir = () => {
    permitidoEnMemoria = true;
    guardarPermiso();
    setPedido(undefined);
    // Este clic de la persona abre el selector (o la cámara) que había pedido.
    campo.click();
  };

  return (
    <div
      className="fixed inset-0 z-[70] flex items-end justify-center bg-slate-900/40 p-4 sm:items-center"
      role="dialog"
      aria-modal="true"
      aria-labelledby="titulo-permiso-archivos"
      onClick={(e) => e.target === e.currentTarget && setPedido(undefined)}
    >
      <div className="w-full max-w-md rounded-2xl bg-white p-5 shadow-xl ring-1 ring-slate-200 sm:p-6">
        {pedido.tipo === "permiso" ? (
          <>
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-tinta-50 text-xl" aria-hidden>
                {conCamara ? "📷" : "🔒"}
              </span>
              <h2 id="titulo-permiso-archivos" className="text-lg font-semibold text-slate-900">
                {tp.titulo}
              </h2>
            </div>
            <ul className="mt-4 space-y-2.5 text-sm text-slate-700">
              <li className="flex gap-2">
                <span aria-hidden>✅</span>
                <span>{tp.soloElegidos}</span>
              </li>
              {conCamara && (
                <li className="flex gap-2">
                  <span aria-hidden>📷</span>
                  <span>{tp.camara}</span>
                </li>
              )}
              <li className="flex gap-2">
                <span aria-hidden>🛡️</span>
                <span>{tp.revision}</span>
              </li>
            </ul>
            {listaTipos.length > 0 && (
              <div className="mt-4 rounded-lg bg-slate-50 px-3 py-2.5 ring-1 ring-slate-200">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{tp.tipos}</p>
                <ul className="mt-1.5 flex flex-wrap gap-1.5">
                  {listaTipos.map((x) => (
                    <li key={x} className="rounded-full bg-white px-2.5 py-0.5 text-xs font-medium text-slate-700 ring-1 ring-slate-300">
                      {x}
                    </li>
                  ))}
                </ul>
              </div>
            )}
            <p className="mt-3 text-xs text-slate-500">
              {tp.sistema}{" "}
              <a href="/aviso-de-privacidad" target="_blank" rel="noopener" className="font-medium text-tinta-700 underline">
                {tp.privacidad}
              </a>
            </p>
            <div className="mt-5 flex flex-wrap justify-end gap-2">
              <Boton type="button" variante="secundario" onClick={() => setPedido(undefined)}>
                {tp.cancelar}
              </Boton>
              <Boton ref={boton} type="button" onClick={permitir}>
                {conCamara ? tp.permitirCamara : tp.permitir}
              </Boton>
            </div>
          </>
        ) : (
          <>
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-error-suave text-xl" aria-hidden>
                ⛔
              </span>
              <h2 id="titulo-permiso-archivos" className="text-lg font-semibold text-slate-900">
                {tp.rechazadoTitulo}
              </h2>
            </div>
            <p className="mt-3 text-sm text-slate-700">
              {formato(pedido.nombres.length === 1 ? tp.rechazado1 : tp.rechazadoN, {
                n: pedido.nombres.length,
                nombres: pedido.nombres.slice(0, 3).join(", ") + (pedido.nombres.length > 3 ? "…" : ""),
                tipos: listaTipos.join(", "),
              })}
            </p>
            <div className="mt-5 flex justify-end">
              <Boton ref={boton} type="button" onClick={() => setPedido(undefined)}>
                {tp.cerrar}
              </Boton>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
