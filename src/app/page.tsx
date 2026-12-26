import Link from "next/link";
import { EjemploEntregable, type TipoEntregable } from "@/components/ejemplo-entregable";
import { EjemploReactivo, type TipoEjemplo } from "@/components/ejemplo-reactivo";
import { BotonLink, Logo } from "@/components/ui";
import { SelectorIdioma } from "@/components/selector-idioma";
import type { Diccionario } from "@/lib/i18n/diccionario";
import { textos } from "@/lib/i18n/servidor";

const IMAGENES_PASOS = ["/inicio/paso-1-hoja.webp", "/inicio/paso-2-celular.webp", "/inicio/paso-3-rubrica.webp", "/inicio/paso-4-revision.webp"];

// Color, ilustración de Pascal e ícono de cada uno de los cinco atributos de la portada.
const PILARES = [
  { id: "ia", pascal: "/pascal/idea.webp", fondo: "bg-tinta-600", suave: "bg-tinta-50", texto: "text-tinta-700", anillo: "ring-tinta-200", punto: "bg-tinta-500" },
  { id: "herramientas", pascal: "/pascal/senala.webp", fondo: "bg-violet-600", suave: "bg-violet-50", texto: "text-violet-700", anillo: "ring-violet-200", punto: "bg-violet-500" },
  { id: "gamificacion", pascal: "/pascal/corre.webp", fondo: "bg-orange-500", suave: "bg-orange-50", texto: "text-orange-700", anillo: "ring-orange-200", punto: "bg-orange-500" },
  { id: "analiticas", pascal: "/pascal/ladea.webp", fondo: "bg-emerald-600", suave: "bg-emerald-50", texto: "text-emerald-700", anillo: "ring-emerald-200", punto: "bg-emerald-500" },
  { id: "estudio", pascal: "/pascal/alegre.webp", fondo: "bg-sky-600", suave: "bg-sky-50", texto: "text-sky-700", anillo: "ring-sky-200", punto: "bg-sky-500" },
] as const;

const trazo = {
  width: 26,
  height: 26,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.8,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  "aria-hidden": true,
};

/** Ícono de línea de cada atributo (mismo orden que PILARES). */
function IconoPilar({ n }: { n: number }) {
  switch (n) {
    case 0: // Chispa de IA
      return (
        <svg {...trazo}>
          <path d="M12 3l1.8 4.7L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8Z" />
          <path d="M18.5 15.5l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8Z" />
        </svg>
      );
    case 1: // Rompecabezas
      return (
        <svg {...trazo}>
          <path d="M4 8h3.5a2 2 0 1 1 4 0H15v3.5a2 2 0 1 1 0 4V19H11.5a2 2 0 1 0-4 0H4v-3.5a2 2 0 1 0 0-4Z" />
        </svg>
      );
    case 2: // Trofeo
      return (
        <svg {...trazo}>
          <path d="M8 4h8v5a4 4 0 0 1-8 0Z" />
          <path d="M8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M8.5 20h7M10 17h4" />
        </svg>
      );
    case 3: // Gráfica
      return (
        <svg {...trazo}>
          <path d="M4 20h16M7 16v-4M11 16V8M15 16v-6M19 16V5" />
        </svg>
      );
    default: // Ruta con banderín
      return (
        <svg {...trazo}>
          <circle cx="6" cy="18" r="2" />
          <path d="M8 18h5a3 3 0 0 0 0-6H9a3 3 0 0 1 0-6h7" />
          <path d="M18 3v7M18 3h3.5l-1 1.5 1 1.5H18" />
        </svg>
      );
  }
}

const ENTREGABLES: TipoEntregable[] = ["hoja", "alumno", "grupo", "excel"];

const reactivos: { ejemplo: TipoEjemplo; proximamente?: boolean }[] = [
  { ejemplo: "vf" },
  { ejemplo: "opcion" },
  { ejemplo: "alveolos" },
  { ejemplo: "columnas" },
  { ejemplo: "parentesis" },
  { ejemplo: "desarrollo" },
  { ejemplo: "algoritmo" },
  { ejemplo: "ensayo" },
  { ejemplo: "dibujo" },
  { ejemplo: "audio", proximamente: true },
];

