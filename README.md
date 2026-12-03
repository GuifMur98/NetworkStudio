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
- [Integración con GNS3 y Studio (`/sandbox`)](#integración-con-gns3-y-studio-sandbox)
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
| **Cisco CCNA 200-301 v1.1** | 6 módulos · **51 lecciones** (con quizzes y audio) | **47 labs** (Fundamentos, WLC/WLAN, IPv6 FHS, ROMMON TFTP, VLAN/Voice/STP, OSPF/EIGRP/BGP/HSRP, Seguridad, Automatización) | `/ccna` |
| **CCNA Security / Ciberseguridad** | 7 módulos · **11 lecciones** | **32 labs** (Cisco FTD+FMC NGFW, FreeRADIUS/TACACS+, 802.1X/MAB, OpenSSL PKI IKEv2, pfSense NGFW, Storm-Control/PVLAN, ZPF, ASA, Forense PCAP) | `/tracks/ccna-security` |
| **Cisco CCNP ENCOR & SPCOR** | 4 módulos · **18 lecciones** | **50 labs** (Multicast PIM-SM, DMVPN Fase 3, VXLAN BGP EVPN, C8000v RESTCONF/YANG, SD-WAN Viptela, MPLS TE RSVP, 6VPE, MACsec, IP SLA/PBR, FlexVPN) | `/tracks/ccnp` |
| **Fortinet FortiGate (FortiOS 7.x)** | 3 módulos · **14 lecciones** | **22 labs** (FortiManager, FortiAnalyzer, SSL-VPN Split-Tunnel, FSSO/LDAP, ADVPN BGP, Explicit Proxy, QoS/DoS, Security Fabric, HA, SD-WAN) | `/tracks/fortigate` |
| **GNU/Linux & RHCSA EX200** | 3 módulos · **10 lecciones** | **32 labs** (GPT/LVM, Swap/`fstab`, SELinux `fcontext`/`port`, GRUB2/`rd.break`, `grep/awk/sed/tar`, AutoFS/Samba, Podman Rootless, Simulacro EX200) | `/tracks/linux-rhcsa` |
| **Kali Linux Auditoría** | 2 módulos · **8 lecciones** | **10 labs** (Nmap NSE/SNMPv3, ARP vs DAI, CDP/STP/DTP vs BPDU Guard, Gobuster/Nikto, Hydra vs Fail2ban, Pivoting SOCKS/Socat, PCAP Forensics, Suricata IDS) | `/tracks/kali-linux` |
| **Manuales Técnicos** | **26 manuales** en Markdown | Referencia rápida IOS, IPv4/VLSM, IPv6, FortiGate, Linux, ASA/ZPF, Service Provider, Python Netmiko | `/manuals` |

**Total:** **112 lecciones interactivas** (`51` CCNA + `61` Multi-Track), **193 laboratorios desplegables en GNS3** (`47` CCNA + `146` Multi-Track), 26 manuales técnicos, **6 bancos de examen con 250 preguntas** (`/exam/ccna`: CCNA 90P + CCNP 30P + FortiGate 30P + CCNA Security 30P + Linux RHCSA 30P + **Kali Linux 40P** en modos Examen, Filtro por Dominio, **Flashcards** e Impresión PDF), práctica de subneteo (`/practice/subnetting`), 8 calculadoras IP (`/calculators`), **Paleta Global `Ctrl+K`**, **Sandbox Studio** (`/sandbox`) con Undo/Redo/Auto-Layout/Backup CLI/IA y panel de analíticas (`/progress`).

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
   - `NetworkStudio-Setup-<version>.exe` (Instalador NSIS con soporte de auto-actualización)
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

# 4. Validar integridad del contenido (77 lecciones, 149 labs, 26 manuales, 210 preguntas)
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

1. **Diagnóstico Inicial:** Verifica el modo de ejecución (Desktop `.exe` vs servidor web), la ruta activa de SQLite y la disponibilidad de los 149 laboratorios / 77 lecciones / 26 manuales / 210 preguntas.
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

## Integración con GNS3 y Studio (`/sandbox`)

1. **Auto-reparación al desplegar:** Al presionar **Iniciar Laboratorio en GNS3**, `/api/gns3/deploy` verifica si el proyecto `networkstudio-<slug>` existe, crea nodos/enlaces usando las plantillas del servidor y corrige automáticamente plantillas QEMU cuyo `hda_disk_interface` estuviera en `"none"` pasándolo a `"virtio"` con consola `telnet`.
2. **GNS3 Studio (`/sandbox`) con Paridad GUI:**
   - **Dock Unificado de Imágenes:** Escanea automáticamente `QEMU`, `IOU`, `Dynamips` y `Docker` across computes (`FMG` → `fortimanager`, `FAZ` → `fortianalyzer`, `ISE` → `cisco-ise`), permitiendo registrar imágenes sin plantilla con 1 clic (`+ Usar` / `Registrar Todas`), renombrar/eliminar plantillas o subir nuevas imágenes (`.qcow2`, `.img`, `.bin`, `.iso`).
   - **Lienzo SVG Avanzado:** Arrastra dispositivos al lienzo, **selección múltiple** (caja `marquee`, `Ctrl+Clic`, `Ctrl+A`, alineación H/V, distribución, duplicado, bloqueo y acciones por lote), dibujos con capas `Z` (`Nota`, `Zona Rectángulo`, `Elipse`, `Línea`), modos `Puntero` / `Mano` / `Cablear` y visualización sin truncar de **nombres reales de interfaces del equipo** (`GigabitEthernet0/0`, `ether1`, `port1`).
   - **Configuración Completa de Nodos, Puertos y Enlaces:** `NodeConfigureModal` permite añadir/editar/quitar puertos en switches VLAN/hubs/nubes y hasta 32 NICs QEMU (`custom_adapters`, símbolos, RAM/vCPU/QEMU args), mientras `LinkFiltersModal` habilita suspensión física de cable (`suspend`) y filtros de latencia/jitter/pérdida/corrupción/BPF.
   - **Snapshots, Proyectos y Telemetría:** Snapshots reales en GNS3 (`/snapshots`), propiedades del proyecto (`auto_open`, `auto_start`, `auto_close`, escena), importación/exportación `.gns3project`, clonado y monitor de CPU/RAM (`Computes`).
3. **Consola Interactiva (`xterm.js`) + PuTTY / Cliente Externo:** Terminal VT100 multi-pestaña con botón **Minimizar** flotante y ajuste dinámico por `ResizeObserver`, pegado masivo por líneas (`paste_lines`), consola auxiliar (`AUX`) y lanzador directo a **PuTTY**, Windows Terminal o comando personalizado desde `/settings`.
4. **Wireshark en Vivo e Inyección Base:** Haz **clic derecho sobre cualquier enlace** para capturar PCAP en tiempo real o descargar `.pcap`, y utiliza **Inyectar IPs Base** para empujar la tabla inicial de direccionamiento por Telnet.

---

## Configuración del Cerebro IA (Ollama / Gemini)

Desde **`/assistant` -> Configurar Cerebro IA** (o desde **`/setup`** / **`/settings`**):

1. **Ollama Local (Privado / Sin API Key):** Ejecuta `ollama serve`, descarga modelos técnicos (`ollama pull qwen2.5:14b` o `llama3.1:8b`); la plataforma **autodescubre al cargar** tus modelos instalados vía `/api/tags` y permite cambiar en caliente sin reiniciar.
2. **Google Gemini:** Ingresa `GEMINI_API_KEY` en `/settings` o `/setup` (o `.env`) para **autodescubrir en vivo** todos los modelos `generateContent` disponibles (`gemini-2.5-flash`, `gemini-2.5-pro`, etc.). *(En `/settings` y `/setup`, los campos `OVA_DOWNLOAD_URL` y `GITHUB_REPO` permanecen protegidos de solo lectura con botón de copiado rápido).*
3. **Tutor en Streaming SSE:** Chat principal en `/assistant` y cajón **Pedir Pista al Tutor IA** dentro de cada lab con respuestas progresivas en tiempo real.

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
│   ├── sandbox/page.tsx                 # GNS3 Studio IDE (/sandbox): lienzo completo, multi-selección, snapshots
│   ├── calculators/page.tsx             # 8 calculadoras IPv4/IPv6/VLSM/Wildcard/CIDR
│   ├── practice/subnetting/page.tsx     # Entrenador interactivo de subnetting con racha
│   ├── exam/ccna/page.tsx               # Simuladores multi-track (CCNA 90P, CCNP 30P, FortiGate 30P, Security 30P, RHCSA 30P)
│   ├── assistant/page.tsx               # Chat Tutor IA con SSE + autodescubrimiento Ollama/Gemini
│   └── api/
│       ├── health/route.ts              # Healthcheck liviano (<50 ms) para Desktop y monitoreo
│       ├── search/route.ts              # Índice unificado para Paleta de Comandos (Ctrl+K)
│       ├── gns3/{status,catalog,projects,studio,deploy,node,console,capture,evaluate,templates}/route.ts
│       ├── assistant/{route.ts,config/route.ts} # Chat JSON/SSE + autodescubrimiento Ollama/Gemini
│       ├── ova/route.ts                 # Descarga / streaming Range 206 de GNS3 VM (.ova)
│       ├── settings/route.ts            # Lectura/escritura SQLite + backup .db/.env + test GNS3
│       ├── updates/route.ts             # Consulta de versiones desde GitHub Releases (caché 10 min)
│       ├── sandbox/route.ts
│       └── progress/route.ts
├── components/
│   ├── AppShell.tsx                     # Sidebar fluido + rack telemetría + Paleta Ctrl+K
│   ├── Gns3StudioCanvas.tsx             # Lienzo SVG GNS3 Studio (marquee multi-select, dibujos Z, links)
│   ├── NodeConfigureModal.tsx           # Configurador GNS3 completo (puertos, custom_adapters, símbolos, QEMU)
│   ├── LinkFiltersModal.tsx             # Suspensión y filtros de paquetes GNS3 (delay, loss, corrupt, BPF)
│   ├── ConsoleTerminalModal.tsx         # Consola VT100 xterm.js multi-tab, minimizable + PuTTY externo
│   └── ...
├── desktop/                             # Envoltorio Electron (.exe Setup NSIS + Portable)
│   ├── main.js                          # Servidor standalone, will-download, PuTTY IPC, autoUpdater
│   ├── preload.js                       # Puente IPC seguro (updates, carpeta, OVA, consola externa)
│   └── package.json                     # Configuración electron-builder Windows x64
├── lib/
│   ├── content.ts                       # Cargadores con caché en memoria para lecciones, labs, tracks y manuales
│   ├── db.ts                            # Inicialización y migración automática de SQLite
│   ├── settings.ts                      # Resolución dinámica en caliente (SQLite > ENV > Default)
│   ├── gns3-client.ts                   # Cliente HTTP GNS3 API v2 (snapshots, links, upload, PCAP acotado)
│   ├── gns3-catalog.ts                  # Catálogo multi-emulador (QEMU/IOU/Dynamips/Docker) e interfaces reales
│   ├── gns3-templates.ts                # Validación y auto-reparación de plantillas QEMU sin Python
│   ├── external-console.ts              # Lanzador configurable (PuTTY / Windows Terminal / personalizado)
│   ├── pcap-parser.ts                   # Decodificador binario PCAP en TypeScript
│   ├── desktop-bridge.ts                # Tipos compartidos del puente window.networkstudioDesktop
│   └── ai-config.ts                     # Autodescubrimiento Ollama /api/tags + Google Gemini models
├── tests/
│   └── core.test.mjs                    # 4 suites node --test (subnetting, PCAP, catálogo 112/193/250, gns3-catalog)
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
- `ai_conversations`: historial persistente de conversaciones del Asistente IA (`/assistant`).

---

## GitFlow, CI/CD y Releases Automáticos

El repositorio sigue **GitFlow** (`main` para producción etiquetada `vX.Y.Z`, `develop` para integración). Para publicar una nueva versión con instaladores `.exe` generados automáticamente en GitHub Releases, consulta [CONTRIBUTING.md](CONTRIBUTING.md) o ejecuta:

```powershell
powershell -ExecutionPolicy Bypass -File tools/release.ps1 -Version 1.0.5
git push origin main develop --tags
```

---

## Documentación Adicional

- [docs/REQUIREMENTS-AND-GNS3.md](docs/REQUIREMENTS-AND-GNS3.md) — Requisitos detallados de Desktop vs Desarrollo, descarga e importación de `GNS3 VM (.ova)`, imágenes QEMU/VPCS, puertos de red, configuración de Ollama/Gemini y solución de problemas.
- [docs/CONTENT-SPEC.md](docs/CONTENT-SPEC.md) — Esquema técnico para autorar nuevas lecciones, laboratorios y comprobaciones CLI.
- [CONTRIBUTING.md](CONTRIBUTING.md) — Flujo de ramas GitFlow, commits y automatización de releases.
- [CHANGELOG.md](CHANGELOG.md) — Notas de versión (`v1.0.0` – `v1.0.5`).
