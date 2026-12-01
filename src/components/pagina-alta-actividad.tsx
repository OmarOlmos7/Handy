// Página de alta (Nueva actividad o Nuevo proyecto): el mismo formulario; "Nuevo proyecto" llega
// con el tipo Proyecto ya elegido. Si viene de un curso, el curso queda fijo y sus herramientas
// siguen en la franja izquierda.
import { headers } from "next/headers";
import { asignaturaDelCurso } from "@/lib/asignaturas";
import { paisDeIp } from "@/lib/clima-servidor";
import { configuracionDe } from "@/lib/configuracion";
import { etiquetasPorGrupo } from "@/lib/etiquetas";
import { paisDeIp as paisDeIpPais } from "@/lib/i18n/geoip";
import { idiomaPublico, ipDeCabeceras, textos } from "@/lib/i18n/servidor";
import { datosProfesor } from "@/lib/sesion";
import { ConFlujo } from "./flujo-actividad";
import { LateralCurso } from "./lateral-curso";
import { NuevaActividad } from "./nueva-actividad";
import { Encabezado } from "./ui";

export async function PaginaAltaActividad({ grupo, proyecto = false }: { grupo: string | undefined; proyecto?: boolean }) {
  const { db, profesor } = await datosProfesor();
  const conf = configuracionDe(profesor.config);
  const { t } = await textos();
  const tn = t.profesor.nueva;
  // País del profesor (el de su agenda o el de su IP) para preseleccionar la variante del idioma.
  const ip = ipDeCabeceras(await headers());
  const pais = (db.agendas ?? [])[0]?.pais ?? (await paisDeIp(ip)) ?? paisDeIpPais(ip);
  return (
    <>
      <LateralCurso grupoId={grupo} />
      <Encabezado
        titulo={proyecto ? t.marco.menu.nuevoProyecto : tn.titulo}
        subtitulo={proyecto ? t.proyecto.modoTexto : tn.subtitulo}
        migas={[{ texto: t.profesor.comun.panel, href: "/profesor" }]}
      />
      <ConFlujo vista={1}>
        <NuevaActividad
          grupos={db.grupos
            .filter((g) => !g.archivado || g.id === grupo)
            .map((g) => ({ id: g.id, materia: g.materia, nombre: g.nombre, asignaturaId: asignaturaDelCurso(db, g)?.id ?? "" }))}
          hoy={new Date().toISOString().slice(0, 10)}
          grupoInicial={grupo}
          motorInicial={conf.motor}
          esfuerzos={conf.esfuerzos}
          idiomaInicial={await idiomaPublico()}
          paisInicial={pais}
          tipoInicial={proyecto ? t.proyecto.chip : undefined}
          etiquetasCurso={etiquetasPorGrupo(db.grupos, db.actividades)}
          asignaturas={(db.asignaturas ?? []).map((a) => ({ id: a.id, nombre: a.nombre, unidades: a.unidades }))}
        />
      </ConFlujo>
    </>
  );
}
