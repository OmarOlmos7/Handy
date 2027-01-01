// Material que ilustra una pregunta de "Juega con Pascal": imágenes, texto, ecuaciones (KaTeX) y
// un video corto. En la pantalla del salón todo va en grande; en el teléfono el video se sustituye
// por un aviso para no gastar los datos de todo el grupo.
/* eslint-disable @next/next/no-img-element -- imágenes subidas por el profesor, ya en WebP */
import { anexosVisibles, urlArchivoJuego, type AnexoJuego } from "@/lib/juegos";
import { TextoMat } from "../texto-mat";

export function AnexosPregunta({ codigo, anexos, enTelefono = false }: { codigo: string; anexos?: AnexoJuego[]; enTelefono?: boolean }) {
  const lista = anexosVisibles(anexos);
  if (!lista.length) return null;
  return (
    <div className="flex flex-col gap-3">
      {lista.map((a, i) => {
        if (a.tipo === "imagen") {
          // Las imágenes seguidas van lado a lado.
          if (lista[i - 1]?.tipo === "imagen") return null;
          const grupo = lista.slice(i).filter((_, k, l) => l.slice(0, k + 1).every((x) => x.tipo === "imagen"));
          return (
            <div key={i} className={`grid gap-3 ${grupo.length > 1 ? "grid-cols-2" : ""}`}>
              {grupo.map((g) => (
                <img key={g.valor} src={urlArchivoJuego(codigo, g.valor)} alt="Imagen de la pregunta" className={`w-full rounded-xl bg-white object-contain ring-1 ring-slate-200 ${enTelefono ? "max-h-56" : lista.length > 1 ? "max-h-[30vh]" : "max-h-[46vh]"}`} />
              ))}
            </div>
          );
        }
        if (a.tipo === "video")
          return enTelefono ? (
            <p key={i} className="rounded-xl bg-slate-100 px-3 py-2 text-center text-sm text-slate-700">
              🎬 Mira el video en la pantalla del salón
            </p>
          ) : (
            <video key={i} src={urlArchivoJuego(codigo, a.valor)} controls playsInline preload="metadata" className={`w-full rounded-xl bg-black ${lista.length > 1 ? "max-h-[34vh]" : "max-h-[50vh]"}`} />
          );
        if (a.tipo === "ecuacion")
          return (
            <div key={i} className={`overflow-x-auto rounded-xl bg-white px-4 py-2 text-center text-slate-900 ring-1 ring-slate-200 ${enTelefono ? "text-lg" : "text-[clamp(18px,2vw,34px)]"}`}>
              <TextoMat texto={`$$${a.valor.replace(/\$/g, "")}$$`} />
            </div>
          );
        return (
          <div key={i} className={`rounded-xl bg-amber-50 px-4 py-3 whitespace-pre-line text-slate-800 ring-1 ring-amber-200 ${enTelefono ? "text-sm" : "text-[clamp(16px,1.6vw,26px)]"}`}>
            <TextoMat texto={a.valor} />
          </div>
        );
      })}
    </div>
  );
}
