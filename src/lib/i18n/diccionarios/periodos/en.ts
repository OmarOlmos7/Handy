import type es from "./es";

const periodos: typeof es = {
  titulo: "Grading periods",
  numero: "Number of periods",
  periodo: "Period {n}",
  corto: "P{n}",
  inicio: "Start",
  fin: "End",
  ayuda: "Each activity counts in the period of its due date. Each period's weight is set in the gradebook's Grading plan.",
  ayudaUno: "With 1 period the course is graded as a whole. Dates are optional.",
  errores: {
    numero: "Choose 1 to 4 periods.",
    fechas: "Check the dates: each period needs a start and an end, and the end can't be before the start.",
    orden: "Each period must start after the previous one ends.",
    suma: "Period percentages must add up to 100%.",
  },
  tarjeta: "{n} grading periods",
  actual: "Current period",
  plan: {
    titulo: "Weight of each period in the final grade",
    descripcion: "The final grade adds each period's grade times its percentage. Activity-type percentages apply within each period.",
    porcentajeDe: "Percentage of {p}",
    total: "Total: {n}%",
    igual: "Split evenly",
    sinPeriodos: "This course is graded as a whole. To split it into periods, use the gear on the course card.",
    guardar: "Save periods",
  },
  cuaderno: {
    ver: "Show",
    todos: "All periods",
    nota: "Period grade",
    pesoPeriodo: "{n}% of the final grade",
    resumen: "Final grade by period",
    parcial: "So far {n}% of the final grade has been graded.",
    sinActividades: "No activities in this period",
  },
};

export default periodos;
