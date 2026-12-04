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
  "modalidad": "Activity mode",
  "individual": "Individual",
  "equipo": {
    "opcion": "Team",
    "individualAyuda": "Each student submits and gets their own grade.",
    "equipoAyuda": "One member submits for everyone and enters their teammates' student IDs or emails; the grade and comments apply to the whole team.",
    "titulo": "Team members",
    "nombres": "Names",
    "ayuda": "Enter your teammates' student IDs or emails (not yours), separated by commas or on separate lines. The grade and comments will apply to the whole team.",
    "ejemplo": "A01234567, ana@mail.com",
    "enEquipo": "Team",
    "integrantes": "Team: {lista}",
    "entregoPor": "Team submission: sent by {nombre}.",
    "errores": {
      "maximo": "You can add up to {n} teammates.",
      "desconocidos": "We could not find in the course: {lista}. Check the student ID or email.",
      "yaEntregaron": "Already submitted on their own or with another team: {lista}.",
      "tuMismo": "Do not enter your own student ID or email, only your teammates'.",
      "yaEntregoEquipo": "Your team already submitted this activity (sent by {nombre})."
    }
  },
  "editar": {
    "opcionesAlta": "Creation options",
    "promptTitulo": "What activity do you need? (original prompt)",
    "promptAyuda": "This is what you wrote when you created the activity. Change it and turn on «Generate again» so the AI builds the sheet again.",
    "sinPrompt": "This activity was created before prompts were saved: write it to be able to generate it again.",
    "regenerar": "Generate the sheet again with AI when saving",
    "regenerarAyuda": "The AI rebuilds the questions, instructions and rubric with this prompt (no credits used). The previous sheet is kept so you can undo.",
    "regenerarFijo": "There are submissions already: the sheet can no longer be generated again.",
    "regenerando": "Generating the new sheet with AI…",
    "modalidadFija": "There are submissions already: the mode can no longer change."
  },
  "fechaAlta": "Created",
  "fechaCierre": "Due",
  "modalidadCorta": "Mode",
  "sinCierre": "no closing date",
  "errores": {
    "sinFoto": "This activity does not accept photos: submit your PDF file.",
    "sinPdf": "This activity does not accept PDF files: take a photo of your pages.",
    "archivo": "The file for question {n} could not be received. Check that it is a PDF, Word, Excel, PowerPoint, image, audio or video file and its size."
  }
};

export default altaReactivos;
