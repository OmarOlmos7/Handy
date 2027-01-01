# Privacidad y protección de datos

Responde a la dimensión "Privacidad y Seguridad" (datos personales, datos institucionales,
consentimiento) y al hallazgo TCA "Privacidad y datos": riesgo de transferir datos a terceros
sin protocolos ni convenios firmados.

Marco legal considerado: Ley Federal de Protección de Datos Personales en Posesión de los
Particulares (México, 2025) y su reglamento; condiciones por país en `/politica-de-datos`
(FERPA y COPPA en EE. UU., RGPD en Europa, entre otros).

## 1. Roles

- **La institución (Tec) o el profesor** es el responsable de los datos de sus alumnos.
- **iEureka eskola** actúa como encargado: trata los datos solo para dar el servicio y según
  las instrucciones del responsable. Se ofrece firmar un convenio de tratamiento de datos (DPA)
  con el contenido de la sección 8.

## 2. Inventario de datos

| Categoría | Datos | Titular | Finalidad | Se envía a la IA |
| --- | --- | --- | --- | --- |
| Identificación | Nombre, matrícula, correo | Profesor, alumno | Cuenta, listas, reportes | **No** |
| Autenticación | Contraseña (hash scrypt con sal), sesiones (token con hash) | Profesor, alumno | Acceso | No |
| Académicos | Fotos de hojas, respuestas, calificaciones, comentarios | Alumno | Evaluación y retroalimentación | Solo las fotos de las hojas y la rúbrica (la foto puede mostrar el nombre que el alumno escribió a mano) |
| Material docente | Actividades, soluciones, rúbricas, planeaciones | Profesor | Servicio | Sí, para generar o evaluar |
| Perfil de aprendizaje | Autodiagnóstico, resultados de pruebas | Alumno | Personalización (opcional) | Solo indicadores calculados, sin identidad |
| Técnicos | IP (para ciudad y clima, se resuelve dentro del servidor), idioma | Todos | Operación | No |
| Pago | Estado del pago y referencia de Mercado Pago | Alumno | Licencia | No. La tarjeta la procesa Mercado Pago |

**No se tratan:** datos biométricos (el reconocimiento facial se eliminó en diciembre de 2026),
datos de salud, datos financieros sensibles, geolocalización precisa.

## 3. Minimización hacia la IA

- El código no incluye nombre, matrícula ni correo en ninguna petición a la IA (regla del proyecto, revisada en cada cambio).
- Se pide a los alumnos no escribir datos personales extra en la hoja.
- Pascal y el perfil de aprendizaje usan solo indicadores, sin datos de identificación.
- Las conversaciones con Pascal no se guardan.

## 4. Consentimiento

- Aceptación obligatoria y versionada de Aviso de privacidad y Términos al crear cuenta
  (se guarda `{version, fecha}`). Pendiente: volver a pedirla a cuentas existentes cuando cambie la versión.
- Aviso de permiso y revisión de contenido antes de subir archivos o fotos.
- Consentimiento específico para el perfil de aprendizaje, que es opcional.
- Menores de edad: la escuela o el profesor obtiene la autorización del tutor cuando la ley lo
  exige; el tutor puede pedir el borrado.

## 5. Conservación y borrado

| Dato | Plazo |
| --- | --- |
| Fotos de las entregas | 7 días después de liberar resultados; luego quedan solo en el PDF corregido |
| Actividades y reportes | 1 año desde el último reporte; aviso al profesor 30 días antes |
| Respaldos | 14 días rotativos |
| Cuenta | Hasta que el titular o la institución pidan la baja |

El alumno puede salir de un curso y su trabajo en él se borra. Las solicitudes de borrado total
de cuenta, acceso, rectificación, cancelación u oposición (ARCO) se atienden en
privacidad@ieureka-eskola.com en un máximo de 20 días hábiles. Al terminar el contrato con la
institución, se entregan sus datos en Excel/CSV/PDF y se borran en 30 días, incluidos respaldos.

## 6. Transferencias a terceros

Solo a subencargados necesarios para el servicio, con obligación contractual de
confidencialidad y sin uso propio de los datos. Lista en [subencargados.md](subencargados.md).
No se venden datos, no se usan para publicidad ni para entrenar modelos de IA.

## 7. Datos institucionales

- Cada profesor ve solo sus cursos; cada alumno solo sus resultados.
- El administrador de la plataforma accede a datos solo para soporte (bitácora de accesos administrativos en la hoja de ruta).
- Exportación completa disponible en cualquier momento (Excel, CSV de Canvas, PDF).

## 8. Contenido mínimo del convenio de tratamiento de datos (DPA)

1. Objeto, duración, naturaleza y finalidad del tratamiento; categorías de datos y titulares (sección 2).
2. Tratamiento solo bajo instrucciones documentadas del Tec.
3. Confidencialidad del personal con acceso.
4. Medidas de seguridad ([seguridad.md](seguridad.md)).
5. Subencargados autorizados y aviso previo de 30 días antes de agregar uno.
6. Apoyo para atender derechos ARCO.
7. Aviso de vulneraciones en máximo 72 horas ([respuesta-incidentes.md](respuesta-incidentes.md)).
8. Devolución y borrado al terminar.
9. Derecho de auditoría del Tec (cuestionario anual o revisión documental).

## 9. Pendientes

- Revisión de los avisos por un abogado (hoy marcados como borrador en la app).
- Publicar domicilio fiscal (`PRIVACIDAD_DOMICILIO`) y crear el buzón de privacidad.
- Botón de borrado de cuenta y descarga de datos en autoservicio.
