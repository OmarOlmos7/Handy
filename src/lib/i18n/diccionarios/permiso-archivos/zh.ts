import type es from "./es";

const permisoArchivos: typeof es = {
  titulo: "选择文件之前",
  soloElegidos: "iEureka eskola 只会收到你逐个选择的文件，无法查看或浏览你的相册、图库或文件夹。",
  camara: "将打开相机：只会上传你此刻拍摄的照片。",
  tipos: "此处可上传：",
  revision: "上传时，我们会检查每个文件是否真的是所标示的类型（不只看文件名），并删除照片中的隐藏数据，例如位置。",
  sistema: "你的手机或电脑可能还会单独请求相机或照片权限。你可以随时拒绝或撤销。",
  privacidad: "隐私声明",
  permitir: "知道了，选择文件",
  permitirCamara: "知道了，打开相机",
  cancelar: "取消",
  cerrar: "关闭",
  rechazadoTitulo: "不允许的文件",
  rechazado1: "“{nombres}”未被接受。此处只能上传：{tipos}。",
  rechazadoN: "{n} 个文件未被接受（{nombres}）。此处只能上传：{tipos}。",
  clases: {
    fotos: "照片（JPG、PNG、WebP 或 GIF）",
    camara: "用相机拍摄的照片",
    pdf: "PDF",
    word: "Word（.docx）",
    excel: "Excel（.xlsx）",
    ppt: "PowerPoint（.pptx）",
    audio: "音频（MP3、M4A、WAV、OGG、AAC）",
    video: "视频（MP4、MOV、WebM）",
    texto: "文本（.txt 或 .md）",
  },
};

export default permisoArchivos;
