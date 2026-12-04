// Alta de actividad: tipos de reactivo de Quiz y Examen, carga de archivo, instrucciones para la
// actividad y lo que permite la entrega (Tarea, Actividad, Ensayo).
const altaReactivos = {
  tiposReactivo: "Tipos de reactivo",
  tiposAyuda: "Elige los tipos de reactivo de tu {tipo}. Con «Mézclalos» la IA los combina según lo que pidas.",
  mezclar: "Mézclalos",
  tipos: {
    opcion: "Opción múltiple",
    multirespuesta: "Multirespuesta",
    verdadero_falso: "Verdadero o falso",
    completar: "Completar palabras",
    relacion: "Relación de columnas",
    relacion_imagenes: "Relación con imágenes",
    numerica: "Numérica (solo resultado)",
    numerica_desarrollo: "Numérica con desarrollo",
    texto: "Texto escrito",
    carga_archivo: "Carga de archivo",
  },
  califica: "¿Quién califica los archivos?",
  calificaIA: "IA",
  calificaProfesor: "Profesor",
  calificaIAAyuda: "La IA revisa cada archivo con la rúbrica (cuenta como páginas). El audio y el video los revisas tú.",
  calificaProfesorAyuda: "Tú revisas y calificas cada archivo; la entrega espera tu revisión antes de liberarse.",
  instruccionesTitulo: "Instrucciones para la actividad",
  instruccionesAyuda:
    "Información para el alumno sobre cómo desarrollar la actividad. Se imprime después de su nombre y matrícula, con la tipografía de la actividad (hoja, PDF y página de entrega).",
  instruccionesEjemplo: "Ejemplo: Trabaja de forma individual. Escribe con pluma y encierra cada resultado. Tienes 50 minutos.",
  entregaTitulo: "Cómo entrega el alumno",
  entregaAyuda: "Elige lo que puede usar el alumno al entregar. Al menos una opción queda encendida.",
  cargaArchivo: "Carga de archivo",
  cargaArchivoAyuda: "Sube un PDF (por ejemplo, escrito en tableta).",
  tomarFoto: "Tomar fotografía",
  tomarFotoAyuda: "Toma una foto de cada hoja.",
  encendido: "Encendido",
  apagado: "Apagado",
  /** Reactivo de carga de archivo en la hoja impresa y en la página de entrega. */
  hojaArchivo: "Responde este reactivo con un archivo: anéxalo al entregar tu actividad.",
  hojaArchivoPlataforma: "Responde este reactivo anexando un archivo en la app.",
  /** Entrega del alumno. */
  archivosTitulo: "Archivos de los reactivos",
  archivosAyuda: "PDF, Word, Excel, PowerPoint, imagen, audio o video. Hasta {n} archivos por reactivo.",
  archivoReactivo: "Reactivo {n}",
  elegirArchivo: "Elegir archivo",
  quitar: "Quitar",
  faltaArchivo: "Anexa el archivo del reactivo {n}.",
  soloFoto: "Foto de tus hojas",
  soloArchivo: "Archivo PDF",
  errores: {
    sinFoto: "Esta actividad no recibe fotos: entrega tu archivo PDF.",
    sinPdf: "Esta actividad no recibe archivos PDF: toma la foto de tus hojas.",
    archivo: "El archivo del reactivo {n} no se pudo recibir. Revisa que sea PDF, Word, Excel, PowerPoint, imagen, audio o video y su tamaño.",
  },
};

export default altaReactivos;
