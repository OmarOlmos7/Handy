// Periodos de evaluación del curso: número, fechas, peso en la nota final y cuaderno por periodo.
const periodos = {
  titulo: "Periodos de evaluación",
  numero: "Número de periodos",
  periodo: "Periodo {n}",
  corto: "P{n}",
  inicio: "Inicio",
  fin: "Fin",
  ayuda: "Cada actividad cuenta en el periodo de su fecha de entrega. El peso de cada periodo se ajusta en el Plan de evaluación del cuaderno.",
  ayudaUno: "Con 1 periodo el curso se califica completo. Las fechas son opcionales.",
  errores: {
    numero: "Elige de 1 a 4 periodos.",
    fechas: "Revisa las fechas: cada periodo necesita inicio y fin, y el fin no puede ser antes del inicio.",
    orden: "Cada periodo debe empezar después de que termina el anterior.",
    suma: "Los porcentajes de los periodos deben sumar 100 %.",
  },
  tarjeta: "{n} periodos de evaluación",
  actual: "Periodo en curso",
  plan: {
    titulo: "Peso de cada periodo en la nota final",
    descripcion: "La nota final suma la nota de cada periodo por su porcentaje. Los porcentajes por tipo de actividad valen dentro de cada periodo.",
    porcentajeDe: "Porcentaje del {p}",
    total: "Total: {n} %",
    igual: "Repartir en partes iguales",
    sinPeriodos: "Este curso se califica completo. Para dividirlo en periodos, usa el engrane de la tarjeta del curso.",
    guardar: "Guardar periodos",
  },
  cuaderno: {
    ver: "Ver",
    todos: "Todos los periodos",
    nota: "Nota del periodo",
    pesoPeriodo: "{n} % de la nota final",
    resumen: "Nota final por periodos",
    parcial: "Hasta hoy está calificado el {n} % de la nota final.",
    sinActividades: "Sin actividades en este periodo",
  },
};

export default periodos;
