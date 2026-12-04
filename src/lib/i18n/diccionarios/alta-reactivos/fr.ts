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
  "modalidad": "Modalité de l'activité",
  "individual": "Individuelle",
  "equipo": {
    "opcion": "En équipe",
    "individualAyuda": "Chaque élève rend son travail et reçoit sa propre note.",
    "equipoAyuda": "Un membre rend le travail pour tous et saisit les matricules ou courriels de ses coéquipiers ; la note et les commentaires s'appliquent à toute l'équipe.",
    "titulo": "Membres de l'équipe",
    "nombres": "Noms",
    "ayuda": "Saisis les matricules ou courriels de tes coéquipiers (pas le tien), séparés par des virgules ou sur des lignes. La note et les commentaires seront pour toute l'équipe.",
    "ejemplo": "A01234567, ana@mail.com",
    "enEquipo": "En équipe",
    "integrantes": "Équipe : {lista}",
    "entregoPor": "Rendu en équipe : envoyé par {nombre}.",
    "errores": {
      "maximo": "Tu peux ajouter jusqu'à {n} coéquipiers.",
      "desconocidos": "Introuvables dans le cours : {lista}. Vérifie le matricule ou le courriel.",
      "yaEntregaron": "Ont déjà rendu seuls ou avec une autre équipe : {lista}.",
      "tuMismo": "N'écris pas ton propre matricule ou courriel, seulement ceux de tes coéquipiers.",
      "yaEntregoEquipo": "Ton équipe a déjà rendu cette activité (envoyée par {nombre})."
    }
  },
  "editar": {
    "opcionesAlta": "Options de création",
    "promptTitulo": "De quelle activité as-tu besoin ? (consigne d'origine)",
    "promptAyuda": "C'est ce que tu as écrit en créant l'activité. Modifie-le et active « Générer à nouveau » pour que l'IA refasse la feuille.",
    "sinPrompt": "Cette activité a été créée avant l'enregistrement des consignes : écris-la pour pouvoir la générer à nouveau.",
    "regenerar": "Générer à nouveau la feuille avec l'IA à l'enregistrement",
    "regenerarAyuda": "L'IA refait les questions, les instructions et la grille avec cette consigne (sans crédits). L'ancienne feuille est conservée pour annuler.",
    "regenerarFijo": "Il y a déjà des rendus : la feuille ne peut plus être générée à nouveau.",
    "regenerando": "Génération de la nouvelle feuille avec l'IA…",
    "modalidadFija": "Il y a déjà des rendus : la modalité ne change plus."
  },
  "fechaAlta": "Création",
  "fechaCierre": "Rendu",
  "modalidadCorta": "Modalité",
  "sinCierre": "sans date de clôture",
  "errores": {
    "sinFoto": "Cette activité n’accepte pas de photos : remets ton fichier PDF.",
    "sinPdf": "Cette activité n’accepte pas de fichiers PDF : prends une photo de tes pages.",
    "archivo": "Le fichier de la question {n} n’a pas pu être reçu. Vérifie qu’il s’agit d’un PDF, Word, Excel, PowerPoint, image, audio ou vidéo, et sa taille."
  }
};

export default altaReactivos;
