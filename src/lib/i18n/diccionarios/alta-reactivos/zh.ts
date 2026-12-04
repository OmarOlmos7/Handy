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
  "errores": {
    "sinFoto": "此活动不接收照片：请提交 PDF 文件。",
    "sinPdf": "此活动不接收 PDF：请拍摄作业页。",
    "archivo": "未能收到第 {n} 题的文件。请检查是否为 PDF、Word、Excel、PowerPoint、图片、音频或视频及其大小。"
  }
};

export default altaReactivos;
