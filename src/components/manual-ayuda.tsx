// Manual de usuario: índice a la izquierda (fijo en la computadora) y secciones con pasos,
// consejos e imágenes de casos típicos. Lo usan /profesor/ayuda y /alumno/ayuda.
import { Fragment } from "react";
import { tramosNegritas, type ParteAyuda, type SeccionAyuda } from "@/lib/ayuda";

function ConNegritas({ texto }: { texto: string }) {
  return (
    <>
      {tramosNegritas(texto).map((t, i) =>
        t.negrita ? (
          <strong key={i} className="font-semibold text-slate-900">
            {t.texto}
          </strong>
        ) : (
          <Fragment key={i}>{t.texto}</Fragment>
        ),
      )}
    </>
  );
}

function Seccion({ s, numero }: { s: SeccionAyuda; numero: string }) {
  return (
    <section id={s.id} className="scroll-mt-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <p className="text-xs font-semibold tracking-wide text-tinta-700 uppercase">{numero}</p>
      <h3 className="mt-1 text-lg font-semibold text-slate-900">
        <span aria-hidden className="mr-2">
          {s.icono}
        </span>
        {s.titulo}
      </h3>
      <p className="mt-2 text-sm leading-relaxed text-slate-700">{s.resumen}</p>
      {s.donde && (
        <p className="mt-3 rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-600">
          <span className="font-semibold text-slate-800">Dónde está: </span>
          {s.donde}
        </p>
      )}
      <h4 className="mt-4 text-sm font-semibold text-slate-900">Paso a paso</h4>
      <ol className="mt-2 space-y-2">
        {s.pasos.map((p, i) => (
          <li key={i} className="flex gap-3 text-sm leading-relaxed text-slate-700">
            <span className="mt-0.5 flex h-5 w-5 flex-none items-center justify-center rounded-full bg-tinta-600 text-[11px] font-semibold text-white">{i + 1}</span>
            <span>
              <ConNegritas texto={p} />
            </span>
          </li>
        ))}
      </ol>
      {!!s.consejos?.length && (
        <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3">
          <p className="text-sm font-semibold text-amber-900">💡 Consejos</p>
          <ul className="mt-1 list-disc space-y-1 pl-5 text-sm leading-relaxed text-amber-900">
            {s.consejos.map((c, i) => (
              <li key={i}>
                <ConNegritas texto={c} />
              </li>
            ))}
          </ul>
        </div>
      )}
      {s.imagenes?.map((im) => (
        <figure key={im.archivo} className="mt-5">
          <a href={`/ayuda/${im.archivo}`} target="_blank" rel="noreferrer" title="Ver la imagen completa">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={`/ayuda/${im.archivo}`}
              alt={im.pie}
              loading="lazy"
              className="w-full rounded-xl border border-slate-200 shadow-sm transition hover:shadow-md"
            />
          </a>
          <figcaption className="mt-2 text-center text-xs text-slate-500">Caso típico: {im.pie}</figcaption>
        </figure>
      ))}
      <p className="mt-4 text-right">
        <a href="#indice" className="text-xs text-tinta-700 hover:underline">
          ↑ Volver al índice
        </a>
      </p>
    </section>
  );
}

export function ManualAyuda({ partes, titulo, subtitulo }: { partes: ParteAyuda[]; titulo: string; subtitulo: string }) {
  return (
    <div className="mx-auto max-w-6xl">
      <header className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">❓ {titulo}</h1>
        <p className="mt-1 text-sm text-slate-600">{subtitulo}</p>
      </header>
      <div className="lg:grid lg:grid-cols-[16rem_minmax(0,1fr)] lg:gap-8">
        <nav id="indice" aria-label="Índice" className="mb-6 scroll-mt-4 lg:sticky lg:top-0 lg:mb-0 lg:max-h-[calc(100dvh-8rem)] lg:self-start lg:overflow-y-auto">
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <p className="text-sm font-semibold text-slate-900">Índice</p>
            <ol className="mt-2 space-y-3">
              {partes.map((p, i) => (
                <li key={p.id}>
                  <a href={`#${p.id}`} className="text-sm font-medium text-slate-800 hover:text-tinta-700">
                    {i + 1}. {p.titulo}
                  </a>
                  <ol className="mt-1 space-y-0.5 border-l border-slate-200 pl-3">
                    {p.secciones.map((s) => (
                      <li key={s.id}>
                        <a href={`#${s.id}`} className="block py-0.5 text-[13px] text-slate-600 hover:text-tinta-700">
                          <span aria-hidden className="mr-1">
                            {s.icono}
                          </span>
                          {s.titulo}
                        </a>
                      </li>
                    ))}
                  </ol>
                </li>
              ))}
            </ol>
          </div>
        </nav>
        <div className="space-y-10">
          {partes.map((p, i) => (
            <div key={p.id} id={p.id} className="scroll-mt-4 space-y-5">
              <div>
                <h2 className="text-xl font-bold text-slate-900">
                  {i + 1}. {p.titulo}
                </h2>
                <p className="mt-1 text-sm leading-relaxed text-slate-600">{p.intro}</p>
              </div>
              {p.secciones.map((s, j) => (
                <Seccion key={s.id} s={s} numero={`${i + 1}.${j + 1}`} />
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
