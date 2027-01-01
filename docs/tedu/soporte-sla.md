# Soporte y acuerdo de nivel de servicio (SLA)

Propuesta de SLA para instituciones con convenio. Responde a la subcategoría "Soporte" y al
hallazgo TCA "Soporte y acuerdos de servicio (SLA)".

## 1. Disponibilidad

- **Compromiso:** 99.5 % mensual (máximo unas 3 h 39 min de caída al mes), sin contar
  mantenimientos programados.
- **Mantenimiento programado:** avisado con 48 horas; de preferencia entre 23:00 y 05:00
  (hora del centro de México) y fuera de periodos de exámenes que el Tec indique.
- **Medición:** monitoreo externo cada 5 minutos de `/api/salud` y de la página de ingreso.
- **Bonificación por incumplimiento:** 5 % de la cuota mensual por cada 0.5 % debajo del
  compromiso, hasta 25 %.

## 2. Mesa de ayuda

| Canal | Horario | Para |
| --- | --- | --- |
| Correo support@ieureka-eskola.com | Lunes a viernes 8:00–20:00, sábado 9:00–14:00 (centro de México) | Dudas y fallas |
| Formulario de ayuda en la app (hoja de ruta) | 24/7 (respuesta en horario) | Dudas y fallas |
| Contacto directo para S1 | 24/7 por teléfono o mensaje acordado en el convenio | Caídas o incidentes de seguridad |

Cada solicitud recibirá un número de folio (con la mesa de ayuda formal). Tiempos por severidad en
[respuesta-incidentes.md](respuesta-incidentes.md).

## 3. Recursos de ayuda

- Ayuda en contexto en cada paso de la app.
- Guía rápida del profesor y del alumno (PDF de 2 páginas cada una; hoja de ruta).
- Videos cortos por función (hoja de ruta).
- Sesión de capacitación inicial en línea para los profesores del piloto (1 hora) y sesión
  para administradores.

## 4. Continuidad y respaldos

- Respaldo diario verificado; retención 14 días; prueba de restauración periódica.
- RPO 24 h, RTO 4 h.
- Si el servicio termina, la institución recibe todos sus datos exportados y se le da 90 días
  de solo lectura.

## 5. Gestión de versiones

- Cambios por pull request con pruebas automáticas antes de publicar.
- Notas de versión para cambios visibles; los cambios que alteren calificaciones o datos se avisan
  con 15 días.
