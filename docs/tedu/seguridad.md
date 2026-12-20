# Seguridad de la información

Responde al hallazgo TCA "Normas de seguridad" (brechas que vulneran la red interna o exponen
información crítica) y a las políticas VTD de Seguridad de la Información y Seguridad de
Aplicaciones.

## 1. Superficie expuesta a la institución

- iEureka eskola es un servicio externo (SaaS). **No se instala nada en la red ni en los equipos
  del Tec**, no pide VPN, puertos abiertos, cuentas de dominio ni acceso a sistemas internos.
- La única integración prevista con sistemas del Tec es LTI 1.3 con Canvas, que funciona con
  firmas y no comparte contraseñas (ver [integracion-canvas.md](integracion-canvas.md)).

## 2. Controles implementados

| Área | Control | Dónde |
| --- | --- | --- |
| Cifrado en tránsito | HTTPS obligatorio con certificado Let's Encrypt renovado automáticamente; HSTS | `despliegue/Caddyfile` |
| Encabezados | `Strict-Transport-Security`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN`, `Referrer-Policy`, `Permissions-Policy` | `despliegue/Caddyfile` |
| Contraseñas | Hash scrypt con sal única por cuenta; nunca se guardan en claro | `src/lib/cuentas.ts` |
| Sesiones | Token aleatorio, guardado como hash; cookie `httpOnly`, `secure`, `SameSite=Lax`; caducan a los 30 días | `src/lib/sesion.ts` |
| Recuperación de cuenta | Enlace de un solo uso que vale una hora (se guarda solo su hash), con espera de un minuto entre solicitudes | `src/lib/recuperacion.ts` |
| Autorización | Cada consulta valida que el curso o la entrega pertenezcan al profesor o alumno de la sesión | `src/app/acciones*.ts`, `src/app/api` |
| Archivos | Enlaces firmados con caducidad para descargar archivos y para imprimir | `src/lib/firma-archivo.ts`, `src/lib/firma-impresion.ts` |
| Contenedor | App en Docker con usuario sin privilegios (`USER node`); base y archivos en volumen aparte | `Dockerfile`, `docker-compose.yml` |
| Disponibilidad | Healthcheck, reinicio automático, despliegue sin caída; monitoreo externo cada 5 minutos con GitHub Actions (salud, ingreso, certificado, antigüedad del respaldo) | `despliegue/vigilancia/` |
| Respaldos | Diario, verificado, 14 días; prueba de restauración | `despliegue/vigilancia/respaldo.sh`, `probar-restauracion.sh` |
| Secretos | Llaves en `.env` del servidor, fuera del repositorio | `despliegue/env.ejemplo` |
| Dependencias | Versiones fijas en `package-lock.json`; revisión con `npm audit` en cada actualización | — |
| Desarrollo | Cambios solo por pull request con pruebas, lint y compilación antes de fusionar | `CLAUDE.md` |

## 3. Brechas conocidas y plan

| Brecha | Riesgo | Plan |
| --- | --- | --- |
| Sin límite de intentos de ingreso | Adivinar contraseñas | Bloqueo temporal tras 5 intentos fallidos por cuenta e IP |
| Sin segundo factor (MFA) | Robo de cuenta del profesor | TOTP opcional para profesores, obligatorio para administradores |
| Sin bitácora de cambios de calificación | Trazabilidad | Registro de quién cambió qué y cuándo en cada evaluación |
| Base de datos JSON sin cifrado en reposo a nivel aplicación | Exposición si se compromete el servidor | Migrar a PostgreSQL con cifrado de disco y respaldos cifrados fuera del VPS |
| Sin prueba de penetración externa | Fallas no detectadas | OWASP ZAP baseline en cada versión y prueba anual por tercero |
| Sin Política de Seguridad de Contenido (CSP) | Mitigación de XSS | CSP con nonces una vez estabilizada la integración LTI |
| Origen del servidor expuesto | Ataques directos | WAF (Cloudflare) y cerrar puertos 80/443 al resto de internet |

## 4. Gestión de vulnerabilidades

- Reportes de seguridad a support@ieureka-eskola.com con asunto "Seguridad".
- Severidad crítica: mitigación en 72 horas; alta: 14 días; media: 30 días.
- Actualizaciones de seguridad del sistema operativo con `unattended-upgrades` y `fail2ban` para SSH (configuración del VPS; confirmar antes de la evaluación TCA).

## 5. Continuidad

- Objetivo de punto de recuperación (RPO): 24 horas (respaldo diario).
- Objetivo de tiempo de recuperación (RTO): 4 horas (restauración probada del volumen).
- Respuesta a incidentes en [respuesta-incidentes.md](respuesta-incidentes.md).
