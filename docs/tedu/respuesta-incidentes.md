# Plan de respuesta a incidentes

## 1. Qué es un incidente

- **Seguridad:** acceso no autorizado, fuga o pérdida de datos, cuenta comprometida, malware.
- **Servicio:** caída, lentitud grave, evaluaciones que no se procesan, pérdida de archivos.

## 2. Severidades

| Severidad | Ejemplo | Respuesta inicial | Meta de solución |
| --- | --- | --- | --- |
| S1 Crítica | Plataforma caída o datos expuestos | 1 hora (horario extendido) | 4 horas para restablecer servicio |
| S2 Alta | Una función clave falla para muchos usuarios | 4 horas hábiles | 1 día hábil |
| S3 Media | Falla con alternativa | 1 día hábil | 5 días hábiles |
| S4 Baja | Duda, detalle visual | 2 días hábiles | Siguiente versión |

## 3. Pasos

1. **Detectar.** Monitoreo externo (cada 5 min), reportes de usuarios en support@ieureka-eskola.com.
2. **Contener.** Desactivar la función afectada, revocar sesiones (borrar sesiones activas),
   rotar llaves de API y contraseñas del servidor, bloquear IPs.
3. **Erradicar y recuperar.** Corregir por pull request, restaurar desde respaldo verificado si hace falta.
4. **Notificar.** Si hay datos personales afectados: aviso al contacto institucional del Tec en
   máximo 72 horas con qué pasó, qué datos, a quién afecta, qué se hizo y qué recomendamos; aviso a
   los titulares cuando afecte de forma importante sus derechos (Ley Federal de Protección de Datos).
5. **Aprender.** Informe posterior en 10 días hábiles con causa raíz y acciones.

## 4. Contactos

| Rol | Contacto |
| --- | --- |
| Responsable de seguridad y privacidad | Fundador de Ieureka · privacidad@ieureka-eskola.com |
| Soporte | support@ieureka-eskola.com |
| Contacto del Tec | Se define en el convenio |
