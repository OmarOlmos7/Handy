"use client";

// Herramientas de un curso en la franja izquierda, en grupos con línea y rótulo: Administración del
// curso (Asistencia, Cuaderno, Ruta de aprendizaje, Avance del temario, Analíticas), Alumnos (Lista y
// Perfil de aprendizaje) y Crear (Proyecto, Nueva actividad y Duplicar actividad). Solo texto.
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { CursoDirectorio } from "@/lib/copiar";
import { DirectorioActividades } from "./copiar-elemento";
import { IconoAlumnos, IconoAsistencia, IconoCuaderno, IconoGrafica, IconoMapa, IconoRuta } from "./iconos";
import { useTextos } from "./proveedor-textos";

/** Estilo de los enlaces del curso: solo texto con ícono, sin contorno de botón (como el menú general). */
export const claseEnlaceCurso = (activo: boolean) =>
  `flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm ${
    activo ? "bg-tinta-50 font-medium text-tinta-700" : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
  }`;

const claseRotulo = "border-t border-slate-200 px-3 pt-4 pb-1 text-[11px] font-semibold uppercase tracking-wide text-slate-400";

export function HerramientasCurso({
  grupoId,
  nombre,
  proyectos,
  directorio,
  perfil = false,
}: {
  grupoId: string;
  /** Materia y grupo, por ejemplo "Física · 3° B". */
  nombre: string;
  proyectos: number;
  directorio: CursoDirectorio[];
  /** true con la bandera perfil_cognitivo: muestra el Perfil de aprendizaje del grupo. */
  perfil?: boolean;
}) {
  const ruta = usePathname();
  const { t } = useTextos();
  const tm = t.marco.curso;
  const tc = t.profesor.curso;
  const base = `/profesor/grupos/${grupoId}`;
  // Tras "Este curso": Administración del curso, Alumnos y Crear, cada grupo con línea y rótulo.
  const grupos = [
    {
      titulo: tm.administracion,
      vistas: [
        { href: `${base}/asistencia`, texto: t.asistencia.boton, icono: <IconoAsistencia /> },
        { href: `${base}/cuaderno`, texto: tc.cuaderno, icono: <IconoCuaderno /> },
        { href: `${base}/rutas`, texto: tm.ruta, icono: <IconoRuta /> },
        { href: `${base}/avance`, texto: tc.avanceTemario, icono: <IconoMapa /> },
        { href: `${base}/analiticas`, texto: tc.analiticas, icono: <IconoGrafica /> },
      ],
    },
    {
      titulo: tm.grupoAlumnos,
      vistas: [
        { href: `${base}/alumnos`, texto: tm.alumnos, icono: <IconoAlumnos /> },
        ...(perfil ? [{ href: `${base}/perfil`, texto: tm.perfil, icono: <span aria-hidden className="w-[18px] text-center">🧠</span> }] : []),
      ],
    },
  ];
  const enCurso = ruta === base;
  const activa = (href: string) => ruta === href || ruta.startsWith(`${href}/`);
  return (
    <div className="space-y-3">
      <div>
        <p className="px-3 text-[11px] font-semibold uppercase tracking-wide text-slate-400">{tm.titulo}</p>
        <Link
          href={base}
          aria-current={enCurso ? "page" : undefined}
          className={`mt-1 block rounded-lg px-3 py-1.5 text-sm font-semibold leading-snug ${enCurso ? "bg-tinta-50 text-tinta-800" : "text-slate-900 hover:bg-slate-100"}`}
        >
          {nombre}
        </Link>
      </div>
      {grupos.map((g) => (
        <nav key={g.titulo} aria-label={g.titulo} className="space-y-0.5">
          <p className={claseRotulo}>{g.titulo}</p>
          {g.vistas.map((v) => (
            <Link key={v.href} href={v.href} aria-current={activa(v.href) ? "page" : undefined} className={claseEnlaceCurso(activa(v.href))}>
              {v.icono}
              <span className="min-w-0 flex-1 leading-tight">{v.texto}</span>
            </Link>
          ))}
        </nav>
      ))}
      {/* Lo que se crea en el curso: Proyecto, Nueva actividad y Duplicar actividad. */}
      <div className="space-y-0.5">
        <p className={claseRotulo}>{tm.crear}</p>
        <Link href={`${base}/proyectos`} aria-current={activa(`${base}/proyectos`) ? "page" : undefined} className={claseEnlaceCurso(activa(`${base}/proyectos`))}>
          <span aria-hidden className="w-[18px] text-center">🏆</span>
          <span className="min-w-0 flex-1 leading-tight">{t.proyecto.grupo.boton}</span>
          {proyectos > 0 && <span className="rounded-full bg-slate-100 px-1.5 text-xs text-slate-600">{proyectos}</span>}
        </Link>
        <Link href={`/profesor/actividades/nueva?grupo=${grupoId}`} className={claseEnlaceCurso(false)}>
          <IconoNueva />
          <span className="min-w-0 flex-1 leading-tight">{t.barra.nuevaActividad}</span>
        </Link>
        <DirectorioActividades grupoId={grupoId} cursos={directorio} claseBoton={claseEnlaceCurso(false)} />
      </div>
    </div>
  );
}

