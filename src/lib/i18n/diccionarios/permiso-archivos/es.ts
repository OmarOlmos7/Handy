// Aviso de permiso antes de abrir por primera vez el selector de archivos o la cámara.
const permisoArchivos = {
  titulo: "Antes de elegir tus archivos",
  soloElegidos: "iEureka-Grader solo recibe los archivos que tú elijas, uno por uno. No puede ver ni revisar tu galería, tus álbumes ni tus carpetas.",
  camara: "Se abrirá la cámara: solo se sube la foto que tomes en ese momento.",
  tipos: "Aquí se aceptan:",
  revision: "Al subirlos revisamos que cada archivo sea de verdad del tipo que dice (no solo por su nombre) y a las fotos les quitamos los datos ocultos, como la ubicación.",
  sistema: "Tu teléfono o computadora puede pedirte además su propio permiso para la cámara o las fotos. Puedes negarlo o quitarlo cuando quieras.",
  privacidad: "Aviso de privacidad",
  permitir: "Entendido, elegir archivos",
  permitirCamara: "Entendido, abrir la cámara",
  cancelar: "Cancelar",
  cerrar: "Cerrar",
  rechazadoTitulo: "Archivo no permitido",
  rechazado1: "No se aceptó «{nombres}». Aquí solo se pueden subir: {tipos}.",
  rechazadoN: "No se aceptaron {n} archivos ({nombres}). Aquí solo se pueden subir: {tipos}.",
  clases: {
    fotos: "Fotos (JPG, PNG, WebP o GIF)",
    camara: "Foto tomada con la cámara",
    pdf: "PDF",
    word: "Word (.docx)",
    excel: "Excel (.xlsx)",
    ppt: "PowerPoint (.pptx)",
    audio: "Audio (MP3, M4A, WAV, OGG, AAC)",
    video: "Video (MP4, MOV, WebM)",
    texto: "Texto (.txt o .md)",
  },
};

export default permisoArchivos;
