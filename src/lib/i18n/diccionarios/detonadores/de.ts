import type es from "./es";

const detonadores: typeof es = {
  boton: "Automatische Nachrichten",
  botonAyuda: "Aktivitätsauslöser: Nachricht bei Veröffentlichung und Erinnerung einen Tag vor der Abgabe",
  titulo: "Aktivitätsauslöser",
  descripcion:
    "Die App sendet der Klasse eine Nachricht unter Nachrichten (und per E-Mail), wenn eine Aktivität veröffentlicht wird, und einen Tag vor dem Abgabetermin eine Erinnerung nur an alle, die noch nicht abgegeben haben.",
  activo: "Automatische Nachrichten in diesem Kurs senden",
  si: "An",
  no: "Aus",
  tipo: "Aktivitätstyp",
  publicacion: "Bei Veröffentlichung",
  recordatorio: "1 Tag vor der Abgabe",
  general: "Alle Typen (Standard)",
  generalAyuda: "Gilt für Aktivitäten ohne Typ und für neue Typen.",
  ayuda:
    "Die Veröffentlichungsnachricht geht zum Freigabedatum der Aktivität raus (oder beim Erstellen, wenn es keines gibt). Die Erinnerung braucht einen Abgabetermin. Zeit Zentralmexiko.",
  guardar: "Speichern",
  cerrar: "Schließen",
  guardado: "Gespeichert.",
  cargando: "Wird geladen…",
  error: "Speichern nicht möglich. Bitte erneut versuchen.",
  mensajes: {
    publicacionAsunto: "Neue Aktivität: {titulo}",
    publicacionTexto: "Die Aktivität „{titulo}“ ({tipo}) ist veröffentlicht.{entrega}",
    entrega: " Abgabe bis: {cierre}.",
    recordatorioAsunto: "Erinnerung: „{titulo}“ ist fällig am {cierre}",
    recordatorioTexto: "Zur Erinnerung: Die Abgabe von „{titulo}“ ({tipo}) endet am {cierre}. Wenn du noch nicht abgegeben hast, tu es bitte vorher.",
    tipoSin: "Aktivität",
    abrir: "Öffne sie in deinem Kurs: {url}",
    pie: "Automatische Nachricht von iEureka eskola.",
  },
};

export default detonadores;
