import type es from "./es";

const permisoArchivos: typeof es = {
  titulo: "Avant de choisir vos fichiers",
  soloElegidos: "iEureka-Grader reçoit uniquement les fichiers que vous choisissez, un par un. Il ne peut ni voir ni parcourir votre galerie, vos albums ou vos dossiers.",
  camara: "L’appareil photo va s’ouvrir : seule la photo que vous prenez maintenant est envoyée.",
  tipos: "Acceptés ici :",
  revision: "À l’envoi, nous vérifions que chaque fichier est vraiment du type annoncé (pas seulement d’après son nom) et nous retirons des photos les données cachées, comme la position.",
  sistema: "Votre téléphone ou ordinateur peut aussi demander sa propre autorisation pour l’appareil photo ou les photos. Vous pouvez la refuser ou la retirer à tout moment.",
  privacidad: "Avis de confidentialité",
  permitir: "Compris, choisir des fichiers",
  permitirCamara: "Compris, ouvrir l’appareil photo",
  cancelar: "Annuler",
  cerrar: "Fermer",
  rechazadoTitulo: "Fichier non autorisé",
  rechazado1: "« {nombres} » n’a pas été accepté. Seuls ces types peuvent être envoyés ici : {tipos}.",
  rechazadoN: "{n} fichiers n’ont pas été acceptés ({nombres}). Seuls ces types peuvent être envoyés ici : {tipos}.",
  clases: {
    fotos: "Photos (JPG, PNG, WebP ou GIF)",
    camara: "Photo prise avec l’appareil photo",
    pdf: "PDF",
    word: "Word (.docx)",
    excel: "Excel (.xlsx)",
    ppt: "PowerPoint (.pptx)",
    audio: "Audio (MP3, M4A, WAV, OGG, AAC)",
    video: "Vidéo (MP4, MOV, WebM)",
    texto: "Texte (.txt ou .md)",
  },
};

export default permisoArchivos;
