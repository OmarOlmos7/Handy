import { notFound } from "next/navigation";
import { salirAlumno } from "@/app/acciones-cuenta";
import Link from "next/link";
import { EntregarForm } from "@/components/entregar-form";
import { FormIngresoAlumno, FormRegistroAlumno } from "@/components/formularios-alumno";
import { ResponderActividad } from "@/components/responder-actividad";
import { Logo } from "@/components/ui";
import { actividadDe, grupoDe, leer } from "@/lib/almacen";
import { esDelProfesor } from "@/lib/cuentas";
import { textos, textosDeActividad } from "@/lib/i18n/servidor";
import { FichaInstrucciones, HojaRubrica, HojaWeb } from "@/components/ficha-instrucciones";
import { LOGO_ORIGINAL, srcLogoDeActividad } from "@/lib/logo";
import { qrDataUrl, urlBase } from "@/lib/qr";
import { datosResponsable } from "@/lib/legal/documentos";
import { primeraEntrega } from "@/lib/reenvio";
import { aperturaEnvio, cierreEntrega, estadoEnvio } from "@/lib/periodo";
import { fechaHoraLarga } from "@/lib/resultados";
import { formato } from "@/lib/i18n/idiomas";
import { actividadDeVersion, letrasVersiones, versionValida } from "@/lib/versiones";
import { esPlataforma, reactivosParaAlumno, recursosParaAlumno, versionDeAlumno } from "@/lib/plataforma";
import { intentoDe, intentosDe, intentosDeEntrega, primeraVersion, puedeOtroIntento, reactivosUnIntento, unSoloIntento, versionDelIntento } from "@/lib/intentos";
import { alumnoActual, matriculaEnCurso, profesorActual } from "@/lib/sesion";
import { CronometroActividad } from "@/components/cronometro-actividad";
import { CronometroPlataforma } from "@/components/cronometro-plataforma";
import { MaterialContenido } from "@/components/material-contenido";
import { ReactivosWeb } from "@/components/hoja-actividad";
import { IconoDescargar } from "@/components/iconos";
import { esCuestionarioContenido, esSoloMaterial, seRespondeEnApp } from "@/lib/contenido";
import { permiteEntrega, reactivosConArchivo } from "@/lib/alta-reactivos";
import { esEnEquipo } from "@/lib/equipos-actividad";

