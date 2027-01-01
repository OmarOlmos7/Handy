import type es from "./es";

const periodos: typeof es = {
  titulo: "Bewertungszeiträume",
  numero: "Anzahl der Zeiträume",
  periodo: "Zeitraum {n}",
  corto: "Z{n}",
  inicio: "Beginn",
  fin: "Ende",
  ayuda: "Jede Aktivität zählt im Zeitraum ihres Abgabedatums. Das Gewicht jedes Zeitraums wird im Bewertungsplan des Notenbuchs festgelegt.",
  ayudaUno: "Mit 1 Zeitraum wird der Kurs als Ganzes bewertet. Die Daten sind optional.",
  errores: {
    numero: "Wähle 1 bis 4 Zeiträume.",
    fechas: "Prüfe die Daten: Jeder Zeitraum braucht Beginn und Ende, und das Ende darf nicht vor dem Beginn liegen.",
    orden: "Jeder Zeitraum muss nach dem Ende des vorherigen beginnen.",
    suma: "Die Prozentsätze der Zeiträume müssen 100 % ergeben.",
  },
  tarjeta: "{n} Bewertungszeiträume",
  actual: "Aktueller Zeitraum",
  plan: {
    titulo: "Gewicht jedes Zeitraums in der Endnote",
    descripcion: "Die Endnote addiert die Note jedes Zeitraums mal seinem Prozentsatz. Die Prozentsätze je Aktivitätstyp gelten innerhalb jedes Zeitraums.",
    porcentajeDe: "Prozentsatz von {p}",
    total: "Summe: {n} %",
    igual: "Gleichmäßig verteilen",
    sinPeriodos: "Dieser Kurs wird als Ganzes bewertet. Um ihn in Zeiträume zu teilen, nutze das Zahnrad auf der Kurskarte.",
    guardar: "Zeiträume speichern",
  },
  cuaderno: {
    ver: "Anzeigen",
    todos: "Alle Zeiträume",
    nota: "Note des Zeitraums",
    pesoPeriodo: "{n} % der Endnote",
    resumen: "Endnote nach Zeiträumen",
    parcial: "Bisher sind {n} % der Endnote bewertet.",
    sinActividades: "Keine Aktivitäten in diesem Zeitraum",
  },
};

export default periodos;
