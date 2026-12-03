import type es from "./es";

const permisoArchivos: typeof es = {
  titulo: "Bevor du Dateien auswählst",
  soloElegidos: "iEureka-Grader erhält nur die Dateien, die du einzeln auswählst. Deine Galerie, Alben und Ordner kann die App weder sehen noch durchsuchen.",
  camara: "Die Kamera öffnet sich: Hochgeladen wird nur das Foto, das du jetzt aufnimmst.",
  tipos: "Hier erlaubt:",
  revision: "Beim Hochladen prüfen wir, ob jede Datei wirklich dem angegebenen Typ entspricht (nicht nur nach dem Namen), und entfernen versteckte Daten aus Fotos, etwa den Standort.",
  sistema: "Dein Telefon oder Computer fragt eventuell zusätzlich nach einer eigenen Berechtigung für Kamera oder Fotos. Du kannst sie jederzeit verweigern oder entziehen.",
  privacidad: "Datenschutzhinweis",
  permitir: "Verstanden, Dateien auswählen",
  permitirCamara: "Verstanden, Kamera öffnen",
  cancelar: "Abbrechen",
  cerrar: "Schließen",
  rechazadoTitulo: "Datei nicht erlaubt",
  rechazado1: "„{nombres}“ wurde nicht angenommen. Hier sind nur erlaubt: {tipos}.",
  rechazadoN: "{n} Dateien wurden nicht angenommen ({nombres}). Hier sind nur erlaubt: {tipos}.",
  clases: {
    fotos: "Fotos (JPG, PNG, WebP oder GIF)",
    camara: "Mit der Kamera aufgenommenes Foto",
    pdf: "PDF",
    word: "Word (.docx)",
    excel: "Excel (.xlsx)",
    ppt: "PowerPoint (.pptx)",
    audio: "Audio (MP3, M4A, WAV, OGG, AAC)",
    video: "Video (MP4, MOV, WebM)",
    texto: "Text (.txt oder .md)",
  },
};

export default permisoArchivos;
