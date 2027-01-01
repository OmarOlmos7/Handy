# Uso de inteligencia artificial

Este documento responde a la dimensión "Funcionalidades de IA" de la rúbrica TEDU (IA
generativa, personalización, precisión) y a la Política de uso de herramientas de IA del Tec.

## 1. Proveedor y modelos

| Concepto | Detalle |
| --- | --- |
| Proveedor | Anthropic, API comercial de Claude |
| Modelos | Claude Haiku 5.5, Claude Sonnet 5.5 y Claude Opus 5.5 |
| Elección del modelo | Escala de precisión de 8 niveles en Configuración del profesor; por omisión "Medio" (Sonnet) |
| Entrenamiento | Según los términos comerciales de Anthropic, los datos enviados por la API no se usan para entrenar modelos |
| Ubicación | Procesamiento en la infraestructura de Anthropic (Estados Unidos) |

## 2. Qué hace la IA y qué no

**La IA sí:**
- Redacta actividades, soluciones, rúbricas, planeaciones y material de estudio a partir de lo que pide el profesor.
- Lee las fotos de las hojas y propone puntos y comentarios por criterio de la rúbrica.
- Conversa con el alumno en modo socrático (Pascal) sin dar respuestas de actividades evaluadas.

**La IA no:**
- No calcula calificaciones finales, promedios ni estadísticas: los calcula el código (`src/lib`).
- No califica reactivos cerrados (opción múltiple, V/F, numéricos): los compara el código contra la clave del profesor.
- No publica nada al alumno sin que el profesor apruebe la evaluación.
- No recibe nombre, matrícula ni correo del alumno.
- No toma decisiones automatizadas con efectos sobre el alumno: siempre hay revisión humana.

## 3. Precisión y control de calidad

- **Persona en el circuito.** Toda evaluación sugerida queda "por revisar"; el profesor ajusta
  puntos y comentarios y la aprueba. Puede re-evaluar con otro modelo.
- **Rúbrica explícita.** La IA evalúa contra criterios y puntos definidos y confirmados por el profesor.
- **Reactivos cerrados por código.** Elimina el error de la IA donde la respuesta es objetiva.
- **Marcas visibles.** El PDF corregido subraya el error en la hoja, para que alumno y profesor
  verifiquen el razonamiento de la IA.
- **Aclaraciones del alumno.** El alumno ve su hoja corregida con las marcas y puede escribir a su profesor por los avisos del curso; el profesor decide y puede re-evaluar.
- **Medición propuesta.** Estudio de concordancia IA vs. profesor sobre una muestra (por ejemplo,
  300 hojas de distintas materias): error absoluto medio en puntos, % de criterios coincidentes y
  coeficiente de correlación intraclase. Los resultados se publicarán en este expediente antes
  de la habilitación.

## 4. Personalización

- Idioma y variante por país en las actividades y comentarios.
- Ruta de aprendizaje por unidad y recomendaciones según desempeño.
- Perfil de aprendizaje (Modelo CREAR y taxonomía SOLO) solo con consentimiento explícito.
- Autoestudio generado a la medida del tema, con límite diario por alumno.

## 5. Uso responsable

- **Transparencia.** Los Términos y la Política de datos explican qué propone la IA; el profesor siempre ve la evaluación como sugerencia antes de aprobarla.
- **Integridad académica.** Pascal no entrega soluciones de actividades calificadas; el profesor
  decide si el autoestudio cuenta en la calificación (0 % por omisión).
- **Sesgos.** La evaluación se limita al contenido de la hoja y a la rúbrica; la IA no recibe
  identidad, género ni datos demográficos del alumno.
- **Contenido inapropiado.** Aviso de permiso y revisión al subir archivos; señales de riesgo en
  el autoestudio se avisan al profesor.
- **Costos predecibles.** Cada uso de IA consume créditos con tarifas publicadas; el profesor ve
  el costo antes de usar un modelo más caro.