// Página pública del QR. El alumno entra con su correo y clave de acceso (o crea su cuenta
// aquí la primera vez) y la entrega queda en el curso del profesor dueño de la actividad.
export default async function Entregar({ params, searchParams }: PageProps<"/entregar/[id]">) {
  const { id } = await params;
  // m y n rellenan el formulario cuando el profesor sube las hojas de un alumno.
  // v: versión de la hoja que trae el QR (A, B…).
  // intento=nuevo: el alumno ya calificado empieza otro intento (si la actividad lo permite).
  const { m, n, v, error, crear, intento } = await searchParams;
  const db = await leer();
  const actividad = actividadDe(db, id);
  const grupo = actividad && grupoDe(db, actividad.grupoId);
  if (!actividad || !grupo) notFound();
  const profesor = await profesorActual();
  const comoProfesor = Boolean(profesor && esDelProfesor(db, id, profesor.id));
  const alumno = comoProfesor ? undefined : await alumnoActual();
  // Si el alumno ya entregó, el formulario le ofrece reenviar (o le dice que ya no se puede).
  const matricula = matriculaEnCurso(alumno, grupo.id);
  const entrega = matricula ? db.entregas.find((e) => e.actividadId === id && e.matricula === matricula && e.estado !== "sin_entregar") : undefined;
  const primera = entrega && primeraEntrega(entrega);
  const { t, locale } = await textos();
  const recepcion = estadoEnvio(actividad);
  // La ficha va en el idioma de la actividad, como la hoja impresa.
  const { t: tf, locale: localeFicha } = await textosDeActividad(actividad);
  const duenio = grupo.profesorId ? db.profesores.find((p) => p.id === grupo.profesorId) : undefined;
  const logo = srcLogoDeActividad(id, duenio?.config);
  // 1. La actividad completa: en una hoja impresa o manuscrita el alumno ve aquí los problemas
  // (de su versión) antes de entregar; en plataforma los responde en la sección de entrega.
  // Manuscrita con intentos: ya calificada, el alumno puede hacer otro intento con la siguiente
  // versión de la hoja (cada intento es una versión distinta, nunca una que ya contestó).
  const calificadaHoja = !esPlataforma(actividad) && Boolean(entrega && (entrega.estado === "evaluada" || entrega.estado === "aprobada"));
  const totalHoja = calificadaHoja ? intentosDeEntrega(actividad, entrega) : 1;
  const otroIntentoHoja = Boolean(alumno && calificadaHoja && puedeOtroIntento(actividad, entrega));
  const nuevoHoja = otroIntentoHoja && intento === "nuevo";
  const numeroHoja = entrega ? intentoDe(entrega) + (nuevoHoja ? 1 : 0) : 1;
  const versionNuevoHoja = nuevoHoja ? (versionDelIntento(actividad, primeraVersion(entrega!), numeroHoja) ?? "A") : undefined;
  const versionAlumno = actividad.versiones?.length
    ? (versionNuevoHoja ?? versionValida(actividad, v) ?? entrega?.version ?? (alumno ? versionDeAlumno(actividad, grupo, matricula ?? alumno.matricula) : undefined) ?? "A")
    : undefined;
  // Con la recepción cerrada, el alumno ya no responde en plataforma: los problemas quedan en la
  // ficha solo para leerlos (sin cuadros ni respuestas), como en una hoja impresa.
  const cerradaAlumno = recepcion === "cerrado" && !comoProfesor;
  const conProblemas = (!esPlataforma(actividad) || cerradaAlumno) && !actividad.contenido && actividad.reactivos.length > 0;
  // Actividad en equipo: quién entregó por el equipo (si fue un compañero) y los compañeros anotados.
  const nombreDe = (mat: string) => grupo.alumnos.find((a) => a.matricula === mat)?.nombre || mat;
  const entregoPor = entrega?.equipoDe && !comoProfesor ? nombreDe(entrega.equipoDe) : undefined;
  const integrantesPrevios = (entrega?.equipo ?? []).join(", ");
  const vistaEntrega = entregoPor ? (
        <div className="space-y-3 rounded-xl bg-emerald-50 px-4 py-4 text-sm text-emerald-900 ring-1 ring-emerald-200">
          <p className="font-semibold">👥 {formato(t.altaReactivos.equipo.entregoPor, { nombre: entregoPor })}</p>
          <p>{formato(t.altaReactivos.equipo.integrantes, { lista: [entrega!.equipoDe!, ...(db.entregas.find((e) => e.actividadId === id && e.matricula === entrega!.equipoDe)?.equipo ?? [])].map(nombreDe).join(", ") })}</p>
          {(entrega!.estado === "evaluada" || entrega!.estado === "aprobada") && (
            <Link href={`/alumno/reporte/${id}`} className="inline-block rounded-lg bg-tinta-600 px-4 py-2 font-semibold text-white hover:bg-tinta-700">
              {t.alumno.responder.verRetro}
            </Link>
          )}
        </div>
      ) : actividad.entregasSuspendidas && !comoProfesor ? (
        <p className="rounded-xl bg-error-suave px-4 py-4 text-sm font-medium text-error">{t.alumno.entregar.suspendidas}</p>
      ) : recepcion === "proximo" && !comoProfesor ? (
        <p className="rounded-xl bg-tinta-50 px-4 py-4 text-sm font-medium text-tinta-700 ring-1 ring-tinta-200">
          {formato(t.alumno.entregar.proximo, { f: fechaHoraLarga(aperturaEnvio(actividad)!, locale) })}
        </p>
      ) : cerradaAlumno ? (
        <div className="space-y-2 rounded-xl bg-error-suave px-4 py-4 text-sm text-error">
          <p className="font-medium">{formato(t.alumno.entregar.cerrado, { f: fechaHoraLarga(cierreEntrega(actividad)!, locale) })}</p>
          <p>📖 {t.alumno.entregar.soloLectura}</p>
          {entrega && (entrega.estado === "evaluada" || entrega.estado === "aprobada") && (
            <Link href={`/alumno/reporte/${id}`} className="inline-block rounded-lg bg-tinta-600 px-4 py-2 font-semibold text-white hover:bg-tinta-700">
              {t.alumno.responder.verRetro}
            </Link>
          )}
        </div>
      ) : (
        <div>
          {cierreEntrega(actividad) && (
            <p className="mb-4 rounded-lg bg-tinta-50 px-3 py-2 text-sm font-medium text-tinta-700 ring-1 ring-tinta-200">
              {formato(t.alumno.entregar.hasta, { f: fechaHoraLarga(cierreEntrega(actividad)!, locale) })}
            </p>
          )}
          {esPlataforma(actividad) ? (
            <EnPlataforma />
          ) : calificadaHoja && totalHoja > 1 && !nuevoHoja && !comoProfesor ? (
            <IntentosHoja />
          ) : (
          <>
          {nuevoHoja && (
            <p className="mb-4 rounded-lg bg-emerald-50 px-3 py-2 text-sm font-medium text-emerald-800 ring-1 ring-emerald-200">
              🔁 {formato(t.alumno.entregar.intentoHoja, { k: numeroHoja, n: totalHoja, v: versionNuevoHoja ?? "A" })}
            </p>
          )}
          <EntregarForm
            enHoja
            volverA={comoProfesor ? undefined : `/alumno/cursos/${grupo.id}`}
            actividadId={id}
            titulo={actividad.titulo}
            correoPrivacidad={datosResponsable(process.env).correo}
            modo={comoProfesor ? "profesor" : alumno ? "sesion" : "nuevo"}
            automatica={Boolean(actividad.rubricaConfirmada)}
            matriculaInicial={typeof m === "string" ? m : undefined}
            nombreInicial={typeof n === "string" ? n : undefined}
            versiones={actividad.versiones?.length ? letrasVersiones(actividad) : undefined}
            permite={permiteEntrega(actividad)}
            reactivosArchivo={reactivosConArchivo(actividad).map((r) => r.numero)}
            reactivosVoz={reactivosConArchivo(actividad).filter((r) => r.grabacion).map((r) => r.numero)}
            enEquipo={esEnEquipo(actividad)}
            integrantesIniciales={integrantesPrevios}
            versionInicial={versionValida(actividad, v) ?? (actividad.versiones?.length ? (entrega?.version ?? "A") : undefined)}
            nuevoIntento={versionNuevoHoja}
            previa={
              entrega && primera && !nuevoHoja
                ? { primeraEntregaEn: primera, paginas: entrega.paginasRecibidas, evaluada: entrega.estado === "evaluada" || entrega.estado === "aprobada" }
                : undefined
            }
          />
          </>
          )}
        </div>
      );
  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-6">
      {/* Esta página queda fuera del marco del alumno: aquí también cuenta su tiempo en la plataforma. */}
      {alumno && <CronometroPlataforma />}
      {/* Con el logo propio del profesor en la ficha, el de iEureka eskola queda arriba y pequeño. */}
      {logo !== LOGO_ORIGINAL && <Logo />}
      {/* Al inicio, la descarga de la actividad en PDF para imprimirla o trabajarla en digital
          (para el alumno del curso y el profesor; sin sesión no hay a quién dársela). */}
      {(comoProfesor || matricula) && (
        <div className={`mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-white px-4 py-3 shadow-sm ring-1 ring-slate-200 ${logo !== LOGO_ORIGINAL ? "mt-4" : ""}`}>
          <p className="text-sm text-slate-600">{t.alumno.entregar.descargarNota}</p>
          <a
            href={`/api/actividades/${id}/pdf${comoProfesor && versionAlumno ? `?v=${versionAlumno}` : nuevoHoja ? "?intento=nuevo" : ""}`}
            className="inline-flex items-center gap-2 rounded-lg bg-tinta-600 px-4 py-2 text-sm font-semibold text-white hover:bg-tinta-700"
          >
            <IconoDescargar /> {t.alumno.entregar.descargar}
          </a>
        </div>
      )}
      <div className={logo !== LOGO_ORIGINAL && !(comoProfesor || matricula) ? "mt-4" : ""}>
        <FichaInstrucciones
          actividad={actividad}
          curso={`${grupo.materia} · ${grupo.nombre}`}
          t={tf}
          locale={localeFicha}
          logo={logo}
          qrSrc={await qrDataUrl(`${await urlBase()}/entregar/${id}`)}
          qrEnCelular={false}
          version={conProblemas ? versionAlumno : undefined}
          sinCriterios
          problemas={conProblemas ? <ReactivosWeb actividad={actividadDeVersion(actividad, versionAlumno)} /> : undefined}
        />
      </div>
      {/* 2. Apoyos: el material de la actividad (PDF, Word, PowerPoint, video…) en su hoja. */}
      {actividad.contenido && actividad.contenido.anexos.length > 0 && (
        <HojaWeb className="hoja-apoyos mt-5" antetitulo={tf.contenido.ficha.apoyosTitulo} titulo={tf.contenido.ficha.apoyosSubtitulo}>
          <MaterialContenido
            instrucciones={[]}
            anexos={actividad.contenido.anexos}
            entrega={actividad.contenido.entrega}
            sinSesion={!comoProfesor && !matricula}
            sinTitulo
          />
        </HojaWeb>
      )}
      {/* 3. Rúbrica con la que se evaluará: criterios y puntos, sin respuestas. */}
      <div className="mt-5">
        <HojaRubrica actividad={actividad} t={tf} />
      </div>
      {/* 4. Entrega al final (el contenido solo para consultar no se entrega). */}
      {alumno && !esSoloMaterial(actividad) && !cerradaAlumno && (
        <div className="mt-5 flex items-center justify-between gap-3 rounded-xl bg-tinta-50 px-4 py-3 text-sm">
          <span>
            {t.alumno.entregar.entregasComo} <strong>{alumno.nombre}</strong>
            <span className="block text-xs text-slate-500">{alumno.correo}</span>
          </span>
          <form action={salirAlumno}>
            <button type="submit" className="text-xs text-tinta-700 underline">
              {t.alumno.entregar.noEresTu}
            </button>
          </form>
        </div>
      )}
      {/* La entrega va al final, en una hoja del mismo ancho que la actividad; en plataforma el
          alumno ya responde sobre la actividad misma. */}
      {esSoloMaterial(actividad) ? null : esPlataforma(actividad) && !actividad.contenido ? (
        <div className="mt-5">{vistaEntrega}</div>
      ) : (
        <HojaWeb className="hoja-entrega mt-5" antetitulo={tf.contenido.ficha.entregaTitulo} titulo={actividad.titulo}>
          {vistaEntrega}
        </HojaWeb>
      )}
    </main>
  );

  // Manuscrita ya calificada con más intentos: cuántos lleva y el botón para el siguiente (otra versión).
  function IntentosHoja() {
    const tr = t.alumno.responder;
    if (!entrega) return null;
    const quedan = totalHoja - intentoDe(entrega);
    return (
      <div className="space-y-4 text-sm">
        <p className="font-semibold">{t.alumno.formulario.yaEntregaste}</p>
        <p className="text-slate-600">{t.alumno.entregar.yaEntregasteHoja}</p>
        <p className="rounded-lg bg-tinta-50 px-3 py-2 text-tinta-800">
          🔁 {formato(tr.intento, { k: intentoDe(entrega), n: totalHoja })} · {quedan <= 0 ? tr.sinIntentos : quedan === 1 ? tr.quedaIntento : formato(tr.quedanIntentos, { n: quedan })}
        </p>
        <div className="flex flex-wrap gap-3">
          {otroIntentoHoja && (
            <Link href={`/entregar/${id}?intento=nuevo`} className="rounded-lg bg-emerald-600 px-4 py-2 font-semibold text-white hover:bg-emerald-700">
              🔁 {tr.nuevoIntento}
            </Link>
          )}
          <Link href={`/alumno/reporte/${id}`} className="rounded-lg bg-tinta-600 px-4 py-2 font-semibold text-white hover:bg-tinta-700">
            {tr.verRetro}
          </Link>
        </div>
      </div>
    );
  }

  // Actividad en plataforma: el alumno responde aquí con su sesión; el profesor ve la vista previa.
  function EnPlataforma() {
    const tr = t.alumno.responder;
    if (!actividad || !grupo) return null;
    if (comoProfesor) {
      const version = versionValida(actividad, v) ?? (actividad.versiones?.length ? "A" : undefined);
      const suya = actividadDeVersion(actividad, version);
      return (
        <ResponderActividad
          actividadId={id}
          reactivos={reactivosParaAlumno(suya)}
          recursos={recursosParaAlumno(actividad)}
          version={version}
          vistaPrevia
          evidenciaDigital={seRespondeEnApp(actividad) && !esCuestionarioContenido(actividad)}
          limiteMinutos={actividad.tiempoMinutos}
          intento={intentosDe(actividad) > 1 ? { n: 1, total: intentosDe(actividad) } : undefined}
          permite={permiteEntrega(actividad)}
          enEquipo={esEnEquipo(actividad)}
        />
      );
    }
    if (!alumno) {
      const err = typeof error === "string" ? error : undefined;
      const volver = `/entregar/${id}`;
      return (
        <div className="space-y-4">
          <p className="rounded-xl bg-tinta-50 px-4 py-3 text-sm text-tinta-700 ring-1 ring-tinta-200">{tr.iniciaSesion}</p>
          {crear === "1" ? (
            <FormRegistroAlumno t={t} error={err} ingreso={volver} volver={volver} />
          ) : (
            <FormIngresoAlumno t={t} error={err} registro={`${volver}?crear=1`} volver={volver} />
          )}
        </div>
      );
    }
    const calificada = entrega && (entrega.estado === "evaluada" || entrega.estado === "aprobada");
    const total = intentosDeEntrega(actividad, entrega);
    const otroIntento = puedeOtroIntento(actividad, entrega);
    if (calificada && !(otroIntento && intento === "nuevo")) {
      const quedan = total - intentoDe(entrega);
      return (
        <div className="space-y-4 rounded-xl bg-white p-6 text-sm shadow-sm ring-1 ring-slate-200">
          <p className="font-semibold">{tr.yaRespondiste}</p>
          <p className="text-slate-600">{tr.calificadas}</p>
          {total > 1 && (
            <p className="rounded-lg bg-tinta-50 px-3 py-2 text-tinta-800">
              🔁 {formato(tr.intento, { k: intentoDe(entrega), n: total })} · {quedan <= 0 ? tr.sinIntentos : quedan === 1 ? tr.quedaIntento : formato(tr.quedanIntentos, { n: quedan })}
            </p>
          )}
          <div className="flex flex-wrap gap-3">
            {otroIntento && (
              <Link href={`/entregar/${id}?intento=nuevo`} className="rounded-lg bg-emerald-600 px-4 py-2 font-semibold text-white hover:bg-emerald-700">
                🔁 {tr.nuevoIntento}
              </Link>
            )}
            <Link href={`/alumno/reporte/${id}`} className="rounded-lg bg-tinta-600 px-4 py-2 font-semibold text-white hover:bg-tinta-700">
              {tr.verRetro}
            </Link>
            <Link href="/alumno" className="rounded-lg px-4 py-2 font-semibold text-tinta-700 ring-1 ring-tinta-200 hover:bg-tinta-50">
              {tr.misActividades}
            </Link>
          </div>
        </div>
      );
    }
    // Cada alumno responde siempre su misma versión (por su lugar en la lista del grupo); en un
    // intento nuevo, la siguiente versión. Falso/verdadero y sí/no se responden una sola vez.
    const nuevo = Boolean(calificada && entrega);
    const numero = entrega ? intentoDe(entrega) + (nuevo ? 1 : 0) : 1;
    const version = nuevo ? versionDelIntento(actividad, primeraVersion(entrega!), numero) : (entrega?.version ?? versionDeAlumno(actividad, grupo, matricula ?? alumno.matricula));
    const suya = actividadDeVersion(actividad, version);
    const conFijos = numero > 1;
    return (
      <div className="space-y-4">
        {entrega && !nuevo && (
          <p className="rounded-xl bg-aviso-suave px-4 py-3 text-sm text-aviso">
            <strong>{tr.yaRespondiste}</strong> {tr.puedesCambiar}
          </p>
        )}
        <ResponderActividad
          actividadId={id}
          reactivos={reactivosParaAlumno(suya).filter((r) => !conFijos || !unSoloIntento(r.tipo))}
          recursos={recursosParaAlumno(actividad)}
          version={actividad.versiones?.length ? (version ?? "A") : undefined}
          evidenciaDigital={seRespondeEnApp(actividad) && !esCuestionarioContenido(actividad)}
          limiteMinutos={actividad.tiempoMinutos}
          intento={total > 1 ? { n: numero, total } : undefined}
          nuevoIntento={nuevo}
          permite={permiteEntrega(actividad)}
          enEquipo={esEnEquipo(actividad)}
          integrantesIniciales={integrantesPrevios}
          fijos={conFijos ? reactivosUnIntento(actividad) : undefined}
        />
        {matricula && <CronometroActividad actividadId={id} />}
      </div>
    );
  }
}
