import { salirAlumno } from "@/app/acciones-cuenta";
import { BarraApp } from "@/components/barra-app";
import { GuiaPrimerIngreso } from "@/components/guia-primer-ingreso";
import { CronometroPlataforma } from "@/components/cronometro-plataforma";
import { leer } from "@/lib/almacen";
import { sinLeerAlumno } from "@/lib/avisos";
import { ahoraEnMexico } from "@/lib/asesorias";
import { invitacionesNuevas } from "@/lib/eventos-calendario";
import { formato } from "@/lib/i18n/idiomas";
import { textos } from "@/lib/i18n/servidor";
import { alumnoActual } from "@/lib/sesion";

export default async function LayoutAlumno({ children }: LayoutProps<"/alumno">) {
  const alumno = await alumnoActual();
  const { idioma, t } = await textos();
  const tm = t.marco.menu;
  // Avisos sin leer en todos sus cursos (van junto a la pestaña Avisos).
  const db = alumno ? await leer() : undefined;
  const avisos = db?.avisos ?? [];
  const sinLeer = alumno ? alumno.cursos.reduce((s, c) => s + sinLeerAlumno(avisos, c.grupo.id, c.alumno.matricula), 0) : 0;
  // Invitaciones a eventos que aún no ve: aviso rojo en el ícono de Calendario.
  const invitaciones = alumno
    ? invitacionesNuevas(db?.eventosCalendario ?? [], { tipo: "alumno", id: alumno.id, cursos: alumno.cursos.map((c) => ({ grupoId: c.grupo.id, matricula: c.alumno.matricula })) }, ahoraEnMexico().fecha)
    : 0;
  return (
    <>
      {/* Tiempo en la plataforma (solo con sesión): cuenta en cualquier página del alumno. */}
      {alumno && <CronometroPlataforma />}
      <BarraApp
        enlaces={[
          // Homologado con el profesor: Panel primero y luego Herramientas, con su línea y rótulo.
          { href: "/alumno", texto: t.barra.misActividades, exacto: true, icono: "panel" },
          ...(alumno
            ? [
                { href: "/alumno/calendario", texto: t.asesorias.calendario.titulo, icono: "calendario" as const, guiaSeccion: "herramientas", aviso: invitaciones, avisoTexto: formato(t.asesorias.calendario.avisoMenu, { n: invitaciones }), seccion: tm.herramientas, compacto: true },
                { href: "/alumno/avisos", texto: sinLeer ? `${t.barra.avisos} (${sinLeer})` : t.barra.avisos, icono: "avisos" as const, seccion: tm.herramientas, compacto: true },
                { href: "/alumno/asesorias", texto: t.tableroAlumno.menu.asesorias, icono: "asesorias" as const, seccion: tm.herramientas, compacto: true },
                { href: "/alumno/calificaciones", texto: t.tableroAlumno.menu.calificaciones, icono: "calificaciones" as const, seccion: tm.herramientas, compacto: true },
              ]
            : []),
        ]}
        usuario={alumno ? { nombre: alumno.nombre, tipo: t.barra.tipos[alumno.tipo], rol: alumno.correo } : { nombre: t.barra.alumno, rol: t.barra.sinSesion }}
        idioma={{ actual: idioma, etiqueta: t.comun.idioma }}
        ayuda="/alumno/ayuda"
        configuracion={alumno ? "/alumno/configuracion" : undefined}
        textoConfiguracion={t.ajustesAlumno.titulo}
        salir={alumno ? { accion: salirAlumno, texto: t.comun.salir } : undefined}
      >
        {children}
      </BarraApp>
      {/* Guía de primer ingreso (se apaga o se enciende en Ajustes). */}
      {alumno && (
        <GuiaPrimerIngreso
          rol="alumno"
          activa={!!alumno.guia}
          hayCurso={alumno.cursos.some(({ grupo }) => !db?.cuentasAlumno.find((c) => c.id === alumno.id)?.archivados?.[grupo.id])}
          textoAjustes="Ajustes (engrane)"
        />
      )}
    </>
  );
}
