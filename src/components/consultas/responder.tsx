"use client";

// Teléfono del alumno en una consulta en vivo: muestra la pregunta que se proyecta en el salón y
// la forma de contestarla según su tipo. No pide cuenta ni nombre: el teléfono guarda un
// identificador al azar para que cada quien conteste una vez (y pueda cambiar su respuesta).
import { useCallback, useEffect, useState } from "react";
import { MAX_PALABRA, MAX_PALABRAS, MAX_TEXTO, type ValorRespuesta, type VistaAlumno } from "@/lib/consultas";
import { formato } from "@/lib/i18n/idiomas";
import { useTextos } from "../proveedor-textos";
import { Boton } from "../ui";
import { COLORES_CONSULTA } from "./escenario";

const CADA_MS = 2000;
const CLAVE_PARTICIPANTE = "consulta-participante";

function participante(): string {
  try {
    let id = localStorage.getItem(CLAVE_PARTICIPANTE);
    if (!id) {
      id = crypto.randomUUID();
      localStorage.setItem(CLAVE_PARTICIPANTE, id);
    }
    return id;
  } catch {
    return crypto.randomUUID();
  }
}

/** Respuestas ya enviadas en este teléfono (por pregunta), para no volver a pedirlas al recargar. */
function enviadas(codigo: string): Record<string, ValorRespuesta> {
  try {
    return JSON.parse(localStorage.getItem(`consulta-${codigo}`) ?? "{}") as Record<string, ValorRespuesta>;
  } catch {
    return {};
  }
}

export function ResponderConsulta({ codigo, inicial }: { codigo: string; inicial: VistaAlumno }) {
  const { t } = useTextos();
  const ta = t.consultas.alumno;
  const [vista, setVista] = useState<VistaAlumno>(inicial);
  const [sinConexion, setSinConexion] = useState(false);
  const [hechas, setHechas] = useState<Record<string, ValorRespuesta>>({});
  const [cambiando, setCambiando] = useState(false);

  useEffect(() => {
    // Lo guardado en el teléfono solo existe en el navegador.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setHechas(enviadas(codigo));
  }, [codigo]);

  useEffect(() => {
    let vivo = true;
    const traer = async () => {
      const r = await fetch(`/api/consultas/${codigo}/estado`, { cache: "no-store" }).catch(() => undefined);
      if (!vivo) return;
      if (!r?.ok) return setSinConexion(true);
      setSinConexion(false);
      const j = (await r.json()) as VistaAlumno;
      if (vivo) setVista(j);
    };
    const id = window.setInterval(traer, CADA_MS);
    return () => {
      vivo = false;
      window.clearInterval(id);
    };
  }, [codigo]);

  const d = vista.diapositiva;
  // Al cambiar de pregunta se deja de editar la anterior.
  const idPregunta = d?.id;
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setCambiando(false);
  }, [idPregunta]);

  const alEnviar = useCallback(
    (id: string, valor: ValorRespuesta) => {
      setHechas((h) => {
        const nuevo = { ...h, [id]: valor };
        try {
          localStorage.setItem(`consulta-${codigo}`, JSON.stringify(nuevo));
        } catch {
          // Sin almacenamiento: solo se pierde el recuerdo al recargar.
        }
        return nuevo;
      });
      setCambiando(false);
    },
    [codigo],
  );

  let cuerpo;
  if (!vista.activa || !d) {
    cuerpo = <Mensaje icono="⏳" texto={ta.esperando} />;
  } else {
    const yaEnvio = d.id in hechas && !cambiando;
    cuerpo = (
      <div className="space-y-4">
        <p className="text-xs font-medium uppercase tracking-wide text-tinta-600">{formato(ta.pregunta, { i: vista.indice + 1, n: vista.total })}</p>
        <h1 className="whitespace-pre-line text-xl font-semibold leading-snug text-slate-900">{d.pregunta}</h1>
        {d.imagen && (
          // eslint-disable-next-line @next/next/no-img-element -- imagen de la pregunta
          <img src={d.imagen} alt="" className="max-h-64 w-full rounded-xl bg-slate-50 object-contain" />
        )}
        {yaEnvio ? (
          <div className="rounded-xl bg-acierto-suave p-4 text-center">
            <p className="text-lg font-semibold text-acierto">✓ {ta.enviada}</p>
            <p className="mt-1 text-sm text-slate-600">{ta.siguiente}</p>
            {vista.abierta && (
              <button type="button" onClick={() => setCambiando(true)} className="mt-3 text-sm font-medium text-tinta-700 underline">
                {ta.cambiar}
              </button>
            )}
          </div>
        ) : !vista.abierta ? (
          <Mensaje icono="🔒" texto={ta.cerrada} />
        ) : (
          <Formulario key={d.id} codigo={codigo} diapositiva={d} previo={hechas[d.id]} alEnviar={(v) => alEnviar(d.id, v)} />
        )}
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-md">
      {vista.titulo && <p className="mb-3 text-center text-sm font-medium text-slate-500">{vista.titulo}</p>}
      <div className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200">{cuerpo}</div>
      {sinConexion && <p className="mt-2 text-center text-xs text-aviso">{ta.sinConexion}</p>}
      <p className="mt-3 text-center text-xs text-slate-500">🔒 {ta.anonimo}</p>
    </div>
  );
}