function HojaDemo({ t }: { t: Diccionario["demo"] }) {
  return (
    <div className="relative mx-auto w-full max-w-sm rotate-1 rounded-lg bg-papel p-6 shadow-xl ring-1 ring-slate-200">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs font-semibold text-slate-500">{t.materia}</p>
          <p className="text-sm font-semibold text-slate-800">{t.titulo}</p>
        </div>
        <div className="grid h-10 w-10 grid-cols-4 gap-px bg-white p-0.5 ring-1 ring-slate-300" aria-hidden>
          {[1, 0, 1, 1, 0, 1, 0, 1, 1, 1, 0, 0, 1, 0, 1, 1].map((n, i) => (
            <span key={i} className={n ? "bg-slate-800" : "bg-white"} />
          ))}
        </div>
      </div>
      <p className="mt-3 text-sm text-slate-700">
        {t.nombre} <span className="font-mano text-xl text-slate-700">Sofía Hernández</span>
      </p>
      <div className="mt-4 space-y-3 text-sm">
        <div className="flex items-center justify-between">
          <span className="text-slate-700">
            {t.r1} <span className="font-mano text-xl text-slate-600">{t.v}</span>
          </span>
          <span className="text-xl font-bold text-acierto">✓</span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-slate-700">
            {t.r2} <span className="font-mano text-xl text-slate-600">a) m/s</span>
          </span>
          <span className="text-xl font-bold text-error">✗</span>
        </div>
        <p className="font-mano -mt-2 text-lg leading-tight text-error">{t.c2}</p>
        <div className="rounded border border-dashed border-slate-300 p-2">
          <p className="text-slate-700">{t.r5}</p>
          <p className="font-mano text-xl leading-snug text-slate-600">v = d / t = 150 / 2</p>
          <p className="font-mano text-xl leading-snug text-slate-600">
            v = 75 <span className="text-error underline decoration-error decoration-wavy">  </span>
          </p>
          <p className="font-mano text-lg leading-tight text-error">{t.c5}</p>
        </div>
      </div>
      <div className="absolute -right-4 -top-4 rounded-full bg-tinta-600 px-3 py-1.5 text-sm font-semibold text-white shadow">
        8.4 / 10
      </div>
    </div>
  );
}

