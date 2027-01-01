// Columna con los pasos del proceso de una actividad. Solo informa el avance; no cambia el flujo.
// Pasos: 1 Alta de actividad · 2 Solución · 3 Rúbrica · 4 Entregas · 5 Evaluación. Cada paso es su propia vista.
// Círculo gris claro = pendiente; verde destellando = el paso que sigue; verde con ✓ = terminado.
import Link from "next/link";
import type { ReactNode } from "react";
import { entregasDe, estadoActividad } from "@/lib/almacen";
import type { Actividad, BaseDeDatos } from "@/lib/tipos";
import { textos } from "@/lib/i18n/servidor";
import { solucionLista } from "@/lib/modalidad";
import { esCuestionarioContenido, esSoloMaterial } from "@/lib/contenido";
import { AnimacionFlujo } from "./animacion-flujo";
import { altaLista } from "@/lib/flujo";

export type PasoFlujo = 1 | 2 | 3 | 4 | 5;

const NUMEROS: PasoFlujo[] = [1, 2, 3, 4, 5];

/**
 * Pasos que lleva la actividad. Contenido solo para consultar: solo el alta. Contenido con
 * preguntas (cuestionario que se califica al instante): alta, solución y resultados, sin rúbrica
 * ni entregas (pedido de Omar, 2026-12-12). Las demás, los cinco.
 */
export function pasosDe(actividad: Actividad | undefined): PasoFlujo[] {
  if (actividad && esSoloMaterial(actividad)) return [1];
  if (actividad && esCuestionarioContenido(actividad)) return [1, 2, 5];
  return NUMEROS;
}

/** Pasos terminados según los datos de la actividad (sin actividad, todavía nada). */
export function avanceFlujo(db: BaseDeDatos | undefined, actividad: Actividad | undefined) {
  const hechos = new Set<PasoFlujo>();
  const visibles = pasosDe(actividad);
  if (actividad && db) {
    if (altaLista(actividad)) hechos.add(1);
    if (solucionLista(actividad)) hechos.add(2);
    if (actividad.rubricaConfirmada) hechos.add(3);
    const entregas = entregasDe(db, actividad.id);
    if (entregas.length > 0 && entregas.every((e) => e.estado !== "sin_entregar")) hechos.add(4);
    if (estadoActividad(db, actividad) === "publicada") hechos.add(5);
  }
  // El cuestionario no espera entregas: los resultados se llenan conforme contestan los alumnos.
  if (actividad && db && esCuestionarioContenido(actividad) && entregasDe(db, actividad.id).some((e) => e.estado === "evaluada" || e.estado === "aprobada")) hechos.add(5);
  const enCurso = (visibles.find((n) => !hechos.has(n)) ?? visibles[visibles.length - 1]) as PasoFlujo;
  return { hechos, enCurso, visibles };
}

function enlace(id: string | undefined, paso: PasoFlujo) {
  if (!id) return undefined;
  const base = `/profesor/actividades/${id}`;
  return { 1: `${base}/hoja`, 2: `${base}/solucion`, 3: `${base}/rubrica`, 4: `${base}/entregas`, 5: base }[paso];
}

function Circulo({ numero, hecho, enCurso }: { numero: number; hecho: boolean; enCurso: boolean }) {
  return (
    <span
      data-circulo
      className={`relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-bold transition ${
        hecho ? "bg-emerald-600 text-white" : enCurso ? "paso-siguiente bg-emerald-600 text-white ring-4 ring-emerald-100" : "bg-slate-200 text-slate-500"
      }`}
    >
      {hecho ? "✓" : numero === 5 ? (
        <>
          {/* En el alta de un cuestionario de contenido, Evaluación es el 3.er paso (ver globals.css). */}
          <span className="num-paso">5</span>
          <span className="num-paso-cuestionario hidden">3</span>
        </>
      ) : (
        numero
      )}
    </span>
  );
}

