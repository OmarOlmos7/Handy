import type es from "./es";

const altaReactivos: typeof es = {
  "tiposReactivo": "Types de questions",
  "tiposAyuda": "Choisis les types de questions de ton {tipo}. Avec « Mélange-les », l’IA les combine selon ta demande.",
  "mezclar": "Mélange-les",
  "tipos": {
    "opcion": "Choix multiple",
    "multirespuesta": "Réponses multiples",
    "verdadero_falso": "Vrai ou faux",
    "completar": "Texte à trous",
    "relacion": "Association de colonnes",
    "relacion_imagenes": "Association avec images",
    "numerica": "Numérique (résultat seul)",
    "numerica_desarrollo": "Numérique avec démarche",
    "texto": "Texte rédigé",
    "carga_archivo": "Dépôt de fichier"
  },
  "califica": "Qui note les fichiers ?",
  "calificaIA": "IA",
  "calificaProfesor": "Professeur",
  "calificaIAAyuda": "L’IA examine chaque fichier avec la grille (compte comme des pages). Tu examines l’audio et la vidéo.",
  "calificaProfesorAyuda": "Tu examines et notes chaque fichier ; la remise attend ta révision avant d’être publiée.",
  "instruccionesTitulo": "Consignes de l’activité",
  "instruccionesAyuda": "Informations pour l’élève sur la façon de réaliser l’activité. Elles s’impriment après son nom et son matricule, avec la typographie de l’activité (feuille, PDF et page de remise).",
  "instruccionesEjemplo": "Exemple : Travaille seul. Écris au stylo et encadre chaque résultat. Tu as 50 minutes.",
  "entregaTitulo": "Comment l’élève remet",
  "entregaAyuda": "Choisis ce que l’élève peut utiliser pour remettre. Au moins une option reste activée.",
  "cargaArchivo": "Dépôt de fichier",
  "cargaArchivoAyuda": "Déposer un PDF (par exemple, écrit sur tablette).",
  "tomarFoto": "Prendre une photo",
  "tomarFotoAyuda": "Prendre une photo de chaque page.",
  "encendido": "Activé",
  "apagado": "Désactivé",
  "hojaArchivo": "Réponds à cette question avec un fichier : joins-le en remettant ton activité.",
  "hojaArchivoPlataforma": "Réponds à cette question en joignant un fichier dans l’application.",
  "archivosTitulo": "Fichiers des questions",
  "archivosAyuda": "PDF, Word, Excel, PowerPoint, image, audio ou vidéo. Jusqu’à {n} fichiers par question.",
  "archivoReactivo": "Question {n}",
  "elegirArchivo": "Choisir un fichier",
  "quitar": "Retirer",
  "faltaArchivo": "Joins le fichier de la question {n}.",
  "soloFoto": "Photo de tes pages",
  "soloArchivo": "Fichier PDF",
  "errores": {
    "sinFoto": "Cette activité n’accepte pas de photos : remets ton fichier PDF.",
    "sinPdf": "Cette activité n’accepte pas de fichiers PDF : prends une photo de tes pages.",
    "archivo": "Le fichier de la question {n} n’a pas pu être reçu. Vérifie qu’il s’agit d’un PDF, Word, Excel, PowerPoint, image, audio ou vidéo, et sa taille."
  }
};

export default altaReactivos;
