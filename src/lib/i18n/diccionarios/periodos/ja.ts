import type es from "./es";

const periodos: typeof es = {
  titulo: "評価期間",
  numero: "期間の数",
  periodo: "期間 {n}",
  corto: "P{n}",
  inicio: "開始",
  fin: "終了",
  ayuda: "各アクティビティは提出日の期間に入ります。各期間の比重は成績簿の評価計画で設定します。",
  ayudaUno: "期間が1つの場合、コース全体で評価します。日付は任意です。",
  errores: {
    numero: "期間は1〜4で選んでください。",
    fechas: "日付を確認してください。各期間に開始と終了が必要で、終了は開始より前にできません。",
    orden: "各期間は前の期間の終了後に始まる必要があります。",
    suma: "期間の割合の合計は100%にしてください。",
  },
  tarjeta: "評価期間 {n}",
  actual: "現在の期間",
  plan: {
    titulo: "最終成績に占める各期間の比重",
    descripcion: "最終成績は各期間の成績にその割合を掛けて合計します。アクティビティの種類ごとの割合は各期間内で適用されます。",
    porcentajeDe: "{p}の割合",
    total: "合計: {n}%",
    igual: "均等に分ける",
    sinPeriodos: "このコースは全体で評価されます。期間に分けるにはコースカードの歯車を使ってください。",
    guardar: "期間を保存",
  },
  cuaderno: {
    ver: "表示",
    todos: "すべての期間",
    nota: "期間の成績",
    pesoPeriodo: "最終成績の {n}%",
    resumen: "期間別の最終成績",
    parcial: "現時点で最終成績の {n}% が採点済みです。",
    sinActividades: "この期間のアクティビティはありません",
  },
};

export default periodos;
