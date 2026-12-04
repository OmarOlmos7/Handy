import type es from "./es";

const altaReactivos: typeof es = {
  "tiposReactivo": "题型",
  "tiposAyuda": "为你的{tipo}选择题型。选择“混合”时，AI 会按你的要求组合。",
  "mezclar": "混合",
  "tipos": {
    "opcion": "单选题",
    "multirespuesta": "多选题",
    "verdadero_falso": "判断题",
    "completar": "填空",
    "relacion": "连线题",
    "relacion_imagenes": "图片连线",
    "numerica": "数值题（只写结果）",
    "numerica_desarrollo": "数值题（含过程）",
    "texto": "文字作答",
    "carga_archivo": "上传文件"
  },
  "califica": "谁来评分文件？",
  "calificaIA": "AI",
  "calificaProfesor": "老师",
  "calificaIAAyuda": "AI 按评分标准检查每个文件（按页计）。音频和视频由你检查。",
  "calificaProfesorAyuda": "由你检查并评分每个文件；提交在你检查后才发布。",
  "instruccionesTitulo": "活动说明",
  "instruccionesAyuda": "告诉学生如何完成活动的信息。打印在姓名和学号之后，使用活动的字体（作业纸、PDF 和提交页面）。",
  "instruccionesEjemplo": "例如：独立完成。用钢笔书写并框出每个结果。时间 50 分钟。",
  "entregaTitulo": "学生如何提交",
  "entregaAyuda": "选择学生提交时可以使用的方式。至少保留一个开启。",
  "cargaArchivo": "上传文件",
  "cargaArchivoAyuda": "上传 PDF（例如在平板上书写）。",
  "tomarFoto": "拍照",
  "tomarFotoAyuda": "为每一页拍照。",
  "encendido": "开",
  "apagado": "关",
  "hojaArchivo": "用文件回答此题：提交活动时附上文件。",
  "hojaArchivoPlataforma": "在应用中附上文件来回答此题。",
  "archivosTitulo": "题目的文件",
  "archivosAyuda": "PDF、Word、Excel、PowerPoint、图片、音频或视频。每题最多 {n} 个文件。",
  "archivoReactivo": "第 {n} 题",
  "elegirArchivo": "选择文件",
  "quitar": "移除",
  "faltaArchivo": "请附上第 {n} 题的文件。",
  "soloFoto": "作业页照片",
  "soloArchivo": "PDF 文件",
  "modalidad": "活动形式",
  "individual": "个人",
  "equipo": {
    "opcion": "小组",
    "individualAyuda": "每位学生各自提交并获得自己的成绩。",
    "equipoAyuda": "由一名成员代表全组提交，并填写组员的学号或邮箱；成绩和评语适用于全组。",
    "titulo": "小组成员",
    "nombres": "姓名",
    "ayuda": "填写组员的学号或邮箱（不含你自己），用逗号或换行分隔。成绩和评语将适用于全组。",
    "ejemplo": "A01234567, ana@mail.com",
    "enEquipo": "小组",
    "integrantes": "小组：{lista}",
    "entregoPor": "小组提交：由 {nombre} 发送。",
    "errores": {
      "maximo": "最多可以填写 {n} 名组员。",
      "desconocidos": "课程中找不到：{lista}。请检查学号或邮箱。",
      "yaEntregaron": "已单独或随其他小组提交：{lista}。",
      "tuMismo": "不要填写你自己的学号或邮箱，只填组员的。",
      "yaEntregoEquipo": "你的小组已经提交了此活动（由 {nombre} 发送）。"
    }
  },
  "editar": {
    "opcionesAlta": "创建选项",
    "promptTitulo": "你需要什么活动？（原始提示）",
    "promptAyuda": "这是你创建活动时写的内容。修改后打开「重新生成」，AI 会重新制作作业单。",
    "sinPrompt": "此活动创建于保存提示之前：请写下提示以便重新生成。",
    "regenerar": "保存时用 AI 重新生成作业单",
    "regenerarAyuda": "AI 会用这个提示重新生成题目、说明和评分标准（不消耗点数）。之前的作业单会保留，可以撤销。",
    "regenerarFijo": "已有提交：作业单不能再重新生成。",
    "regenerando": "正在用 AI 生成新的作业单…",
    "modalidadFija": "已有提交：活动形式不能再更改。"
  },
  "fechaAlta": "创建",
  "fechaCierre": "提交",
  "modalidadCorta": "形式",
  "sinCierre": "无截止日期",
  "errores": {
    "sinFoto": "此活动不接收照片：请提交 PDF 文件。",
    "sinPdf": "此活动不接收 PDF：请拍摄作业页。",
    "archivo": "未能收到第 {n} 题的文件。请检查是否为 PDF、Word、Excel、PowerPoint、图片、音频或视频及其大小。"
  }
};

export default altaReactivos;
