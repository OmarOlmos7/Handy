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
  "modalidad": "取り組み方",
  "individual": "個人",
  "equipo": {
    "opcion": "チーム",
    "individualAyuda": "各生徒が提出し、それぞれ成績を受け取ります。",
    "equipoAyuda": "代表者が全員分を提出し、メンバーの学籍番号かメールを入力します。成績とコメントはチーム全員に適用されます。",
    "titulo": "チームのメンバー",
    "nombres": "氏名",
    "ayuda": "メンバーの学籍番号かメール（自分のものは除く）をカンマか改行で区切って入力してください。成績とコメントはチーム全員に適用されます。",
    "ejemplo": "A01234567, ana@mail.com",
    "enEquipo": "チーム",
    "integrantes": "チーム：{lista}",
    "entregoPor": "チームで提出：{nombre} が送信しました。",
    "errores": {
      "maximo": "メンバーは {n} 人まで入力できます。",
      "desconocidos": "コースに見つかりません：{lista}。学籍番号かメールを確認してください。",
      "yaEntregaron": "すでに個人または別のチームで提出済み：{lista}。",
      "tuMismo": "自分の学籍番号やメールではなく、メンバーのものだけを入力してください。",
      "yaEntregoEquipo": "あなたのチームはこの課題をすでに提出しました（{nombre} が送信）。"
    }
  },
  "editar": {
    "opcionesAlta": "作成時のオプション",
    "promptTitulo": "どんな課題が必要ですか？（元のプロンプト）",
    "promptAyuda": "課題を作成したときに書いた内容です。変更して「再生成」をオンにすると、AI がシートを作り直します。",
    "sinPrompt": "この課題はプロンプトが保存される前に作成されました。再生成するにはプロンプトを書いてください。",
    "regenerar": "保存時に AI でシートを再生成する",
    "regenerarAyuda": "このプロンプトで AI が問題・指示・ルーブリックを作り直します（クレジット不要）。元のシートは元に戻せるよう保存されます。",
    "regenerarFijo": "すでに提出があるため、シートは再生成できません。",
    "regenerando": "AI で新しいシートを作成しています…",
    "modalidadFija": "すでに提出があるため、取り組み方は変更できません。"
  },
  "fechaAlta": "作成",
  "fechaCierre": "提出",
  "modalidadCorta": "形式",
  "sinCierre": "締切なし",
  "errores": {
    "sinFoto": "この課題は写真を受け付けません。PDFファイルを提出してください。",
    "sinPdf": "この課題はPDFを受け付けません。ページの写真を撮ってください。",
    "archivo": "問題{n}のファイルを受け取れませんでした。PDF、Word、Excel、PowerPoint、画像、音声、動画か、サイズを確認してください。"
  }
};

export default altaReactivos;