/** Contenido de la página con la columna de pasos a la izquierda (arriba en el celular). */
export async function ConFlujo({
  vista,
  db,
  actividad,
  children,
  ocultar = false,
}: {
  /** Paso al que corresponde la página que se está viendo. */
  vista: PasoFlujo;
  db?: BaseDeDatos;
  actividad?: Actividad;
  children: ReactNode;
  /** Sin la columna de pasos (p. ej. en Evaluación cuando ya hay entregas evaluadas). */
  ocultar?: boolean;
}) {
  if (ocultar) return <>{children}</>;
  const { hechos, enCurso, visibles } = avanceFlujo(db, actividad);
  const { t } = await textos();
  const tf = t.profesor.flujo;
  const solo = visibles.length === 1;
  const cuestionario = visibles.length === 3;
  const textoDe = (numero: PasoFlujo): string[] =>
    solo ? tf.soloMaterial : cuestionario && numero === 2 ? tf.solucionCuestionario : cuestionario && numero === 5 ? tf.resultadosCuestionario : tf.pasos[numero - 1];
  // Se numeran en orden (1, 2, 3…) aunque la actividad se salte pasos.
  const PASOS = visibles.map((numero, i) => ({ numero, mostrado: i + 1, titulo: textoDe(numero)[0], texto: textoDe(numero)[1] }));
  const estado = (n: PasoFlujo) => ({ hecho: hechos.has(n), enCurso: !hechos.has(n) && n === enCurso });
  return (
    <div className="lg:grid lg:grid-cols-[13rem_minmax(0,1fr)] lg:gap-8 print:block">
      <nav aria-label={tf.avance} data-flujo={actividad?.id} className="no-imprimir">
        {/* Al terminar un paso: la línea crece hacia el siguiente y este destella. */}
        {actividad && <AnimacionFlujo actividadId={actividad.id} hechos={visibles.filter((n) => hechos.has(n))} enCurso={hechos.has(enCurso) ? undefined : enCurso} />}
        {/* Celular y tableta: fila compacta. */}
        <ol className="mb-5 flex items-start lg:hidden">
          {PASOS.map((p, i) => {
            const e = estado(p.numero);
            return (
              <li key={p.numero} data-paso={p.numero} className="relative flex flex-1 flex-col items-center text-center">
                {i > 0 && (
                  <span data-linea-movil={PASOS[i - 1].numero} className={`absolute right-1/2 top-4 h-0.5 w-full ${hechos.has(PASOS[i - 1].numero) ? "bg-emerald-600" : "bg-slate-200"}`} />
                )}
                {(() => {
                  const href = enlace(actividad?.id, p.numero);
                  const cuerpo = (
                    <>
                      <Circulo numero={p.mostrado} {...e} />
                      <span className={`mt-1 text-[11px] leading-tight ${e.hecho || e.enCurso ? "font-semibold text-emerald-700" : p.numero === vista ? "font-semibold text-slate-900" : "text-slate-500"}`}>
                        {p.titulo}
                      </span>
                    </>
                  );
                  return href && p.numero !== vista ? (
                    <Link href={href} className="flex flex-col items-center">
                      {cuerpo}
                    </Link>
                  ) : (
                    <span className="flex flex-col items-center">{cuerpo}</span>
                  );
                })()}
              </li>
            );
          })}
        </ol>
        {/* Escritorio: columna a la izquierda. */}
        <ol className="sticky top-6 hidden lg:block">
          {PASOS.map((p, i) => {
            const e = estado(p.numero);
            const href = enlace(actividad?.id, p.numero);
            const actual = p.numero === vista;
            const cuerpo = (
              <>
                <span
                  className={`block text-sm ${e.hecho || e.enCurso ? "font-semibold text-emerald-700" : actual ? "font-semibold text-slate-900" : "text-slate-500"}`}
                >
                  {p.titulo}
                </span>
                <span className="mt-0.5 block text-xs leading-snug text-slate-500">{p.texto}</span>
                {actual && <span className="mt-1 inline-block rounded-full bg-tinta-50 px-2 py-0.5 text-[11px] font-medium text-tinta-700">{tf.estasAqui}</span>}
              </>
            );
            return (
              <li key={p.numero} data-paso={p.numero} className="relative flex gap-3 pb-7 last:pb-0">
                {i < PASOS.length - 1 && (
                  <span data-linea-paso className={`absolute left-4 top-8 -ml-px h-[calc(100%-2rem)] w-0.5 ${e.hecho ? "bg-emerald-600" : "bg-slate-200"}`} />
                )}
                <Circulo numero={p.mostrado} {...e} />
                <div className="min-w-0 pt-1">
                  {href && !actual ? (
                    <Link href={href} className="block rounded-md hover:text-tinta-700">
                      {cuerpo}
                    </Link>
                  ) : (
                    cuerpo
                  )}
                </div>
              </li>
            );
          })}
        </ol>
      </nav>
      <div className="min-w-0">{children}</div>
    </div>
  );
}
