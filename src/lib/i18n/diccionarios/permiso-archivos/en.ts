import type es from "./es";

const permisoArchivos: typeof es = {
  titulo: "Before you choose your files",
  soloElegidos: "iEureka-Grader only receives the files you choose, one by one. It cannot see or browse your gallery, albums or folders.",
  camara: "The camera will open: only the photo you take right now is uploaded.",
  tipos: "Accepted here:",
  revision: "When you upload them, we check that each file really is the type it claims to be (not just by its name), and we remove hidden data from photos, such as location.",
  sistema: "Your phone or computer may also ask for its own permission to use the camera or photos. You can deny or revoke it at any time.",
  privacidad: "Privacy notice",
  permitir: "Got it, choose files",
  permitirCamara: "Got it, open the camera",
  cancelar: "Cancel",
  cerrar: "Close",
  rechazadoTitulo: "File not allowed",
  rechazado1: "“{nombres}” was not accepted. Only these can be uploaded here: {tipos}.",
  rechazadoN: "{n} files were not accepted ({nombres}). Only these can be uploaded here: {tipos}.",
  clases: {
    fotos: "Photos (JPG, PNG, WebP or GIF)",
    camara: "Photo taken with the camera",
    pdf: "PDF",
    word: "Word (.docx)",
    excel: "Excel (.xlsx)",
    ppt: "PowerPoint (.pptx)",
    audio: "Audio (MP3, M4A, WAV, OGG, AAC)",
    video: "Video (MP4, MOV, WebM)",
    texto: "Text (.txt or .md)",
  },
};

export default permisoArchivos;
