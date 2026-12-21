"use client";

// Herramientas de un curso en la franja izquierda, en grupos con línea y rótulo. Profesor, en el
// orden que pidió Omar (2026-12-14): Alumnos (Lista y Perfil de aprendizaje) y Administración del curso
// (Planeación, Actividades, Asistencia, Cuaderno, Analíticas, Rutas, Avance) entre Herramientas y
// Crear del menú general. El alumno tiene los mismos grupos con sus vistas. Lo que se crea (Nueva actividad, Nuevo proyecto…) está en el menú
// general "Crear", que desde un curso llega con ese curso elegido. Solo texto.
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import type { Diccionario } from "@/lib/i18n/diccionario";
import { IconoActividades, IconoAlumnos, IconoPlaneacion, IconoAsistencia, IconoCuaderno, IconoGrafica, IconoMapa, IconoMisActividades, IconoPerfilTrio, IconoRuta } from "./iconos";
import { CuadriculaIconos } from "./cuadricula-iconos";
import { IconoInsignias } from "./iconos-logros";
import { LateralMedio } from "./franja-lateral";
import { useTextos } from "./proveedor-textos";

/** Estilo de los enlaces del curso: solo texto con ícono, sin contorno de botón (como el menú general). */
export const claseEnlaceCurso = (activo: boolean) =>
  `flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm ${
    activo ? "bg-tinta-50 font-medium text-tinta-700" : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
  }`;

const claseRotulo = "border-t border-slate-200 px-3 pt-2 pb-1 text-[11px] font-semibold uppercase tracking-wide text-slate-400";

interface VistaCurso {
  href: string;
  texto: string;
  icono: ReactNode;
  /** Solo se marca en esta dirección exacta (la vista Actividades es la portada del curso). */
  exacto?: boolean;
}
interface GrupoCurso {
  titulo: string;
  vistas: VistaCurso[];
  /** En la franja izquierda va como cuadrícula de íconos con globo de nombre. */
  compacto?: boolean;
  /** Marca del grupo para la guía de primer ingreso (`data-guia`). */
  guia: string;
}

/**
 * Accesos del curso del profesor: primero Alumnos y luego Administración del curso (que abre con
 * Actividades: línea de tiempo del curso y del proyecto). Los usa la franja izquierda y el menú del teléfono.
 */
export function gruposCursoProfesor(t: Diccionario, grupoId: string, perfil: boolean): GrupoCurso[] {
  const tm = t.marco.curso;
  const tc = t.profesor.curso;
  const base = `/profesor/grupos/${grupoId}`;
  return [
    {
      titulo: tm.grupoAlumnos,
      guia: "alumnos-curso",
      compacto: true,
      vistas: [
        { href: `${base}/alumnos`, texto: tm.alumnos, icono: <IconoAlumnos /> },
        ...(perfil ? [{ href: `${base}/perfil`, texto: tm.perfil, icono: <IconoPerfilTrio /> }] : []),
      ],
    },
    {
      titulo: tm.administracion,
      guia: "administracion",
      compacto: true,
      vistas: [
        // Planeación académica del curso arriba de Actividades (pedido de Omar, 2026-12-12).
        { href: `${base}/planeacion`, texto: t.planeacion.curso.titulo, icono: <IconoPlaneacion /> },
        { href: base, texto: tm.actividades, icono: <IconoActividades />, exacto: true },
        { href: `${base}/asistencia`, texto: t.asistencia.boton, icono: <IconoAsistencia /> },
        { href: `${base}/cuaderno`, texto: tc.cuaderno, icono: <IconoCuaderno /> },
        // Analíticas justo debajo del cuaderno de calificaciones.
        { href: `${base}/analiticas`, texto: tc.analiticas, icono: <IconoGrafica /> },
        { href: `${base}/rutas`, texto: tm.ruta, icono: <IconoRuta /> },
        { href: `${base}/avance`, texto: tc.avanceTemario, icono: <IconoMapa /> },
        // Insignias, puntos y premios del grupo (tablero y catálogo).
        { href: `${base}/insignias`, texto: "Insignias y puntos", icono: <IconoInsignias /> },
      ],
    },
  ];
}

/**
 * Accesos del curso del alumno: primero Mi aprendizaje (Perfil de aprendizaje, Ruta, Mapa del temario
 * y Mis actividades) y luego Mi curso (Actividades, con su línea de tiempo y la del proyecto;
 * Asistencia, Cuaderno y Analíticas). Los usa la franja izquierda y el menú del teléfono.
 */
