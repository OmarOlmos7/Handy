# Ficha técnica · iEureka eskola

## 1. Datos generales

| Campo | Valor |
| --- | --- |
| Nombre | iEureka eskola |
| Proveedor | Ieureka Innovación en soluciones educativas |
| Sitio | https://ieureka-eskola.com |
| Contacto comercial y soporte | support@ieureka-eskola.com |
| Contacto de privacidad | privacidad@ieureka-eskola.com (variable `PRIVACIDAD_CORREO`) |
| Tipo | Software como servicio (SaaS) web; app instalable (PWA) |
| Idiomas | Español (con variantes por país), inglés, portugués, francés, alemán, japonés y chino |
| Usuarios | Profesor, alumno, evaluador invitado, administrador |
| Requisitos del usuario | Navegador moderno (Chrome, Edge, Safari, Firefox de los últimos 2 años); celular con cámara para entregar hojas |
| Instalación en equipos del Tec | Ninguna. No requiere plugins, extensiones ni acceso a la red interna |

## 2. Necesidad educativa y caso de uso

**Necesidad.** Gran parte de la evaluación en ciencias, matemáticas e ingeniería sigue siendo
en papel: el alumno resuelve a mano y el profesor tarda días en devolver retroalimentación. La
retroalimentación tardía pierde valor formativo.

**Qué hace.** El profesor crea la actividad (con IA o subiendo la suya), define la solución y la
rúbrica, y la imprime con un código QR. El alumno resuelve a mano, toma foto con su celular y la
entrega. La IA propone una evaluación por criterio con comentarios; los reactivos cerrados los
califica el código. El profesor revisa, ajusta y aprueba; el alumno recibe su hoja corregida en PDF.

**Caso de uso típico (paso a paso).**

1. El profesor crea el curso y comparte el código con los alumnos.
2. Da de alta una actividad: tipo, temas, ponderaciones; la IA arma la hoja imprimible.
3. Confirma la solución y la rúbrica (puede escanear la suya).
4. Aplica la actividad en clase en papel.
5. Los alumnos escanean el QR y suben la foto de cada hoja.
6. La plataforma propone la calificación y la retroalimentación en minutos.
7. El profesor revisa una a una, corrige si hace falta y libera resultados.
8. Descarga calificaciones en Excel o CSV de Canvas y ve analíticas del grupo.

**Resultados esperados.** Retroalimentación el mismo día, menos tiempo de calificación del
profesor, analíticas por tema y unidad para reforzar a tiempo.

**Por qué no basta lo que ya existe.** Las herramientas del portafolio evalúan sobre todo
respuestas digitales; iEureka eskola parte de trabajo manuscrito con procedimiento.

## 3. Funciones principales

- Creación de actividades con IA (impresas, en plataforma, quiz/examen, proyectos por etapas, contenido).
- Solución y rúbrica con IA o escaneadas; rúbrica editable y bloqueada al confirmarse.
- Evaluación sugerida con IA de hojas manuscritas; calificación exacta por código en reactivos cerrados.
- Revisión y aprobación del profesor; PDF corregido con marcas.
- Cuaderno de calificaciones, analíticas por tema y unidad, exportación Excel y CSV de Canvas.
- Autoestudio del alumno y asistente socrático "Pascal" (sin dar respuestas de las actividades).
- Ruta de aprendizaje y perfil de aprendizaje (con consentimiento).
- Asesorías, calendario, avisos, asistencia por QR, planeación didáctica.

## 4. Arquitectura

```
Navegador (profesor / alumno)
        │ HTTPS (TLS 1.2+ / certificado Let's Encrypt)
        ▼
Caddy (proxy inverso, HTTPS, encabezados de seguridad)
        ▼
Aplicación Next.js 16 / React 19 (Node.js 20, contenedor Docker)
        │                     │
        ▼                     ▼
Volumen de datos         API de Anthropic (Claude)
(base JSON + archivos)   solo hojas y rúbricas, sin datos de identificación
        │
        ▼
Respaldo diario verificado (/opt/respaldos, 14 días)
```

- Hospedaje: servidor virtual privado (VPS) en Hostinger, Ubuntu 24.04.
- Correo transaccional: SMTP autenticado (SPF, DKIM, DMARC).
- Pagos: Mercado Pago Checkout Pro (la plataforma no ve ni guarda datos de tarjeta).
- Clima: MET Norway (sin datos personales); ubicación por IP con base local (la IP no sale del servidor).

## 5. Datos que trata

Ver [privacidad-datos.md](privacidad-datos.md). En resumen: nombre, matrícula, correo y
contraseña (hash) de profesores y alumnos; fotos de hojas; calificaciones y comentarios.
No trata datos biométricos (el reconocimiento facial fue eliminado), datos de pago ni datos sensibles.

## 6. Tipo de licencia

Licencia por alumno y por curso (nombrada), o licencia institucional por volumen. Ver
[licenciamiento.md](licenciamiento.md).
