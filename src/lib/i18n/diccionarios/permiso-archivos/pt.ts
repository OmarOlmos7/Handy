import type es from "./es";

const permisoArchivos: typeof es = {
  titulo: "Antes de escolher seus arquivos",
  soloElegidos: "O iEureka eskola recebe apenas os arquivos que você escolher, um por um. Ele não pode ver nem examinar sua galeria, seus álbuns ou suas pastas.",
  camara: "A câmera vai abrir: só é enviada a foto que você tirar agora.",
  tipos: "Aceitos aqui:",
  revision: "Ao enviar, verificamos se cada arquivo é mesmo do tipo que diz ser (não só pelo nome) e removemos das fotos os dados ocultos, como a localização.",
  sistema: "Seu celular ou computador também pode pedir uma permissão própria para a câmera ou as fotos. Você pode negá-la ou retirá-la quando quiser.",
  privacidad: "Aviso de privacidade",
  permitir: "Entendi, escolher arquivos",
  permitirCamara: "Entendi, abrir a câmera",
  cancelar: "Cancelar",
  cerrar: "Fechar",
  rechazadoTitulo: "Arquivo não permitido",
  rechazado1: "“{nombres}” não foi aceito. Aqui só podem ser enviados: {tipos}.",
  rechazadoN: "{n} arquivos não foram aceitos ({nombres}). Aqui só podem ser enviados: {tipos}.",
  clases: {
    fotos: "Fotos (JPG, PNG, WebP ou GIF)",
    camara: "Foto tirada com a câmera",
    pdf: "PDF",
    word: "Word (.docx)",
    excel: "Excel (.xlsx)",
    ppt: "PowerPoint (.pptx)",
    audio: "Áudio (MP3, M4A, WAV, OGG, AAC)",
    video: "Vídeo (MP4, MOV, WebM)",
    texto: "Texto (.txt ou .md)",
  },
};

export default permisoArchivos;