export function gruposCursoAlumno(t: Diccionario, grupoId: string, perfil: boolean): GrupoCurso[] {
  const tm = t.marco.curso;
  const tc = t.alumno.cursos;
  const base = `/alumno/cursos/${grupoId}`;
  return [
    // Mi aprendizaje va primero (pedido de Omar, 2026-12-05).
    {
      titulo: tm.miAprendizaje,
      guia: "mi-aprendizaje",
      compacto: true,
      // Orden que pidió Omar (2026-12-15): Perfil de aprendizaje, Ruta, Mapa del temario y Mis actividades.
      vistas: [
        ...(perfil ? [{ href: `${base}/perfil`, texto: t.perfil.boton, icono: <IconoPerfilTrio /> }] : []),
        { href: `${base}/ruta`, texto: t.ruta.boton, icono: <IconoRuta /> },
        { href: `${base}/mapa`, texto: tc.mapa, icono: <IconoMapa /> },
        { href: `${base}/autoestudio`, texto: t.autoestudio.tabla.ver, icono: <IconoMisActividades /> },
        // Su marcador personal: puntos, insignias y premios con Pascal.
        { href: `${base}/insignias`, texto: "Mis insignias", icono: <IconoInsignias /> },
      ],
    },
    {
      titulo: tm.miCurso,
      guia: "mi-curso",
      compacto: true,
      vistas: [
        { href: base, texto: tm.actividades, icono: <IconoActividades />, exacto: true },
        // Su propia asistencia, justo debajo de Actividades.
        { href: `${base}/asistencia`, texto: t.asistencia.boton, icono: <IconoAsistencia /> },
        { href: `${base}/cuaderno`, texto: tc.cuaderno, icono: <IconoCuaderno /> },
        { href: `${base}/analiticas`, texto: tc.analiticas, icono: <IconoGrafica /> },
      ],
    },
  ];
}

function useActiva() {
  const ruta = usePathname();
  return (v: VistaCurso) => (v.exacto ? ruta === v.href : ruta === v.href || ruta.startsWith(`${v.href}/`));
}

/** Grupos con línea y rótulo en la franja izquierda (solo texto, como el menú general). */
function FranjaCurso({ grupos, enMenu = false }: { grupos: GrupoCurso[]; enMenu?: boolean }) {
  const activa = useActiva();
  return (
    <div className={enMenu ? "!mt-2 space-y-2" : "space-y-2"}>
      {grupos.map((g, i) => (
        <nav key={g.titulo} aria-label={g.titulo} data-guia={g.guia} className="space-y-0.5">
          {/* El primer grupo ya queda bajo la línea del menú general (salvo a media franja, que lleva la suya). */}
          <p className={i === 0 && !enMenu ? claseRotulo.replace("border-t border-slate-200 ", "").replace("pt-2", "pt-0") : claseRotulo}>{g.titulo}</p>
          {g.compacto ? (
            <CuadriculaIconos centrar iconos={g.vistas.map((v) => ({ href: v.href, texto: v.texto, icono: v.icono, activo: activa(v) }))} />
          ) : (
            g.vistas.map((v) => (
              <Link key={v.href} href={v.href} aria-current={activa(v) ? "page" : undefined} className={claseEnlaceCurso(activa(v))}>
                {v.icono}
                <span className="min-w-0 flex-1 leading-tight">{v.texto}</span>
              </Link>
            ))
          )}
        </nav>
      ))}
    </div>
  );
}

/** Herramientas del curso del profesor en la franja izquierda. */
export function HerramientasCurso({
  grupoId,
  perfil = false,
}: {
  grupoId: string;
  /** true con la bandera perfil_cognitivo: muestra el Perfil de aprendizaje del grupo. */
  perfil?: boolean;
}) {
  const { t } = useTextos();
  const [alumnos, ...resto] = gruposCursoProfesor(t, grupoId, perfil);
  return (
    <>
      {/* Orden que pidió Omar (2026-12-14): Mis cursos, Herramientas, Alumnos, Administración del curso y al final Crear. */}
      <LateralMedio>
        <FranjaCurso grupos={[alumnos, ...resto]} enMenu />
      </LateralMedio>
    </>
  );
}

/** Herramientas del curso del alumno en la franja izquierda, con los mismos grupos y estilo que el profesor. */
export function HerramientasCursoAlumno({ grupoId, perfil = false }: { grupoId: string; perfil?: boolean }) {
  const { t } = useTextos();
  return <FranjaCurso grupos={gruposCursoAlumno(t, grupoId, perfil)} />;
}

/**
 * En el teléfono la franja izquierda va en el menú: los mismos accesos del curso quedan a la mano
 * en dos columnas, con sus rótulos (profesor y alumno iguales).
 */
export function AccesosCursoMovil({ rol, grupoId, perfil = false, children }: { rol: "profesor" | "alumno"; grupoId: string; perfil?: boolean; children?: ReactNode }) {
  const { t } = useTextos();
  const activa = useActiva();
  const grupos = rol === "profesor" ? gruposCursoProfesor(t, grupoId, perfil) : gruposCursoAlumno(t, grupoId, perfil);
  return (
    <div className="no-imprimir mb-6 space-y-3 lg:hidden">
      {children}
      {grupos.map((g) => (
        <nav key={g.titulo} aria-label={g.titulo} data-guia={g.guia}>
          <p className="px-1 pb-1 text-[11px] font-semibold tracking-wide text-slate-400 uppercase">{g.titulo}</p>
          <div className="grid grid-cols-2 gap-2">
            {g.vistas.map((v) => (
              <Link
                key={v.href}
                href={v.href}
                aria-current={activa(v) ? "page" : undefined}
                className={`flex min-h-11 items-center gap-2 rounded-lg px-3 py-2 text-left text-sm font-medium ring-1 ${
                  activa(v) ? "bg-tinta-50 text-tinta-800 ring-tinta-300" : "bg-white text-slate-700 ring-slate-200 hover:bg-slate-50"
                }`}
              >
                {v.icono}
                <span className="min-w-0 flex-1 leading-tight">{v.texto}</span>
              </Link>
            ))}
          </div>
        </nav>
      ))}
    </div>
  );
}
