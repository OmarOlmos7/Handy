"use client";

// Lista de asistencia de una sesión: a mano (punto verde, amarillo o rojo por alumno, o a todos a
// la vez) o con el QR en pantalla que escanean los alumnos.
import { useRouter } from "next/navigation";
import { useEffect, useOptimistic, useRef, useState, useTransition, type FormEvent, type ReactNode } from "react";
import { asistenciaATodosEnTabla, borrarAsistencia, guardarAsistencia, marcarEnTabla } from "@/app/acciones-asistencia";
import type { AlumnoQr } from "@/app/acciones-asistencia";
import { ESTADOS_ASISTENCIA, horaCampo, idSesion, marcarTodos, siguienteMarca } from "@/lib/asistencia";
import { formato } from "@/lib/i18n/idiomas";
import type { EstadoAsistencia, MetodoAsistencia } from "@/lib/tipos";
import { QrAsistencia } from "./asistencia-qr";
import { useTextos } from "./proveedor-textos";
import { Boton, campo } from "./ui";

const COLOR: Record<EstadoAsistencia, { lleno: string; suave: string }> = {
  asistencia: { lleno: "bg-emerald-500 ring-emerald-600", suave: "bg-emerald-100 ring-emerald-200 hover:bg-emerald-200" },
  retardo: { lleno: "bg-amber-400 ring-amber-500", suave: "bg-amber-100 ring-amber-200 hover:bg-amber-200" },
  falta: { lleno: "bg-red-500 ring-red-600", suave: "bg-red-100 ring-red-200 hover:bg-red-200" },
};

/** Punto de color de un estado (verde, amarillo o rojo). */
export function PuntoEstado({ estado, grande = false }: { estado: EstadoAsistencia; grande?: boolean }) {
  return <span aria-hidden className={`inline-block shrink-0 rounded-full ring-1 ${COLOR[estado].lleno} ${grande ? "h-4 w-4" : "h-2.5 w-2.5"}`} />;
}

/** Punto de color con su nombre (Asistencia, Retardo, Falta) y, si se da, el número de alumnos. */
export function ConteoEstado({ estado, n, nombre }: { estado: EstadoAsistencia; n?: number; nombre: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
      <PuntoEstado estado={estado} />
      <span className="text-slate-600">{nombre}</span>
      {n !== undefined && <span className="font-semibold tabular-nums text-slate-900">{n}</span>}
    </span>
  );
}

/** Nomenclatura de los colores de la lista: verde Asistencia, amarillo Retardo y rojo Falta. */
export function LeyendaAsistencia({ estados, titulo, className = "" }: { estados: Record<EstadoAsistencia, string>; titulo?: string; className?: string }) {
  return (
    <p className={`flex flex-wrap items-center gap-x-4 gap-y-1 text-xs ${className}`}>
      {titulo && <span className="font-medium text-slate-500">{titulo}</span>}
      {ESTADOS_ASISTENCIA.map((e) => (
        <ConteoEstado key={e} estado={e} nombre={estados[e]} />
      ))}
    </p>
  );
}

/** Tomar lista en una fecha u hora que no está en el horario (sesión extra o de reposición). */
export function ListaFueraHorario({ base, hoy }: { base: string; hoy: string }) {
  const router = useRouter();
  const ts = useTextos().t.asistencia;
  const [abierto, setAbierto] = useState(false);

  function abrir(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const d = new FormData(e.currentTarget);
    const fecha = String(d.get("fecha") ?? "");
    const [hi, mi] = String(d.get("inicio") ?? "").split(":").map(Number);
    const [hf, mf] = String(d.get("fin") ?? "").split(":").map(Number);
    if (!fecha || [hi, mi, hf, mf].some((x) => !Number.isFinite(x))) return;
    router.push(`${base}/${idSesion(fecha, hi * 60 + mi)}?fin=${hf * 60 + mf}`);
  }

  if (!abierto)
    return (
      <button type="button" onClick={() => setAbierto(true)} className="mt-3 text-sm font-medium text-tinta-700 hover:underline">
        + {ts.curso.tomarOtra}
      </button>
    );
  return (
    <form onSubmit={abrir} className="mt-3 flex flex-wrap items-end gap-2 rounded-xl bg-white p-3 text-sm ring-1 ring-slate-200">
      <label className="text-xs font-medium text-slate-500">
        {ts.sesion.otraFecha}
        <input type="date" name="fecha" defaultValue={hoy} required className={`${campo} !py-1.5`} />
      </label>
      <label className="text-xs font-medium text-slate-500">
        {ts.sesion.inicio}
        <input type="time" name="inicio" defaultValue="08:00" required className={`${campo} !py-1.5`} />
      </label>
      <label className="text-xs font-medium text-slate-500">
        {ts.sesion.fin}
        <input type="time" name="fin" defaultValue="09:00" required className={`${campo} !py-1.5`} />
      </label>
      <Boton type="submit" className="!py-1.5">
        {ts.sesion.irSesion}
      </Boton>
    </form>
  );
}

