import type es from "./es";

const altaReactivos: typeof es = {
  "tiposReactivo": "Tipos de questão",
  "tiposAyuda": "Escolha os tipos de questão do seu {tipo}. Com “Misture” a IA os combina conforme o pedido.",
  "mezclar": "Misture",
  "tipos": {
    "opcion": "Múltipla escolha",
    "multirespuesta": "Múltiplas respostas",
    "verdadero_falso": "Verdadeiro ou falso",
    "completar": "Completar palavras",
    "relacion": "Relacionar colunas",
    "relacion_imagenes": "Relacionar com imagens",
    "numerica": "Numérica (só resultado)",
    "numerica_desarrollo": "Numérica com desenvolvimento",
    "texto": "Texto escrito",
    "carga_archivo": "Envio de arquivo"
  },
  "califica": "Quem avalia os arquivos?",
  "calificaIA": "IA",
  "calificaProfesor": "Professor",
  "calificaIAAyuda": "A IA revisa cada arquivo com a rubrica (conta como páginas). Áudio e vídeo você revisa.",
  "calificaProfesorAyuda": "Você revisa e avalia cada arquivo; a entrega espera sua revisão antes de ser liberada.",
  "instruccionesTitulo": "Instruções para a atividade",
  "instruccionesAyuda": "Informações para o aluno sobre como desenvolver a atividade. São impressas após o nome e a matrícula, com a tipografia da atividade (folha, PDF e página de entrega).",
  "instruccionesEjemplo": "Exemplo: Trabalhe individualmente. Escreva a caneta e destaque cada resultado. Você tem 50 minutos.",
  "entregaTitulo": "Como o aluno entrega",
  "entregaAyuda": "Escolha o que o aluno pode usar ao entregar. Pelo menos uma opção fica ligada.",
  "cargaArchivo": "Envio de arquivo",
  "cargaArchivoAyuda": "Enviar um PDF (por exemplo, escrito no tablet).",
  "tomarFoto": "Tirar foto",
  "tomarFotoAyuda": "Tirar uma foto de cada folha.",
  "encendido": "Ligado",
  "apagado": "Desligado",
  "hojaArchivo": "Responda esta questão com um arquivo: anexe-o ao entregar sua atividade.",
  "hojaArchivoPlataforma": "Responda esta questão anexando um arquivo no app.",
  "archivosTitulo": "Arquivos das questões",
  "archivosAyuda": "PDF, Word, Excel, PowerPoint, imagem, áudio ou vídeo. Até {n} arquivos por questão.",
  "archivoReactivo": "Questão {n}",
  "elegirArchivo": "Escolher arquivo",
  "quitar": "Remover",
  "faltaArchivo": "Anexe o arquivo da questão {n}.",
  "soloFoto": "Foto das suas folhas",
  "soloArchivo": "Arquivo PDF",
  "modalidad": "Modalidade da atividade",
  "individual": "Individual",
  "equipo": {
    "opcion": "Equipe",
    "individualAyuda": "Cada aluno entrega e recebe sua própria nota.",
    "equipoAyuda": "Um integrante entrega por todos e escreve as matrículas ou e-mails dos colegas; a nota e os comentários valem para toda a equipe.",
    "titulo": "Integrantes da equipe",
    "nombres": "Nomes",
    "ayuda": "Escreva as matrículas ou e-mails dos seus colegas (sem a sua), separados por vírgulas ou em linhas. A nota e os comentários serão para toda a equipe.",
    "ejemplo": "A01234567, ana@email.com",
    "enEquipo": "Em equipe",
    "integrantes": "Equipe: {lista}",
    "entregoPor": "Entrega em equipe: enviada por {nombre}.",
    "errores": {
      "maximo": "Você pode anotar até {n} colegas.",
      "desconocidos": "Não encontramos no curso: {lista}. Confira a matrícula ou o e-mail.",
      "yaEntregaron": "Já entregaram sozinhos ou com outra equipe: {lista}.",
      "tuMismo": "Não escreva sua própria matrícula ou e-mail, só os dos colegas.",
      "yaEntregoEquipo": "Sua equipe já entregou esta atividade (enviada por {nombre})."
    }
  },
  "editar": {
    "opcionesAlta": "Opções de criação",
    "promptTitulo": "Que atividade você precisa? (prompt original)",
    "promptAyuda": "É o que você escreveu ao criar a atividade. Altere e ligue «Gerar de novo» para a IA montar a folha novamente.",
    "sinPrompt": "Esta atividade foi criada antes de o prompt ser salvo: escreva-o para poder gerá-la de novo.",
    "regenerar": "Gerar a folha de novo com IA ao salvar",
    "regenerarAyuda": "A IA refaz as questões, as instruções e a rubrica com este prompt (sem consumir créditos). A folha anterior fica salva para desfazer.",
    "regenerarFijo": "Já há entregas: a folha não pode mais ser gerada de novo.",
    "regenerando": "Gerando a nova folha com IA…",
    "modalidadFija": "Já há entregas: a modalidade não muda mais."
  },
  "fechaAlta": "Criação",
  "fechaCierre": "Entrega",
  "modalidadCorta": "Modalidade",
  "sinCierre": "sem data de encerramento",
  "errores": {
    "sinFoto": "Esta atividade não recebe fotos: entregue seu arquivo PDF.",
    "sinPdf": "Esta atividade não recebe arquivos PDF: tire foto das suas folhas.",
    "archivo": "Não foi possível receber o arquivo da questão {n}. Verifique se é PDF, Word, Excel, PowerPoint, imagem, áudio ou vídeo e o tamanho."
  }
};

export default altaReactivos;
