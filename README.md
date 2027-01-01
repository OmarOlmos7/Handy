# iEureka eskola · demo funcional

Web del profesor y del alumno para evaluar actividades impresas con apoyo de IA.
Esta versión ya funciona de punta a punta: guarda grupos, actividades y entregas,
recibe fotos desde el celular del alumno, califica con la API de Claude, genera el
PDF corregido y exporta el Excel para Canvas. Los profesores tienen cuenta (correo y
contraseña); los alumnos crean su cuenta con correo y clave de acceso al entregar por primera vez. Todavía no tiene pagos.

## Cómo correrlo

Requiere Node.js 20 o superior y una llave de la API de Claude
(https://console.anthropic.com → API Keys).

```bash
npm install
echo "ANTHROPIC_API_KEY=sk-ant-..." > .env.local   # tu llave; nunca la subas a GitHub
# (También acepta RETROALIMENTA_CLAUDE_KEY, útil donde ANTHROPIC_* está reservado.)
npm run build && npm start                         # http://localhost:3000
```

Sin llave la app funciona igual con los datos de ejemplo; solo la lectura de la
solución y la evaluación muestran el aviso "Falta la llave de la API de Claude".

Variables opcionales en `.env.local`:

| Variable | Para qué |
| --- | --- |
| `APP_URL` | Dirección que va en el QR, por ejemplo `http://192.168.1.20:3000` para que los celulares de la misma red WiFi puedan entrar |
| `DATA_DIR` | Carpeta donde se guardan la base de datos y las fotos (por omisión `./data`) |
| `REGISTRO_CODIGO` | Si tiene valor, el registro de profesores pide este código de invitación |
| `CREDITOS_INICIALES` | Créditos de regalo para cada profesor nuevo (por omisión 50) |
| `PRIVACIDAD_CORREO` | Correo para ejercer derechos ARCO que aparece en los avisos (por omisión `privacidad@ieureka-grader.com`) |
| `BANDERAS` | Funciones nuevas que se prenden poco a poco, separadas por comas. `perfil_cognitivo` activa el perfil de aprendizaje con el Modelo CREAR (ver `docs/perfil-cognitivo.md`) |
| `PRIVACIDAD_DOMICILIO` | Domicilio fiscal de la razón social que aparece en el Aviso de privacidad |

Para probar con celulares, arranca con `npm start -- -H 0.0.0.0` y pon en `APP_URL`
la IP de tu computadora.

## Flujo para validar con un grupo

0. **Crea tu cuenta** en `/registro`. La primera cuenta se queda con los cursos de ejemplo.
1. **Nuevo curso**: materia y grupo. La lista de alumnos es opcional.
2. **Crear la actividad** (dos opciones):
   - *Nueva actividad con IA*: describe tipos de reactivos, ponderaciones y temas. La IA arma la hoja
     imprimible con logo, nombre, matrícula, calificación, instrucciones y el QR de entrega.
   - *Cargar actividad escaneada*: sube fotos o PDF; se genera un PDF con encabezado y QR en cada página.
3. **Solución y rúbrica** (dos opciones): *Escanea tu solución* (fotos o PDF resuelto a mano) o
   *Generar solución con IA* con tus condiciones. Revisa la rúbrica y confírmala.
4. **Entregas**: los alumnos escanean el QR, la primera vez crean su cuenta (nombre, matrícula, correo
   y clave de acceso) y toman una foto por hoja.
5. **Evaluación automática**: con la rúbrica confirmada, cada entrega se evalúa sola al llegar
   (1 crédito por página). Los reactivos cerrados los califica el código contra tu clave.
6. **Revisar y aprobar**: ajusta puntos y comentarios; descarga el PDF corregido.
7. **Reporte del grupo**: estadísticas, Excel y CSV para Canvas. El alumno ve solo sus resultados
   en `/alumno` con su correo y clave de acceso cuando los apruebas.

En **Créditos → Quitar datos de ejemplo** borras las actividades de ejemplo de tu cuenta.

## Privacidad

A la IA solo se envían las fotos de las hojas y la rúbrica. Nunca el nombre ni la
matrícula del alumno. Pide a los alumnos que no escriban datos personales extra en
la hoja más allá de su nombre.

## Expediente para instituciones (TEDU del Tec)

En `docs/tedu/` está la documentación para la evaluación de proveedores de tecnología del Tec
de Monterrey (rúbrica TEDU y evaluación técnica TCA): análisis de cumplimiento, ficha técnica,
uso de IA, privacidad, seguridad, accesibilidad, integración con Canvas, soporte/SLA,
licenciamiento, subencargados y respuesta a incidentes. Empieza por `docs/tedu/README.md`.

## Comandos

```bash
npm run dev     # desarrollo
npm test        # pruebas de calificación y estadísticas (Vitest)
npm run lint
npm run build
```

## Estructura

```
src/
  app/                    páginas y rutas de API (Next.js App Router)
    api/actividades/…     subir solución → rúbrica con IA
    api/entregas/…        fotos del alumno
    api/evaluar/…         evaluación con IA y cobro de créditos
    api/pdf/…             PDF corregido
    entregar/[id]         página del alumno para subir fotos
    acciones.ts           acciones del servidor (grupos, actividades, revisión)
  components/             UI; hoja-foto.tsx dibuja marcas sobre la foto
  lib/
    almacen.ts            base de datos JSON y archivos en disco
    cuentas.ts            contraseñas, ID de curso y datos por profesor
    sesion.ts             sesiones de profesor y alumno (cookies)
    ia.ts                 llamadas a la API de Claude (rúbrica y evaluación)
    calificar.ts          calificación exacta de reactivos cerrados
    pdf.ts                PDF de retroalimentación (pdf-lib)
    estadisticas.ts       calificación, reporte del grupo, niveles
    exportar.ts           Excel (exceljs) y CSV de Canvas
```

## Siguientes pasos

1. Publicar en Hostinger: guía paso a paso en `despliegue/PUBLICAR.md` (VPS con Docker y Caddy).
2. Recuperar contraseña y clave de acceso por correo.
3. Cambiar el JSON por PostgreSQL y las fotos por almacenamiento de objetos.
4. Envío del reporte por correo y pagos de créditos.
