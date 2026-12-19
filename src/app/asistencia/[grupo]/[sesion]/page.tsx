import type { Metadata } from "next";
import type { ReactNode } from "react";
import Link from "next/link";
import { LeyendaAsistencia } from "@/components/asistencia";
import { RegistrarAsistenciaQr } from "@/components/asistencia-alumno";
import { FormIngresoAlumno, FormRegistroAlumno } from "@/components/formularios-alumno";
import { Logo } from "@/components/ui";
import { grupoDe, leer } from "@/lib/almacen";
import { ahoraEnMexico } from "@/lib/asesorias";
import { fechaCorta } from "@/lib/asesorias-vista";
import { horaTexto, leerIdSesion, registroDe } from "@/lib/asistencia";
import { leerQrAsistencia } from "@/lib/firma-asistencia";
import { textos } from "@/lib/i18n/servidor";
import { alumnoActual, matriculaEnCurso, profesorActual } from "@/lib/sesion";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await textos();
  return { title: t.asistencia.alumnoQr.meta };
}

const texto = (v: string | string[] | undefined) => (typeof v === "string" ? v : undefined);

/**
 * Página que abre el QR de asistencia del salón. El alumno entra con su cuenta (o la crea) y
 * registra su asistencia con un botón. El QR caduca a los pocos minutos.
 */
export default async function AsistenciaQr({ params, searchParams }: PageProps<"/asistencia/[grupo]/[sesion]">) {
  const { grupo: grupoId, sesion } = await params;
  const q = await searchParams;
  const { t, locale } = await textos();
  const tq = t.asistencia.alumnoQr;
  const firma = { f: texto(q.f), r: texto(q.r), e: texto(q.e), s: texto(q.s) };
  const lectura = leerQrAsistencia(grupoId, sesion, firma);
  const s = leerIdSesion(sesion);
  const db = await leer();
  const grupo = grupoDe(db, grupoId);
  const volver = `/asistencia/${grupoId}/${sesion}?${new URLSearchParams(Object.entries(firma).filter((x): x is [string, string] => Boolean(x[1])))}`;

  let contenido: ReactNode;
  if (!lectura.ok || !s || !grupo) {
    contenido = <Aviso tipo="error">{lectura.ok || lectura.motivo === "invalido" || !grupo ? tq.invalido : tq.vencido}</Aviso>;
  } else if (s.fecha !== ahoraEnMexico().fecha) {
    contenido = <Aviso tipo="error">{tq.otroDia}</Aviso>;
  } else {
    const alumno = await alumnoActual();
    const matricula = matriculaEnCurso(alumno, grupo.id);
    const yaQr = matricula ? registroDe(db.asistencias ?? [], grupo.id, s.fecha, s.inicio) : undefined;
    const marca = yaQr?.qr?.some((x) => x.matricula === matricula) ? yaQr.marcas.find((m) => m.matricula === matricula)?.estado : undefined;
    const error = texto(q.error);
    if (!alumno) {
      const profesor = await profesorActual();
      contenido = (
        <>
          {profesor && <Aviso tipo="info">{tq.esProfesor}</Aviso>}
          <p className="mb-3 text-sm text-slate-700">{tq.entra}</p>
          {texto(q.crear) === "1" ? (
            <FormRegistroAlumno t={t} error={error} ingreso={volver} volver={volver} />
          ) : (
            <FormIngresoAlumno t={t} error={error} registro={`${volver}&crear=1`} volver={volver} boton={t.comun.ingresar} />
          )}
        </>
      );
    } else if (!matricula) {
      contenido = (
        <Aviso tipo="error">
          {tq.noInscrito}{" "}
          <Link href="/alumno" className="font-medium underline">
            {tq.irPanel}
          </Link>
        </Aviso>
      );
    } else {
      contenido = <RegistrarAsistenciaQr grupoId={grupo.id} sesion={sesion} firma={firma} nombre={alumno.nombre} marcaPrevia={marca} />;
    }
  }

  const dia = s ? t.asistencia.dias[(new Date(`${s.fecha}T12:00:00Z`).getUTCDay() + 6) % 7] : "";
  return (
    <main className="mx-auto w-full max-w-md flex-1 px-4 py-8">
      <Logo />
      <div className="mt-6 rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
        <p className="text-xs font-medium tracking-wide text-tinta-700 uppercase">📱 {tq.titulo}</p>
        {grupo && s && lectura.ok && (
          <>
            <h1 className="mt-1 text-lg font-semibold text-slate-900">
              {grupo.materia} · {grupo.nombre}
            </h1>
            <p className="text-sm text-slate-600">
              {dia} {fechaCorta(s.fecha, locale)} · {horaTexto(s.inicio)}–{horaTexto(lectura.datos.fin)}
            </p>
          </>
        )}
        <div className="mt-4">{contenido}</div>
        {/* Nomenclatura de los colores, para que el alumno sepa qué significa cada uno. */}
        <LeyendaAsistencia estados={t.asistencia.estados} className="mt-4 justify-center border-t border-slate-100 pt-3" />
      </div>
    </main>
  );
}

function Aviso({ tipo, children }: { tipo: "error" | "info"; children: ReactNode }) {
  return (
    <p className={`mb-3 rounded-xl px-4 py-3 text-sm font-medium ${tipo === "error" ? "bg-error-suave text-error" : "bg-tinta-50 text-tinta-800 ring-1 ring-tinta-100"}`}>
      {children}
    </p>
  );
}
