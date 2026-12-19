import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BotonImprimir } from "@/components/boton-imprimir";
import { FichaInstrucciones, HojaRubrica } from "@/components/ficha-instrucciones";
import { HojaActividad, ReactivosWeb } from "@/components/hoja-actividad";
import { ImprimirAlAbrir } from "@/components/imprimir-al-abrir";
import { ProveedorTextos } from "@/components/proveedor-textos";
import { actividadDe, grupoDe, leer } from "@/lib/almacen";
import { firmaImpresionValida } from "@/lib/firma-impresion";
import { dataUrlArchivo } from "@/lib/incrustar-archivo";
import { textos, textosDeActividad } from "@/lib/i18n/servidor";
import { srcLogoDeActividad } from "@/lib/logo";
import { esPlataforma } from "@/lib/plataforma";
import { qrDataUrl } from "@/lib/qr";
import { actividadDeVersion, versionValida } from "@/lib/versiones";

const texto = (x: string | string[] | undefined) => (typeof x === "string" ? x : undefined);

// El título es el nombre del PDF al guardarlo desde el navegador.
export async function generateMetadata({ params, searchParams }: PageProps<"/imprimir/[id]">): Promise<Metadata> {
  const { id } = await params;
  const q = await searchParams;
  const actividad = actividadDe(await leer(), id);
  const valida = actividad && firmaImpresionValida({ id, version: texto(q.v) ?? "", base: texto(q.b) ?? "" }, q.e, q.f);
  return { title: valida ? { absolute: actividad.titulo } : undefined, robots: { index: false, follow: false } };
}

// Página para imprimir (o guardar en PDF) una actividad: la abre Chromium en el servidor para
// generar el PDF que descarga el alumno, o el navegador cuando el servidor no puede imprimir.
// Solo con la firma que arma /api/actividades/[id]/pdf después de revisar la sesión.
export default async function ImprimirActividad({ params, searchParams }: PageProps<"/imprimir/[id]">) {
  const { id } = await params;
  const q = await searchParams;
  const db = await leer();
  const actividad = actividadDe(db, id);
  const grupo = actividad && grupoDe(db, actividad.grupoId);
  const v = texto(q.v) ?? "";
  const base = texto(q.b) ?? "";
  if (!actividad || !grupo || !firmaImpresionValida({ id, version: v, base }, q.e, q.f)) notFound();
  const version = versionValida(actividad, v);
  const suya = actividadDeVersion(actividad, version);
  const duenio = grupo.profesorId ? db.profesores.find((p) => p.id === grupo.profesorId) : undefined;
  const logo = srcLogoDeActividad(id, duenio?.config);
  const curso = `${grupo.materia} · ${grupo.nombre}`;
  const qr = await qrDataUrl(`${base}/entregar/${id}${version ? `?v=${version}` : ""}`);
  const impreso = await textosDeActividad(actividad);
  const { t } = await textos();
  const te = t.alumno.entregar;
  // La hoja de trabajo con sus recuadros existe para las actividades impresas que armó la IA; en las
  // demás va la ficha de instrucciones con los problemas y la rúbrica.
  const hoja = actividad.origen === "ia" && !esPlataforma(actividad) && !actividad.contenido;
  const conProblemas = !actividad.contenido && actividad.reactivos.length > 0;

  return (
    <main className="mx-auto w-full max-w-[8.5in] flex-1 space-y-5 px-4 py-6 print:p-0">
      {q.auto === "1" && <ImprimirAlAbrir />}
      <div className="no-imprimir flex flex-wrap items-center justify-between gap-3 rounded-xl bg-tinta-50 px-4 py-3 text-sm text-tinta-700 ring-1 ring-tinta-200">
        <span>{te.imprimirNota}</span>
        <BotonImprimir texto={te.imprimir} />
      </div>
      <ProveedorTextos valor={impreso}>
        {hoja ? (
          <HojaActividad actividad={suya} curso={curso} qrSrc={qr} version={version} logo={logo} />
        ) : (
          <>
            <FichaInstrucciones
              actividad={actividad}
              curso={curso}
              t={impreso.t}
              locale={impreso.locale}
              logo={logo}
              qrSrc={qr}
              version={conProblemas ? version : undefined}
              sinCriterios
              problemas={conProblemas ? <ReactivosWeb actividad={suya} url={dataUrlArchivo} impreso /> : undefined}
            />
            <div className="break-before-page">
              <HojaRubrica actividad={actividad} t={impreso.t} />
            </div>
          </>
        )}
      </ProveedorTextos>
    </main>
  );
}
