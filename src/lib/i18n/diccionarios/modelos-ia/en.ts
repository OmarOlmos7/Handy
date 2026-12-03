import type es from "./es";

const modelosIA: typeof es = {
  titulo: "AI model and effort by task",
  texto:
    "Choose which model and effort the AI uses for each task. It applies to all your assignments, except those with their own level. More precision reads long work and difficult handwriting better, but takes longer and uses more.",
  usos: {
    diseno: { titulo: "Assignment design", texto: "To generate the assignment, its versions, the solution, the rubric and AI edits." },
    manuscrita: { titulo: "Grading handwritten assignments", texto: "To read and grade photos of the sheets the student solved by hand." },
    plataforma: {
      titulo: "Grading in-app assignments",
      texto: "To grade the written answers and worked solutions the student submits in the app. Closed items are graded without AI.",
    },
    pascal: { titulo: "Pascal assistant", texto: "For questions to Pascal and the self-study activities the student creates and grades. When the activity type needs it (handwritten work or reading photos), it uses Sonnet 5.5 - Low." },
  },
  predeterminado: "Default: {m}",
  respaldo: "If Haiku returns no answer, or the assignment has no answer key, grading switches to Sonnet 5.5 - Low on its own and that level is charged.",
  guardar: "Save models",
  guardados: "Your AI models were saved.",
  sinCobro: "Design does not charge credits per page.",
  alta: "Design with {d} · grading with {e} (≈ {c}). These come from your Settings.",
  soloEsta: "The level you choose here only applies to this assignment; your general Settings do not change.",
  sigueConfig: "If you leave it at {m}, the assignment follows your Settings.",
  evaluadaCon: "Graded with {m}",
  conRespaldo: "Graded with {m} (Haiku returned no answer)",
  superior: "Re-grade with a higher model",
  elegir: "Choose a model",
  opcion: "{m} · ≈ {c}",
  creditos: "{n} credits",
  boton: "Re-grade",
  evaluando: "Grading…",
  listo: "Done: re-graded with {m}.",
  soloEntrega: "Only this submission changes; the assignment and your Settings stay the same.",
  sinSuperior: "Already graded with the most precise model.",
};

export default modelosIA;
