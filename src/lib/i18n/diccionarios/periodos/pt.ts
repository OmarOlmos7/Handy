import type es from "./es";

const periodos: typeof es = {
  titulo: "Períodos de avaliação",
  numero: "Número de períodos",
  periodo: "Período {n}",
  corto: "P{n}",
  inicio: "Início",
  fin: "Fim",
  ayuda: "Cada atividade conta no período da sua data de entrega. O peso de cada período é ajustado no Plano de avaliação do caderno de notas.",
  ayudaUno: "Com 1 período o curso é avaliado por inteiro. As datas são opcionais.",
  errores: {
    numero: "Escolha de 1 a 4 períodos.",
    fechas: "Revise as datas: cada período precisa de início e fim, e o fim não pode ser antes do início.",
    orden: "Cada período deve começar depois que o anterior termina.",
    suma: "As porcentagens dos períodos devem somar 100%.",
  },
  tarjeta: "{n} períodos de avaliação",
  actual: "Período em curso",
  plan: {
    titulo: "Peso de cada período na nota final",
    descripcion: "A nota final soma a nota de cada período vezes sua porcentagem. As porcentagens por tipo de atividade valem dentro de cada período.",
    porcentajeDe: "Porcentagem do {p}",
    total: "Total: {n}%",
    igual: "Dividir em partes iguais",
    sinPeriodos: "Este curso é avaliado por inteiro. Para dividi-lo em períodos, use a engrenagem do cartão do curso.",
    guardar: "Salvar períodos",
  },
  cuaderno: {
    ver: "Ver",
    todos: "Todos os períodos",
    nota: "Nota do período",
    pesoPeriodo: "{n}% da nota final",
    resumen: "Nota final por período",
    parcial: "Até hoje {n}% da nota final foi avaliado.",
    sinActividades: "Sem atividades neste período",
  },
};

export default periodos;
