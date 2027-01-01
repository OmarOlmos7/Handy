// Contenido de una actividad de "Creación manual" (texto, fórmulas, tablas, imágenes, videos,
// archivos y ligas), tal como lo ve el alumno: en la web (`impreso` = false) o en la hoja impresa.
// Sin estado propio: sirve en componentes del servidor (hoja) y del navegador (plataforma).
import type { BloqueManual, ColorRecuadro } from "@/lib/tipos";
import { urlArchivo } from "@/lib/plataforma";
import { videoIncrustado } from "@/lib/manual";
import { ICONO_CLASE } from "@/lib/contenido";
import { TextoMat } from "./texto-mat";
import { ArchivoManual } from "./archivo-manual";

export interface TextosBloques {
  video: string;
  archivo: string;
  enLaApp: string;
  abrirLiga: string;
}

/** Fórmula sola en su renglón (el bloque guarda el LaTeX sin los $$). */
export function Ecuacion({ tex }: { tex: string }) {
  return <TextoMat texto={`$$${tex.replace(/\$/g, "")}$$`} />;
}

export function TablaManual({ tabla, impreso = false }: { tabla: string[][]; impreso?: boolean }) {
  const [encabezado, ...filas] = tabla;
  return (
    <div className={impreso ? "" : "overflow-x-auto"}>
      <table className={`w-full border-collapse ${impreso ? "text-[14px]" : "text-sm"}`}>
        {encabezado && (
          <thead>
            <tr>
              {encabezado.map((c, i) => (
                <th key={i} className="border border-slate-400 bg-slate-100 px-2.5 py-1.5 text-left font-semibold text-slate-900">
                  <TextoMat texto={c} />
                </th>
              ))}
            </tr>
          </thead>
        )}
        <tbody>
          {filas.map((f, i) => (
            <tr key={i}>
              {f.map((c, j) => (
                <td key={j} className="border border-slate-300 px-2.5 py-1.5 align-top text-slate-800">
                  <TextoMat texto={c} />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Fondo, borde y rótulo de cada color de recuadro (se imprimen igual que en pantalla). */
export const ESTILO_RECUADRO: Record<ColorRecuadro, { caja: string; etiqueta: string }> = {
  ambar: { caja: "border-amber-400 bg-amber-50", etiqueta: "text-amber-800" },
  azul: { caja: "border-sky-500 bg-sky-50", etiqueta: "text-sky-800" },
  verde: { caja: "border-emerald-500 bg-emerald-50", etiqueta: "text-emerald-800" },
  morado: { caja: "border-violet-500 bg-violet-50", etiqueta: "text-violet-800" },
  gris: { caja: "border-slate-400 bg-slate-50", etiqueta: "text-slate-700" },
};

/** Recuadro con rótulo («PARA EMPEZAR A PENSAR», «PREDICE»…): texto con renglones y $fórmulas$. */
export function Recuadro({ etiqueta, texto, color = "azul", impreso = false }: { etiqueta?: string; texto?: string; color?: ColorRecuadro; impreso?: boolean }) {
  const estilo = ESTILO_RECUADRO[color] ?? ESTILO_RECUADRO.azul;
  return (
    <div className={`rounded-lg border-l-4 px-4 py-2.5 ${estilo.caja}`}>
      {etiqueta && <p className={`text-[12px] font-bold uppercase tracking-wider ${estilo.etiqueta}`}>{etiqueta}</p>}
      {texto && (
        <p className={`mt-0.5 whitespace-pre-line leading-relaxed text-slate-800 ${impreso ? "text-[14.5px]" : "text-[15px]"}`}>
          <TextoMat texto={texto} />
        </p>
      )}
    </div>
  );
}

export function BloqueVista({ b, impreso, t }: { b: BloqueManual; impreso: boolean; t: TextosBloques }) {
  switch (b.tipo) {
    case "titulo":
      return <h3 className={`font-bold text-slate-900 ${impreso ? "text-[19px]" : "text-lg"}`}>{b.texto && <TextoMat texto={b.texto} />}</h3>;
    case "texto":
      return (
        <p className={`whitespace-pre-line leading-relaxed text-slate-800 ${impreso ? "text-[15px]" : "text-[15px]"}`}>
          <TextoMat texto={b.texto ?? ""} />
        </p>
      );
    case "ecuacion":
      return (
        <div className="overflow-x-auto py-1 text-slate-900">
          <Ecuacion tex={b.texto ?? ""} />
        </div>
      );
    case "tabla":
      return b.tabla ? <TablaManual tabla={b.tabla} impreso={impreso} /> : null;
    case "imagen":
      return b.archivo ? (
        <figure className="text-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={urlArchivo(b.archivo)} alt={b.texto ?? ""} className={`mx-auto w-auto rounded-lg object-contain ${impreso ? "max-h-[330px]" : "max-h-[28rem]"}`} />
          {b.texto && <figcaption className="mt-1 text-sm text-slate-600">{b.texto}</figcaption>}
        </figure>
      ) : null;
    case "video": {
      const incrustado = videoIncrustado(b.url);
      if (impreso) {
        return (
          <p className="rounded-lg border border-dashed border-slate-400 px-3 py-2 text-[14px] text-slate-700">
            🎬 <strong className="font-semibold">{t.video}</strong> {b.texto ? `${b.texto} · ` : ""}
            <span className="break-all">{b.url ?? t.enLaApp}</span>
          </p>
        );
      }
      return (
        <figure>
          {b.archivo ? (
            <video controls playsInline preload="metadata" src={urlArchivo(b.archivo)} className="max-h-[70vh] w-full rounded-lg bg-black" />
          ) : incrustado ? (
            <div className="relative aspect-video w-full overflow-hidden rounded-lg bg-black">
              <iframe
                src={incrustado}
                title={b.texto || t.video}
                className="absolute inset-0 h-full w-full"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                referrerPolicy="strict-origin-when-cross-origin"
              />
            </div>
          ) : (
            b.url && (
              <a href={b.url} target="_blank" rel="noopener noreferrer" className="font-medium text-tinta-700 underline">
                🎬 {b.texto || b.url}
              </a>
            )
          )}
          {b.texto && (b.archivo || incrustado) && <figcaption className="mt-1 text-sm text-slate-600">{b.texto}</figcaption>}
        </figure>
      );
    }
    case "archivo":
      if (!b.archivo || !b.clase) return null;
      if (impreso) {
        return (
          <p className="rounded-lg border border-dashed border-slate-400 px-3 py-2 text-[14px] text-slate-700">
            {ICONO_CLASE[b.clase]} <strong className="font-semibold">{t.archivo}</strong> {b.nombre}
            {b.texto ? ` · ${b.texto}` : ""} <span className="text-slate-500">({t.enLaApp})</span>
          </p>
        );
      }
      return <ArchivoManual ruta={b.archivo} nombre={b.nombre ?? ""} clase={b.clase} nota={b.texto} />;
    case "recuadro":
      return <Recuadro etiqueta={b.etiqueta} texto={b.texto} color={b.color} impreso={impreso} />;
    case "liga":
      if (!b.url) return null;
      return impreso ? (
        <p className="text-[14px] text-slate-700">
          🔗 {b.texto ? `${b.texto}: ` : ""}
          <span className="break-all underline">{b.url}</span>
        </p>
      ) : (
        <a
          href={b.url}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex max-w-full items-center gap-2 rounded-lg bg-white px-3 py-2 text-sm font-medium text-tinta-700 ring-1 ring-tinta-200 hover:bg-tinta-50"
        >
          <span aria-hidden>🔗</span>
          <span className="truncate">{b.texto || b.url}</span>
          <span className="sr-only">({t.abrirLiga})</span>
        </a>
      );
    default:
      return null;
  }
}

export function BloquesManual({ bloques, impreso = false, t }: { bloques: BloqueManual[]; impreso?: boolean; t: TextosBloques }) {
  return (
    <div className="space-y-3">
      {bloques.map((b) => (
        <BloqueVista key={b.id} b={b} impreso={impreso} t={t} />
      ))}
    </div>
  );
}
