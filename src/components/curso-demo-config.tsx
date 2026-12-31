"use client";

// Sección "Curso Demo 01" de Configuración del profesor: crearlo, abrirlo, restablecerlo o quitarlo.
import { crearCursoDemo, quitarCursoDemoProfesor, restablecerCursoDemo } from "@/app/acciones-demo";
import { Boton, BotonLink } from "./ui";

export function CursoDemoConfig({ grupoId }: { grupoId?: string }) {
  if (!grupoId)
    return (
      <form action={crearCursoDemo} className="mt-4">
        <Boton type="submit">Crear Curso Demo 01</Boton>
      </form>
    );
  return (
    <div className="mt-4 flex flex-wrap items-center gap-2">
      <BotonLink href={`/profesor/grupos/${grupoId}`}>Abrir Curso Demo 01 →</BotonLink>
      <form
        action={restablecerCursoDemo}
        onSubmit={(e) => {
          if (!confirm("Se borrarán los cambios que hiciste en el Curso Demo 01 y se volverá a crear como nuevo. ¿Continuar?")) e.preventDefault();
        }}
      >
        <Boton type="submit" variante="secundario">
          Restablecer
        </Boton>
      </form>
      <form
        action={quitarCursoDemoProfesor}
        onSubmit={(e) => {
          if (!confirm("Se quitará el Curso Demo 01 con su proyecto, avisos y herramientas de ejemplo. Puedes volver a crearlo aquí. ¿Continuar?")) e.preventDefault();
        }}
      >
        <Boton type="submit" variante="secundario">
          Quitar
        </Boton>
      </form>
    </div>
  );
}
