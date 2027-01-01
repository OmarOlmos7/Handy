import type es from "./es";

const periodos: typeof es = {
  titulo: "评估阶段",
  numero: "阶段数",
  periodo: "第 {n} 阶段",
  corto: "P{n}",
  inicio: "开始",
  fin: "结束",
  ayuda: "每项活动计入其截止日期所在的阶段。各阶段的权重在成绩册的评估计划中设置。",
  ayudaUno: "只有 1 个阶段时，整门课程一起评分。日期可不填。",
  errores: {
    numero: "请选择 1 到 4 个阶段。",
    fechas: "请检查日期：每个阶段都需要开始和结束日期，且结束不能早于开始。",
    orden: "每个阶段必须在上一个阶段结束后开始。",
    suma: "各阶段的百分比之和必须为 100%。",
  },
  tarjeta: "{n} 个评估阶段",
  actual: "当前阶段",
  plan: {
    titulo: "各阶段在总评中的权重",
    descripcion: "总评为各阶段成绩乘以其百分比之和。各活动类型的百分比在每个阶段内适用。",
    porcentajeDe: "{p}的百分比",
    total: "合计：{n}%",
    igual: "平均分配",
    sinPeriodos: "本课程整体评分。如需分阶段，请使用课程卡片上的齿轮。",
    guardar: "保存阶段",
  },
  cuaderno: {
    ver: "查看",
    todos: "所有阶段",
    nota: "阶段成绩",
    pesoPeriodo: "占总评 {n}%",
    resumen: "按阶段的总评",
    parcial: "目前已评分的部分占总评的 {n}%。",
    sinActividades: "此阶段没有活动",
  },
};

export default periodos;
