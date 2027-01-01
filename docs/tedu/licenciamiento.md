# Licenciamiento, precios y propiedad intelectual

Responde a "Esquemas de precios" (dimensión Soporte y costo) y a los hallazgos TCA "Derechos de
autor" y "Escalamiento".

## 1. Modelos de licencia

| Modelo | Para quién | Cómo se cuenta | Precio (MXN con IVA) |
| --- | --- | --- | --- |
| Licencia de alumno por curso (nombrada) | Profesor individual | Una licencia por alumno inscrito en un curso | 5 semanas $350 · 10 semanas $550 · semestre $700 · año $850 |
| Licencia institucional (propuesta) | Escuela, departamento o campus | Por alumno activo al semestre, con alta centralizada de profesores | Por volumen, a cotizar (descuento sobre la licencia individual) |
| Prueba gratuita | Profesor | 50 créditos de IA de regalo | $0 |

- Cada licencia de alumno incluye créditos de IA para su evaluación y autoestudio
  (≈ 4 hojas por semana en nivel Medio). Créditos extra se compran por separado con precios
  publicados en `/precios`.
- No hay cobros ocultos, renovaciones automáticas ni permanencia mínima.
- Factura (CFDI) disponible a solicitud.

## 2. Escalamiento y control central de accesos

El hallazgo "Escalamiento" señala licencias individuales sin control central. Para la licencia
institucional:

- Un administrador institucional da de alta y baja a los profesores y ve el uso por campus.
- Cuentas creadas por LTI 1.3 desde Canvas (sin cuentas sueltas) cuando se active la integración.
- Inicio de sesión institucional (SSO con Microsoft Entra / SAML u OIDC) en la hoja de ruta.
- Al terminar el convenio, la institución recibe sus datos y se cierran todas las cuentas.

## 3. Propiedad intelectual (derechos de autor)

Lo que ya dicen los Términos y condiciones (`/terminos`, sección 6) y la Política de datos:

- **El material del docente es del docente o de su institución**: actividades, rúbricas,
  soluciones y archivos que sube.
- **Las hojas son de los alumnos.**
- La plataforma recibe permiso solo para guardar y procesar ese material mientras presta el servicio.
- No se usan las hojas de los alumnos para entrenar modelos de IA.
- El software, la marca y el logotipo de iEureka eskola son de Ieureka Innovación en
  soluciones educativas.

Lo que se propone agregar en la siguiente versión de los Términos y en el convenio con el Tec
(requiere revisión legal y subir `VERSION_LEGAL`):

- Que el contenido generado con IA a petición del profesor (actividades, rúbricas, planeaciones)
  también es del profesor o su institución.
- Que la licencia a la plataforma es limitada, no exclusiva, sin derecho a sublicenciar y termina
  al borrar el material o la cuenta.
- Que ningún material del docente se usa para entrenar modelos ni se comparte con otros usuarios
  sin acción del dueño.
- Derecho a exportar todo el material en cualquier momento (hoy ya disponible en Excel, CSV y PDF).
