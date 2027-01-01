# Lista de subencargados

Terceros que tratan datos por cuenta de iEureka eskola. Se avisará a las instituciones con
convenio 30 días antes de agregar o cambiar uno.

| Subencargado | Servicio | Datos que recibe | Ubicación | Garantías |
| --- | --- | --- | --- | --- |
| Hostinger | Servidor (VPS), DNS y buzones de correo | Todos los datos de la plataforma (cifrados en tránsito) | Centro de datos de Hostinger (confirmar región del VPS en hPanel) | Términos y acuerdo de tratamiento de datos de Hostinger |
| Anthropic | API de IA (Claude) | Fotos de hojas, rúbricas, material docente. **Sin** nombre, matrícula ni correo | Estados Unidos | Términos comerciales: sin entrenamiento con datos de la API; acuerdo de tratamiento de datos de Anthropic |
| Brevo (Sendinblue) | Envío de correo transaccional | Correo y nombre del destinatario, contenido del aviso | Unión Europea | RGPD; acuerdo de tratamiento de datos de Brevo |
| Mercado Pago | Cobro de licencias | Monto y referencia; los datos de tarjeta los captura Mercado Pago, no la plataforma | México / Latinoamérica | PCI DSS; términos de Mercado Pago |
| MET Norway | Pronóstico del clima | Solo coordenadas de la ciudad (no la IP ni datos del usuario) | Noruega | Servicio público, sin datos personales |

La ubicación por IP se resuelve con una base local (DB-IP Lite) dentro del servidor: la IP no se
envía a ningún tercero.
