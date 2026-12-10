import type es from "./es";

const permisoArchivos: typeof es = {
  titulo: "ファイルを選ぶ前に",
  soloElegidos: "iEureka eskola が受け取るのは、あなたが選んだファイルだけです。ギャラリー、アルバム、フォルダーを見たり調べたりすることはできません。",
  camara: "カメラが開きます。今撮った写真だけがアップロードされます。",
  tipos: "ここで使える形式：",
  revision: "アップロード時に、各ファイルが名前だけでなく中身も表示どおりの形式かを確認し、写真から位置情報などの隠れたデータを削除します。",
  sistema: "スマートフォンやパソコンが、カメラや写真について独自に許可を求めることがあります。いつでも拒否または取り消しできます。",
  privacidad: "プライバシーに関するお知らせ",
  permitir: "わかりました。ファイルを選ぶ",
  permitirCamara: "わかりました。カメラを開く",
  cancelar: "キャンセル",
  cerrar: "閉じる",
  rechazadoTitulo: "許可されていないファイル",
  rechazado1: "「{nombres}」は受け付けられませんでした。ここでアップロードできるのは {tipos} のみです。",
  rechazadoN: "{n} 件のファイル（{nombres}）は受け付けられませんでした。ここでアップロードできるのは {tipos} のみです。",
  clases: {
    fotos: "写真（JPG、PNG、WebP、GIF）",
    camara: "カメラで撮った写真",
    pdf: "PDF",
    word: "Word（.docx）",
    excel: "Excel（.xlsx）",
    ppt: "PowerPoint（.pptx）",
    audio: "音声（MP3、M4A、WAV、OGG、AAC）",
    video: "動画（MP4、MOV、WebM）",
    texto: "テキスト（.txt、.md）",
  },
};

export default permisoArchivos;
