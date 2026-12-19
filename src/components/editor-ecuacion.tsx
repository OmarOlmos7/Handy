"use client";

// Editor de ecuaciones: el profesor escribe LaTeX o arma la fórmula con botones (fracción, raíz,
// potencias, griegas, cálculo, matrices, química…) y ve al momento cómo queda con KaTeX.
import { useRef, useState } from "react";
import { useTextos } from "./proveedor-textos";
import { TextoMat } from "./texto-mat";
import { campo } from "./ui";

type Grupo = "basicos" | "relaciones" | "griegas" | "calculo" | "estructuras" | "quimica";

/** Cada botón: lo que se inserta (con ▢ donde queda el cursor) y cómo se dibuja en el botón. */
const PALETA: Record<Grupo, { tex: string; vista?: string }[]> = {
  basicos: [
    { tex: "\\frac{▢}{}", vista: "\\frac{a}{b}" },
    { tex: "^{▢}", vista: "x^{n}" },
    { tex: "_{▢}", vista: "x_{i}" },
    { tex: "\\sqrt{▢}", vista: "\\sqrt{x}" },
    { tex: "\\sqrt[▢]{}", vista: "\\sqrt[n]{x}" },
    { tex: "\\left(▢\\right)", vista: "(\\,)" },
    { tex: "\\left|▢\\right|", vista: "|x|" },
    { tex: "\\pm" },
    { tex: "\\times" },
    { tex: "\\div" },
    { tex: "\\cdot" },
    { tex: "^{\\circ}", vista: "30^{\\circ}" },
    { tex: "\\%", vista: "\\%" },
  ],
  relaciones: [
    { tex: "\\neq" },
    { tex: "\\leq" },
    { tex: "\\geq" },
    { tex: "<" },
    { tex: ">" },
    { tex: "\\approx" },
    { tex: "\\equiv" },
    { tex: "\\propto" },
    { tex: "\\infty" },
    { tex: "\\rightarrow" },
    { tex: "\\Rightarrow" },
    { tex: "\\Leftrightarrow" },
    { tex: "\\in" },
    { tex: "\\subset" },
    { tex: "\\cup" },
    { tex: "\\cap" },
    { tex: "\\emptyset" },
  ],
  griegas: ["alpha", "beta", "gamma", "delta", "epsilon", "theta", "lambda", "mu", "pi", "rho", "sigma", "tau", "phi", "omega", "Delta", "Sigma", "Omega"].map((g) => ({
    tex: `\\${g}`,
  })),
  calculo: [
    { tex: "\\sum_{i=1}^{n} ▢", vista: "\\sum_{i=1}^{n}" },
    { tex: "\\int_{a}^{b} ▢ \\, dx", vista: "\\int_{a}^{b}" },
    { tex: "\\int ▢ \\, dx", vista: "\\int dx" },
    { tex: "\\lim_{x \\to ▢}", vista: "\\lim_{x\\to a}" },
    { tex: "\\frac{d}{dx}", vista: "\\frac{d}{dx}" },
    { tex: "\\frac{\\partial ▢}{\\partial x}", vista: "\\frac{\\partial f}{\\partial x}" },
    { tex: "\\vec{▢}", vista: "\\vec{v}" },
    { tex: "\\overline{▢}", vista: "\\overline{x}" },
    { tex: "\\log_{▢}", vista: "\\log_b" },
    { tex: "\\ln" },
    { tex: "\\sen" },
    { tex: "\\cos" },
    { tex: "\\tg" },
  ],
  estructuras: [
    { tex: "\\begin{pmatrix} ▢ & b \\\\ c & d \\end{pmatrix}", vista: "\\begin{pmatrix} a & b \\\\ c & d \\end{pmatrix}" },
    { tex: "\\begin{vmatrix} ▢ & b \\\\ c & d \\end{vmatrix}", vista: "\\begin{vmatrix} a & b \\\\ c & d \\end{vmatrix}" },
    { tex: "\\begin{cases} ▢ \\\\ \\end{cases}", vista: "\\begin{cases} x+y=1 \\\\ x-y=0 \\end{cases}" },
    { tex: "\\text{▢}", vista: "\\text{abc}" },
    { tex: "\\underbrace{▢}_{}", vista: "\\underbrace{ab}_{n}" },
  ],
  quimica: [
    { tex: "\\ce{▢}", vista: "\\ce{H2O}" },
    { tex: "\\ce{▢ -> }", vista: "\\ce{A -> B}" },
    { tex: "\\ce{▢ <=> }", vista: "\\ce{A <=> B}" },
    { tex: "\\ce{^{▢}}", vista: "\\ce{^{14}C}" },
  ],
};

