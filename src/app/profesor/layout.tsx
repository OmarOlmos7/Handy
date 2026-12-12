import { after } from "next/server";
import { salirProfesor } from "@/app/acciones-cuenta";
import { BarraApp } from "@/components/barra-app";
import { IdiomaDocumento } from "@/components/idioma-documento";
import { PermisoArchivos } from "@/components/permiso-archivos";
import { ProveedorTextos } from "@/components/proveedor-textos";
import { esAdmin } from "@/lib/admin";
import { mantenimiento } from "@/lib/archivo";
import { pendientesPorReanudar } from "@/lib/espera-creditos";
import { reanudarEvaluaciones } from "@/lib/reanudar-evaluaciones";
import { srcLogo } from "@/lib/logo";
import { LECTOR_PROFESOR, sinLeerPara } from "@/lib/avisos";
import { ahoraEnMexico } from "@/lib/asesorias";
import { asesoriasNuevas, invitacionesNuevas } from "@/lib/eventos-calendario";
import { formato } from "@/lib/i18n/idiomas";
import { idiomaPublico, textos } from "@/lib/i18n/servidor";
import { datosProfesor } from "@/lib/sesion";

export default async function LayoutProfesor({ children }: LayoutProps<"/profesor">) {
  const { profesor, db } = await datosProfesor();
  const { idioma, t, locale } = await textos();
  const tm = t.marco.menu;
  // Mensajes de alumnos sin leer en todos sus cursos (van junto a la pestaña Avisos).
  const sinLeer = (db.avisos ?? []).filter((a) => sinLeerPara(a, LECTOR_PROFESOR)).length;
  // Aviso rojo en Calendario: invitaciones a eventos y asesorías que pidieron sus alumnos, sin ver.
  const hoy = ahoraEnMexico().fecha;
  const nuevosCalendario = invitacionesNuevas(db.eventosCalendario ?? [], { tipo: "profesor", id: profesor.id }, hoy) + asesoriasNuevas(db.asesorias ?? [], profesor.id, hoy);
  // Archiva fotos y borra lo vencido sin frenar la página (como máximo cada 10 minutos).
  after(() => mantenimiento().catch((e) => console.error("Mantenimiento", e)));
  // Evaluaciones detenidas por falta de créditos: si ya hay saldo, se terminan solas.
  if (pendientesPorReanudar(db).has(profesor.id)) after(() => reanudarEvaluaciones(profesor.id).catch((e) => console.error("[evaluaciones] Reanudar", e)));
  return (
    <ProveedorTextos valor={{ idioma, t, locale }}>
      <IdiomaDocumento idioma={idioma} alSalir={await idiomaPublico()} />
      <PermisoArchivos nivel={1} />
      <BarraApp
        enlaces={[
          // Panel primero; luego Herramientas y Crear como cuadrícula de íconos con globo de nombre, cada grupo con su línea y rótulo.
          { href: "/profesor", texto: t.barra.panel, exacto: true, icono: "panel" },
          { href: "/profesor/agenda", texto: t.asesorias.calendario.titulo, icono: "calendario", aviso: nuevosCalendario, avisoTexto: formato(t.asesorias.calendario.avisoMenu, { n: nuevosCalendario }), seccion: tm.herramientas, compacto: true },
          { href: "/profesor/avisos", texto: sinLeer ? `${t.barra.avisos} (${sinLeer})` : t.barra.avisos, icono: "avisos", seccion: tm.herramientas, compacto: true },
          // Asesorías de todos sus cursos (en el curso, el botón de la tarjeta lleva a las de ese curso).
          { href: "/profesor/asesorias", texto: t.asesorias.meta, icono: "asesorias", seccion: tm.herramientas, compacto: true },
          { href: "/profesor/temporizador", texto: tm.temporizador, icono: "temporizador", seccion: tm.herramientas, compacto: true },
          // Antes de Crear queda el hueco de la sección Alumnos del curso (solo dentro de un curso).
          { href: "/profesor/actividades/nueva", texto: t.barra.nuevaActividad, destacado: true, icono: "nueva", seccion: tm.crear, ranuraAntes: true, compacto: true },
          // Planeación con IA: lee el programa y el libro, da de alta asignatura, curso y actividades por unidad.
          { href: "/profesor/planeacion", texto: t.planeacion.menu, icono: "ia", seccion: tm.crear, compacto: true },
          { href: "/profesor/proyectos/nuevo", texto: tm.nuevoProyecto, icono: "proyecto", seccion: tm.crear, compacto: true },
          { href: "/profesor/grupos/nuevo", texto: t.barra.nuevoCurso, icono: "curso", seccion: tm.crear, compacto: true },
          // La lista de asignaturas queda a un paso (migas de "Nueva asignatura"); se marca en toda la sección.
          { href: "/profesor/asignaturas/nueva", texto: tm.nuevaAsignatura, icono: "asignaturas", seccion: tm.crear, compacto: true, activoEn: "/profesor/asignaturas" },
          ...(esAdmin(profesor.correo) ? [{ href: "/admin", texto: t.barra.administracion, icono: "admin" as const, seccion: t.barra.administracion }] : []),
        ]}
        usuario={{ nombre: profesor.nombre, tipo: t.barra.tipos[profesor.tipo], rol: profesor.correo }}
        configuracion="/profesor/configuracion"
        logo={srcLogo(profesor.config)}
        textoConfiguracion={t.comun.configuracion}
        extra={
          <>
            <form action={salirProfesor}>
              <button type="submit" className="rounded-lg px-2 py-1 text-lg font-semibold text-tinta-700 hover:bg-tinta-50 hover:text-tinta-800">
                {t.comun.salir}
              </button>
            </form>
          </>
        }
      >
        {children}
      </BarraApp>
    </ProveedorTextos>
  );
}
