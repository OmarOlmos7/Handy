import type es from "./es";

const detonadores: typeof es = {
  boton: "Avisos automáticos",
  botonAyuda: "Gatilho de atividades: aviso ao publicar e lembrete um dia antes da entrega",
  titulo: "Gatilho de atividades",
  descripcion:
    "O app envia um aviso à turma na ferramenta Avisos (e por e-mail) quando cada atividade é publicada, e um lembrete um dia antes do prazo de entrega apenas para quem ainda não entregou.",
  activo: "Enviar avisos automáticos neste curso",
  si: "Ligado",
  no: "Desligado",
  tipo: "Tipo de atividade",
  publicacion: "Ao publicar",
  recordatorio: "1 dia antes da entrega",
  general: "Todos os tipos (padrão)",
  generalAyuda: "Vale para atividades sem tipo e para tipos novos.",
  ayuda:
    "O aviso de publicação sai na data de liberação da atividade (ou ao criá-la, se não tiver). O lembrete precisa de data de entrega. Horário do centro do México.",
  guardar: "Salvar",
  cerrar: "Fechar",
  guardado: "Pronto, salvo.",
  cargando: "Carregando…",
  error: "Não foi possível salvar. Tente novamente.",
  mensajes: {
    publicacionAsunto: "Nova atividade: {titulo}",
    publicacionTexto: "A atividade «{titulo}» ({tipo}) já está publicada.{entrega}",
    entrega: " Prazo de entrega: {cierre}.",
    recordatorioAsunto: "Lembrete: «{titulo}» vence em {cierre}",
    recordatorioTexto: "Lembramos que a entrega de «{titulo}» ({tipo}) fecha em {cierre}. Se ainda não enviou, faça isso antes desse horário.",
    tipoSin: "atividade",
    abrir: "Abra no seu curso: {url}",
    pie: "Aviso automático do iEureka eskola.",
  },
};

export default detonadores;
