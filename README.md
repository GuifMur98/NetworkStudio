# NetworkStudio — Plataforma Integral de Redes, Ciberseguridad y Laboratorios GNS3

Plataforma multiplataforma (Web Next.js + **Aplicación Desktop Windows `.exe` sin terminal**) para entrenamiento práctico de redes, seguridad, sistemas Linux y automatización con despliegue directo sobre **GNS3**, terminal **VT100 en el navegador (`xterm.js`)**, análisis de paquetes **Wireshark/PCAP en vivo**, evaluador automático CLI, **asistente de instalación `/setup` con descarga guiada de `GNS3 VM (.ova)`**, panel de configuración `.env` en caliente (`/settings`), actualizaciones vía GitHub Releases y tutor de **IA configurable (Ollama local o Google Gemini)**.

---

## Tabla de Contenido

- [Catálogo Académico Incluido](#catálogo-académico-incluido)
- [Arquitectura y Stack Tecnológico](#arquitectura-y-stack-tecnológico)
- [Requisitos Previos](#requisitos-previos)
- [Instalación y Puesta en Marcha](#instalación-y-puesta-en-marcha)
  - [Opción A: Aplicación Desktop Windows (.exe) — Sin Terminal](#opción-a-aplicación-desktop-windows-exe--sin-terminal)
  - [Opción B: Código Fuente / Servidor Web (Desarrollo y Producción)](#opción-b-código-fuente--servidor-web-desarrollo-y-producción)
- [Wizard de Instalación (`/setup`) y Descarga de GNS3 VM (`.ova`)](#wizard-de-instalación-setup-y-descarga-de-gns3-vm-ova)
- [Configuración en UI (`/settings`) y Variables (.env)](#configuración-en-ui-settings-y-variables-env)
- [Integración con GNS3 y Plantillas](#integración-con-gns3-y-plantillas)
- [Configuración del Cerebro IA (Ollama / Gemini)](#configuración-del-cerebro-ia-ollama--gemini)
- [Comandos Disponibles (Scripts NPM)](#comandos-disponibles-npm)
- [Estructura del Proyecto y Rutas](#estructura-del-proyecto-y-rutas)
- [Base de Datos Local (SQLite)](#base-de-datos-local-sqlite)
- [GitFlow, CI/CD y Releases Automáticos](#gitflow-ci-cd-y-releases-automáticos)
- [Documentación Adicional](#documentación-adicional)

---

## Catálogo Académico Incluido

Todo el contenido reside en disco dentro de `content/` y se valida automáticamente con `npm run validate` y `npm test`:

| Ruta / Track | Lecciones / Módulos | Laboratorios GNS3 | Ruta Web |
| :--- | :--- | :--- | :--- |
| **Cisco CCNA 200-301 v1.1** | 6 módulos · **49 lecciones** (con quizzes y audio) | **44 labs** (Fundamentos, VLAN/Voice/STP, OSPF/EIGRP/BGP/HSRP, DHCPv6/NAT/SNMPv3, Seguridad, Automatización) | `/ccna` |
| **CCNA Security / Ciberseguridad** | 7 módulos · **6 lecciones** | **25 labs** (OSPF MD5, AAA, ACLs v4/v6, IPSG/DAI/Snooping, ZPF DMZ, Cisco ASA NAT/IPsec, FortiGate IKEv2, Linux) | `/tracks/ccna-security` |
| **Cisco CCNP ENCOR & SPCOR** | 4 módulos · **8 lecciones** | **40 labs** (ENCOR 350-401 + SPCOR 350-501: Redistribución/Tags, BGP MED/Prepend, MP-BGP IPv6, OSPF NSSA/VL, VRF-Lite Leaking, CoPP/uRPF, MPLS/SR) | `/tracks/ccnp` |
| **Fortinet FortiGate (FortiOS 7.x)** | 3 módulos · **8 lecciones** | **14 labs** (CLI/GUI, NAT/VIP DNAT, OSPF/eBGP ISP, UTM/SSL/IPS, IPsec, SD-WAN, HA Cluster, `debug flow`) | `/tracks/fortigate` |
| **GNU/Linux & RHCSA EX200** | 3 módulos · **4 lecciones** | **24 labs** (Ubuntu Fundamentos, RHCSA, Nginx+TLS/`ss`, DNS/DHCP Linux, Ansible+SSH Cisco y PowerShell 7) | `/tracks/linux-rhcsa` |
| **Kali Linux Auditoría** | 1 módulo · **2 lecciones** | **2 labs** (Auditoría integral con nmap/whatweb/nikto/gobuster/Wireshark y Blue Team Hardening/Defensa) | `/tracks/kali-linux` |
| **Manuales Técnicos** | **26 manuales** en Markdown | Referencia rápida IOS, IPv4/VLSM, IPv6, FortiGate, Linux, ASA/ZPF, Service Provider, Python Netmiko | `/manuals` |

**Total:** **77 lecciones interactivas** (`49` CCNA + `28` Multi-Track), **149 laboratorios desplegables en GNS3** (`44` CCNA + `105` Multi-Track), 26 manuales técnicos, **5 bancos de examen con 210 preguntas** (`/exam/ccna`: CCNA 90P + CCNP 30P + FortiGate 30P + CCNA Security 30P + Linux RHCSA 30P en modos 15P/30P/60P/90P), práctica de subneteo (`/practice/subnetting`), 8 calculadoras IP (`/calculators`), **Paleta Global `Ctrl+K`** (`/api/search`), **Sandbox Visual libre** (`/sandbox`) y panel de analíticas (`/progress`).

---

## Arquitectura y Stack Tecnológico

- **Framework Web:** Next.js `15.5.29` (App Router, SSR/Dinámico + `output: "standalone"`), React `19.1.0`, TypeScript `5.7.2`
- **Aplicación Desktop Windows:** Electron `35.7.5` (`desktop/main.js`, `desktop/preload.js`, `electron-builder` NSIS + Portable) con Node runtime embebido, gestor de descargas `.ova` (`will-download`) y actualizaciones vía `electron-updater`
- **Estilos e UI:** Tailwind CSS `3.4.17`, `lucide-react`, `react-markdown`, `remark-gfm`, `rehype-highlight`, fuentes auto-alojadas (`next/font/local` en `app/fonts/`) para compilación 100% offline
- **Terminal en Navegador:** `@xterm/xterm` (`6.0.0`) + `@xterm/addon-fit` conectado vía Server-Sent Events (SSE) / sockets Telnet TCP en Node.js (`net.Socket`)
- **Análisis de Red:** Decodificador PCAP binario en TypeScript puro (`lib/pcap-parser.ts`) conectado al stream `/pcap` de GNS3 (`app/api/gns3/capture/route.ts`)
- **Persistencia:** SQLite local mediante `better-sqlite3` (`data/networkstudio.db` en modo web o `%APPDATA%\NetworkStudio\data\networkstudio.db` en Desktop `.exe`)
- **Simulación de Red:** GNS3 Server REST API v2 (`/v2/projects`, `/v2/templates`, `/v2/nodes`, `/v2/links`) + aprovisionamiento nativo de plantillas QEMU (`lib/gns3-templates.ts`)
- **Inteligencia Artificial (Opcional / Local):** Ollama (`/api/chat`, `/api/tags`), Google Gemini (`generativelanguage.googleapis.com`) y motor heurístico offline integrado sin dependencias externas

---

## Requisitos Previos

### Para Usuarios de la Aplicación Desktop (`.exe`)
- **Sistema Operativo:** Windows 10/11 (64 bits).
- **No necesitas instalar Node.js, Python ni Visual Studio:** el instalador ya incluye Electron + runtime Node.js + servidor Next.js Standalone.
- **Hipervisor (solo si vas a importar la GNS3 VM localmente):** VMware Workstation Player/Pro o VirtualBox con virtualización anidada (`VT-x / AMD-V`) y al menos **45 GB libres en disco** si descargarás la `GNS3 VM (.ova)` desde `/setup`.

### Para Desarrolladores / Ejecución desde Código Fuente
- **Sistema Operativo:** Windows 10/11, Linux (Ubuntu/Debian/RHEL) o macOS.
- **Node.js:** Versión **20 LTS o superior** (probado en `v24.16.0`) junto con `npm >= 10`.
- **Compilador nativo (solo si `npm install` compila `better-sqlite3` desde código fuente):**
  - Windows: Visual Studio Build Tools ("Desarrollo para el escritorio con C++") si no existe binario precompilado.
  - Linux: `build-essential` y `python3`.
- **Python 3 (Opcional):** `>= 3.10` únicamente si deseas invocar los scripts CLI legados en `tools/gns3/`. Desde la UI (`/setup` y `/settings`) la verificación/reparación de plantillas funciona directo en TypeScript sin Python.
- **Conectividad hacia el Servidor GNS3 (`v2.2.x`, probado en `v2.2.61`):**
  - Acceso HTTP/HTTPS al puerto API del servidor GNS3 (ej. TCP `80` o `3080`).
  - Acceso TCP al rango de consolas Telnet (`5000–6000`) para `xterm.js` y el evaluador CLI.

*(Consulta detalles de RAM e imágenes QEMU en [docs/REQUIREMENTS-AND-GNS3.md](docs/REQUIREMENTS-AND-GNS3.md)).*

---

## Instalación y Puesta en Marcha

### Opción A: Aplicación Desktop Windows (`.exe`) — Sin Terminal

1. Descarga desde la sección **Releases** del repositorio (`https://github.com/GuifMur98/NetworkStudio/releases`):
   - `NetworkStudio Setup <version>.exe` (Instalador NSIS con soporte de auto-actualización)
   - o `NetworkStudio-Portable-<version>.exe` (Ejecutable portable sin instalación)
2. Haz doble clic para iniciar **NetworkStudio**. La app levanta automáticamente su servidor interno en un puerto libre y abre la interfaz lista para usar.
3. Si aún no tienes configurado tu servidor GNS3, el asistente inicial **`/setup`** te guiará paso a paso (incluyendo la descarga opcional de `GNS3 VM.ova`).

*(Para compilar tú mismo los instaladores desde código fuente, ejecuta `npm run dist:win`, que genera ambos `.exe` en `dist/`).*

### Opción B: Código Fuente / Servidor Web (Desarrollo y Producción)

```powershell
# 1. Clonar o abrir el directorio del proyecto
cd D:\NetworkStudio

# 2. Instalar dependencias Node.js
npm install

# 3. (Opcional) Crear archivo de entorno a partir de la plantilla
Copy-Item .env.example .env
# También puedes configurar todo gráficamente luego en /setup o /settings

# 4. Validar integridad del contenido (lecciones, 120 labs, JSONs)
npm run validate

# 5a. Iniciar en modo Desarrollo (usa carpeta aislada .next-dev)
npm run dev

# 5b. O compilar e iniciar en modo Producción (usa carpeta .next)
npm run build
npm run start
```

Una vez iniciado, abre en tu navegador: **`http://localhost:3000`**

---

## Wizard de Instalación (`/setup`) y Descarga de GNS3 VM (`.ova`)

La ruta **`/setup`** ofrece un asistente guiado de 4 pasos (accesible manualmente en cualquier momento o sugerido desde el banner superior cuando falta configurar `GNS3_HOST`):

1. **Diagnóstico Inicial:** Verifica el modo de ejecución (Desktop `.exe` vs servidor web), la ruta activa de SQLite y la disponibilidad de los 120 laboratorios / 43 lecciones / 26 manuales.
2. **Conexión GNS3, Plantillas & Descarga de `GNS3 VM (.ova)`:**
   - **Probar Conexión:** Valida `GNS3_HOST`, `GNS3_USER` y `GNS3_PASS` en caliente.
   - **Verificar / Reparar 5 Plantillas QEMU:** Invoca `/api/gns3/templates` para auditar y corregir automáticamente `vios-l3`, `vios-l2`, `asav`, `fortigate` y `noble-linux` (`hda_disk_interface="virtio"`, `console_type="telnet"`).
   - **Panel "¿No tienes la GNS3 VM ni las imágenes? Descargar GNS3 VM (.ova)":**
     - Muestra el espacio libre en disco (`>= 45 GB` recomendados).
     - En **Electron Desktop** usa el gestor nativo `will-download` con selector de carpeta, soporte de **pausa, reanudación y cancelación** contra la URL oficial en OneDrive (`OVA_DOWNLOAD_URL`), más botón **Abrir Carpeta** y guía rápida de importación en VMware/VirtualBox.
     - Si ejecutas el servidor en una máquina LAN con archivos `.ova` alojados en `public/OVA-GNS3/`, habilita también la opción **Servidor LAN** con streaming HTTP `Range 206` y escritura reanudable `.part -> .ova`.
     - *(Nota: `public/OVA-GNS3/` y `*.ova` están excluidos de Git y del paquete `.exe` para mantener el repositorio ligero y el instalador cerca de `~119 MB`).*
3. **Cerebro del Tutor IA:** Selecciona entre `Auto`, `Ollama Local` (con detección en vivo de modelos), `Google Gemini` o `Offline Heurístico`.
4. **Confirmación y Guardado:** Persiste toda la configuración en SQLite sin requerir reinicio.

---

## Configuración en UI (`/settings`) y Variables (.env)

Todas las variables pueden editarse en caliente desde **`/settings`** (prioridad: **`SQLite user_settings` > `process.env` / `.env` > valor por defecto**) con indicadores de origen, backup descargable `.db`, sincronización opcional a `.env.local` en desarrollo, botón de restauración a valores `.env` y apartado **Actualizaciones de NetworkStudio** conectado a `/api/updates` y `electron-updater`.

| Variable | Obligatoria | Ejemplo / Valor por Defecto | Descripción |
| :--- | :---: | :--- | :--- |
| `GNS3_HOST` | Sí | `http://localhost:80` | URL base del servidor GNS3 API v2 (ej. `http://192.168.1.100:80` o `:3080`). |
| `GNS3_USER` | Sí | `admin` | Usuario HTTP Basic Auth del servidor GNS3. |
| `GNS3_PASS` | No | *(vacío)* | Contraseña HTTP Basic Auth del servidor GNS3. |
| `OVA_DOWNLOAD_URL` | No | URL oficial OneDrive | Enlace de descarga de la `GNS3 VM (.ova)` usado por `/setup` y `/api/ova`. |
| `NEXT_PUBLIC_GNS3_HOST` | No | *(opcional en dev)* | Solo referencia/exportación; los enlaces dinámicos consumen `GNS3_HOST` desde SQLite. |
| `DATABASE_PATH` | No | `data/networkstudio.db` | Ruta explícita del archivo SQLite (sobrescrita en Desktop por `NETWORKSTUDIO_DATA_DIR`). |
| `AI_PROVIDER` | No | `auto` | Cerebro IA por defecto: `auto`, `ollama`, `gemini` o `local`. |
| `OLLAMA_BASE_URL` | No | `http://localhost:11434` | URL del servidor Ollama local o en LAN. |
| `OLLAMA_MODEL` | No | *(vacío = primer modelo)* | Nombre del modelo Ollama preferido (ej. `llama3.1:8b`). |
| `GEMINI_API_KEY` | No | *(vacío)* | Clave de API de Google AI Studio (opcional). |
| `GEMINI_MODEL` | No | `gemini-2.5-flash` | Modelo Gemini por defecto (`gemini-2.5-flash`, `gemini-2.5-pro`). |
| `GITHUB_REPO` | No | `GuifMur98/NetworkStudio` | Repositorio GitHub (`owner/repo`) consultado por `/api/updates` en `/settings`. |

> **Variables internas de empaquetado/rutas:** `NETWORKSTUDIO_DATA_DIR`, `NETWORKSTUDIO_CONTENT_DIR`, `NETWORKSTUDIO_OVA_DIR` y `NETWORKSTUDIO_PACKAGED` permiten reubicar almacenamiento, currículo o carpeta OVA al ejecutar el paquete standalone.

---

## Integración con GNS3 y Plantillas

1. **Auto-reparación al desplegar:** Al presionar **Iniciar Laboratorio en GNS3**, `/api/gns3/deploy` verifica si el proyecto `networkstudio-<slug>` existe, crea nodos/enlaces usando las plantillas del servidor y corrige automáticamente plantillas QEMU cuyo `hda_disk_interface` estuviera en `"none"` pasándolo a `"virtio"` con consola `telnet`.
2. **Consola Interactiva (`xterm.js`):** Haz **doble clic** sobre cualquier equipo del diagrama SVG o **clic derecho -> Abrir Consola CLI** para conectar en tiempo real, enviar `Ctrl+^` (`break`) o pegar configuraciones multi-línea en bloque.
3. **Wireshark en Vivo:** Haz **clic derecho sobre cualquier enlace** entre dos nodos para iniciar una captura PCAP en el servidor GNS3, inspeccionar tramas decodificadas en vivo desde el navegador o descargar el `.pcap` para abrirlo en Wireshark de escritorio.
4. **Inyección de IPs Base (Opcional):** Tras iniciar los equipos, puedes usar **Inyectar IPs Base** para empujar las direcciones IP iniciales de la tabla de direccionamiento por Telnet.

---

## Configuración del Cerebro IA (Ollama / Gemini)

Desde **`/assistant` -> Configurar Cerebro IA** (o desde **`/setup`** / **`/settings`**):

1. **Ollama Local (Privado / Sin API Key):** Ejecuta `ollama serve`, descarga un modelo (`ollama pull llama3.1:8b` o `qwen2.5:14b`), presiona **Detectar Modelos**, elige tu modelo y guarda en **Ollama Local** o **Auto**.
2. **Google Gemini:** Ingresa `GEMINI_API_KEY` en `/settings` o `/setup` (o `.env`) y selecciona **Google Gemini API** (`gemini-2.5-flash`).
3. **Tutor dentro de cada Lab:** Pulsa **Pedir Pista al Tutor IA** dentro de cualquier laboratorio para recibir orientación contextual basada en las tareas, tabla IP y checks fallidos actuales.

---

## Comandos Disponibles (Scripts NPM)

| Comando | Acción |
| :--- | :--- |
| `npm run dev` | Inicia el servidor de desarrollo Next.js (`http://localhost:3000`, build en `.next-dev`). |
| `npm run build` | Compila el bundle optimizado de producción en `.next`. |
| `npm run start` | Sirve la aplicación compilada en producción (`http://localhost:3000`). |
| `npm run validate` | Ejecuta `tools/validate-content.mjs` validando módulos, 77 lecciones, los 44 labs CCNA, los 105 labs multi-track, 26 manuales y 210 preguntas. |
| `npm test` | Ejecuta `node --test tests/core.test.mjs` con pruebas unitarias (subnetting/VLSM, decodificador PCAP) y de integridad del catálogo. |
| `npm run dist:win` | Ejecuta `scripts/build-exe.ps1`: valida contenido/TS, compila Next Standalone y genera `dist/NetworkStudio Setup <version>.exe` y `dist/NetworkStudio-Portable-<version>.exe`. |
| `npm run gns3:setup` | Ejecuta `tools/gns3/setup_templates.py` (CLI Python legado opcional) para verificar/crear las plantillas QEMU en GNS3. |
| `npm run gns3:lab` | Ejecuta `tools/gns3/provision.py` para aprovisionar/iniciar/detener un lab desde CLI. |

---

## Estructura del Proyecto y Rutas

```text
D:\NetworkStudio\
├── app/
│   ├── fonts/                           # Fuentes auto-alojadas .woff2 (next/font/local offline)
│   ├── page.tsx                         # Panel principal (NOC Dashboard)
│   ├── error.tsx / loading.tsx / not-found.tsx  # Límites globales NOC
│   ├── setup/page.tsx                   # Wizard de instalación en 4 pasos + descarga GNS3 VM (.ova)
│   ├── settings/page.tsx                # Panel completo .env en UI + backup SQLite + Actualizaciones
│   ├── catalog/page.tsx                 # Catálogo completo de las 6 rutas
│   ├── progress/page.tsx                # Analíticas globales, historial y salud GNS3/IA
│   ├── ccna/                            # Ruta CCNA: estudio (/ccna/study/[m]/[l]) y labs (/ccna/labs/[slug])
│   ├── tracks/[trackSlug]/              # Multi-track: estudio (/study/[m]/[l]) y labs (/labs/[slug])
│   ├── manuals/                         # 26 manuales técnicos Markdown
│   ├── sandbox/page.tsx                 # Plantillas libres + Constructor Visual GNS3
│   ├── calculators/page.tsx             # 8 calculadoras IPv4/IPv6/VLSM/Wildcard/CIDR
│   ├── practice/subnetting/page.tsx     # Entrenador interactivo de subnetting con racha
│   ├── exam/ccna/page.tsx               # Simuladores multi-track (CCNA 90P, CCNP 30P, FortiGate 30P, Security 30P, RHCSA 30P)
│   ├── assistant/page.tsx               # Chat Tutor IA + configurador Ollama/Gemini
│   └── api/
│       ├── health/route.ts              # Healthcheck liviano (<50 ms) para Desktop y monitoreo
│       ├── search/route.ts              # Índice unificado para Paleta de Comandos (Ctrl+K)
│       ├── gns3/{status,deploy,node,console,capture,evaluate,templates}/route.ts
│       ├── assistant/{route.ts,config/route.ts} # Chat JSON o streaming SSE en tiempo real
│       ├── ova/route.ts                 # Descarga / streaming Range 206 de GNS3 VM (.ova)
│       ├── settings/route.ts            # Lectura/escritura SQLite + backup .db/.env + test GNS3
│       ├── updates/route.ts             # Consulta de versiones desde GitHub Releases (caché 10 min)
│       ├── sandbox/route.ts
│       └── progress/route.ts
├── desktop/                             # Envoltorio Electron (.exe Setup NSIS + Portable)
│   ├── main.js                          # Proceso principal, servidor standalone, will-download, autoUpdater
│   ├── preload.js                       # Puente IPC seguro (updates, selector de carpeta, descarga OVA)
│   └── package.json                     # Configuración electron-builder Windows x64
├── lib/
│   ├── content.ts                       # Cargadores con caché en memoria para lecciones, labs, tracks y manuales
│   ├── db.ts                            # Inicialización y migración automática de SQLite
│   ├── settings.ts                      # Resolución dinámica en caliente (SQLite > ENV > Default)
│   ├── gns3-client.ts                   # Cliente HTTP GNS3 API v2 + streaming PCAP acotado
│   ├── gns3-templates.ts                # Validación y auto-reparación de plantillas QEMU sin Python
│   ├── pcap-parser.ts                   # Decodificador binario PCAP en TypeScript
│   ├── desktop-bridge.ts                # Tipos compartidos del puente window.networkstudioDesktop
│   └── ai-config.ts                     # Lectura de configuración IA y sondeo Ollama /api/tags
├── tests/
│   └── core.test.mjs                    # Pruebas nativas node --test (subnetting, PCAP e integridad del catálogo)
├── scripts/
│   └── build-exe.ps1                    # Empaquetado Windows Setup + Portable excluyendo public/OVA-GNS3/
├── tools/
│   ├── release.ps1                      # Asistente GitFlow: valida, actualiza versión sin BOM y etiqueta vX.Y.Z
│   ├── validate-content.mjs             # Validador integral de contenido JSON/Markdown
│   └── gns3/{setup_templates.py,provision.py}
├── .github/workflows/
│   ├── ci.yml                           # CI en PR/push a main y develop
│   └── release.yml                      # Compila .exe en tag v*.*.* o workflow_dispatch y publica Release
├── docs/
│   ├── CONTENT-SPEC.md                  # Especificación de formato de lecciones y labs
│   └── REQUIREMENTS-AND-GNS3.md         # Requisitos detallados, imágenes GNS3 y troubleshooting
├── CONTRIBUTING.md                      # Convención GitFlow y procedimiento de release
├── CHANGELOG.md                         # Historial de versiones
├── .env.example                         # Plantilla segura de variables de entorno
└── next.config.ts                       # output standalone opcional + distDir separado + devIndicators: false
```

---

## Base de Datos Local (SQLite)

Se crea y migra automáticamente en el primer arranque en `data/networkstudio.db` (o en `%APPDATA%\NetworkStudio\data\networkstudio.db` en la app Desktop). Contiene las tablas:
- `user_settings`: configuración en caliente (`gns3_host`, `gns3_user`, `gns3_pass`, `ova_download_url`, `ai_provider`, `ollama_base_url`, `ollama_model`, `gemini_model`, `gemini_api_key`, `github_repo`, `setup_completed`).
- `lesson_progress`: estado de lecciones completadas y puntuación de quizzes.
- `lab_progress`: estado, porcentaje, intentos, checklist de tareas y últimos resultados de evaluación por laboratorio.
- `exam_attempts`: historial de puntajes (escala 300–1000) y desglose por dominios del simulador.
- `subnet_stats`: intentos, aciertos y rachas del entrenador de subneteo.
- `gns3_sessions`: mapeo de proyectos desplegados en GNS3 por slug.
- `custom_topologies`: topologías diseñadas por el usuario en el Constructor Visual del Sandbox.

---

## GitFlow, CI/CD y Releases Automáticos

El repositorio sigue **GitFlow** (`main` para producción etiquetada `vX.Y.Z`, `develop` para integración). Para publicar una nueva versión con instaladores `.exe` generados automáticamente en GitHub Releases, consulta [CONTRIBUTING.md](CONTRIBUTING.md) o ejecuta:

```powershell
powershell -ExecutionPolicy Bypass -File tools/release.ps1 -Version 1.0.3
git push origin main develop --tags
```

---

## Documentación Adicional

- [docs/REQUIREMENTS-AND-GNS3.md](docs/REQUIREMENTS-AND-GNS3.md) — Requisitos detallados de Desktop vs Desarrollo, descarga e importación de `GNS3 VM (.ova)`, imágenes QEMU/VPCS, puertos de red, configuración de Ollama/Gemini y solución de problemas.
- [docs/CONTENT-SPEC.md](docs/CONTENT-SPEC.md) — Esquema técnico para autorar nuevas lecciones, laboratorios y comprobaciones CLI.
- [CONTRIBUTING.md](CONTRIBUTING.md) — Flujo de ramas GitFlow, commits y automatización de releases.
- [CHANGELOG.md](CHANGELOG.md) — Notas de versión (`v1.0.0` – `v1.0.3`).
