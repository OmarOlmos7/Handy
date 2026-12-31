import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { creditosDeCuenta, crearUsuario, eliminarUsuario, fijarCreditosPrueba } from "@/app/acciones-admin";
import { Boton, Encabezado, Insignia, Tarjeta, campo } from "@/components/ui";
import { NOMBRE_ESTATUS_PAGO, resumenAdmin, type EstatusPago } from "@/lib/admin";
import { leer } from "@/lib/almacen";
import { PERIODOS, creditosPrueba, cuentasDelPeriodo, leerPeriodo, type Periodo } from "@/lib/cuentas-admin";
import { fechaHoraLarga } from "@/lib/resultados";
import { requerirAdmin } from "@/lib/sesion";

export const metadata: Metadata = { title: "Cuentas" };

const entero = (n: number) => n.toLocaleString("es-MX", { maximumFractionDigits: 1 });
const dolares = (n: number) => "$" + n.toLocaleString("es-MX", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + " USD";
const fecha = (iso?: string) => (iso ? fechaHoraLarga(iso) : "—");

function tokens(n: number) {
  if (n >= 1_000_000) return `${(n / 1_000_000).toLocaleString("es-MX", { maximumFractionDigits: 2 })} M`;
  if (n >= 1_000) return `${(n / 1_000).toLocaleString("es-MX", { maximumFractionDigits: 1 })} k`;
  return entero(n);
}

const TONO_ESTATUS: Record<EstatusPago, "verde" | "azul" | "rojo"> = { pagando: "verde", prueba: "azul", sin_saldo: "rojo" };
const th = "px-3 py-2.5 font-medium";
const td = "px-3 py-2 align-top";

function Cifra({ titulo, valor, detalle }: { titulo: string; valor: ReactNode; detalle?: ReactNode }) {
  return (
    <Tarjeta>
      <p className="text-sm text-slate-500">{titulo}</p>
      <p className="mt-1 text-2xl font-semibold tabular-nums">{valor}</p>
      {detalle && <p className="mt-0.5 text-xs text-slate-500">{detalle}</p>}
    </Tarjeta>
  );
}

function Seccion({ id, titulo, subtitulo, children }: { id: string; titulo: string; subtitulo?: string; children: ReactNode }) {
  return (
    <section id={id} className="mt-10 scroll-mt-6">
      <h2 className="text-lg font-semibold">{titulo}</h2>
      <p className="mb-3 text-sm text-slate-500">{subtitulo}</p>
      {children}
    </section>
  );
}

/** Casilla y botón rojo para borrar una cuenta; va plegado para no borrar por accidente. */
function Borrar({ tipo, id, periodo, texto }: { tipo: "profesor" | "alumno"; id: string; periodo: Periodo; texto: string }) {
  return (
    <details className="mt-2 text-xs">
      <summary className="cursor-pointer text-error hover:underline">Eliminar cuenta</summary>
      <form action={eliminarUsuario} className="mt-2 space-y-2 rounded-lg bg-error-suave p-2.5">
        <input type="hidden" name="tipo" value={tipo} />
        <input type="hidden" name="id" value={id} />
        <input type="hidden" name="periodo" value={periodo} />
        <label className="flex items-start gap-2 text-error">
          <input type="checkbox" name="confirmo" value="si" required className="mt-0.5" />
          <span>{texto}</span>
        </label>
        <button type="submit" className="rounded-md bg-error px-2.5 py-1 font-medium text-white hover:opacity-90">
          Borrar definitivamente
        </button>
      </form>
    </details>
  );
}

export default async function Cuentas({ searchParams }: PageProps<"/admin/cuentas">) {
  const admin = await requerirAdmin();
  const q = await searchParams;
  const periodo = leerPeriodo(q.periodo);
  const aviso = typeof q.aviso === "string" ? q.aviso : "";
  const db = await leer();
  const r = resumenAdmin(db);
  const prueba = creditosPrueba(db);
  const profesores = cuentasDelPeriodo(r.profesores, periodo);
  const alumnos = cuentasDelPeriodo(r.alumnos, periodo);
  const nombrePeriodo = PERIODOS.find((p) => p.valor === periodo)!.texto.toLowerCase();
  const consumo = profesores.reduce((s, p) => s + p.tokens.costo, 0);
  const usados = profesores.reduce((s, p) => s + p.creditos.usados, 0);

  return (
    <>
      <Encabezado
        titulo="Cuentas"
        subtitulo="Profesores inscritos con su fecha de alta, correo, consumo y créditos; créditos de prueba; alta y baja de usuarios."
      />

      {aviso && <p className="mb-4 rounded-lg bg-tinta-50 px-3 py-2 text-sm text-tinta-700">{aviso}</p>}

      <nav aria-label="Periodo" className="mb-4 flex flex-wrap gap-2">
        {PERIODOS.map((p) => (
          <Link
            key={p.valor}
            href={`/admin/cuentas?periodo=${p.valor}`}
            aria-current={p.valor === periodo ? "page" : undefined}
            className={`rounded-full px-3 py-1 text-sm ring-1 ${
              p.valor === periodo ? "bg-tinta-600 text-white ring-tinta-600" : "bg-white text-slate-700 ring-slate-300 hover:bg-slate-50"
            }`}
          >
            {p.texto}
          </Link>
        ))}
      </nav>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Cifra titulo="Profesores nuevos" valor={entero(profesores.length)} detalle={`${nombrePeriodo} · ${r.profesores.length} en total`} />
        <Cifra titulo="Alumnos con cuenta nuevos" valor={entero(alumnos.length)} detalle={`${nombrePeriodo} · ${r.alumnos.length} en total`} />
        <Cifra titulo="Consumo de esas cuentas" valor={dolares(consumo)} detalle={`${entero(usados)} créditos usados`} />
        <Cifra titulo="Créditos de prueba" valor={entero(prueba)} detalle="por cada profesor nuevo" />
      </div>

      <Seccion
        id="prueba"
        titulo="Créditos de prueba para experimentación"
        subtitulo="Créditos que recibe cada profesor al crear su cuenta para probar la plataforma. No cambia el saldo de las cuentas que ya existen."
      >
        <Tarjeta>
          <form action={fijarCreditosPrueba} className="flex flex-wrap items-end gap-3">
            <input type="hidden" name="periodo" value={periodo} />
            <label className="text-sm">
              Créditos por profesor nuevo
              <input name="creditos" type="number" min={0} step={1} required defaultValue={prueba} className={`${campo} w-40`} />
            </label>
            <Boton type="submit">Guardar</Boton>
            <p className="text-xs text-slate-500">Pon 0 para que las cuentas nuevas empiecen sin créditos.</p>
          </form>
        </Tarjeta>
      </Seccion>

      <Seccion
        id="cuentas"
        titulo="Profesores inscritos"
        subtitulo={`Altas ${nombrePeriodo}, de la más reciente a la más vieja. “Fijar saldo” deja el saldo exacto; “Sumar” agrega créditos de prueba. Todo queda en los movimientos del profesor.`}
      >
        <div className="overflow-x-auto rounded-xl bg-white shadow-sm ring-1 ring-slate-200">
          <table className="w-full min-w-[1080px] text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className={th}>Profesor</th>
                <th className={th}>Fecha de alta</th>
                <th className={th}>Último acceso</th>
                <th className={`${th} text-right`}>Uso</th>
                <th className={`${th} text-right`}>Consumo IA</th>
                <th className={`${th} text-right`}>Créditos</th>
                <th className={th}>Controlar créditos</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {profesores.length === 0 && (
                <tr>
                  <td className={`${td} text-slate-500`} colSpan={7}>
                    No hay profesores dados de alta en este periodo.
                  </td>
                </tr>
              )}
              {profesores.map((p) => (
                <tr key={p.id}>
                  <td className={td}>
                    <span className="block font-medium">{p.nombre}</span>
                    <a href={`mailto:${p.correo}`} className="block text-xs text-tinta-700 hover:underline">
                      {p.correo}
                    </a>
                    {p.rol === "administrador" && (
                      <span className="mt-1 inline-block">
                        <Insignia tono="ambar">Administrador</Insignia>
                      </span>
                    )}
                    {p.rol !== "administrador" && p.id !== admin.id && (
                      <Borrar
                        tipo="profesor"
                        id={p.id}
                        periodo={periodo}
                        texto={`Sí, borrar a ${p.nombre} con sus ${p.grupos} cursos, actividades, entregas y créditos. No se puede deshacer.`}
                      />
                    )}
                  </td>
                  <td className={`${td} text-xs text-slate-700`}>{fecha(p.creadoEn)}</td>
                  <td className={`${td} text-xs text-slate-600`}>{p.sesionesActivas > 0 ? fecha(p.ultimoAcceso) : "Sin sesión abierta"}</td>
                  <td className={`${td} text-right text-xs tabular-nums text-slate-600`}>
                    <span className="block">{entero(p.grupos)} cursos</span>
                    <span className="block">{entero(p.actividades)} actividades</span>
                    <span className="block">{entero(p.paginasEvaluadas)} págs. evaluadas</span>
                  </td>
                  <td className={`${td} text-right tabular-nums`}>
                    <span className="block">{dolares(p.tokens.costo)}</span>
                    <span className="block text-xs text-slate-500">
                      {tokens(p.tokens.total)} tokens · {entero(p.tokens.llamadas)} llamadas
                    </span>
                  </td>
                  <td className={`${td} text-right tabular-nums`}>
                    <span className="block font-medium">{entero(p.creditos.saldo)} saldo</span>
                    <span className="block text-xs text-slate-500">{entero(p.creditos.usados)} usados</span>
                    <span className="mt-1 inline-block">
                      <Insignia tono={TONO_ESTATUS[p.estatus]}>{NOMBRE_ESTATUS_PAGO[p.estatus]}</Insignia>
                    </span>
                  </td>
                  <td className={td}>
                    <form action={creditosDeCuenta} className="flex items-center gap-1.5">
                      <input type="hidden" name="profesor" value={p.id} />
                      <input type="hidden" name="periodo" value={periodo} />
                      <input
                        name="creditos"
                        type="number"
                        min={0}
                        step={1}
                        required
                        aria-label={`Créditos para ${p.nombre}`}
                        placeholder={String(Math.max(0, Math.round(p.creditos.saldo)))}
                        className="w-20 rounded-lg border border-slate-300 px-2 py-1 text-sm"
                      />
                      <Boton type="submit" name="modo" value="fijar" variante="secundario" className="!px-2 !py-1 text-xs whitespace-nowrap">
                        Fijar saldo
                      </Boton>
                      <Boton type="submit" name="modo" value="sumar" className="!px-2 !py-1 text-xs whitespace-nowrap">
                        Sumar
                      </Boton>
                    </form>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {profesores.length > 0 && (
          <details className="mt-3 text-sm">
            <summary className="cursor-pointer text-tinta-700 hover:underline">Correos de estos profesores ({profesores.length})</summary>
            <textarea
              readOnly
              rows={3}
              aria-label="Correos de los profesores"
              className={`${campo} font-mono text-xs`}
              defaultValue={profesores.map((p) => p.correo).join(", ")}
            />
          </details>
        )}
      </Seccion>

      <Seccion
        id="alta"
        titulo="Agregar usuario"
        subtitulo="Crea la cuenta con una contraseña temporal; compártela por un medio seguro. La persona puede cambiarla con “¿Olvidaste tu contraseña?”."
      >
        <Tarjeta>
          <form action={crearUsuario} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 lg:items-end">
            <input type="hidden" name="periodo" value={periodo} />
            <label className="text-sm">
              Tipo de cuenta
              <select name="tipo" className={campo} defaultValue="profesor">
                <option value="profesor">Profesor</option>
                <option value="alumno">Alumno</option>
              </select>
            </label>
            <label className="text-sm">
              Nombre completo
              <input name="nombre" required minLength={3} maxLength={120} className={campo} />
            </label>
            <label className="text-sm">
              Correo
              <input name="correo" type="email" required className={campo} />
            </label>
            <label className="text-sm">
              Contraseña temporal
              <input name="clave" type="text" required minLength={6} autoComplete="off" placeholder="8+ profesor, 6+ alumno" className={campo} />
            </label>
            <label className="text-sm">
              Créditos de prueba <span className="text-slate-500">(solo profesor)</span>
              <input name="creditos" type="number" min={0} step={1} placeholder={String(prueba)} className={campo} />
            </label>
            <label className="text-sm">
              Matrícula <span className="text-slate-500">(solo alumno)</span>
              <input name="matricula" maxLength={20} className={campo} />
            </label>
            <div className="lg:col-span-3">
              <Boton type="submit">Crear cuenta</Boton>
            </div>
          </form>
        </Tarjeta>
      </Seccion>

      <Seccion
        id="alumnos"
        titulo="Alumnos con cuenta"
        subtitulo={`Altas ${nombrePeriodo}. Borrar la cuenta quita su acceso y lo que guardó con ella; sigue en las listas de sus cursos.`}
      >
        <div className="overflow-x-auto rounded-xl bg-white shadow-sm ring-1 ring-slate-200">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className={th}>Alumno</th>
                <th className={th}>Fecha de alta</th>
                <th className={`${th} text-right`}>Cursos</th>
                <th className={`${th} text-right`}>Entregas</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {alumnos.length === 0 && (
                <tr>
                  <td className={`${td} text-slate-500`} colSpan={4}>
                    No hay alumnos con cuenta nueva en este periodo.
                  </td>
                </tr>
              )}
              {alumnos.map((a) => (
                <tr key={a.id}>
                  <td className={td}>
                    <span className="block font-medium">{a.nombre}</span>
                    <span className="block text-xs text-slate-500">{a.correo}</span>
                    <Borrar tipo="alumno" id={a.id} periodo={periodo} texto={`Sí, borrar la cuenta de ${a.nombre}. No se puede deshacer.`} />
                  </td>
                  <td className={`${td} text-xs text-slate-700`}>{fecha(a.creadoEn)}</td>
                  <td className={`${td} text-right tabular-nums`}>{entero(a.cursos)}</td>
                  <td className={`${td} text-right tabular-nums`}>{entero(a.entregas)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Seccion>
    </>
  );
}