export interface AlumnoLista {
  matricula: string;
  nombre: string;
}

export function TomarAsistencia({
  grupoId,
  sesion,
  inicio,
  fin: finInicial,
  editarHoras,
  alumnos,
  marcas: iniciales,
  guardado,
  rutaVolver,
  qrHoy,
  titulo,
  modoInicial = "manual",
}: {
  grupoId: string;
  sesion: string;
  inicio: number;
  fin: number;
  /** Sesión fuera del horario: el profesor puede ajustar a qué hora termina. */
  editarHoras: boolean;
  alumnos: AlumnoLista[];
  marcas: Record<string, EstadoAsistencia>;
  /** Fecha ya formateada y método de la última vez que se guardó, si ya hay lista. */
  guardado?: { fecha: string; metodo: MetodoAsistencia };
  rutaVolver: string;
  /** ¿Es una sesión de hoy? Solo entonces se puede mostrar el QR. */
  qrHoy: boolean;
  /** Curso y fecha, para la pantalla completa del QR. */
  titulo: string;
  /** Pestaña con que abre (el panel del curso puede abrir directo el QR). */
  modoInicial?: "manual" | "qr";
}) {
  const router = useRouter();
  const { t } = useTextos();
  const ta = t.asistencia;
  const ts = ta.sesion;
  const [marcas, setMarcas] = useState<Record<string, EstadoAsistencia | undefined>>(iniciales);
  type Modo = "manual" | "qr";
  const [modo, setModo] = useState<Modo>(modoInicial);
  const [metodo, setMetodo] = useState<MetodoAsistencia>(guardado?.metodo ?? "manual");
  // Alumnos que ya se registraron con el QR y que esta pantalla ya conoce.
  const [conocidosQr, setConocidosQr] = useState<string[]>([]);
  const [fin, setFin] = useState(horaCampo(finInicial));
  const [sucio, setSucio] = useState(false);
  const [mensaje, setMensaje] = useState("");
  const [error, setError] = useState("");
  const [pendiente, iniciar] = useTransition();
  const matriculas = alumnos.map((a) => a.matricula);
  const finMinutos = (() => {
    const [h, m] = fin.split(":").map(Number);
    return h * 60 + m;
  })();

  useEffect(() => {
    if (!sucio) return;
    const avisar = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", avisar);
    return () => window.removeEventListener("beforeunload", avisar);
  }, [sucio]);

  function cambiar(nuevas: Record<string, EstadoAsistencia | undefined>) {
    setMarcas(nuevas);
    setSucio(true);
    setMensaje("");
  }

  function marcar(matricula: string, estado: EstadoAsistencia) {
    cambiar({ ...marcas, [matricula]: marcas[matricula] === estado ? undefined : estado });
  }

  const conteo = { asistencia: 0, retardo: 0, falta: 0, sin: 0 };
  for (const m of matriculas) {
    const e = marcas[m];
    if (e) conteo[e]++;
    else conteo.sin++;
  }

  function guardar() {
    setError("");
    const [h, m] = fin.split(":").map(Number);
    iniciar(async () => {
      const r = await guardarAsistencia(grupoId, sesion, {
        marcas: matriculas.filter((x) => marcas[x]).map((x) => ({ matricula: x, estado: marcas[x] })),
        fin: h * 60 + m,
        metodo,
        conocidosQr,
      });
      if ("error" in r) setError(r.error);
      else {
        setSucio(false);
        setMensaje(ts.guardada);
        router.refresh();
      }
    });
  }

  function borrar() {
    if (!confirm(ts.confirmarBorrar)) return;
    iniciar(async () => {
      const r = await borrarAsistencia(grupoId, sesion);
      if ("error" in r) setError(r.error);
      else {
        setSucio(false);
        router.push(rutaVolver);
        router.refresh();
      }
    });
  }

  /**
   * Alumnos que escanearon el QR: se suman a la lista los que esta pantalla aún no conocía (ya
   * están guardados en el servidor, así que no cuentan como cambio sin guardar).
   */
  function aplicarQr(registrados: AlumnoQr[]) {
    const nuevos = registrados.filter((r) => !conocidosQr.includes(r.matricula));
    if (!nuevos.length) return;
    setConocidosQr((ya) => [...ya, ...nuevos.map((r) => r.matricula)]);
    setMarcas((ya) => {
      const n = { ...ya };
      for (const r of nuevos) if (!n[r.matricula] || n[r.matricula] === "falta") n[r.matricula] = r.estado;
      return n;
    });
    setMetodo("qr");
  }

  const pestana = (m: Modo, texto: string) => (
    <button
      type="button"
      role="tab"
      aria-selected={modo === m}
      onClick={() => setModo(m)}
      className={`flex-1 rounded-lg px-3 py-2 text-sm font-medium transition sm:flex-none ${modo === m ? "bg-white text-tinta-800 shadow-sm ring-1 ring-slate-200" : "text-slate-600 hover:text-slate-900"}`}
    >
      {texto}
    </button>
  );

  return (
    <div className="space-y-4">
      {editarHoras && (
        <p className="flex flex-wrap items-center gap-2 rounded-lg bg-aviso-suave px-3 py-2 text-sm text-aviso">
          {ts.fueraHorario}
          <label className="inline-flex items-center gap-1 text-xs font-medium">
            {ts.fin}
            <input type="time" value={fin} onChange={(e) => (setFin(e.target.value), setSucio(true))} min={horaCampo(inicio + 5)} className={`${campo} !mt-0 !w-auto !py-1`} />
          </label>
        </p>
      )}
      <div role="tablist" className="flex gap-1 rounded-xl bg-slate-100 p-1 sm:inline-flex">
        {pestana("manual", `✍️ ${ts.manual}`)}
        {pestana("qr", `📱 ${ts.qr}`)}
      </div>

      {modo === "qr" ? (
        qrHoy ? (
          <QrAsistencia grupoId={grupoId} sesion={sesion} fin={finMinutos} titulo={titulo} alumnos={alumnos} onRegistrados={aplicarQr} />
        ) : (
          <p className="rounded-xl bg-tinta-50 px-4 py-4 text-sm text-tinta-800 ring-1 ring-tinta-100">{t.asistencia.qr.soloHoy}</p>
        )
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-xl bg-white p-3 text-sm ring-1 ring-slate-200">
            <span className="font-medium text-slate-700">{ts.todos}</span>
            {ESTADOS_ASISTENCIA.map((e) => (
              <button
                key={e}
                type="button"
                onClick={() => cambiar(marcarTodos(matriculas, marcas, e))}
                className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 ring-1 ring-slate-300 hover:bg-slate-50"
              >
                <PuntoEstado estado={e} grande /> {ta.estados[e]}
              </button>
            ))}
            {conteo.sin > 0 && conteo.sin < matriculas.length && (
              <span className="inline-flex flex-wrap items-center gap-2">
                <span className="text-slate-500">{ts.sinMarcaA}</span>
                {ESTADOS_ASISTENCIA.map((e) => (
                  <button
                    key={e}
                    type="button"
                    title={ta.estados[e]}
                    aria-label={`${ts.sinMarcaA} ${ta.estados[e]}`}
                    onClick={() => cambiar(marcarTodos(matriculas, marcas, e, true))}
                    className="inline-flex items-center rounded-lg p-1.5 ring-1 ring-slate-300 hover:bg-slate-50"
                  >
                    <PuntoEstado estado={e} grande />
                  </button>
                ))}
              </span>
            )}
          </div>

          <ol className="divide-y divide-slate-100 overflow-hidden rounded-xl bg-white shadow-sm ring-1 ring-slate-200">
            {alumnos.map((a, i) => {
              const actual = marcas[a.matricula];
              return (
                <li key={a.matricula} className="flex items-center gap-3 px-3 py-2 sm:px-4">
                  <span className="w-6 text-right text-xs text-slate-400">{i + 1}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium text-slate-900">{a.nombre}</span>
                    <span className={`text-xs ${actual ? "text-slate-500" : "text-slate-400"}`}>{actual ? ta.estados[actual] : ta.estados.sinMarca}</span>
                  </span>
                  <span role="radiogroup" aria-label={a.nombre} className="flex items-center gap-2">
                    {ESTADOS_ASISTENCIA.map((e) => (
                      <button
                        key={e}
                        type="button"
                        role="radio"
                        aria-checked={actual === e}
                        aria-label={ta.estados[e]}
                        title={ta.estados[e]}
                        onClick={() => marcar(a.matricula, e)}
                        className={`h-9 w-9 rounded-full ring-1 transition sm:h-8 sm:w-8 ${actual === e ? `${COLOR[e].lleno} ring-2 ring-offset-2` : COLOR[e].suave}`}
                      />
                    ))}
                  </span>
                </li>
              );
            })}
          </ol>
        </>
      )}

      <div className="sticky bottom-0 z-10 -mx-1 flex flex-wrap items-center gap-3 rounded-xl bg-white/95 px-3 py-3 shadow-[0_-4px_12px_rgba(15,23,42,0.06)] ring-1 ring-slate-200 backdrop-blur">
        <span className="flex flex-wrap items-center gap-3 text-sm text-slate-700">
          <ConteoEstado estado="asistencia" nombre={ta.estados.asistencia} n={conteo.asistencia} />
          <ConteoEstado estado="retardo" nombre={ta.estados.retardo} n={conteo.retardo} />
          <ConteoEstado estado="falta" nombre={ta.estados.falta} n={conteo.falta} />
          {conteo.sin > 0 && <span className="text-slate-400">{formato(ts.sinMarcaN, { n: conteo.sin })}</span>}
        </span>
        <span className="ml-auto flex flex-wrap items-center gap-2">
          {error && <span className="text-sm text-error">{error}</span>}
          {!error && mensaje && <span className="text-sm text-acierto">{mensaje}</span>}
          {!error && !mensaje && sucio && <span className="text-sm text-aviso">{ts.sinGuardar}</span>}
          {guardado && (
            <Boton type="button" variante="secundario" onClick={borrar} disabled={pendiente} className="!py-2">
              {ts.borrar}
            </Boton>
          )}
          <Boton type="button" onClick={guardar} disabled={pendiente || alumnos.length === 0}>
            {pendiente ? ts.guardando : ts.guardar}
          </Boton>
        </span>
      </div>
      {guardado && (
        <p className="text-xs text-slate-500">{formato(ts.tomadaCon, { fecha: guardado.fecha, metodo: guardado.metodo === "foto" ? ts.metodoFoto : guardado.metodo === "qr" ? ts.metodoQr : ts.metodoManual })}</p>
      )}
    </div>
  );
}