/** Inserta `tex` en el cuadro, en el cursor; deja el cursor donde iba ▢. */
export function insertarEn(area: HTMLTextAreaElement | HTMLInputElement | null, valor: string, tex: string, onCambio: (v: string) => void) {
  const ini = area?.selectionStart ?? valor.length;
  const fin = area?.selectionEnd ?? valor.length;
  const seleccion = valor.slice(ini, fin);
  const marca = tex.indexOf("▢");
  const texto = marca >= 0 ? tex.replace("▢", seleccion) : `${tex} `;
  const nuevo = valor.slice(0, ini) + texto + valor.slice(fin);
  onCambio(nuevo);
  const cursor = ini + (marca >= 0 ? marca + seleccion.length : texto.length);
  requestAnimationFrame(() => {
    area?.focus();
    area?.setSelectionRange(cursor, cursor);
  });
}

/** Botonera de símbolos por grupo. */
export function PaletaEcuacion({ onInsertar }: { onInsertar: (tex: string) => void }) {
  const tg = useTextos().t.manual.editor.ecuacion.grupos;
  const [grupo, setGrupo] = useState<Grupo>("basicos");
  return (
    <div className="rounded-lg bg-slate-50 p-2 ring-1 ring-slate-200">
      <div className="flex flex-wrap gap-1" role="tablist">
        {(Object.keys(PALETA) as Grupo[]).map((g) => (
          <button
            key={g}
            type="button"
            role="tab"
            aria-selected={grupo === g}
            onClick={() => setGrupo(g)}
            className={`rounded-md px-2.5 py-1 text-xs font-medium ${grupo === g ? "bg-tinta-600 text-white" : "text-slate-600 hover:bg-white"}`}
          >
            {tg[g]}
          </button>
        ))}
      </div>
      <div className="mt-2 flex flex-wrap gap-1">
        {PALETA[grupo].map((b) => (
          <button
            key={b.tex}
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => onInsertar(b.tex)}
            title={b.tex.replace("▢", "")}
            className="flex min-h-9 min-w-9 items-center justify-center rounded-md bg-white px-2 text-sm ring-1 ring-slate-200 hover:bg-tinta-50 hover:ring-tinta-300"
          >
            <TextoMat texto={`$${b.vista ?? b.tex.replace("▢", "")}$`} />
          </button>
        ))}
      </div>
    </div>
  );
}

/** Bloque de ecuación: LaTeX con su paleta y la vista previa. */
export function EditorEcuacion({ valor, onCambio }: { valor: string; onCambio: (v: string) => void }) {
  const te = useTextos().t.manual.editor.ecuacion;
  const area = useRef<HTMLTextAreaElement>(null);
  return (
    <div className="space-y-2">
      <p className="text-xs text-slate-500">{te.ayuda}</p>
      <PaletaEcuacion onInsertar={(tex) => insertarEn(area.current, valor, tex, onCambio)} />
      <textarea ref={area} value={valor} onChange={(e) => onCambio(e.target.value)} rows={2} spellCheck={false} placeholder={te.placeholder} className={`${campo} font-mono`} />
      {valor.trim() && (
        <div className="overflow-x-auto rounded-lg bg-white px-3 py-2 ring-1 ring-slate-200">
          <span className="text-xs text-slate-500">{te.vista}</span>
          <TextoMat texto={`$$${valor.replace(/\$/g, "")}$$`} />
        </div>
      )}
    </div>
  );
}

/** Ventanita para meter una fórmula dentro de un texto (queda entre $…$). */
export function InsertarFormula({ onInsertar }: { onInsertar: (tex: string) => void }) {
  const te = useTextos().t.manual.editor.ecuacion;
  const [abierto, setAbierto] = useState(false);
  const [tex, setTex] = useState("");
  if (!abierto) {
    return (
      <button type="button" onClick={() => setAbierto(true)} className="rounded-md px-2 py-1 text-xs font-medium text-tinta-700 ring-1 ring-tinta-200 hover:bg-tinta-50">
        {te.insertar}
      </button>
    );
  }
  return (
    <div className="mt-2 space-y-2 rounded-xl bg-tinta-50 p-3 ring-1 ring-tinta-200">
      <EditorEcuacion valor={tex} onCambio={setTex} />
      <div className="flex justify-end gap-2">
        <button type="button" onClick={() => setAbierto(false)} className="rounded-md px-3 py-1.5 text-sm text-slate-600 hover:bg-white">
          {te.cerrar}
        </button>
        <button
          type="button"
          disabled={!tex.trim()}
          onClick={() => {
            onInsertar(`$${tex.replace(/\$/g, "").trim()}$`);
            setTex("");
            setAbierto(false);
          }}
          className="rounded-md bg-tinta-600 px-3 py-1.5 text-sm font-medium text-white disabled:opacity-40"
        >
          {te.enTexto}
        </button>
      </div>
    </div>
  );
}
