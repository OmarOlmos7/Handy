import { after } from "next/server";
import { salirProfesor } from "@/app/acciones-cuenta";
import { BarraApp } from "@/components/barra-app";
import { GuiaPrimerIngreso } from "@/components/guia-primer-ingreso";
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
          { href: "/profesor", texto: t.barra.misActividades, exacto: true, icono: "panel" },
          { href: "/profesor/agenda", texto: t.asesorias.calendario.titulo, icono: "calendario", guiaSeccion: "herramientas", aviso: nuevosCalendario, avisoTexto: formato(t.asesorias.calendario.avisoMenu, { n: nuevosCalendario }), seccion: tm.herramientas, compacto: true },
          { href: "/profesor/avisos", texto: sinLeer ? `${t.barra.avisos} (${sinLeer})` : t.barra.avisos, icono: "avisos", seccion: tm.herramientas, compacto: true },
          // Asesorías de todos sus cursos (en el curso, el botón de la tarjeta lleva a las de ese curso).
          { href: "/profesor/asesorias", texto: t.asesorias.meta, icono: "asesorias", seccion: tm.herramientas, compacto: true },
          { href: "/profesor/temporizador", texto: tm.temporizador, icono: "temporizador", seccion: tm.herramientas, compacto: true },
          // Encuestas en vivo con QR (antes "Consultas"; las contestan los alumnos desde su teléfono).
          // Encuestas y Juega con Pascal solos en el 2.º renglón, en las columnas 2 y 3: centrados (pedido de Omar, 2026-12-26).
          { href: "/profesor/consultas", texto: t.consultas.menu, icono: "consultas", seccion: tm.herramientas, compacto: true, columna: 2 },
          // Juega con Pascal: concurso de preguntas en vivo con carrera hacia la portería y podio.
          { href: "/profesor/juegos", texto: "Juega con Pascal", icono: "juego", seccion: tm.herramientas, compacto: true },
          // Antes de Crear queda el hueco de la sección Alumnos del curso (solo dentro de un curso).
          { href: "/profesor/actividades/nueva", texto: t.barra.nuevaActividad, destacado: true, icono: "nueva", guia: "nueva-actividad", guiaSeccion: "crear", seccion: tm.crear, ranuraAntes: true, compacto: true },
          // Planeación con IA (ícono de tabla) en el 2.º lugar, donde estaba Proyecto (pedido de Omar, 2026-12-15).
          { href: "/profesor/planeacion", texto: t.planeacion.menu, icono: "ia", guia: "planeacion", seccion: tm.crear, compacto: true },
          { href: "/profesor/grupos/nuevo", texto: t.barra.nuevoCurso, icono: "curso", guia: "nuevo-curso", seccion: tm.crear, compacto: true },
          // La lista de asignaturas queda a un paso (migas de "Nueva asignatura"); se marca en toda la sección.
          { href: "/profesor/asignaturas/nueva", texto: tm.nuevaAsignatura, icono: "asignaturas", guia: "nueva-asignatura", seccion: tm.crear, compacto: true, activoEn: "/profesor/asignaturas" },
          // Nuevo proyecto solo en el segundo renglón, centrado en la franja.
          { href: "/profesor/proyectos/nuevo", texto: tm.nuevoProyecto, icono: "proyecto", guia: "nuevo-proyecto", seccion: tm.crear, compacto: true, centrado: true },
          ...(esAdmin(profesor.correo) ? [{ href: "/admin", texto: t.barra.administracion, icono: "admin" as const, seccion: t.barra.administracion }] : []),
        ]}
        usuario={{ nombre: profesor.nombre, tipo: t.barra.tipos[profesor.tipo], rol: profesor.correo }}
        ayuda="/profesor/ayuda"
        configuracion="/profesor/configuracion"
        logo={srcLogo(profesor.config)}
        textoConfiguracion={t.comun.configuracion}
        salir={{ accion: salirProfesor, texto: t.comun.salir }}
      >
        {children}
      </BarraApp>
      {/* Guía de primer ingreso: cuadros paso a paso sobre la cortina de humo (se apaga en Configuración). */}
      <GuiaPrimerIngreso rol="profesor" activa={profesor.guia} hayCurso={db.grupos.some((g) => !g.archivado)} textoAjustes="Configuración (engrane)" />
    </ProveedorTextos>
  );
}
