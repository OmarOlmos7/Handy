import type es from "./es";

const detonadores: typeof es = {
  boton: "Messages automatiques",
  botonAyuda: "Déclencheur d'activités : message à la publication et rappel la veille de la remise",
  titulo: "Déclencheur d'activités",
  descripcion:
    "L'application envoie un message au groupe dans Messages (et par e-mail) à la publication de chaque activité, et un rappel la veille de la date de remise uniquement aux élèves qui n'ont pas encore rendu.",
  activo: "Envoyer des messages automatiques dans ce cours",
  si: "Activé",
  no: "Désactivé",
  tipo: "Type d'activité",
  publicacion: "À la publication",
  recordatorio: "1 jour avant la remise",
  general: "Tous les types (par défaut)",
  generalAyuda: "S'applique aux activités sans type et aux nouveaux types.",
  ayuda:
    "Le message de publication part à la date de mise en ligne de l'activité (ou à sa création, si elle n'en a pas). Le rappel nécessite une date de remise. Heure du centre du Mexique.",
  guardar: "Enregistrer",
  cerrar: "Fermer",
  guardado: "C'est enregistré.",
  cargando: "Chargement…",
  error: "Impossible d'enregistrer. Réessayez.",
  mensajes: {
    publicacionAsunto: "Nouvelle activité : {titulo}",
    publicacionTexto: "L'activité « {titulo} » ({tipo}) est publiée.{entrega}",
    entrega: " Date de remise : {cierre}.",
    recordatorioAsunto: "Rappel : « {titulo} » est à rendre le {cierre}",
    recordatorioTexto: "Nous vous rappelons que la remise de « {titulo} » ({tipo}) se termine le {cierre}. Si vous ne l'avez pas encore envoyée, faites-le avant.",
    tipoSin: "activité",
    abrir: "Ouvrez-la dans votre cours : {url}",
    pie: "Message automatique d'iEureka eskola.",
  },
};

export default detonadores;