/**
 * Caja de la tabla de asistencia que se desplaza a lo ancho (también en el teléfono) y abre
 * mostrando la semana actual: lleva a la vista la columna marcada con data-hoy.
 */
export function TablaAsistenciaDesplazable({ children }: { children: ReactNode }) {
  const caja = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = caja.current;
    const hoy = el?.querySelector<HTMLElement>("[data-hoy]");
    const fija = el?.querySelector<HTMLElement>("[data-columna-fija]");
    if (!el || !hoy) return;
    // Deja visibles un par de sesiones anteriores a la de hoy, a la derecha de la columna de nombres.
    el.scrollLeft = Math.max(0, hoy.offsetLeft - (fija?.offsetWidth ?? 0) - hoy.offsetWidth * 2);
  }, []);
  return (
    <div ref={caja} className="overflow-x-auto overscroll-x-contain rounded-xl bg-white shadow-sm ring-1 ring-slate-200">
      {children}
    </div>
  );
}

const CELDA: Record<EstadoAsistencia, string> = {
  asistencia: "bg-emerald-500 text-white",
  retardo: "bg-amber-400 text-amber-950",
  falta: "bg-red-500 text-white",
};

/** Cuadro de color con la inicial del estado (A, R, F). */
function CuadroMarca({ estado, nombre }: { estado: EstadoAsistencia; nombre: string }) {
  return (
    <span className={`inline-flex h-6 w-6 items-center justify-center rounded-md text-[11px] font-bold ${CELDA[estado]}`}>{nombre.charAt(0).toUpperCase()}</span>
  );
}

