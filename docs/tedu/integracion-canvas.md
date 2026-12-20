# Integración con Canvas (LTI 1.3) y APIs

Responde a la dimensión "Integración técnica": integrarse al LMS Canvas con LTI 1.3 o con
APIs institucionales seguras.

## 1. Estado actual

| Capacidad | Estado |
| --- | --- |
| Exportar calificaciones al libro de Canvas (CSV con columnas `Student`, `ID`, `SIS User ID` = matrícula, `SIS Login ID` = correo, `Section` y la actividad) | ✅ Disponible (`src/lib/exportar.ts`) |
| Exportar cuaderno completo a Excel y PDF | ✅ Disponible |
| Ingreso del alumno con correo y clave, alta al curso con código | ✅ Disponible |
| Lanzamiento desde Canvas (LTI 1.3 Core) | ⏳ Hoja de ruta |
| Lista de alumnos desde Canvas (NRPS) | ⏳ Hoja de ruta |
| Envío automático de calificaciones (AGS) | ⏳ Hoja de ruta |
| Deep Linking (insertar actividades en módulos) | ⏳ Hoja de ruta |

Mientras llega LTI, el flujo recomendado es: el profesor crea el curso en iEureka eskola, comparte
el código en Canvas (anuncio o página), y al cerrar cada actividad importa el CSV en el libro de
calificaciones de Canvas.

## 2. Diseño de la integración LTI 1.3 (LTI Advantage)

**Registro.** El administrador de Canvas del Tec crea una *Developer Key* de tipo LTI con la
configuración JSON que publicará la plataforma en `/api/lti/configuracion`:

| Dato | Valor |
| --- | --- |
| Iniciar sesión OIDC | `https://ieureka-eskola.com/api/lti/login` |
| URI de redirección / lanzamiento | `https://ieureka-eskola.com/api/lti/lanzar` |
| Llaves públicas (JWKS) | `https://ieureka-eskola.com/api/lti/jwks` |
| Deep Linking | `https://ieureka-eskola.com/api/lti/vinculo` |
| Alcances (scopes) | `lineitem`, `result.readonly`, `score`, `contextmembership.readonly` |
| Privacidad | "Anonymous" o "Name only" según lo pida el Tec; el correo es opcional |

**Flujo.**
1. El alumno o profesor hace clic en la herramienta dentro de Canvas.
2. Canvas inicia OIDC; la plataforma valida `iss`, `client_id`, `nonce`, `state` y la firma del
   JWT con el JWKS de Canvas.
3. Se crea o vincula la cuenta por el `sub` de LTI (no requiere contraseña nueva) y el curso por
   el `context_id`.
4. Con NRPS se sincroniza la lista de alumnos (solo nombre y un identificador; el correo solo si se autoriza).
5. Al aprobar resultados, AGS publica la calificación en la columna de la actividad en Canvas.

**Seguridad.** Llaves RSA de 2048 bits rotadas cada año; tokens de acceso de corta duración
guardados solo en memoria del servidor; la plataforma nunca recibe la contraseña de Canvas.
Para mostrarse dentro de Canvas en un iframe, la política de marcos permitirá solo el dominio de
Canvas del Tec (`frame-ancestors`).

**Prueba.** Validación con el entorno de pruebas de Canvas del Tec (*test instance*) antes de producción.

## 3. API para la institución (propuesta)

API REST con token por institución, solo lectura, para que el Tec consulte uso y
calificaciones agregadas: `GET /api/inst/cursos`, `GET /api/inst/cursos/{id}/calificaciones`,
`GET /api/inst/uso`. Se documentará en OpenAPI 3.1 cuando se firme el convenio.

## 4. Compatibilidad

- Navegadores: Chrome, Edge, Safari y Firefox de los últimos 2 años; Android 10+ e iOS 16+.
- Archivos: PDF, imágenes (JPG, PNG, HEIC), Word, Excel, PowerPoint, audio y video comunes.
- Sin plugins, sin Flash, sin Java, sin extensiones.
