import type es from "./es";

const modelosIA: typeof es = {
  titulo: "Modèle d’IA et effort par usage",
  texto:
    "Choisissez le modèle et l’effort de l’IA pour chaque tâche. Cela s’applique à tous vos devoirs, sauf ceux qui ont leur propre niveau. Plus de précision lit mieux les longs développements et l’écriture difficile, mais prend plus de temps et consomme davantage.",
  usos: {
    diseno: { titulo: "Conception des devoirs", texto: "Pour générer le devoir, ses versions, la solution, la grille et les modifications avec l’IA." },
    manuscrita: { titulo: "Évaluation des devoirs manuscrits", texto: "Pour lire et évaluer les photos des feuilles que l’élève a résolues à la main." },
    plataforma: {
      titulo: "Évaluation des devoirs sur la plateforme",
      texto: "Pour évaluer les réponses écrites et les développements que l’élève remet dans l’app. Les questions fermées sont notées sans IA.",
    },
    pascal: { titulo: "Assistant Pascal", texto: "Pour les questions à Pascal et les activités d’autoformation que l’élève crée et fait évaluer. Si le type d’activité l’exige (exercices à la main ou lecture de photos), il utilise Sonnet 5.5 - Faible." },
  },
  predeterminado: "Par défaut : {m}",
  respaldo: "Si Haiku ne renvoie pas de réponse, ou si le devoir n’a pas de solution de référence, l’évaluation passe seule à Sonnet 5.5 - Faible et ce niveau est facturé.",
  guardar: "Enregistrer les modèles",
  guardados: "Vos modèles d’IA ont été enregistrés.",
  sinCobro: "La conception ne coûte pas de crédits par page.",
  alta: "Conception avec {d} · évaluation avec {e} (≈ {c}). Ce sont ceux de vos Paramètres.",
  altaPropia: "Conception avec {d} (ce devoir uniquement) · évaluation avec {e} (≈ {c}), selon vos Paramètres.",
  soloEsta: "Le niveau choisi ici ne s’applique qu’à ce devoir ; vos Paramètres généraux ne changent pas.",
  sigueConfig: "Si vous le laissez sur {m}, le devoir suit vos Paramètres.",
  evaluadaCon: "Évalué avec {m}",
  conRespaldo: "Évalué avec {m} (Haiku n’a pas répondu)",
  superior: "Réévaluer avec un modèle supérieur",
  elegir: "Choisissez un modèle",
  opcion: "{m} · ≈ {c}",
  creditos: "{n} crédits",
  boton: "Réévaluer",
  evaluando: "Évaluation…",
  listo: "Terminé : réévalué avec {m}.",
  soloEntrega: "Seule cette remise change ; le devoir et vos Paramètres restent identiques.",
  sinSuperior: "Déjà évalué avec le modèle le plus précis.",
  // Alta (diseño) y evaluación: modelo solo para esta actividad
  personalizar: "Personnaliser le modèle pour concevoir ce devoir",
  ocultar: "Masquer",
  disenoAviso: "Ce choix ne s’applique qu’à la conception de ce devoir (le générer, ses versions, la solution et la grille). Vos Paramètres ne changent pas.",
  evalTitulo: "Modèle d’IA pour évaluer ce devoir",
  evalActual: "Évalué avec {m}",
  evalConfig: "de vos Paramètres",
  evalPropio: "choisi pour ce devoir",
  evalBoton: "Changer de modèle",
  evalAviso: "Ce choix ne s’applique qu’au devoir en cours d’évaluation ; vos Paramètres et vos autres devoirs ne changent pas.",
  evalGuardar: "Enregistrer pour ce devoir",
  evalGuardado: "Enregistré : les prochaines évaluations de ce devoir utiliseront {m}.",
};

export default modelosIA;
