import type es from "./es";

const periodos: typeof es = {
  titulo: "Périodes d'évaluation",
  numero: "Nombre de périodes",
  periodo: "Période {n}",
  corto: "P{n}",
  inicio: "Début",
  fin: "Fin",
  ayuda: "Chaque activité compte dans la période de sa date de remise. Le poids de chaque période se règle dans le Plan d'évaluation du carnet de notes.",
  ayudaUno: "Avec 1 période, le cours est noté en entier. Les dates sont facultatives.",
  errores: {
    numero: "Choisissez de 1 à 4 périodes.",
    fechas: "Vérifiez les dates : chaque période a besoin d'un début et d'une fin, et la fin ne peut pas précéder le début.",
    orden: "Chaque période doit commencer après la fin de la précédente.",
    suma: "Les pourcentages des périodes doivent totaliser 100 %.",
  },
  tarjeta: "{n} périodes d'évaluation",
  actual: "Période en cours",
  plan: {
    titulo: "Poids de chaque période dans la note finale",
    descripcion: "La note finale additionne la note de chaque période multipliée par son pourcentage. Les pourcentages par type d'activité s'appliquent dans chaque période.",
    porcentajeDe: "Pourcentage de la {p}",
    total: "Total : {n} %",
    igual: "Répartir à parts égales",
    sinPeriodos: "Ce cours est noté en entier. Pour le diviser en périodes, utilisez l'engrenage de la carte du cours.",
    guardar: "Enregistrer les périodes",
  },
  cuaderno: {
    ver: "Afficher",
    todos: "Toutes les périodes",
    nota: "Note de la période",
    pesoPeriodo: "{n} % de la note finale",
    resumen: "Note finale par période",
    parcial: "À ce jour, {n} % de la note finale est évalué.",
    sinActividades: "Aucune activité dans cette période",
  },
};

export default periodos;
