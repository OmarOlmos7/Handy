// Página de "Nuevo proyecto": su propia ruta (A. Información general · B. Rúbrica · C. Equipos ·
// D. Evaluación), no la del alta de actividad. Empieza en el paso A con tres etapas (Etapa inicial,
// Etapa 1 y Entrega final); si viene de un
// curso, el curso queda fijo y sus herramientas siguen en la franja izquierda.
import { idiomaPublico, textos } from "@/lib/i18n/servidor";
import { nombreEtapaPorOmision, nuevoIdCorto, repartirCien, tipoEtapaPorOrden, valoresTipoEtapa } from "@/lib/proyectos";
import { datosProfesor } from "@/lib/sesion";
import type { EtapaProyecto } from "@/lib/tipos";
import { ConFlujoProyecto } from "./flujo-proyecto";
import { LateralCurso } from "./lateral-curso";
import { ModeloProyecto } from "./modelo-proyecto";
import { BotonLink, Encabezado, Tarjeta } from "./ui";

/** Etapas con que empieza un proyecto nuevo (el profesor cambia el número con el basculante). */
const ETAPAS_INICIALES = 3;

export async function PaginaNuevoProyecto({ grupo, migas = [] }: { grupo?: string; migas?: { texto: string; href: string }[] }) {
  const { db, profesor } = await datosProfesor();
  const { t } = await textos();
  const cursos = db.grupos.filter((g) => !g.archivado || g.id === grupo).map((g) => ({ id: g.id, materia: g.materia, nombre: g.nombre }));
  const fijo = cursos.some((c) => c.id === grupo);
  const pesos = repartirCien(Array.from({ length: ETAPAS_INICIALES }, () => 1));
  const etapas: EtapaProyecto[] = pesos.map((peso, i) => {
    const tipo = tipoEtapaPorOrden(i);
    const te = t.altaProyecto.etapas;
    const nombre = nombreEtapaPorOmision(i, ETAPAS_INICIALES, { inicial: te.etapaInicial, n: te.etapaN, final: te.entregaFinal });
    return { id: nuevoIdCorto("e"), nombre, tipo, instrucciones: "", peso, ...valoresTipoEtapa(tipo), criterios: [] };
  });
  return (
    <>
      <LateralCurso grupoId={fijo ? grupo : undefined} />
      <Encabezado
        migas={[{ texto: t.profesor.comun.panel, href: "/profesor" }, ...migas]}
        rutaEtiqueta={t.profesor.comun.ruta}
        titulo={`🛠️ ${t.altaProyecto.nuevo.titulo}`}
        subtitulo={t.altaProyecto.nuevo.subtitulo}
      />
      <ConFlujoProyecto vista="informacion" t={t}>
        {cursos.length === 0 ? (
          <Tarjeta className="mx-auto max-w-2xl text-center">
            <p className="text-sm text-slate-600">{t.profesor.nuevaActividad.primeroCurso}</p>
            <BotonLink href="/profesor/grupos/nuevo" className="mt-4">
              {t.profesor.nuevaActividad.nuevoCurso}
            </BotonLink>
          </Tarjeta>
        ) : (
          <ModeloProyecto
            inicial={{ titulo: "", descripcion: "", etapas, equipos: [] }}
            evaluadoresIniciales={[{ id: profesor.id, nombre: profesor.nombre, correo: profesor.correo }]}
            grupoId={fijo ? grupo! : cursos[0].id}
            cursos={cursos}
            cursoFijo={fijo}
            idioma={await idiomaPublico()}
          />
        )}
      </ConFlujoProyecto>
    </>
  );
}
