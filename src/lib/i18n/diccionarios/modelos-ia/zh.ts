import type es from "./es";

const modelosIA: typeof es = {
  titulo: "按用途设置 AI 模型和推理强度",
  texto: "为每项任务选择 AI 使用的模型和推理强度。适用于你的所有作业，设置了独立级别的作业除外。精度越高，越能读懂较长的解题过程和难认的字迹，但耗时和消耗也更多。",
  usos: {
    diseno: { titulo: "设计作业", texto: "用于生成作业、其他版本、答案、评分标准以及用 AI 编辑。" },
    manuscrita: { titulo: "评阅手写作业", texto: "用于读取并评阅学生手写作答的纸张照片。" },
    plataforma: { titulo: "评阅平台作业", texto: "用于评阅学生在应用中提交的书面回答和解题过程。客观题不使用 AI 评分。" },
    pascal: { titulo: "Pascal 助手", texto: "用于向 Pascal 提问以及学生创建并评阅的自学活动。当活动类型需要时（手写解题过程或读取照片），使用 Sonnet 5.5 - 低。" },
  },
  predeterminado: "默认：{m}",
  respaldo: "如果 Haiku 没有返回结果，或作业没有参考答案，评阅会自动改用 Sonnet 5.5 - 低，并按该级别计费。",
  guardar: "保存模型",
  guardados: "已保存你的 AI 模型。",
  sinCobro: "设计作业不按页收取积分。",
  alta: "设计使用 {d} · 评阅使用 {e}（≈ {c}）。来自你的设置。",
  soloEsta: "此处选择的级别仅适用于本作业；你的总体设置不会改变。",
  sigueConfig: "如果保持 {m}，本作业将沿用你的设置。",
  evaluadaCon: "使用 {m} 评阅",
  conRespaldo: "使用 {m} 评阅（Haiku 未返回结果）",
  superior: "用更高级的模型重新评阅",
  elegir: "选择模型",
  opcion: "{m} · ≈ {c}",
  creditos: "{n} 积分",
  boton: "重新评阅",
  evaluando: "评阅中…",
  listo: "完成：已用 {m} 重新评阅。",
  soloEntrega: "只更改这份提交；作业和你的设置保持不变。",
  sinSuperior: "已使用最精确的模型评阅。",
};

export default modelosIA;