/** Hoja con un signo de más (Nueva actividad), del mismo tamaño que los demás íconos del curso. */
function IconoNueva() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden className="h-[18px] w-[18px] shrink-0">
      <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8Z" />
      <path d="M14 3v5h5M12 11v6M9 14h6" />
    </svg>
  );
}

/** Herramientas del curso del alumno en la franja izquierda (sus vistas del curso). */
export function HerramientasCursoAlumno({ grupoId, nombre, perfil = false }: { grupoId: string; nombre: string; perfil?: boolean }) {
  const ruta = usePathname();
  const { t } = useTextos();
  const tm = t.marco.curso;
  const tc = t.alumno.cursos;
  const base = `/alumno/cursos/${grupoId}`;
  const vistas = [
    { href: `${base}/ruta`, texto: t.ruta.boton, icono: <IconoRuta /> },
    { href: `${base}/mapa`, texto: tc.mapa, icono: <IconoMapa /> },
    { href: `${base}/analiticas`, texto: tc.analiticas, icono: <IconoGrafica /> },
    { href: `${base}/cuaderno`, texto: tc.cuaderno, icono: <IconoCuaderno /> },
    { href: `${base}/proyecto`, texto: t.proyecto.alumno.boton, icono: <span aria-hidden>🏆</span> },
    { href: `${base}/autoestudio`, texto: t.autoestudio.tabla.ver, icono: <span aria-hidden>✨</span> },
    ...(perfil ? [{ href: `${base}/perfil`, texto: t.perfil.boton, icono: <span aria-hidden>🧠</span> }] : []),
  ];
  const enCurso = ruta === base;
  return (
    <div className="space-y-4">
      <div>
        <p className="px-3 text-[11px] font-semibold uppercase tracking-wide text-slate-400">{tm.titulo}</p>
        <Link
          href={base}
          aria-current={enCurso ? "page" : undefined}
          className={`mt-1 block rounded-lg px-3 py-1.5 text-sm font-semibold leading-snug ${enCurso ? "bg-tinta-50 text-tinta-800" : "text-slate-900 hover:bg-slate-100"}`}
        >
          {nombre}
        </Link>
      </div>
      <nav aria-label={tm.vistas} className="space-y-1.5">
        {vistas.map((v) => {
          const activo = ruta === v.href || ruta.startsWith(`${v.href}/`);
          return (
            <Link
              key={v.href}
              href={v.href}
              aria-current={activo ? "page" : undefined}
              className={`flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium ring-1 transition ${
                activo ? "bg-tinta-50 text-tinta-800 ring-tinta-300" : "bg-white text-slate-800 ring-slate-300 hover:bg-slate-50"
              }`}
            >
              {v.icono}
              <span className="min-w-0 flex-1 leading-tight">{v.texto}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