/** Marca de un alumno en una sesión que no se puede cambiar desde la tabla (futura o asueto sin lista). */
export function MarcaCelda({ estado, nombres }: { estado: EstadoAsistencia | undefined; nombres: Record<EstadoAsistencia | "sinMarca", string> }) {
  if (!estado) {
    return (
      <span className="text-slate-300" title={nombres.sinMarca}>
        –
      </span>
    );
  }
  return (
    <span title={nombres[estado]}>
      <CuadroMarca estado={estado} nombre={nombres[estado]} />
    </span>
  );
}

/**
 * Casilla de la tabla del curso que toma o cambia la asistencia de un alumno en una sesión con un
 * toque: sin marca → asistencia → retardo → falta → sin marca. Se ve al momento y se guarda sola.
 */
export function CeldaAsistencia({
  grupoId,
  sesion,
  fin,
  matricula,
  estado,
  etiqueta,
  hoy = false,
}: {
  grupoId: string;
  sesion: string;
  fin: number;
  matricula: string;
  estado: EstadoAsistencia | undefined;
  /** "Nombre · fecha", para el aviso al pasar el puntero y los lectores de pantalla. */
  etiqueta: string;
  hoy?: boolean;
}) {
  const { t } = useTextos();
  const ta = t.asistencia;
  const router = useRouter();
  const [visible, ponerVisible] = useOptimistic(estado);
  const [, iniciar] = useTransition();
  const [error, setError] = useState("");

  function tocar() {
    const nuevo = siguienteMarca(visible);
    setError("");
    iniciar(async () => {
      ponerVisible(nuevo);
      const r = await marcarEnTabla(grupoId, sesion, { matricula, estado: nuevo ?? null, fin });
      if ("error" in r) setError(r.error);
      router.refresh();
    });
  }

  const nombre = visible ? ta.estados[visible] : ta.estados.sinMarca;
  return (
    <button
      type="button"
      onClick={tocar}
      title={error || formato(ta.curso.celda, { quien: etiqueta, estado: nombre })}
      aria-label={formato(ta.curso.celda, { quien: etiqueta, estado: nombre })}
      className={`inline-flex h-7 w-7 items-center justify-center rounded-md align-middle transition focus-visible:ring-2 focus-visible:ring-tinta-500 focus-visible:outline-none ${
        error ? "ring-2 ring-red-500" : ""
      } ${visible ? "hover:scale-110" : `border border-dashed ${hoy ? "border-emerald-400 bg-white" : "border-slate-300"} text-transparent hover:border-emerald-500 hover:bg-emerald-50 hover:text-emerald-600`}`}
    >
      {visible ? <CuadroMarca estado={visible} nombre={ta.estados[visible]} /> : <span className="text-xs font-bold">+</span>}
    </button>
  );
}

/** Botón de la columna de hoy: pone asistencia a los alumnos que aún no tienen marca. */
export function BotonTodosEnTabla({ grupoId, sesion, fin }: { grupoId: string; sesion: string; fin: number }) {
  const { t } = useTextos();
  const tc = t.asistencia.curso;
  const router = useRouter();
  const [ocupado, iniciar] = useTransition();
  const [error, setError] = useState("");
  return (
    <button
      type="button"
      disabled={ocupado}
      onClick={() =>
        iniciar(async () => {
          setError("");
          const r = await asistenciaATodosEnTabla(grupoId, sesion, { fin });
          if ("error" in r) setError(r.error);
          router.refresh();
        })
      }
      title={error || tc.todosAyuda}
      className={`mx-auto mb-1 block rounded-full bg-white px-1.5 py-0.5 text-[10px] font-semibold whitespace-nowrap text-emerald-700 shadow-sm ring-1 ring-emerald-300 hover:bg-emerald-50 disabled:opacity-60 ${
        error ? "ring-red-500" : ""
      }`}
    >
      ✓ {tc.todos}
    </button>
  );
}
