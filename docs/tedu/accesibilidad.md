# Declaración de accesibilidad (WCAG 2.1)

Responde a la subcategoría "Accesibilidad (WCAG)" de la dimensión "Facilidad de uso".

**Objetivo:** WCAG 2.1 nivel AA. **Estado actual:** conformidad parcial, sin auditoría externa.
Fecha de la autoevaluación: 20 de diciembre de 2026.

## 1. Lo que ya cumple (autoevaluación del código; confirmar con la revisión de la sección 3)

| Criterio WCAG | Cómo |
| --- | --- |
| 1.1.1 Contenido no textual | Imágenes e íconos con texto alternativo o `aria-label`; íconos decorativos ocultos a lectores |
| 1.3.1 Información y relaciones | Encabezados, listas, tablas y formularios con etiquetas `<label>` |
| 1.4.4 Cambio de tamaño del texto | Diseño fluido (Tailwind) que funciona con zoom al 200 % |
| 1.4.10 Reajuste (reflow) | Vista de teléfono a 320 px de ancho sin desplazamiento horizontal en las vistas principales |
| 2.1.1 Teclado | Formularios, botones y menús operables con teclado (elementos nativos de HTML) |
| 2.4.2 Página titulada | Cada página tiene título |
| 2.4.7 Foco visible | Anillo de foco visible en controles |
| 3.1.1 Idioma de la página | Atributo `lang` según el idioma del usuario |
| 3.3.2 Etiquetas o instrucciones | Campos con etiqueta y ayuda en contexto |
| 4.1.2 Nombre, función, valor | Controles propios (interruptores, basculantes) con `role` y `aria-*` |

Además: 7 idiomas, interfaz en lenguaje sencillo, entrega por celular con cámara, lectura
de fórmulas con KaTeX (genera MathML accesible).

## 2. Limitaciones conocidas

| Limitación | Criterio | Alternativa hoy | Plan |
| --- | --- | --- | --- |
| Algunas tarjetas se reacomodan arrastrando | 2.5.7 (WCAG 2.2) / 2.1.1 | Botones de menú equivalentes en la mayoría | Botones mover arriba/abajo en todas |
| Gráficas de analíticas sin tabla alternativa en todas | 1.1.1 | Datos exportables a Excel | Tabla de datos plegable bajo cada gráfica |
| Colores como único indicador en algunos tableros | 1.4.1 | Etiquetas de texto en la mayoría | Agregar ícono o texto en todos |
| Hojas manuscritas | 1.1.1 | El PDF corregido incluye comentarios en texto | — (naturaleza del trabajo) |
| Contraste en textos grises pequeños | 1.4.3 | — | Revisión con axe y ajuste de paleta |

## 3. Revisión automática inicial (axe-core 4, 20 de diciembre de 2026)

Reglas WCAG 2.0/2.1 A y AA sobre las páginas públicas:

| Página | Resultado |
| --- | --- |
| `/recuperar` | Sin hallazgos |
| `/precios` | Barra de consumo con `aria-label` sin rol (corregido en este cambio con `role="img"`) |
| `/` (inicio) | Contraste insuficiente en 5 textos pequeños: grises claros (`slate-400`) en notas de crédito y etiquetas, `slate-500` sobre fondo gris (4.44:1, se pide 4.5:1), rojo sobre rosa en una etiqueta (3.95:1) |
| `/ingresar`, `/registro` | Contraste 4.34:1 en el subtítulo gris de un botón |
| `/aviso-de-privacidad`, `/terminos` | Contraste 4.44:1 en la línea de versión |

Todos los hallazgos son de contraste ligeramente bajo en textos secundarios. Corrección
propuesta: oscurecer un tono los grises secundarios (`slate-400` → `slate-500` y `slate-500` →
`slate-600` sobre fondos grises). Falta revisar las vistas con sesión (profesor y alumno).

## 4. Cómo se completará la verificación

1. Revisión automática con axe-core en las 20 vistas principales (profesor y alumno).
2. Revisión manual con teclado y lector de pantalla (NVDA en Windows, VoiceOver en iOS).
3. Publicar el informe de conformidad (formato VPAT 2.5 / ACR) en este expediente.

## 5. Reportar una barrera

Escribe a support@ieureka-eskola.com con el asunto "Accesibilidad". Respondemos en 2 días
hábiles y ofrecemos una alternativa mientras se corrige.
