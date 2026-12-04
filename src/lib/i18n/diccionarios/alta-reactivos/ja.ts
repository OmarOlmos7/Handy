import type es from "./es";

const altaReactivos: typeof es = {
  "tiposReactivo": "問題の種類",
  "tiposAyuda": "{tipo}の問題の種類を選びます。「ミックス」ではAIが依頼に合わせて組み合わせます。",
  "mezclar": "ミックス",
  "tipos": {
    "opcion": "多肢選択",
    "multirespuesta": "複数回答",
    "verdadero_falso": "正誤",
    "completar": "穴埋め",
    "relacion": "線結び",
    "relacion_imagenes": "画像との線結び",
    "numerica": "数値（答えのみ）",
    "numerica_desarrollo": "数値（途中式あり）",
    "texto": "記述",
    "carga_archivo": "ファイル提出"
  },
  "califica": "ファイルの採点者",
  "calificaIA": "AI",
  "calificaProfesor": "先生",
  "calificaIAAyuda": "AIがルーブリックで各ファイルを確認します（ページとして数えます）。音声と動画は先生が確認します。",
  "calificaProfesorAyuda": "先生が各ファイルを確認して採点します。提出物は確認が済むまで公開されません。",
  "instruccionesTitulo": "課題の指示",
  "instruccionesAyuda": "課題の進め方についての生徒向けの情報です。氏名と学籍番号の後に、課題の書体で印刷されます（用紙、PDF、提出ページ）。",
  "instruccionesEjemplo": "例：個人で取り組みます。ペンで書き、各答えを枠で囲みます。制限時間は50分です。",
  "entregaTitulo": "生徒の提出方法",
  "entregaAyuda": "提出時に生徒が使える方法を選びます。少なくとも1つはオンのままです。",
  "cargaArchivo": "ファイル提出",
  "cargaArchivoAyuda": "PDFを提出（例：タブレットで書いたもの）。",
  "tomarFoto": "写真を撮る",
  "tomarFotoAyuda": "各ページの写真を撮ります。",
  "encendido": "オン",
  "apagado": "オフ",
  "hojaArchivo": "この問題はファイルで答えます。課題の提出時に添付してください。",
  "hojaArchivoPlataforma": "この問題はアプリでファイルを添付して答えます。",
  "archivosTitulo": "問題のファイル",
  "archivosAyuda": "PDF、Word、Excel、PowerPoint、画像、音声、動画。1問につき{n}ファイルまで。",
  "archivoReactivo": "問題{n}",
  "elegirArchivo": "ファイルを選ぶ",
  "quitar": "削除",
  "faltaArchivo": "問題{n}のファイルを添付してください。",
  "soloFoto": "ページの写真",
  "soloArchivo": "PDFファイル",
  "errores": {
    "sinFoto": "この課題は写真を受け付けません。PDFファイルを提出してください。",
    "sinPdf": "この課題はPDFを受け付けません。ページの写真を撮ってください。",
    "archivo": "問題{n}のファイルを受け取れませんでした。PDF、Word、Excel、PowerPoint、画像、音声、動画か、サイズを確認してください。"
  }
};

export default altaReactivos;
