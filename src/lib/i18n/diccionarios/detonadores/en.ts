import type es from "./es";

const detonadores: typeof es = {
  boton: "Automatic messages",
  botonAyuda: "Activity trigger: messages when an activity is published and a reminder one day before it is due",
  titulo: "Activity trigger",
  descripcion:
    "The app sends a message to the class in Messages (and by email) when each activity is published, and a reminder one day before its due date only to students who have not submitted yet.",
  activo: "Send automatic messages in this course",
  si: "On",
  no: "Off",
  tipo: "Activity type",
  publicacion: "When published",
  recordatorio: "1 day before due date",
  general: "All types (default)",
  generalAyuda: "Applies to activities without a type and to new types.",
  ayuda:
    "The publication message is sent on the activity's release date (or when it is created, if it has none). The reminder needs a due date. Central Mexico time.",
  guardar: "Save",
  cerrar: "Close",
  guardado: "Done, saved.",
  cargando: "Loading…",
  error: "Could not save. Please try again.",
  mensajes: {
    publicacionAsunto: "New activity: {titulo}",
    publicacionTexto: "The activity “{titulo}” ({tipo}) is now published.{entrega}",
    entrega: " Due date: {cierre}.",
    recordatorioAsunto: "Reminder: “{titulo}” is due {cierre}",
    recordatorioTexto: "This is a reminder that submissions for “{titulo}” ({tipo}) close on {cierre}. If you have not submitted yet, please do so before then.",
    tipoSin: "activity",
    abrir: "Open it in your course: {url}",
    pie: "Automatic message from iEureka eskola.",
  },
};

export default detonadores;
