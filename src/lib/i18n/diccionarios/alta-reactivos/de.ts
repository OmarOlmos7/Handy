import type es from "./es";

const altaReactivos: typeof es = {
  "tiposReactivo": "Aufgabentypen",
  "tiposAyuda": "Wähle die Aufgabentypen für dein(e) {tipo}. Mit „Mischen“ kombiniert die KI sie nach deinen Angaben.",
  "mezclar": "Mischen",
  "tipos": {
    "opcion": "Multiple Choice",
    "multirespuesta": "Mehrfachauswahl",
    "verdadero_falso": "Richtig oder falsch",
    "completar": "Lückentext",
    "relacion": "Zuordnung",
    "relacion_imagenes": "Zuordnung mit Bildern",
    "numerica": "Numerisch (nur Ergebnis)",
    "numerica_desarrollo": "Numerisch mit Rechenweg",
    "texto": "Freitext",
    "carga_archivo": "Datei-Upload"
  },
  "califica": "Wer bewertet die Dateien?",
  "calificaIA": "KI",
  "calificaProfesor": "Lehrkraft",
  "calificaIAAyuda": "Die KI prüft jede Datei mit dem Bewertungsraster (zählt als Seiten). Audio und Video prüfst du.",
  "calificaProfesorAyuda": "Du prüfst und bewertest jede Datei; die Abgabe wartet auf deine Prüfung, bevor sie freigegeben wird.",
  "instruccionesTitulo": "Anweisungen zur Aufgabe",
  "instruccionesAyuda": "Hinweise für Schüler, wie sie die Aufgabe bearbeiten. Sie werden nach Name und Matrikelnummer gedruckt, in der Schrift der Aufgabe (Blatt, PDF und Abgabeseite).",
  "instruccionesEjemplo": "Beispiel: Arbeite allein. Schreibe mit Kuli und umrahme jedes Ergebnis. Du hast 50 Minuten.",
  "entregaTitulo": "Wie Schüler abgeben",
  "entregaAyuda": "Wähle, was Schüler bei der Abgabe verwenden können. Mindestens eine Option bleibt aktiv.",
  "cargaArchivo": "Datei-Upload",
  "cargaArchivoAyuda": "Ein PDF hochladen (z. B. auf dem Tablet geschrieben).",
  "tomarFoto": "Foto aufnehmen",
  "tomarFotoAyuda": "Ein Foto jeder Seite aufnehmen.",
  "encendido": "An",
  "apagado": "Aus",
  "hojaArchivo": "Beantworte diese Aufgabe mit einer Datei: Hänge sie bei der Abgabe an.",
  "hojaArchivoPlataforma": "Beantworte diese Aufgabe, indem du in der App eine Datei anhängst.",
  "archivosTitulo": "Dateien zu den Aufgaben",
  "archivosAyuda": "PDF, Word, Excel, PowerPoint, Bild, Audio oder Video. Bis zu {n} Dateien pro Aufgabe.",
  "archivoReactivo": "Aufgabe {n}",
  "elegirArchivo": "Datei wählen",
  "quitar": "Entfernen",
  "faltaArchivo": "Hänge die Datei für Aufgabe {n} an.",
  "soloFoto": "Foto deiner Seiten",
  "soloArchivo": "PDF-Datei",
  "modalidad": "Arbeitsform",
  "individual": "Einzeln",
  "equipo": {
    "opcion": "Team",
    "individualAyuda": "Jede Schülerin und jeder Schüler gibt selbst ab und erhält eine eigene Note.",
    "equipoAyuda": "Ein Mitglied gibt für alle ab und trägt die Matrikelnummern oder E-Mails der Teammitglieder ein; Note und Kommentare gelten für das ganze Team.",
    "titulo": "Teammitglieder",
    "nombres": "Namen",
    "ayuda": "Trage die Matrikelnummern oder E-Mails deiner Teammitglieder ein (nicht deine), durch Kommas oder Zeilen getrennt. Note und Kommentare gelten für das ganze Team.",
    "ejemplo": "A01234567, ana@mail.com",
    "enEquipo": "Im Team",
    "integrantes": "Team: {lista}",
    "entregoPor": "Teamabgabe: gesendet von {nombre}.",
    "errores": {
      "maximo": "Du kannst bis zu {n} Teammitglieder eintragen.",
      "desconocidos": "Im Kurs nicht gefunden: {lista}. Prüfe Matrikelnummer oder E-Mail.",
      "yaEntregaron": "Haben schon allein oder mit einem anderen Team abgegeben: {lista}.",
      "tuMismo": "Trage nicht deine eigene Matrikelnummer oder E-Mail ein, nur die deiner Teammitglieder.",
      "yaEntregoEquipo": "Dein Team hat diese Aufgabe schon abgegeben (gesendet von {nombre})."
    }
  },
  "editar": {
    "opcionesAlta": "Optionen beim Anlegen",
    "promptTitulo": "Welche Aufgabe brauchst du? (ursprünglicher Prompt)",
    "promptAyuda": "Das hast du beim Anlegen der Aufgabe geschrieben. Ändere es und schalte «Neu erzeugen» ein, damit die KI das Blatt neu erstellt.",
    "sinPrompt": "Diese Aufgabe wurde angelegt, bevor Prompts gespeichert wurden: schreibe ihn, um sie neu erzeugen zu können.",
    "regenerar": "Blatt beim Speichern mit KI neu erzeugen",
    "regenerarAyuda": "Die KI erstellt Fragen, Anweisungen und Bewertungsraster mit diesem Prompt neu (ohne Credits). Das vorherige Blatt bleibt zum Rückgängigmachen erhalten.",
    "regenerarFijo": "Es gibt bereits Abgaben: das Blatt kann nicht mehr neu erzeugt werden.",
    "regenerando": "Neues Blatt wird mit KI erzeugt…",
    "modalidadFija": "Es gibt bereits Abgaben: die Arbeitsform lässt sich nicht mehr ändern."
  },
  "fechaAlta": "Angelegt",
  "fechaCierre": "Abgabe",
  "modalidadCorta": "Arbeitsform",
  "sinCierre": "ohne Abgabeschluss",
  "errores": {
    "sinFoto": "Diese Aufgabe nimmt keine Fotos an: Gib deine PDF-Datei ab.",
    "sinPdf": "Diese Aufgabe nimmt keine PDF-Dateien an: Fotografiere deine Seiten.",
    "archivo": "Die Datei für Aufgabe {n} konnte nicht empfangen werden. Prüfe, ob es PDF, Word, Excel, PowerPoint, Bild, Audio oder Video ist, und die Größe."
  }
};

export default altaReactivos;
