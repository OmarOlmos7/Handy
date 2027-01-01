// Detonador de actividades: avisos automáticos al publicar una actividad y un día antes de su entrega.
const detonadores = {
  boton: "Avisos automáticos",
  botonAyuda: "Detonador de actividades: avisos al publicar y recordatorio un día antes de la entrega",
  titulo: "Detonador de actividades",
  descripcion:
    "La app manda un aviso al grupo en la herramienta de Avisos (y por correo) cuando se publica cada actividad, y un recordatorio un día antes de su fecha de entrega solo a quien aún no entrega.",
  activo: "Enviar avisos automáticos en este curso",
  si: "Encendido",
  no: "Apagado",
  tipo: "Tipo de actividad",
  publicacion: "Al publicar",
  recordatorio: "1 día antes de la entrega",
  general: "Todos los tipos (por omisión)",
  generalAyuda: "Vale para las actividades sin tipo y para los tipos nuevos.",
  ayuda:
    "El aviso de publicación sale en la fecha de alta de la actividad (o al crearla, si no tiene). El recordatorio necesita fecha de entrega. Hora del centro de México.",
  guardar: "Guardar",
  cerrar: "Cerrar",
  guardado: "Listo, se guardó.",
  cargando: "Cargando…",
  error: "No se pudo guardar. Intenta de nuevo.",
  mensajes: {
    publicacionAsunto: "Nueva actividad: {titulo}",
    publicacionTexto: "Ya está publicada la actividad «{titulo}» ({tipo}).{entrega}",
    entrega: " Fecha de entrega: {cierre}.",
    recordatorioAsunto: "Recordatorio: «{titulo}» se entrega el {cierre}",
    recordatorioTexto: "Te recordamos que la entrega de «{titulo}» ({tipo}) cierra el {cierre}. Si aún no la envías, hazlo antes de esa hora.",
    tipoSin: "actividad",
    abrir: "Ábrela en tu curso: {url}",
    pie: "Aviso automático de iEureka eskola.",
  },
};

export default detonadores;
