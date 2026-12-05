import type es from "./es";

const modelosIA: typeof es = {
  titulo: "Modelo de IA e esforço por uso",
  texto:
    "Escolha com qual modelo e esforço a IA trabalha em cada tarefa. Vale para todas as suas atividades, exceto as que têm nível próprio. Mais precisão lê melhor desenvolvimentos longos e letra difícil, mas demora mais e consome mais.",
  usos: {
    diseno: { titulo: "Criação de atividades", texto: "Para gerar a atividade, suas versões, a solução, a rubrica e as edições com IA." },
    manuscrita: { titulo: "Avaliação de atividades manuscritas", texto: "Para ler e avaliar as fotos das folhas que o aluno resolveu à mão." },
    plataforma: {
      titulo: "Avaliação de atividades na plataforma",
      texto: "Para avaliar as respostas escritas e os desenvolvimentos que o aluno entrega no app. As questões fechadas são corrigidas sem IA.",
    },
    pascal: { titulo: "Assistente Pascal", texto: "Para as perguntas ao Pascal e as atividades de autoestudo que o aluno cria e avalia. Se o tipo de atividade exigir (exercícios à mão ou leitura de fotos), usa Sonnet 5.5 - Baixo." },
  },
  predeterminado: "Padrão: {m}",
  respaldo: "Se o Haiku não devolver resposta, ou a atividade não tiver solução de referência, a avaliação passa sozinha para Sonnet 5.5 - Baixo e esse nível é cobrado.",
  guardar: "Salvar modelos",
  guardados: "Seus modelos de IA foram salvos.",
  sinCobro: "A criação não cobra créditos por página.",
  alta: "Criação com {d} · avaliação com {e} (≈ {c}). São os da sua Configuração.",
  altaPropia: "Criação com {d} (só esta atividade) · avaliação com {e} (≈ {c}), da sua Configuração.",
  soloEsta: "O nível escolhido aqui vale só para esta atividade; sua Configuração geral não muda.",
  sigueConfig: "Se deixar em {m}, a atividade segue a sua Configuração.",
  evaluadaCon: "Avaliada com {m}",
  conRespaldo: "Avaliada com {m} (o Haiku não respondeu)",
  superior: "Reavaliar com um modelo superior",
  elegir: "Escolha um modelo",
  opcion: "{m} · ≈ {c}",
  creditos: "{n} créditos",
  boton: "Reavaliar",
  evaluando: "Avaliando…",
  listo: "Pronto: reavaliada com {m}.",
  soloEntrega: "Só esta entrega muda; a atividade e sua Configuração continuam iguais.",
  sinSuperior: "Já foi avaliada com o modelo mais preciso.",
  // Alta (diseño) y evaluación: modelo solo para esta actividad
  personalizar: "Personalizar o modelo para criar esta atividade",
  ocultar: "Ocultar",
  disenoAviso: "Esta escolha vale só para a criação desta atividade (gerá-la, suas versões, a solução e a rubrica). Sua Configuração não muda.",
  evalTitulo: "Modelo de IA para avaliar esta atividade",
  evalActual: "Avaliada com {m}",
  evalConfig: "da sua Configuração",
  evalPropio: "escolhido para esta atividade",
  evalBoton: "Trocar modelo",
  evalAviso: "Esta escolha vale só para a atividade que está sendo avaliada; sua Configuração e suas outras atividades não mudam.",
  evalGuardar: "Salvar para esta atividade",
  evalGuardado: "Salvo: as próximas avaliações desta atividade usarão {m}.",
};

export default modelosIA;
