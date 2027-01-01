import type es from "./es";

const detonadores: typeof es = {
  boton: "自動お知らせ",
  botonAyuda: "課題トリガー：公開時のお知らせと提出期限の1日前のリマインダー",
  titulo: "課題トリガー",
  descripcion:
    "各課題が公開されるとクラス全体に「お知らせ」（とメール）で通知し、提出期限の1日前にはまだ提出していない生徒だけにリマインダーを送ります。",
  activo: "このコースで自動お知らせを送る",
  si: "オン",
  no: "オフ",
  tipo: "課題の種類",
  publicacion: "公開時",
  recordatorio: "提出の1日前",
  general: "すべての種類（既定）",
  generalAyuda: "種類のない課題と新しい種類に適用されます。",
  ayuda: "公開のお知らせは課題の公開日時（ない場合は作成時）に送られます。リマインダーには提出期限が必要です。メキシコ中部時間。",
  guardar: "保存",
  cerrar: "閉じる",
  guardado: "保存しました。",
  cargando: "読み込み中…",
  error: "保存できませんでした。もう一度お試しください。",
  mensajes: {
    publicacionAsunto: "新しい課題：{titulo}",
    publicacionTexto: "課題「{titulo}」（{tipo}）が公開されました。{entrega}",
    entrega: "提出期限：{cierre}。",
    recordatorioAsunto: "リマインダー：「{titulo}」の提出期限は {cierre} です",
    recordatorioTexto: "「{titulo}」（{tipo}）の提出は {cierre} に締め切られます。まだの場合はそれまでに提出してください。",
    tipoSin: "課題",
    abrir: "コースで開く：{url}",
    pie: "iEureka eskola からの自動お知らせです。",
  },
};

export default detonadores;
