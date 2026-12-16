import type es from "./es";

const detonadores: typeof es = {
  boton: "自动通知",
  botonAyuda: "活动触发器：发布时通知，截止前一天提醒",
  titulo: "活动触发器",
  descripcion: "每个活动发布时，应用会在“通知”中（并通过邮件）通知全班；在截止日期前一天，只提醒尚未提交的学生。",
  activo: "在本课程中发送自动通知",
  si: "开启",
  no: "关闭",
  tipo: "活动类型",
  publicacion: "发布时",
  recordatorio: "截止前 1 天",
  general: "所有类型（默认）",
  generalAyuda: "适用于没有类型的活动和新类型。",
  ayuda: "发布通知在活动的开放时间发送（没有则在创建时）。提醒需要截止日期。墨西哥中部时间。",
  guardar: "保存",
  cerrar: "关闭",
  guardado: "已保存。",
  cargando: "加载中…",
  error: "无法保存，请重试。",
  mensajes: {
    publicacionAsunto: "新活动：{titulo}",
    publicacionTexto: "活动“{titulo}”（{tipo}）已发布。{entrega}",
    entrega: "截止时间：{cierre}。",
    recordatorioAsunto: "提醒：“{titulo}”将于 {cierre} 截止",
    recordatorioTexto: "提醒你，“{titulo}”（{tipo}）将于 {cierre} 截止提交。如果还没提交，请在此之前完成。",
    tipoSin: "活动",
    abrir: "在课程中打开：{url}",
    pie: "iEureka eskola 自动通知。",
  },
};

export default detonadores;
