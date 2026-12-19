import type es from "./es";

const modelosIA: typeof es = {
  titulo: "用途ごとのAIモデルと推論量",
  texto:
    "作業ごとにAIが使うモデルと推論量を選びます。独自のレベルを設定した課題を除き、すべての課題に適用されます。精度が高いほど長い解答や読みにくい字を正確に読めますが、時間と消費が増えます。",
  usos: {
    diseno: { titulo: "課題の作成", texto: "課題、別バージョン、解答、ルーブリックの生成とAIによる編集に使います。" },
    manuscrita: { titulo: "手書き課題の評価", texto: "生徒が手書きで解いた用紙の写真を読み取り、評価します。" },
    plataforma: {
      titulo: "オンライン課題の評価",
      texto: "生徒がアプリで提出した記述式の解答や途中式を評価します。選択式の設問はAIを使わずに採点します。",
    },
    pascal: { titulo: "アシスタント Pascal", texto: "Pascal への質問と、生徒が作成・評価する自習課題に使います。課題の種類が必要とする場合（手書きの途中式や写真の読み取り）は Sonnet 5.5 - 低を使います。" },
  },
  predeterminado: "既定: {m}",
  respaldo: "Haikuが回答を返さない場合や、課題に模範解答がない場合は、自動的にSonnet 5.5 - 低で評価し、その料金がかかります。",
  guardar: "モデルを保存",
  guardados: "AIモデルを保存しました。",
  sinCobro: "課題の作成にはページごとのクレジットはかかりません。",
  alta: "作成は{d}・評価は{e}（≈ {c}）。設定の内容です。",
  altaPropia: "作成は{d}（この課題のみ）・評価は{e}（≈ {c}、設定より）。",
  soloEsta: "ここで選んだレベルはこの課題だけに適用され、全体の設定は変わりません。",
  sigueConfig: "{m}のままにすると、この課題は設定に従います。",
  evaluadaCon: "{m}で評価",
  conRespaldo: "{m}で評価（Haikuが回答を返しませんでした）",
  superior: "上位のモデルで再評価",
  elegir: "モデルを選択",
  opcion: "{m}・≈ {c}",
  creditos: "{n}クレジット",
  boton: "再評価",
  evaluando: "評価中…",
  listo: "完了: {m}で再評価しました。",
  soloEntrega: "変わるのはこの提出物だけで、課題と設定は変わりません。",
  sinSuperior: "すでに最も精度の高いモデルで評価済みです。",
  // Alta (diseño) y evaluación: modelo solo para esta actividad
  personalizar: "この課題の作成に使うモデルをカスタマイズ",
  ocultar: "閉じる",
  disenoAviso: "この選択はこの課題の作成（生成、別バージョン、解答、ルーブリック）にのみ適用されます。設定は変わりません。",
  evalTitulo: "この課題の評価に使うAIモデル",
  evalActual: "{m}で評価",
  evalConfig: "設定より",
  evalPropio: "この課題用に選択",
  evalBoton: "モデルを変更",
  evalAviso: "この選択は評価中のこの課題にのみ適用されます。設定やほかの課題は変わりません。",
  evalGuardar: "この課題に保存",
  evalGuardado: "保存しました: この課題の次回以降の評価は{m}を使います。",
};

export default modelosIA;
