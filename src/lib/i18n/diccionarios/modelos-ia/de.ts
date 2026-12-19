import type es from "./es";

const modelosIA: typeof es = {
  titulo: "KI-Modell und Aufwand je Einsatz",
  texto:
    "Wählen Sie, mit welchem Modell und Aufwand die KI jede Aufgabe erledigt. Das gilt für alle Ihre Aufgaben, außer für solche mit eigener Stufe. Mehr Präzision liest lange Rechenwege und schwierige Handschrift besser, dauert aber länger und verbraucht mehr.",
  usos: {
    diseno: { titulo: "Aufgaben erstellen", texto: "Zum Erzeugen der Aufgabe, ihrer Versionen, der Lösung, des Bewertungsrasters und von KI-Änderungen." },
    manuscrita: { titulo: "Handschriftliche Aufgaben bewerten", texto: "Zum Lesen und Bewerten der Fotos der Blätter, die der Schüler von Hand gelöst hat." },
    plataforma: {
      titulo: "Aufgaben auf der Plattform bewerten",
      texto: "Zum Bewerten der schriftlichen Antworten und Rechenwege, die der Schüler in der App abgibt. Geschlossene Fragen werden ohne KI bewertet.",
    },
    pascal: { titulo: "Assistent Pascal", texto: "Für Fragen an Pascal und die Selbstlernaufgaben, die der Schüler erstellt und bewerten lässt. Wenn der Aufgabentyp es erfordert (Handschrift mit Rechenweg oder Fotos lesen), wird Sonnet 5.5 - Niedrig verwendet." },
  },
  predeterminado: "Standard: {m}",
  respaldo: "Liefert Haiku keine Antwort oder hat die Aufgabe keine Musterlösung, wechselt die Bewertung automatisch zu Sonnet 5.5 - Niedrig, und diese Stufe wird berechnet.",
  guardar: "Modelle speichern",
  guardados: "Ihre KI-Modelle wurden gespeichert.",
  sinCobro: "Das Erstellen kostet keine Credits pro Seite.",
  alta: "Erstellen mit {d} · Bewerten mit {e} (≈ {c}). Aus Ihren Einstellungen.",
  altaPropia: "Erstellen mit {d} (nur diese Aufgabe) · Bewerten mit {e} (≈ {c}), aus Ihren Einstellungen.",
  soloEsta: "Die hier gewählte Stufe gilt nur für diese Aufgabe; Ihre allgemeinen Einstellungen ändern sich nicht.",
  sigueConfig: "Lassen Sie {m} stehen, folgt die Aufgabe Ihren Einstellungen.",
  evaluadaCon: "Bewertet mit {m}",
  conRespaldo: "Bewertet mit {m} (Haiku lieferte keine Antwort)",
  superior: "Mit einem höheren Modell neu bewerten",
  elegir: "Modell wählen",
  opcion: "{m} · ≈ {c}",
  creditos: "{n} Credits",
  boton: "Neu bewerten",
  evaluando: "Wird bewertet…",
  listo: "Fertig: neu bewertet mit {m}.",
  soloEntrega: "Nur diese Abgabe ändert sich; Aufgabe und Einstellungen bleiben gleich.",
  sinSuperior: "Bereits mit dem präzisesten Modell bewertet.",
  // Alta (diseño) y evaluación: modelo solo para esta actividad
  personalizar: "Modell für das Erstellen dieser Aufgabe anpassen",
  ocultar: "Ausblenden",
  disenoAviso: "Diese Auswahl gilt nur für das Erstellen dieser Aufgabe (Erzeugen, Versionen, Lösung und Bewertungsraster). Ihre Einstellungen ändern sich nicht.",
  evalTitulo: "KI-Modell zum Bewerten dieser Aufgabe",
  evalActual: "Bewertet mit {m}",
  evalConfig: "aus Ihren Einstellungen",
  evalPropio: "für diese Aufgabe gewählt",
  evalBoton: "Modell ändern",
  evalAviso: "Diese Auswahl gilt nur für die Aufgabe, die bewertet wird; Ihre Einstellungen und anderen Aufgaben ändern sich nicht.",
  evalGuardar: "Für diese Aufgabe speichern",
  evalGuardado: "Gespeichert: Die nächsten Bewertungen dieser Aufgabe verwenden {m}.",
};

export default modelosIA;
