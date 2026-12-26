"use client";

import Link from "next/link";
import { useState } from "react";
import { COLORES_ESCALA, ESCALA, INFO_MOTOR, degradadoEscala, MODELOS_PREDETERMINADOS, PUNTO_PREDETERMINADO, TIEMPO_HOJA_SEG, USOS_MODELO, gruposEscala, indiceEscala } from "@/lib/configuracion";
import { formato } from "@/lib/i18n/idiomas";
import type { EsfuerzoIA, MotorIA, PrecisionIA, UsoModelo } from "@/lib/tipos";
import { useTextos } from "./proveedor-textos";
import { Interruptor } from "./interruptor";

/**
 * Barra deslizable de precisión: ocho puntos de Rápido (Haiku 5.5, esfuerzo bajo) a Avanzado
 * (Opus 5.5, esfuerzo medio), con las cinco etiquetas bajo los puntos que abarca cada nivel. Debajo muestra los créditos aproximados por página y el motor
 * elegido como "Modelo - esfuerzo". Manda en el formulario el punto, el motor y el esfuerzo.
 */
function BarraPrecision({
  inicial,
  leyenda,
  onCambio,
  nombre = "",
  sinCobro = false,
  oculta = false,
}: {
  inicial: number;
  leyenda: string;
  onCambio?: (p: PrecisionIA) => void;
  /** Prefijo de los campos del formulario (para tener varias barras en uno: "diseno_punto"…). */
  nombre?: string;
  /** Diseño: no cobra por página, así que no se muestran los créditos ni el uso por página. */
  sinCobro?: boolean;
  /** Leyenda solo para lectores de pantalla (la barra va bajo su propio título). */
  oculta?: boolean;
}) {
  const { t, locale } = useTextos();
  const c = t.configuracion;
  const [indice, setIndiceInterno] = useState(ESCALA[inicial] ? inicial : PUNTO_PREDETERMINADO);
  const setIndice = (i: number) => {
    setIndiceInterno(i);
    if (ESCALA[i]) onCambio?.(ESCALA[i].precision);
  };
  const e = ESCALA[indice];
  const modelo = `${INFO_MOTOR[e.precision.motor].nombreCorto} - ${t.esfuerzos[e.precision.esfuerzo]}`;
  const segundos = TIEMPO_HOJA_SEG[e.clave];
  const creditos = e.creditos === 1 ? c.creditoPagina : formato(c.creditosPagina, { n: e.creditos.toLocaleString(locale) });
  return (
    <fieldset>
      <legend className={oculta ? "sr-only" : "text-sm font-medium text-slate-700"}>{leyenda}</legend>
      <input type="hidden" name={`${nombre}punto`} value={e.clave} />
      <input type="hidden" name={`${nombre}motor`} value={e.precision.motor} />
      <input type="hidden" name={`${nombre}esfuerzo`} value={e.precision.esfuerzo} />
      <input
        type="range"
        min={0}
        max={ESCALA.length - 1}
        step={1}
        value={indice}
        onChange={(ev) => setIndice(Number(ev.target.value))}
        aria-label={leyenda}
        aria-valuetext={`${t.escala[e.punto].nombre}. ${modelo}. ${creditos}`}
        // Línea de selección en degradado: verde (Haiku) a rojo intenso (Sonnet alto).
        style={{ background: degradadoEscala(), ["--color-punto" as string]: COLORES_ESCALA[indice] }}
        className="barra-escala mt-3 w-full"
      />
      <div className="relative mt-1 h-5 text-[11px] font-medium sm:text-xs">
        {gruposEscala().map((g, k, todos) => {
          const centro = ((g.desde + g.hasta) / 2 / (ESCALA.length - 1)) * 100;
          const lugar = k === 0 ? { left: 0 } : k === todos.length - 1 ? { right: 0 } : { left: `${centro}%`, transform: "translateX(-50%)" };
          const activo = indice >= g.desde && indice <= g.hasta;
          return (
            <button
              key={g.punto}
              type="button"
              onClick={() => setIndice(g.desde)}
              style={lugar}
              className={`absolute top-0 whitespace-nowrap ${activo ? "text-tinta-700" : "text-slate-500 hover:text-slate-700"}`}
            >
              {t.escala[g.punto].nombre}
            </button>
          );
        })}
      </div>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg bg-slate-50 px-3 py-2 text-sm ring-1 ring-slate-200">
        <span className="flex items-center gap-2 font-medium text-slate-900">
          <span aria-hidden className="inline-block h-3 w-3 rounded-full" style={{ background: COLORES_ESCALA[indice] }} />
          {modelo}
        </span>
        {sinCobro ? (
          <span className="text-xs text-slate-500">{t.modelosIA.sinCobro}</span>
        ) : (
          <span className="text-slate-700">
            {c.consumo}: <span className="font-medium">≈ {creditos}</span>
          </span>
        )}
      </div>
      {!sinCobro && <div className="mt-2 rounded-lg bg-tinta-50/60 px-3 py-2 text-sm ring-1 ring-tinta-100" aria-live="polite">
        <p>
          <span className="font-medium text-tinta-800">{t.usoEscala.titulo}:</span>{" "}
          <span className="text-slate-700">{t.usoEscala.puntos[e.clave as keyof typeof t.usoEscala.puntos]}</span>
        </p>
        <p className="mt-0.5 text-xs text-slate-500">{formato(t.usoEscala.tiempo, { s: segundos })}</p>
      </div>}
    </fieldset>
  );
}

