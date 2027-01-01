# iEureka eskola · Expediente para la evaluación TEDU / TCA del Tec de Monterrey

Este expediente reúne lo que pide el Portafolio de Software Académico (Tecnologías para la
Educación, TEDU) para proponer una tecnología nueva, y el análisis de cumplimiento de
iEureka eskola frente a su rúbrica de 5 dimensiones y a los hallazgos de la evaluación
técnica y de seguridad (TCA, *Technical Configuration Authority*).

Fecha del análisis: 20 de diciembre de 2026. Versión del software analizada: rama
`claude/project-thread-fofcvn` (PR #241).

## Documentos del expediente

| # | Documento | Responde a |
| --- | --- | --- |
| 1 | [Ficha técnica](ficha-tecnica.md) | Paso 03 "Ten listas tus respuestas", caso de uso y necesidad educativa |
| 2 | [Uso de inteligencia artificial](inteligencia-artificial.md) | Dimensión "Funcionalidades de IA" y política de uso de herramientas de IA |
| 3 | [Privacidad y protección de datos](privacidad-datos.md) | Dimensión "Privacidad y Seguridad" y hallazgo TCA "Privacidad y datos" (71 %) |
| 4 | [Seguridad de la información](seguridad.md) | Hallazgo TCA "Normas de seguridad" y políticas VTD de seguridad de la información y de aplicaciones |
| 5 | [Accesibilidad (WCAG 2.1)](accesibilidad.md) | Dimensión "Facilidad de uso" |
| 6 | [Integración con Canvas (LTI 1.3) y APIs](integracion-canvas.md) | Dimensión "Integración técnica" |
| 7 | [Soporte y acuerdo de nivel de servicio (SLA)](soporte-sla.md) | Dimensión "Soporte y costo" y hallazgo TCA "Soporte y SLA" (21 %) |
| 8 | [Licenciamiento, precios y propiedad intelectual](licenciamiento.md) | Dimensión "Soporte y costo", hallazgos TCA "Derechos de autor" (39 %) y "Escalamiento" (11 %) |
| 9 | [Lista de subencargados](subencargados.md) | Transferencias a terceros (privacidad) |
| 10 | [Respuesta a incidentes](respuesta-incidentes.md) | Normas de seguridad, continuidad |

Los Términos y condiciones, el Aviso de privacidad y la Política de datos que pide la skill
"TEDU Términos y Condiciones" ya están publicados en la app (`/terminos`, `/aviso-de-privacidad`,
`/politica-de-datos`) y se generan desde `src/lib/legal/`. Para subirlos a la skill basta
imprimir cada página a PDF.

## Semáforo de cumplimiento

🟢 cumple · 🟡 cumple en parte o con condiciones · 🔴 no cumple hoy

### Rúbrica TEDU (5 dimensiones)

| Dimensión | Subcategoría | Estado | Evidencia | Brecha |
| --- | --- | --- | --- | --- |
| Facilidad de uso | Interfaz | 🟢 | Flujo guiado por pasos (alta → solución → rúbrica → entregas → revisión), 7 idiomas, ayuda en contexto | — |
| | Multidispositivo | 🟢 | Diseño responsivo probado en teléfono y escritorio (capturas en cada PR), app instalable (PWA), entrega del alumno desde el celular con QR | App nativa (Expo) aún no publicada; no se requiere para operar |
| | Accesibilidad (WCAG) | 🟡 | `lang` por idioma, etiquetas y `aria-*` y textos alternativos en más de 160 archivos de la interfaz, texto alternativo en imágenes, contraste del tema, operación con teclado en formularios | Sin auditoría formal WCAG 2.1 AA ni VPAT; arrastrar/soltar y gráficas sin alternativa completa. Ver [accesibilidad.md](accesibilidad.md) |
| Funcionalidades de IA | IA generativa | 🟢 | Genera actividades, soluciones, rúbricas, retroalimentación, planeación didáctica, material de autoestudio | — |
| | Personalización | 🟢 | Ruta de aprendizaje por unidad, perfil de aprendizaje (CREAR/SOLO), Pascal socrático, idioma y variante por país | — |
| | Precisión | 🟡 | Reactivos cerrados los califica el código (exacto); la IA solo sugiere en abiertos y el profesor aprueba siempre; escala de 8 niveles de modelo; bitácora de re-evaluación | Falta publicar métricas de concordancia IA vs. profesor. Ver [inteligencia-artificial.md](inteligencia-artificial.md) |
| Privacidad y seguridad | Datos personales | 🟢 | A la IA nunca van nombre, matrícula ni correo; minimización; retención 7 días de fotos y 1 año de actividades | — |
| | Datos institucionales | 🟡 | Aislamiento por profesor y por curso; respaldos diarios verificados; HTTPS | Sin cifrado de la base en reposo a nivel aplicación; sin SSO institucional; sin convenio firmado con el Tec todavía |
| | Consentimiento | 🟢 | Aceptación versionada de avisos al crear cuenta; aviso de permiso al subir archivos; consentimiento específico en el perfil de aprendizaje; menores con tutor | Avisos en estado borrador hasta revisión de abogado; faltan domicilio fiscal y buzón de privacidad |
| Integración técnica | Canvas | 🟡 | Exportación CSV con el formato del libro de calificaciones de Canvas y Excel | Sin LTI 1.3 (lanzamiento, NRPS, AGS). Hoja de ruta en [integracion-canvas.md](integracion-canvas.md) |
| | APIs / compatibilidad | 🟡 | Navegadores modernos sin plugins; Word/Excel/PowerPoint/PDF; `/api/salud` | Sin API pública documentada para la institución |
| Soporte y costo | Esquema de precios | 🟢 | Precios públicos en `/precios`: licencia por alumno y curso; créditos de IA transparentes | Falta esquema institucional por volumen (se propone en [licenciamiento.md](licenciamiento.md)) |
| | Recursos de ayuda | 🟡 | Ayudas dentro de la app, guías por función | Falta centro de ayuda público y videos cortos |
| | Soporte | 🟡 | Correo de soporte, monitoreo, reinicio automático y respaldos | SLA formal propuesto en [soporte-sla.md](soporte-sla.md); falta mesa de ayuda con folios |

### Hallazgos TCA (riesgos más frecuentes)

| Hallazgo | Cómo lo atiende iEureka eskola | Estado |
| --- | --- | --- |
| Privacidad y datos (71 %) | Minimización hacia la IA, proveedor de IA sin entrenamiento con datos, lista de subencargados, retención corta, derechos ARCO, borrado a petición, convenio de tratamiento de datos (DPA) listo para firmar | 🟡 (falta firmar DPA con el Tec y revisión legal) |
| Derechos de autor (39 %) | Los Términos dicen que el material del docente es del docente o de su escuela y las hojas son de los alumnos; permiso solo para dar el servicio; exportación del material. Se propone reforzar la cláusula (contenido generado con IA, licencia no exclusiva) | 🟢 |
| Normas de seguridad (39 %) | HTTPS, contraseñas con scrypt, cookies httpOnly/secure, sesiones con token cifrado, enlaces firmados, sin acceso a la red interna del Tec (SaaS externo), encabezados de seguridad | 🟡 (faltan límite de intentos, MFA y prueba de penetración) |
| Soporte y SLA (21 %) | SLA propuesto con disponibilidad 99.5 %, tiempos de respuesta por severidad, respaldos y restauración probada | 🟡 (por firmar) |
| Escalamiento (11 %) | Cuentas por profesor con control central del administrador; propuesta de licencia institucional con alta centralizada de profesores | 🟡 (consola institucional en hoja de ruta) |

### Recorrido de adopción (pasos 01 a 06)

1. **Necesidad**: el docente define el caso de uso (ver [ficha técnica](ficha-tecnica.md) §2).
2. **Consulta**: revisar que no exista en edutools.tec.mx una herramienta que ya lo cubra (no
   hay una que califique hojas manuscritas con IA y devuelva PDF corregido; anotar resultado).
3. **Declaración**: el docente lo presenta a su Líder de Diseño o Director de Departamento con
   la ficha técnica.
4. **Escalamiento**: la decanatura valida académicamente.
5. **Evaluación**: TEDU (viabilidad funcional) y TCA (riesgos técnicos) con este expediente.
6. **Habilitación**: firma de DPA y SLA, alta de la licencia institucional.

## Plan para cerrar brechas (prioridad)

| Prioridad | Acción | Tipo | Responsable |
| --- | --- | --- | --- |
| Alta | Revisión de avisos por abogado; domicilio fiscal y buzón `privacidad@ieureka-eskola.com` | Legal | Omar |
| Alta | Límite de intentos de ingreso y bloqueo temporal | Código | Desarrollo |
| Alta | MFA (TOTP) para profesores y administradores | Código | Desarrollo |
| Alta | Borrado de cuenta y exportación de datos desde la app (autoservicio) | Código | Desarrollo |
| Alta | Firmar DPA y SLA con el Tec (plantillas en este expediente) | Legal | Omar |
| Media | LTI 1.3 (lanzamiento + NRPS + AGS) con Canvas | Código | Desarrollo |
| Media | Auditoría WCAG 2.1 AA con herramienta automática (axe) y revisión manual; publicar VPAT | Código/QA | Desarrollo |
| Media | Prueba de penetración (OWASP ZAP baseline) y corrección de hallazgos | Seguridad | Desarrollo |
| Media | Base de datos PostgreSQL con cifrado en reposo y respaldos fuera del VPS | Infraestructura | Desarrollo |
| Media | Estudio de concordancia IA vs. profesor (muestra de 300 hojas) y publicar resultados | Pedagógico | Omar |
| Baja | SSO institucional (SAML/OIDC con Microsoft Entra del Tec) | Código | Desarrollo |
| Baja | Centro de ayuda público con videos | Contenido | Omar |