export default async function Inicio() {
  const { idioma, t } = await textos();
  const i = t.inicio;
  const p = t.portada;
  return (
    <div className="flex flex-col">
      <header className="cintillo">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-4 xl:flex-nowrap">
          <Logo grande claro />
          {/* Menú, idioma, Ingresar y Probar gratis en una sola línea a la derecha del logo. */}
          <div className="flex flex-wrap items-center justify-end gap-x-3 gap-y-2 lg:flex-nowrap">
            <nav className="hidden items-center gap-3 whitespace-nowrap text-sm text-white/80 lg:flex">
              <a href="#plataforma" className="hover:text-white">{p.nav}</a>
              <a href="#como-funciona" className="hover:text-white">{i.nav.comoFunciona}</a>
              <a href="#entregables" className="hover:text-white">{i.nav.queRecibes}</a>
              <Link href="/precios" className="hover:text-white">{i.nav.precios}</Link>
              <a href="#privacidad" className="hover:text-white">{i.nav.privacidad}</a>
            </nav>
            <div className="flex items-center gap-2 whitespace-nowrap">
              <SelectorIdioma actual={idioma} etiqueta={t.comun.idioma} claro />
              <Link href="/ingresar" className="rounded-lg px-2.5 py-2 text-sm font-medium text-white transition hover:bg-white/10">
                {t.comun.ingresar}
              </Link>
              <BotonLink href="/registro" className="hidden sm:inline-flex">{t.comun.probarGratis}</BotonLink>
            </div>
          </div>
        </div>
      </header>

      <main>
        <section className="bg-gradient-to-b from-tinta-50 to-[#f6f7f9]">
          <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 py-16 md:grid-cols-2 md:py-24">
            <div>
              <p className="mb-3 inline-block rounded-full bg-white px-3 py-1 text-xs font-medium text-tinta-700 ring-1 ring-tinta-200">
                {p.etiqueta}
              </p>
              <h1 className="text-4xl font-semibold tracking-tight text-slate-900 md:text-5xl">{p.titulo}</h1>
              <p className="mt-5 text-lg text-slate-600">{p.texto}</p>
              <div className="mt-8 flex flex-wrap gap-3">
                <BotonLink href="/registro">{i.crearCuenta}</BotonLink>
                <BotonLink href="#plataforma" variante="secundario">
                  {p.conocer}
                </BotonLink>
              </div>
              <p className="mt-4 text-sm text-slate-500">
                {i.gratis}{" "}
                <Link href="/alumno" className="font-medium text-tinta-700 hover:underline">
                  {i.soyAlumno} →
                </Link>
              </p>
            </div>
            <div className="relative">
              <HojaDemo t={t.demo} />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/pascal/saluda.webp"
                alt={p.pascalAlt}
                width={160}
                height={160}
                className="absolute -bottom-14 -right-2 h-28 w-auto drop-shadow-md sm:-right-6 md:h-32"
              />
            </div>
          </div>
        </section>

        <section id="plataforma" className="mx-auto max-w-6xl scroll-mt-4 px-4 py-16">
          <div className="text-center">
            <h2 className="text-3xl font-semibold tracking-tight">{p.seccionTitulo}</h2>
            <p className="mx-auto mt-2 max-w-2xl text-slate-600">{p.seccionTexto}</p>
          </div>
          <div className="mt-10 space-y-6">
            {p.pilares.map((pilar, n) => {
              const c = PILARES[n];
              return (
                <article
                  key={c.id}
                  id={c.id}
                  className="grid scroll-mt-4 overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-200 lg:grid-cols-[19rem_1fr]"
                >
                  <div className={`relative flex flex-col gap-3 p-6 ${c.suave}`}>
                    <div className="flex items-center gap-3">
                      <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl text-white shadow ${c.fondo}`}>
                        <IconoPilar n={n} />
                      </span>
                      <span className={`text-4xl font-bold ${c.texto} opacity-30`}>{n + 1}</span>
                    </div>
                    <h3 className="text-xl font-semibold leading-snug text-slate-900">{pilar.titulo}</h3>
                    <p className={`text-sm font-medium ${c.texto}`}>{pilar.lema}</p>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={c.pascal} alt="" width={120} height={120} loading="lazy" className="mt-auto hidden h-24 w-auto self-end lg:block" />
                  </div>
                  <ul className="grid gap-px bg-slate-100 sm:grid-cols-2">
                    {pilar.items.map((item, k) => (
                      <li
                        key={item.titulo}
                        className={`bg-white p-5 ${pilar.items.length % 2 === 1 && k === pilar.items.length - 1 ? "sm:col-span-2" : ""}`}
                      >
                        <h4 className="flex items-center gap-2 font-semibold text-slate-900">
                          <span className={`h-2 w-2 shrink-0 rounded-full ${c.punto}`} aria-hidden />
                          {item.titulo}
                        </h4>
                        <p className="mt-1.5 text-sm text-slate-600">{item.texto}</p>
                      </li>
                    ))}
                  </ul>
                </article>
              );
            })}
          </div>

          <h3 className="mt-14 text-2xl font-semibold tracking-tight">{p.ademasTitulo}</h3>
          <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {p.ademas.map((a) => (
              <li key={a.titulo} className="rounded-xl bg-white p-5 ring-1 ring-slate-200">
                <p className="flex items-center gap-2 font-semibold text-slate-900">
                  <span className="text-acierto" aria-hidden>✓</span>
                  {a.titulo}
                </p>
                <p className="mt-1.5 text-sm text-slate-600">{a.texto}</p>
              </li>
            ))}
          </ul>
        </section>

        <section id="como-funciona" className="mx-auto max-w-6xl px-4 py-16">
          <p className="mb-2 text-sm font-semibold uppercase tracking-wide text-tinta-700">{p.papelEtiqueta}</p>
          <h2 className="text-3xl font-semibold tracking-tight">{i.titulo}</h2>
          <p className="mt-2 max-w-2xl text-slate-600">{i.texto}</p>
          <h3 className="mt-8 text-xl font-semibold">{i.comoFunciona}</h3>
          <p className="mt-2 max-w-2xl text-slate-600">{i.comoFuncionaTexto}</p>
          <ol className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {i.pasos.map((paso, n) => (
              <li key={n} className="flex flex-col overflow-hidden rounded-xl bg-white shadow-sm ring-1 ring-slate-200">
                <div className="flex h-56 items-center justify-center border-b border-slate-100 bg-slate-50 p-3">
                  <a href={IMAGENES_PASOS[n]} target="_blank" className="flex h-full w-full items-center justify-center" title={i.verImagen}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={IMAGENES_PASOS[n]} alt={paso.alt} loading="lazy" className="max-h-full w-auto max-w-full rounded-md object-contain shadow-sm" />
                  </a>
                </div>
                <div className="p-5">
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-tinta-600 text-sm font-semibold text-white">
                    {n + 1}
                  </span>
                  <h3 className="mt-4 font-semibold">{paso.titulo}</h3>
                  <p className="mt-2 text-sm text-slate-600">{paso.texto}</p>
                </div>
              </li>
            ))}
          </ol>
          <p className="mt-3 text-xs text-slate-500">{i.notaImagenes}</p>
        </section>

        <section className="border-y border-slate-200 bg-white">
          <div className="mx-auto max-w-6xl px-4 py-16">
            <h2 className="text-3xl font-semibold tracking-tight">{i.reactivosTitulo}</h2>
            <p className="mt-2 max-w-2xl text-slate-600">{i.reactivosTexto}</p>
            <div className="mt-8 overflow-x-auto rounded-xl ring-1 ring-slate-200">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="w-2/5 px-4 py-3 font-medium">{i.colTipo}</th>
                    <th className="px-4 py-3 font-medium">{i.colEjemplo}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {reactivos.map((r) => (
                    <tr key={r.ejemplo} className="align-middle">
                      <td className="px-4 py-4 font-medium text-slate-800">
                        {i.tipos[r.ejemplo]}
                        {r.proximamente && (
                          <span className="ml-2 rounded-full bg-aviso-suave px-2 py-0.5 text-xs font-medium text-aviso">{i.proximamente}</span>
                        )}
                      </td>
                      <td className="px-4 py-4">
                        <EjemploReactivo tipo={r.ejemplo} t={t.ejemplos} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="mt-3 text-xs text-slate-500">{i.notaEjemplos}</p>
          </div>
        </section>

        <section id="entregables" className="mx-auto max-w-6xl px-4 py-16">
          <h2 className="text-3xl font-semibold tracking-tight">{i.entregablesTitulo}</h2>
          <p className="mt-2 text-slate-600">{i.notaEjemplos}</p>
          <div className="mt-8 grid gap-6 sm:grid-cols-2">
            {ENTREGABLES.map((e) => (
              <div key={e} className="rounded-xl bg-white p-6 shadow-sm ring-1 ring-slate-200">
                <h3 className="font-semibold">{i.entregables[e][0]}</h3>
                <p className="mt-2 text-sm text-slate-600">{i.entregables[e][1]}</p>
                <EjemploEntregable tipo={e} t={t.entregable} />
              </div>
            ))}
          </div>
        </section>

        <section id="privacidad" className="mx-auto max-w-6xl px-4 py-16">
          <h2 className="text-3xl font-semibold tracking-tight">{i.privacidadTitulo}</h2>
          <ul className="mt-6 grid gap-4 text-sm text-slate-700 md:grid-cols-3">
            {i.privacidad.map((texto) => (
              <li key={texto} className="rounded-xl bg-white p-5 ring-1 ring-slate-200">
                {texto}
              </li>
            ))}
          </ul>
        </section>
        <section className="bg-tinta-900">
          <div className="mx-auto flex max-w-6xl flex-col items-center gap-6 px-4 py-14 text-center md:flex-row md:text-left">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/pascal/guino.webp" alt="" width={120} height={120} loading="lazy" className="h-24 w-auto" />
            <div className="flex-1">
              <h2 className="text-2xl font-semibold tracking-tight text-white md:text-3xl">{p.finalTitulo}</h2>
              <p className="mt-2 text-tinta-100">{p.finalTexto}</p>
              <p className="mt-1 text-sm text-tinta-200">{i.gratis}</p>
            </div>
            <BotonLink href="/registro">{i.crearCuenta}</BotonLink>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-8 text-sm text-slate-500 sm:flex-row sm:items-center sm:justify-between">
          <Logo />
          <div className="flex flex-wrap items-center gap-4">
            <Link href="/aviso-de-privacidad">{t.legal.avisoPrivacidad}</Link>
            <Link href="/politica-de-datos">{t.legal.politicaDatos}</Link>
            <Link href="/terminos">{t.legal.terminos}</Link>
            <Link href="/precios">{t.comun.precios}</Link>
            <Link href="/ingresar">{t.comun.ingresar}</Link>
            <SelectorIdioma actual={idioma} etiqueta={t.comun.idioma} />
          </div>
        </div>
        <p className="mx-auto max-w-6xl px-4 pb-6 text-xs text-slate-400">
          <a href="https://db-ip.com" target="_blank" rel="noopener noreferrer" className="hover:underline">
            {t.comun.ubicacionIp}
          </a>
          {" · "}
          <a href="https://api.met.no" target="_blank" rel="noopener noreferrer" className="hover:underline">
            {t.comun.fuenteClima}
          </a>
        </p>
      </footer>
    </div>
  );
}
