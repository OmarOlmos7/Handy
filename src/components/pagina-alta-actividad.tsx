// Página de alta de una actividad (Nueva actividad). Si viene de un curso, el curso queda fijo y sus
// herramientas siguen en la franja izquierda. Los proyectos tienen su propia ruta (Nuevo proyecto).
import { headers } from "next/headers";
import { ahoraEnMexico } from "@/lib/asesorias";
import { asignaturaDelCurso } from "@/lib/asignaturas";
import { unidadDeHoy } from "@/lib/linea-tiempo";
import { paisDeIp } from "@/lib/clima-servidor";
import { configuracionDe } from "@/lib/configuracion";
import { etiquetasPorGrupo } from "@/lib/etiquetas";
import { adaptativoActivo } from "@/lib/modelo-adaptativo";
import { paisDeIp as paisDeIpPais } from "@/lib/i18n/geoip";
import { idiomaPublico, ipDeCabeceras, textos } from "@/lib/i18n/servidor";
import { datosProfesor } from "@/lib/sesion";
import { ConFlujo } from "./flujo-actividad";
import { LateralCurso } from "./lateral-curso";
import { NuevaActividad } from "./nueva-actividad";
import { Encabezado } from "./ui";

export async function PaginaAltaActividad({
  grupo,
  unidad,
}: {
  grupo: string | undefined;
  /** Unidad elegida en la línea de tiempo del curso (índice desde 0); manda sobre la de hoy. */
  unidad?: number;
}) {
  const { db, profesor } = await datosProfesor();
  const conf = configuracionDe(profesor.config);
  const { t } = await textos();
  const tn = t.profesor.nueva;
  // País del profesor (el de su agenda o el de su IP) para preseleccionar la variante del idioma.
  const ip = ipDeCabeceras(await headers());
  const hoy = ahoraEnMexico().fecha;
  const pais = (db.agendas ?? [])[0]?.pais ?? (await paisDeIp(ip)) ?? paisDeIpPais(ip);
  return (
    <>
      <LateralCurso grupoId={grupo} />
      <Encabezado
        titulo={tn.titulo}
        subtitulo={tn.subtitulo}
        migas={[{ texto: t.profesor.comun.panel, href: "/profesor" }]}
      />
      <ConFlujo vista={1}>
        <NuevaActividad
          grupos={db.grupos
            .filter((g) => !g.archivado || g.id === grupo)
            .map((g) => {
              const asignatura = asignaturaDelCurso(db, g);
              return {
                id: g.id,
                materia: g.materia,
                nombre: g.nombre,
                asignaturaId: asignatura?.id ?? "",
                // Unidad elegida en la línea de tiempo del curso o, si no, la que toca hoy según sus fechas.
                unidadHoy: !asignatura
                  ? undefined
                  : g.id === grupo && unidad !== undefined && unidad < asignatura.unidades.length
                    ? unidad
                    : unidadDeHoy(asignatura.unidades.map((u) => u.nombre), g.inicio, g.fin, hoy),
              };
            })}
          hoy={new Date().toISOString().slice(0, 10)}
          grupoInicial={grupo}
          modelos={conf.modelos}
          adaptativo={adaptativoActivo(profesor.config)}
          idiomaInicial={await idiomaPublico()}
          paisInicial={pais}
          etiquetasCurso={etiquetasPorGrupo(db.grupos, db.actividades)}
          asignaturas={(db.asignaturas ?? []).map((a) => ({ id: a.id, nombre: a.nombre, unidades: a.unidades }))}
        />
      </ConFlujo>
    </>
  );
}
