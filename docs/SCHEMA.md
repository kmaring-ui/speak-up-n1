# Speak Up! — Esquema de datos (motor v1.0.0)

El motor (`index.html`, `app.css`, `app.js`, `sw.js`) no cambia al agregar contenido. Una lección nueva es un JSON en `data/<unidad>/` y una línea con `"file"` en `unit.json`. Las imágenes y audios se nombran por id: `img/<id>.webp` y `audio/<id>.mp3`.

## Archivos

| Archivo | Qué lleva |
|---|---|
| `data/level.json` | `level`, `title`, `cefr`, `sub`, `version`, `units: [{ id, title, lessons }]` |
| `data/u1/unit.json` | `id`, `n`, `title`, `characters` (`{ id: { name, color } }`), `lessons: [{ n, id, title, kind, file }]`. Sin `file` la lección sale como "Próximamente". |
| `data/u1/lNN.json` | Una lección (abajo). |

Al publicar una lección nueva, agrégala también a `SHELL` en `sw.js` y sube `VERSION`.

## Lección

```json
{ "id": "N1_U1_L1", "n": 1, "kind": "standard | review | test | reading",
  "title": "Hi there!", "cover": "<img id>", "coverAlt": "…",
  "canDo": ["I can …"],
  "learningPoints": [{ "title": "…", "explain_es": "…", "examples": [{ "en": "…", "audio": "<id>", "es": "…" }], "note_es": "…" }],
  "targetWords": [{ "id": "morning", "word": "morning", "def": "…", "example": "…", "es": "…", "img": "<id>", "audio": "<id>", "audioEx": "<id>" }],
  "exercises": [ … ] }
```

- `kind: "test"`: sin retroalimentación inmediata; al final, resultado por habilidad.
- En textos en español, `*así*` se muestra en cursiva.
- Cada ejercicio lleva `type`, `skill` (`vocabulary`, `grammar`, `listening`, `reading`, `pronunciation`, `speaking`, `writing`), y opcionalmente `instr` / `instr_es` (si faltan, el motor usa los de la plantilla) y `pick` (toma al azar N ítems del banco, para el Unit Test).
- Todo ítem puntuable admite `why_es` (por qué) y `hint_es` (pista).

## Las 11 plantillas del plan

| `type` | Ítems | Campos por ítem |
|---|---|---|
| `vocab_check` | — | Usa `targetWords`. No puntúa. |
| `dialogue` | `lines`, `questions` | Ejercicio: `scene`, `alt`, `audio` (clip entero), `lines: [{ who, text, gesture, t? }]`, `questions: [{ q, options, answer }]`. Las líneas aparecen al ritmo del audio (por largo del texto, o en el segundo `t`). `gesture`: wave, smile, think, surprised, laugh. |
| `listen_choose` | `items` | `audio`, `q`, `options`, `answer` (índice desde 0) |
| `image_choice` | `items` | `img`, `alt`, `q?`, `options`, `answer` |
| `dictation` | `items` | `audio`, `text` con `___` por hueco, `answer` (texto o lista), `accept?` |
| `dialogue_fill` | `items` | `lines: [{ who, text }]` con `___` en la línea que falta, `options`, `answer` |
| `word_order` | `items` | `tiles`, `answer`, `accept?`, `audio?` |
| `reading_cloze` | `items` | `title?`, `text` con `[[1]]`, `[[2]]`…, `gaps: [{ options, answer }]` o `[{ answer, accept? }]` para escribir |
| `form_fill` | `items` | `title`, `text?`, `audio?`, `fields: [{ label, answer?, accept?, placeholder?, long?, min? }]`. Sin `answer` el campo es libre: vale si tiene al menos `min` caracteres. |
| `pronunciation` | `items` | `text`, `audio`, `es?`. Con reconocimiento de voz (Chrome, Edge) da puntaje y palabras falladas; sin él, graba, compara y autoevalúa (no puntúa). |
| `speaking` | `nodes` | Ejercicio: `scene`, `alt`, `intro_es`, `start`, `end_es`, `nodes: [{ id, time?, who, audio, text, options: [{ text, ok?, next?, reply: { who, audio, text }, fb_es }] }]`. `next: "end"` termina; sin `next` se repite el turno. Puntúa el acierto al primer intento en cada turno. |

## Las 7 plantillas tipo Saber 11

Textos propios, no copiados del ICFES. En el Nivel 1, las partes 1 a 3 van como bloque corto en cada lección; las partes 4 a 7 en el repaso y el Unit Test.

| Parte | `type` | Campos por ítem |
|---|---|---|
| 1 | `s11_match` | `words` (7, letras A–G), `descriptions` (5), `answers` (índice de palabra por descripción) |
| 2 | `s11_notice` | `notice` (usa `\n` para saltos), `options` (3), `answer` |
| 3 | `s11_conversation` | `who`, `say`, `options` (3), `answer` |
| 4 | `s11_cloze_grammar` | Como `reading_cloze`, 3 opciones por hueco; huecos numerados |
| 5 | `s11_literal` | `title`, `text`, `img?`, `questions: [{ q, options (3), answer }]` (una pantalla por pregunta) |
| 6 | `s11_inferential` | Igual que la parte 5, con 4 opciones |
| 7 | `s11_cloze_lexis` | Como la parte 4, con 4 opciones |

## Puntaje, estrellas y certificado

- Cuenta el primer intento de cada pantalla; "Reintentar" es para aprender. En pronunciación cuenta el mejor intento.
- Porcentaje = aciertos / total puntuable. Estrellas: 3 desde 90 %, 2 desde 70 %, 1 desde 50 %.
- Puntos: 10 por acierto + 20 por terminar; se guarda el mejor intento de cada lección.
- Código de verificación: 8 caracteres calculados con SHA-256 de nombre, lección, puntaje y fecha. El modo docente lo recalcula.

## Modo docente

Oculto: en Ajustes, tocar 5 veces la línea de la versión (o abrir `#/docente`). La clave se guarda solo como hash SHA-256 de `speakup-n1:` + clave en `TEACHER_HASH` (`app.js`). Para cambiarla, calcula el hash nuevo y reemplázalo.
