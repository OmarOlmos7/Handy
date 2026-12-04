import type es from "./es";

const altaReactivos: typeof es = {
  "tiposReactivo": "Question types",
  "tiposAyuda": "Choose the question types for your {tipo}. With “Mix them” the AI combines them as you ask.",
  "mezclar": "Mix them",
  "tipos": {
    "opcion": "Multiple choice",
    "multirespuesta": "Multiple answer",
    "verdadero_falso": "True or false",
    "completar": "Fill in the blanks",
    "relacion": "Matching columns",
    "relacion_imagenes": "Matching with images",
    "numerica": "Numeric (result only)",
    "numerica_desarrollo": "Numeric with work shown",
    "texto": "Written text",
    "carga_archivo": "File upload"
  },
  "califica": "Who grades the files?",
  "calificaIA": "AI",
  "calificaProfesor": "Teacher",
  "calificaIAAyuda": "The AI reviews each file with the rubric (counts as pages). You review audio and video.",
  "calificaProfesorAyuda": "You review and grade each file; the submission waits for your review before it is released.",
  "instruccionesTitulo": "Instructions for the activity",
  "instruccionesAyuda": "Information for the student on how to work on the activity. It is printed after their name and ID, in the activity's typography (sheet, PDF and submission page).",
  "instruccionesEjemplo": "Example: Work individually. Write in pen and box each result. You have 50 minutes.",
  "entregaTitulo": "How the student submits",
  "entregaAyuda": "Choose what the student can use to submit. At least one option stays on.",
  "cargaArchivo": "File upload",
  "cargaArchivoAyuda": "Upload a PDF (for example, written on a tablet).",
  "tomarFoto": "Take a photo",
  "tomarFotoAyuda": "Take a photo of each page.",
  "encendido": "On",
  "apagado": "Off",
  "hojaArchivo": "Answer this question with a file: attach it when you submit your activity.",
  "hojaArchivoPlataforma": "Answer this question by attaching a file in the app.",
  "archivosTitulo": "Files for the questions",
  "archivosAyuda": "PDF, Word, Excel, PowerPoint, image, audio or video. Up to {n} files per question.",
  "archivoReactivo": "Question {n}",
  "elegirArchivo": "Choose file",
  "quitar": "Remove",
  "faltaArchivo": "Attach the file for question {n}.",
  "soloFoto": "Photo of your pages",
  "soloArchivo": "PDF file",
  "errores": {
    "sinFoto": "This activity does not accept photos: submit your PDF file.",
    "sinPdf": "This activity does not accept PDF files: take a photo of your pages.",
    "archivo": "The file for question {n} could not be received. Check that it is a PDF, Word, Excel, PowerPoint, image, audio or video file and its size."
  }
};

export default altaReactivos;
