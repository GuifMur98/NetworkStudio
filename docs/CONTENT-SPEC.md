# Especificación de contenido — NetworkStudio CCNA

Todo el contenido se escribe en español neutro, con términos técnicos en inglés cuando son estándar
(trunk, frame, default gateway, etc.). Debe ser original, técnicamente correcto para Cisco IOS 15.x
y alineado a CCNA 200-301 v1.1. Prohibido copiar texto de los libros o de otros cursos.

## Estructura

```
content/ccna/
  course.json
  modules/<module-slug>/
    module.json
    01-titulo.md
    02-titulo.md
  labs/<lab-slug>/
    lab.json
    guide.md
    solution.md
```

## module.json

```json
{
  "slug": "m02-acceso-a-la-red",
  "order": 2,
  "title": "Acceso a la red",
  "domain": "2.0 Network Access",
  "weight": "20%",
  "description": "Una frase de 15-25 palabras.",
  "accent": "#7dd3fc"
}
```

## Lecciones (`.md`)

Frontmatter exacto (YAML):

```yaml
---
title: "VLANs y enlaces troncales 802.1Q"
order: 1
duration: 40
objectives:
  - "Explicar qué es una VLAN y por qué segmenta el dominio de broadcast."
  - "Configurar VLANs de acceso y un trunk 802.1Q en un switch Cisco."
examTopics: ["2.1", "2.2"]
lab: "lab-04-vlans-y-trunking"
quiz:
  - q: "¿Qué hace un puerto access?"
    options:
      - "Transporta una sola VLAN y la trama sale sin etiqueta."
      - "Transporta todas las VLAN etiquetadas."
      - "Solo permite tráfico de voz."
      - "Convierte el puerto en routed port."
    answer: 0
    explain: "Un puerto access pertenece a una VLAN y entrega tramas sin tag 802.1Q al dispositivo final."
---
```

Reglas:

- >= 700 palabras de cuerpo (objetivo 850–1,400 palabras para preparación oficial), 4–7 secciones `##`.
- Incluir al menos una tabla y un bloque de comandos/configuración real (los manuales de `content/manuals/` requieren profundidad completa de `>= 1,250` palabras, `>= 2` tablas, `>= 2` bloques de código y al menos una ilustración SVG bajo `public/illustrations/manuals/`).
- Cerrar con `## Errores comunes` y `## Checklist antes de avanzar` (bullets).
- 4 preguntas de quiz, 4 opciones, una correcta (`answer` es índice 0-3), explicación de 1-2 frases.
- `examTopics` usa los números oficiales (1.1, 2.3, 3.4, etc.).
- `lab` solo si existe ese laboratorio; si no aplica, omitir la clave.
- No usar placeholders, "TODO", "Lorem", ni afirmaciones inventadas.
- Comandos en bloques ```text o ```bash. Diagramas en ```text.
- Nada de HTML.

## Laboratorios

`lab.json`:

```json
{
  "slug": "lab-04-vlans-y-trunking",
  "order": 4,
  "module": "m02-acceso-a-la-red",
  "title": "VLANs y enlaces troncales 802.1Q",
  "level": "Intermedio",
  "duration": 60,
  "summary": "Dos switches, tres VLANs y un trunk 802.1Q. Verifica segmentación y etiquetado.",
  "examTopics": ["2.1", "2.2"],
  "devices": [
    { "name": "SW1", "template": "vios-l2", "x": -170, "y": 0 },
    { "name": "SW2", "template": "vios-l2", "x": 170, "y": 0 },
    { "name": "PC1", "template": "vpcs", "x": -300, "y": -90 },
    { "name": "PC2", "template": "vpcs", "x": 300, "y": -90 }
  ],
  "links": [
    { "a": "SW1", "aPort": 0, "b": "PC1", "bPort": 0 },
    { "a": "SW1", "aPort": 1, "b": "SW2", "bPort": 1 }
  ],
  "addressing": [
    { "device": "PC1", "interface": "Ethernet0", "ip": "192.168.10.10/24", "gateway": "192.168.10.1" }
  ],
  "tasks": [
    "Crear las VLAN 10, 20 y 30 en ambos switches.",
    "Configurar los puertos de acceso según la tabla.",
    "Configurar el enlace SW1-SW2 como trunk 802.1Q y verificar con show interfaces trunk."
  ],
  "checks": [
    {
      "device": "SW1",
      "command": "show vlan brief",
      "contains": ["VLAN0010", "VLAN0020", "Gi0/2"],
      "points": 10
    }
  ],
  "guide": "guide.md",
  "solution": "solution.md"
}
```

Plantillas GNS3 permitidas: `vios-l3`, `vios-l2`, `asav`, `vwlc`, `cisco-vwlc-8-7-102`, `vpcs`, `fortigate`, `fortimanager`, `fortianalyzer`, `cisco-ftd-7-3-1-19`, `cisco-fmc-6-7-0-65`, `viptela-vbond-20-6-2`, `viptela-vedge-20-6-2`, `cisco-c8000v`, `cisco-csr1000v`, `nexus9300v64-10-4-2-f`, `pfsense-ce-2-6-0-release-amd`, `ubuntu-wireless-24-04-202604`, `noble-linux`, `linux` (además de nodos integrados `Ethernet switch`, `NAT`, `Cloud`).
*(Nota: la narración de audio de las lecciones se sintetiza en el cliente mediante Web Speech API (`AudioPlayer.tsx`), sin requerir archivos `.mp3`/`.wav` estáticos.)*
`aPort`/`bPort` son índices de adaptador empezando en 0 (Gi0/0 = 0). VPCS usa Ethernet0 = 0.
Los tracks adicionales siguen el mismo formato bajo `content/tracks/<track-slug>/` y todo el conjunto se valida con `npm run validate` (`tools/validate-content.mjs`).

`guide.md` debe incluir, en este orden:

1. `# Título`
2. `## Objetivos` (3-5 bullets)
3. `## Topología` (texto: equipos, enlaces y direccionamiento; el diagrama lo dibuja la plataforma)
4. `## Direccionamiento` (tabla)
5. `## Tareas` (3-6 tareas numeradas con comandos cuando corresponda)
6. `## Verificación` (comandos show esperados)
7. `## Preguntas de repaso` (3-5 preguntas con respuesta breve)

`solution.md` incluye la configuración completa de cada equipo y la explicación de por qué cumple (mínimo estricto **70 palabras** validado por `tools/validate-content.mjs` tanto en CCNA como en tracks).

Los checks se ejecutan por consola y deben basarse en salidas reales del sistema operativo (`vios-l3`, `vios-l2`, `fortigate`, `asav`, `noble-linux`). Un check soporta:
- `contains`: lista de cadenas que deben aparecer **todas** (case-insensitive).
- `regex` *(opcional, `string | string[]`)*: expresión regular o arreglo de expresiones regulares multilínea (`im`) verificadas contra la salida CLI capturada.
- `anyOf` *(opcional)*: lista donde basta con que al menos **una** cadena aparezca (case-insensitive).

No usar checks sobre laboratorios WLC o automatización si la consola no es CLI; en ese caso `"checks": []` y `"level": "Guiado"`.

Los Tracks adicionales también soportan lecciones teóricas bajo `content/tracks/<track-slug>/lessons/<module-slug>/*.md` y se renderizan en `/tracks/<trackSlug>/study/<moduleSlug>/<lessonSlug>`.