/** Nombre corto "Modelo - esfuerzo" de una precisión. */
function nombreModelo(p: PrecisionIA, esfuerzos: Record<EsfuerzoIA, string>) {
  return `${INFO_MOTOR[p.motor].nombreCorto} - ${esfuerzos[p.esfuerzo]}`;
}

/**
 * Configuración: tres selectores de modelo y esfuerzo, uno por uso (diseño de actividades,
 * evaluación manuscrita y evaluación en plataforma). Mandan "diseno_punto", "manuscrita_punto"…
 */
export function ConfigModelos({ modelos, adaptativo: adaptativoInicial = true }: { modelos: Record<UsoModelo, PrecisionIA>; adaptativo?: boolean }) {
  const { t } = useTextos();
  const tm = t.modelosIA;
  const ta = tm.adaptativo;
  const [adaptativo, setAdaptativo] = useState(adaptativoInicial);
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      {/* Selección adaptativa del modelo de evaluación (encendida por omisión). */}
      <section className="rounded-xl bg-tinta-50/60 p-4 ring-1 ring-tinta-100 lg:col-span-2">
        <input type="hidden" name="adaptativo" value={adaptativo ? "1" : "0"} />
        <Interruptor etiqueta={ta.interruptor} activo={adaptativo} onCambio={setAdaptativo} textoSi={ta.si} textoNo={ta.no} ayuda={adaptativo ? ta.ayuda : ta.apagada} />
      </section>
      {USOS_MODELO.map((uso) => (
        <section key={uso} aria-labelledby={`modelo-${uso}`} className="rounded-xl p-4 ring-1 ring-slate-200">
          <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
            <h3 id={`modelo-${uso}`} className="font-semibold text-slate-900">
              {tm.usos[uso].titulo}
            </h3>
            <span className="text-xs text-slate-500">{formato(tm.predeterminado, { m: nombreModelo(MODELOS_PREDETERMINADOS[uso], t.esfuerzos) })}</span>
          </div>
          <p className="mt-0.5 text-sm text-slate-600">{tm.usos[uso].texto}</p>
          <div>
            <BarraPrecision inicial={indiceEscala(modelos[uso])} leyenda={tm.usos[uso].titulo} nombre={`${uso}_`} sinCobro={uso === "diseno"} oculta />
          </div>
        </section>
      ))}
      <p className="rounded-lg bg-tinta-50/60 px-3 py-2 text-sm text-slate-700 ring-1 ring-tinta-100 lg:col-span-2">{tm.respaldo}</p>
    </div>
  );
}

/** Barra de precisión de una actividad (al crearla o al re-evaluarla). */
export function DeslizadorPrecision({
  inicial,
  esfuerzos,
  esfuerzoInicial,
  onCambio,
  general,
}: {
  inicial: MotorIA;
  /** Esfuerzo con el que arranca cada motor (el de Configuración). */
  esfuerzos: Record<MotorIA, EsfuerzoIA>;
  /** Esfuerzo ya guardado para el motor inicial (por ejemplo, al re-evaluar). */
  esfuerzoInicial?: EsfuerzoIA;
  /** Avisa la precisión elegida (por ejemplo, para recalcular los créditos). */
  onCambio?: (p: PrecisionIA) => void;
  /** Nivel de Configuración para el formato de la actividad (con él, la actividad sigue a la configuración). */
  general?: PrecisionIA;
}) {
  const { t } = useTextos();
  return (
    <div>
      <BarraPrecision
        inicial={indiceEscala({ motor: inicial, esfuerzo: esfuerzoInicial ?? esfuerzos[inicial] })}
        leyenda={t.profesor.deslizador.leyenda}
        onCambio={onCambio}
      />
      <p className="mt-2 text-xs text-slate-500">
        {t.modelosIA.soloEsta}
        {general && <> {formato(t.modelosIA.sigueConfig, { m: nombreModelo(general, t.esfuerzos) })}</>}
      </p>
    </div>
  );
}

/**
 * Alta de actividad: sin selección de modelo. Con la selección adaptativa encendida dice que la IA
 * elige sola el modelo de evaluación; apagada, con qué modelos trabajará (los de Configuración).
 */
export function PrecisionConfigurada({ modelos, plataforma, adaptativo = true }: { modelos: Record<UsoModelo, PrecisionIA>; plataforma: boolean; adaptativo?: boolean }) {
  const { t, locale } = useTextos();
  const c = t.configuracion;
  const ta = t.modelosIA.adaptativo;
  const evaluacion = modelos[plataforma ? "plataforma" : "manuscrita"];
  const e = ESCALA[indiceEscala(evaluacion)];
  const creditos = e.creditos === 1 ? c.creditoPagina : formato(c.creditosPagina, { n: e.creditos.toLocaleString(locale) });
  return (
    <p className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-700 ring-1 ring-slate-200">
      <span>{adaptativo ? ta.alta : formato(ta.altaFija, { d: nombreModelo(modelos.diseno, t.esfuerzos), e: nombreModelo(evaluacion, t.esfuerzos), c: creditos })}</span>
      <Link href="/profesor/configuracion#precision" className="font-medium text-tinta-700 underline-offset-2 hover:underline">
        {ta.cambiar}
      </Link>
    </p>
  );
}