function Mensaje({ icono, texto }: { icono: string; texto: string }) {
  return (
    <div className="py-8 text-center">
      <p className="text-4xl">{icono}</p>
      <p className="mt-3 text-slate-600">{texto}</p>
    </div>
  );
}

function Formulario({
  codigo,
  diapositiva: d,
  previo,
  alEnviar,
}: {
  codigo: string;
  diapositiva: NonNullable<VistaAlumno["diapositiva"]>;
  previo?: ValorRespuesta;
  alEnviar: (v: ValorRespuesta) => void;
}) {
  const { t } = useTextos();
  const ta = t.consultas.alumno;
  const n = d.opciones.length;
  const [uno, setUno] = useState<number | undefined>(typeof previo === "number" ? previo : undefined);
  const [varios, setVarios] = useState<number[]>(Array.isArray(previo) && d.tipo === "multiple" ? (previo as number[]) : []);
  const [orden, setOrden] = useState<number[]>(Array.isArray(previo) && d.tipo === "ranking" && previo.length === n ? (previo as number[]) : d.opciones.map((_, i) => i));
  const [texto, setTexto] = useState(typeof previo === "string" ? previo : "");
  const [palabras, setPalabras] = useState<string[]>(() => {
    const p = Array.isArray(previo) && d.tipo === "palabra" ? (previo as string[]) : [];
    return Array.from({ length: MAX_PALABRAS }, (_, i) => p[i] ?? "");
  });
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState(false);

  let valor: ValorRespuesta | undefined;
  if (d.tipo === "unica" || d.tipo === "vf" || d.tipo === "sino") valor = uno;
  else if (d.tipo === "multiple") valor = varios.length ? varios : undefined;
  else if (d.tipo === "ranking") valor = orden;
  else if (d.tipo === "texto") valor = texto.trim() || undefined;
  else {
    const lista = palabras.map((p) => p.trim()).filter(Boolean);
    valor = lista.length ? lista : undefined;
  }

  const enviar = async () => {
    if (valor === undefined) return;
    setEnviando(true);
    setError(false);
    const r = await fetch(`/api/consultas/${codigo}/responder`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ participante: participante(), diapositivaId: d.id, valor }),
    }).catch(() => undefined);
    setEnviando(false);
    if (r?.ok) alEnviar(valor);
    else setError(true);
  };

  const dos = d.tipo === "vf" || d.tipo === "sino";
  const colorOpcion = (i: number) => (dos ? ["#059669", "#e11d48"][i] : COLORES_CONSULTA[i % COLORES_CONSULTA.length]);

  return (
    <div className="space-y-3">
      {(d.tipo === "unica" || dos) && (
        <fieldset className="space-y-2">
          <legend className="mb-2 text-sm text-slate-500">{ta.eligeUna}</legend>
          {d.opciones.map((o, i) => (
            <button
              key={i}
              type="button"
              onClick={() => setUno(i)}
              aria-pressed={uno === i}
              className={`flex w-full flex-col gap-2 rounded-xl px-4 py-3 text-left text-base font-medium transition ${uno === i ? "text-white shadow" : "bg-slate-50 text-slate-800 ring-1 ring-slate-200"}`}
              style={uno === i ? { background: colorOpcion(i) } : undefined}
            >
              <ImagenOpcion src={d.imagenesOpciones?.[i]} />
              <span className="flex items-center gap-3">
                <span className="h-4 w-4 shrink-0 rounded-full border-2" style={{ borderColor: uno === i ? "white" : colorOpcion(i), background: uno === i ? "white" : undefined }} />
                {o}
              </span>
            </button>
          ))}
        </fieldset>
      )}
      {d.tipo === "multiple" && (
        <fieldset className="space-y-2">
          <legend className="mb-2 text-sm text-slate-500">{ta.eligeVarias}</legend>
          {d.opciones.map((o, i) => {
            const marcado = varios.includes(i);
            return (
              <label key={i} className={`flex w-full cursor-pointer flex-col gap-2 rounded-xl px-4 py-3 text-base font-medium ring-1 transition ${marcado ? "bg-tinta-50 ring-tinta-400" : "bg-slate-50 ring-slate-200"}`}>
                <ImagenOpcion src={d.imagenesOpciones?.[i]} />
                <span className="flex items-center gap-3">
                  <input type="checkbox" checked={marcado} onChange={() => setVarios((v) => (marcado ? v.filter((x) => x !== i) : [...v, i]))} className="h-5 w-5 accent-tinta-600" />
                  <span className="h-3 w-3 shrink-0 rounded-full" style={{ background: colorOpcion(i) }} />
                  {o}
                </span>
              </label>
            );
          })}
        </fieldset>
      )}
      {d.tipo === "ranking" && (
        <div>
          <p className="mb-2 text-sm text-slate-500">{ta.ordena}</p>
          <ol className="space-y-2">
            {orden.map((op, lugar) => (
              <li key={op} className="flex items-center gap-2 rounded-xl bg-slate-50 px-3 py-2 ring-1 ring-slate-200">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-slate-900 text-sm font-bold text-white">{lugar + 1}</span>
                <span className="min-w-0 flex-1 text-base font-medium text-slate-800">{d.opciones[op]}</span>
                <button
                  type="button"
                  aria-label={ta.arriba}
                  disabled={lugar === 0}
                  onClick={() => setOrden((o) => intercambiar(o, lugar, lugar - 1))}
                  className="rounded-lg bg-white px-2.5 py-1.5 text-lg leading-none ring-1 ring-slate-300 disabled:opacity-30"
                >
                  ↑
                </button>
                <button
                  type="button"
                  aria-label={ta.abajo}
                  disabled={lugar === orden.length - 1}
                  onClick={() => setOrden((o) => intercambiar(o, lugar, lugar + 1))}
                  className="rounded-lg bg-white px-2.5 py-1.5 text-lg leading-none ring-1 ring-slate-300 disabled:opacity-30"
                >
                  ↓
                </button>
              </li>
            ))}
          </ol>
        </div>
      )}
      {d.tipo === "texto" && (
        <label className="block text-sm text-slate-500">
          {ta.escribeTexto}
          <textarea value={texto} maxLength={MAX_TEXTO} rows={4} onChange={(e) => setTexto(e.target.value)} className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-base text-slate-900 outline-none focus:border-tinta-500" />
          <span className="block text-right text-xs">
            {texto.length}/{MAX_TEXTO}
          </span>
        </label>
      )}
      {d.tipo === "palabra" && (
        <div className="space-y-2">
          <p className="text-sm text-slate-500">{ta.escribePalabras}</p>
          {palabras.map((p, i) => (
            <input
              key={i}
              value={p}
              maxLength={MAX_PALABRA}
              placeholder={formato(ta.palabra, { n: i + 1 })}
              onChange={(e) => {
                const limpia = e.target.value.replace(/\s/g, "");
                setPalabras((l) => l.map((x, j) => (j === i ? limpia : x)));
              }}
              className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-base outline-none focus:border-tinta-500"
            />
          ))}
        </div>
      )}
      {error && <p className="text-sm text-error">{ta.error}</p>}
      <Boton className="w-full py-3 text-base" disabled={valor === undefined || enviando} onClick={enviar}>
        {enviando ? ta.enviando : ta.enviar}
      </Boton>
    </div>
  );
}

/** Imagen de una opción, arriba de su texto (solo si la tiene). */
function ImagenOpcion({ src }: { src?: string }) {
  if (!src) return null;
  // eslint-disable-next-line @next/next/no-img-element -- imagen de la opción
  return <img src={src} alt="" className="max-h-32 w-full rounded-lg bg-white object-contain" />;
}

function intercambiar(lista: number[], a: number, b: number) {
  const copia = lista.slice();
  [copia[a], copia[b]] = [copia[b], copia[a]];
  return copia;
}
