# Speak Up! — Guía de estilo visual

Versión 0.1 (propuesta, pendiente de aprobación) · 16 de noviembre de 2026

Esta guía fija un solo estilo para todas las imágenes de la app. Toda imagen nueva se genera con el **prompt base** de la sección 4 más la descripción del sujeto, y se revisa con la lista de la sección 7 antes de marcarla como "verificada" en `image_manifest.json`.

## 1. Estilo

Ilustración vectorial plana, moderna, de corte editorial.

- Formas geométricas simples con bordes suaves. Sin líneas de contorno.
- Colores planos con un solo tono de sombra. Sin degradados fuertes, sin texturas, sin 3D, sin fotorrealismo.
- Luz suave y pareja. Fondos sencillos, hechos con pocas formas grandes.
- Personas con proporciones realistas (no caricatura ni cabezas grandes), caras simples y amables: ojos de punto, nariz pequeña, boca sencilla. Manos correctas, con cinco dedos.
- Tono juvenil pero serio: debe servir igual para universidad y para colegio.
- Contexto latinoamericano: campus, colegio, casa, barrio, biblioteca, cafetería. Personajes diversos.

## 2. Paleta

| Uso | Nombre | Hex |
| --- | --- | --- |
| Marca principal | Verde esmeralda | `#0FA968` |
| Marca oscura (texto y botones sobre claro) | Verde profundo | `#0B6B47` |
| Acento | Naranja | `#FF7A1A` |
| Acento suave | Durazno | `#FFD2A8` |
| Fondo | Crema | `#FFF8EE` |
| Tinta (texto, cabello, detalles) | Carbón | `#17252A` |
| Neutro | Gris cálido | `#6B7780` |

Tonos de piel: naturales y variados, fuera de la paleta de marca.

En la interfaz, el texto blanco va sobre verde profundo (`#0B6B47`) y no sobre verde esmeralda, para cumplir contraste AA. El naranja se usa en acentos, íconos y botones con texto carbón.

## 3. Formatos

| Uso | Proporción al generar | Tamaño publicado | Peso objetivo |
| --- | --- | --- | --- |
| Portada de lección, escena de diálogo | 4:3 horizontal | 800 × 600 px, WebP q78 | 30–60 KB |
| Tarjeta de vocabulario, opción de ejercicio | 1:1 | 400 × 400 px, WebP q78 | 20–40 KB |
| Hoja de referencia de personaje | 4:3 horizontal | no se publica; va en `/img/characters/` solo como referencia | — |
| Ícono, logotipo, certificado, fondos | Canva | PNG / WebP según la pieza | — |

Los originales (JPG/PNG de Gemini o Canva) se guardan en `_originals/`, que está en `.gitignore`.

## 4. Prompt base (va en todas las generaciones de Gemini)

```
Modern flat vector illustration in a clean editorial style. Simple geometric shapes with smooth edges, no outlines, flat colors with one soft shadow tone, soft even daylight, very little detail. Strict limited palette: emerald green (#0FA968), deep green (#0B6B47), warm orange (#FF7A1A), soft peach (#FFD2A8), cream (#FFF8EE) and charcoal (#17252A), plus natural Latin American skin tones. Simple uncluttered background made of a few large shapes. People have realistic proportions, simple friendly faces (small dot eyes, small nose, simple mouth), and correct hands with five fingers. Tone: youthful but mature, suitable for university and high school students. Absolutely no text, letters, numbers, signs, logos, watermarks or borders anywhere in the image.
```

Después del prompt base se añade:

1. `Scene:` o `Subject:` con la descripción concreta.
2. La descripción fija del personaje (sección 5), copiada tal cual, y la hoja de referencia adjunta como imagen.
3. El encuadre (`Full bodies visible, medium-wide shot`, `Head and shoulders`, `One clear, centered subject that reads instantly at small size`).
4. La proporción se elige en el selector de Gemini (4:3 o 1:1), no en el texto.

## 5. Personajes (descripción fija)

Cada personaje tiene una hoja de referencia en `/img/characters/` (frente, perfil y cuatro expresiones: feliz, sorprendido, pensativo, hablando). La hoja se adjunta en cada generación donde aparece el personaje.

| Personaje | Descripción fija para el prompt |
| --- | --- |
| **Valentina Rojas**, 19, estudiante universitaria | a 19-year-old Colombian woman with light brown skin, long dark curly hair in a high ponytail with an orange hair tie, orange hoodie, deep green jeans, white sneakers, green backpack |
| **Mateo Vargas**, 20, estudiante universitario | a 20-year-old Afro-Colombian man with dark brown skin, short black curly hair with a fade, emerald green bomber jacket over a cream T-shirt, charcoal pants, orange sneakers |
| **Samuel Rojas**, 16, estudiante de grado 10 (hermano de Valentina) | a 16-year-old Colombian boy with light brown skin, short straight dark hair, cream polo school shirt with a deep green collar, charcoal pants, green sneakers, orange backpack |
| **Isabela Quispe**, 16, estudiante de grado 10 | a 16-year-old girl of Andean heritage with tan skin, long straight black hair in a single braid, cream school blouse, deep green cardigan, charcoal skirt, orange headband |
| **Ms. Bennett**, 38, profesora de inglés | a 38-year-old woman with dark brown skin, shoulder-length black hair in twists, round glasses, deep green blazer over a cream blouse, orange scarf, charcoal trousers |
| **Mr. Herrera**, 52, bibliotecario (jefe de Valentina) | a 52-year-old Latin American man with medium brown skin, short gray hair and a short gray beard, cream shirt, deep green vest, charcoal trousers |
| **Coco**, perro de la familia Rojas | a small friendly mixed-breed dog with a short peach-and-cream coat, one orange ear, a green collar |

Personajes secundarios (familia Rojas: mamá, papá, abuelos) se definen cuando llegue la Lección 10.

## 6. Reglas de contenido

- Ninguna imagen lleva texto, letras ni números. Los textos van en la app, encima de la imagen.
- Sin personas reales, famosos, marcas ni logos de terceros.
- En "imagen y opción", cada imagen representa una sola respuesta y las opciones se distinguen a primera vista.
- Un solo sujeto claro por tarjeta de vocabulario; debe leerse a 120 px de ancho.

## 7. Revisión antes de marcar "verificada"

- [ ] Estilo y paleta coinciden con las tres imágenes de prueba aprobadas.
- [ ] Sin texto, letras, números ni marcas.
- [ ] Manos con cinco dedos, caras sin deformaciones, objetos reconocibles.
- [ ] El personaje coincide con su hoja de referencia (piel, cabello, ropa, colores).
- [ ] La imagen representa sin ambigüedad lo que dice su descripción en el manifiesto.
- [ ] Convertida a WebP con el tamaño y el peso de la sección 3.

Si algo falla, se vuelve a generar con el mismo prompt (o con una corrección anotada en el manifiesto). No se cambia de estilo ni de herramienta.

## 8. Imágenes de prueba

| Archivo | Qué prueba | Herramienta |
| --- | --- | --- |
| `_originals/tests/test_01_scene_campus.jpg` | Escena con dos personajes (Valentina y Mateo se saludan en el campus) | Gemini |
| `_originals/tests/test_02_word_night.jpg` | Tarjeta de vocabulario sin personas ("night") | Gemini |
| `_originals/tests/test_03_sheet_valentina.jpg` | Hoja de referencia de personaje | Gemini |
| `_originals/tests/logo_canva_v1.png` | Logotipo e ícono | Canva |
