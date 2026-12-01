# NetworkStudio — Plataforma Integral de Redes, Ciberseguridad y Laboratorios GNS3

Plataforma web autoalojada para entrenamiento práctico de redes, seguridad, sistemas Linux y automatización con despliegue directo sobre **GNS3**, terminal **VT100 en el navegador (`xterm.js`)**, análisis de paquetes **Wireshark/PCAP en vivo**, evaluador automático CLI y tutor de **IA configurable (Ollama local o Google Gemini)**.

---

## Tabla de Contenido

- [Catálogo Académico Incluido](#catálogo-académico-incluido)
- [Arquitectura y Stack Tecnológico](#arquitectura-y-stack-tecnológico)
- [Requisitos Previos](#requisitos-previos)
- [Instalación y Puesta en Marcha](#instalación-y-puesta-en-marcha)
- [Configuración de Variables de Entorno (.env)](#configuración-de-variables-de-entorno-env)
- [Integración con GNS3 y Plantillas](#integración-con-gns3-y-plantillas)
- [Configuración del Cerebro IA (Ollama / Gemini)](#configuración-del-cerebro-ia-ollama--gemini)
- [Comandos Disponibles (Scripts NPM)](#comandos-disponibles-npm)
- [Estructura del Proyecto y Rutas](#estructura-del-proyecto-y-rutas)
- [Base de Datos Local (SQLite)](#base-de-datos-local-sqlite)
- [Documentación Adicional](#documentación-adicional)

---

## Catálogo Académico Incluido

Todo el contenido reside en disco dentro de `content/` y se valida automáticamente con `npm run validate`:

| Ruta / Track | Lecciones / Módulos | Laboratorios GNS3 | Ruta Web |
| :--- | :--- | :--- | :--- |
| **Cisco CCNA 200-301 v1.1** | 6 módulos · **43 lecciones** (con quizzes y audio) | **36 labs** (Fundamentos, VLAN/STP, OSPF/EIGRP/BGP/HSRP, DHCP/NAT/QoS, Seguridad, Automatización) | `/ccna` |
| **CCNA Security / Ciberseguridad** | 7 módulos | **20 labs** (OSPF MD5, AAA, ACLs v4/v6, L2 DAI/Snooping, ZPF, Cisco ASA, FortiGate, IPsec, Linux) | `/tracks/ccna-security` |
| **Cisco CCNP ENCOR & SPCOR** | 4 módulos | **34 labs** (23 ENCOR 350-401 + 11 SPCOR 350-501: eBGP, OSPF Stub/NSSA, MQC QoS, VRF, NETCONF/YANG, MPLS L3VPN, Segment Routing) | `/tracks/ccnp` |
| **Fortinet FortiGate (FortiOS 7.x)** | 2 módulos | **8 labs** (CLI/GUI, NAT, OSPF con Cisco, UTM, DHCP/DNS, IPsec S2S, SD-WAN SLA, Identidad) | `/tracks/fortigate` |
| **GNU/Linux & RHCSA EX200** | 3 módulos | **21 labs** (5 Ubuntu Fundamentos + 15 RHCSA + 1 PowerShell 7) | `/tracks/linux-rhcsa` |
| **Kali Linux Auditoría** | 1 módulo | **1 lab maestro con 9 ejercicios** (nmap, traceroute, whatweb, nikto, gobuster, Wireshark Telnet, defensa ACL) | `/tracks/kali-linux` |
| **Manuales Técnicos** | **26 manuales** en Markdown | Referencia rápida IOS, IPv4/VLSM, IPv6, FortiGate, Linux, ASA/ZPF, Service Provider, Python Netmiko | `/manuals` |

**Total:** 43 lecciones interactivas, **120 laboratorios desplegables en GNS3**, 26 manuales técnicos, 1 banco de examen de **90 preguntas** (`/exam/ccna` en modos 15P / 60P / 90P), práctica de subneteo (`/practice/subnetting`), 8 calculadoras IP (`/calculators`), **Sandbox Visual libre** (`/sandbox`) y panel de analíticas (`/progress`).

---

## Arquitectura y Stack Tecnológico

- **Framework Web:** Next.js `15.5.29` (App Router, SSR/Dinámico), React `19.1.0`, TypeScript `5.7.2`
- **Estilos e UI:** Tailwind CSS `3.4.17`, `lucide-react`, `react-markdown`, `remark-gfm`, `rehype-highlight`
- **Terminal en Navegador:** `@xterm/xterm` (`6.0.0`) + `@xterm/addon-fit` conectado vía Server-Sent Events (SSE) / sockets Telnet TCP en Node.js (`net.Socket`)
- **Análisis de Red:** Decodificador PCAP binario en TypeScript puro (`lib/pcap-parser.ts`) conectado al stream `/pcap` de GNS3 (`app/api/gns3/capture/route.ts`)
- **Persistencia:** SQLite local mediante `better-sqlite3` (`data/networkstudio.db`)
- **Simulación de Red:** GNS3 Server REST API v2 (`/v2/projects`, `/v2/templates`, `/v2/nodes`, `/v2/links`)
- **Inteligencia Artificial (Opcional / Local):** Ollama (`/api/chat`, `/api/tags`), Google Gemini (`generativelanguage.googleapis.com`) y motor heurístico offline integrado sin dependencias externas.

---

## Requisitos Previos

### 1. Máquina donde corre NetworkStudio (Frontend + Backend Next.js)
- **Sistema Operativo:** Windows 10/11, Linux (Ubuntu/Debian/RHEL) o macOS.
- **Node.js:** Versión **20 LTS o superior** (probado en `v24.16.0`) junto con `npm`.
- **Compilador nativo (solo si `npm install` compila `better-sqlite3` desde código fuente):**
  - En Windows: Visual Studio Build Tools ("Desktop development with C++") si no hay binario precompilado para tu versión de Node.
  - En Linux: `build-essential` y `python3`.
- **Python 3:** Versión **3.10+** (probado en `Python 3.14.0`) — necesario únicamente para ejecutar los scripts de aprovisionamiento CLI en `tools/gns3/` (`setup_templates.py`, `provision.py`).
- **Conectividad de Red hacia GNS3:**
  - Acceso HTTP/HTTPS al puerto API del servidor GNS3 (por defecto TCP `80` o `3080`).
  - Acceso TCP directo al rango de puertos Telnet de consola del servidor GNS3 (por defecto **TCP `5000–6000`**), ya que el backend de Next.js abre los sockets Telnet para `xterm.js` y el evaluador CLI.

### 2. Servidor GNS3 (Local o Remoto)
- **GNS3 Server `v2.2.x`** (probado en `v2.2.61`) con soporte **KVM / QEMU** habilitado en Linux para virtualización hardware eficiente.
- **Recursos recomendados del servidor GNS3:**
  - CPU con VT-x / AMD-V (`>= 4 vCPUs`, ideal `8+ vCPUs` para topologías multi-router o CCNP).
  - RAM: mínimo `8 GB` (recomendado `16 GB – 32 GB` si ejecutas simultáneamente `asav` + `fortigate` + múltiples `vios-l3`).
- **Imágenes / Plantillas configuradas en GNS3** (ver detalles en [docs/REQUIREMENTS-AND-GNS3.md](docs/REQUIREMENTS-AND-GNS3.md)):
  - `vios-l3` (Cisco IOSv Router L3)
  - `vios-l2` (Cisco IOSv Switch L2)
  - `asav` (Cisco ASAv Firewall — requerido para labs ASA)
  - `fortigate` (Fortinet FortiGate-VM64 KVM — requerido para Track FortiGate y labs de seguridad)
  - `noble-linux` (Ubuntu Server cloudimg QEMU — requerido para Track Linux/RHCSA, Kali y servidores)
  - `VPCS`, `Ethernet switch`, `NAT`, `Cloud` (integrados de serie en GNS3)

### 3. Requisitos Opcionales (IA Local o en la Nube)
- **Ollama (para Tutor IA 100% local y sin costo):** Ollama instalado y corriendo (`ollama serve` en el puerto `11434`) con al menos un modelo descargado (ej. `ollama pull llama3.1:8b` o `qwen2.5:14b`).
- **Google Gemini API Key (para Tutor IA en la nube):** Una clave válida en `GEMINI_API_KEY`.
- *(Si no configuras ninguno de los dos, la plataforma funciona automáticamente con su motor heurístico local integrado).*

---

## Instalación y Puesta en Marcha

```powershell
# 1. Clonar o abrir el directorio del proyecto
cd D:\NetworkStudio

# 2. Instalar dependencias Node.js
npm install

# 3. Crear archivo de entorno a partir de la plantilla
Copy-Item .env.example .env
# (Edita .env con la IP, usuario y contraseña reales de tu servidor GNS3)

# 4. Verificar y/o registrar plantillas QEMU en tu servidor GNS3
npm run gns3:setup

# 5. Validar integridad del contenido (lecciones, 120 labs, JSONs)
npm run validate

# 6a. Iniciar en modo Desarrollo (usa carpeta aislada .next-dev)
npm run dev

# 6b. O compilar e iniciar en modo Producción (usa carpeta .next)
npm run build
npm run start
```

Una vez iniciado, abre en tu navegador: **`http://localhost:3000`**

---

## Configuración de Variables de Entorno (.env)

Copia [.env.example](.env.example) a `.env` (o `.env.local`). **Nunca subas `.env` a Git ni coloques credenciales reales dentro del código fuente.**

| Variable | Obligatoria | Ejemplo / Valor por Defecto | Descripción |
| :--- | :---: | :--- | :--- |
| `GNS3_HOST` | Sí | `http://<IP_GNS3>:80` | URL base del servidor GNS3 API v2 (ej. `http://192.168.1.100:80` o `:3080`). |
| `GNS3_USER` | Sí | `admin` | Usuario HTTP Basic Auth del servidor GNS3. |
| `GNS3_PASS` | Sí | `tu_password` | Contraseña HTTP Basic Auth del servidor GNS3. |
| `NEXT_PUBLIC_GNS3_HOST` | Recomendada | `http://<IP_GNS3>:80` | URL usada en el navegador para enlaces directos hacia GNS3 Web UI. |
| `DATABASE_PATH` | No | `data/networkstudio.db` | Ruta del archivo SQLite local donde se guarda el progreso y topologías. |
| `AI_PROVIDER` | No | `auto` | Cerebro IA por defecto: `auto`, `ollama`, `gemini` o `local`. *(Modificable también desde `/assistant`).* |
| `OLLAMA_BASE_URL` | No | `http://localhost:11434` | URL del servidor Ollama local o en LAN. |
| `OLLAMA_MODEL` | No | *(vacío = primer modelo)* | Nombre del modelo Ollama preferido (ej. `llama3.1:8b`). |
| `GEMINI_API_KEY` | No | *(vacío)* | Clave de API de Google AI Studio (opcional). |
| `GEMINI_MODEL` | No | `gemini-2.5-flash` | Modelo Gemini por defecto (`gemini-2.5-flash`, `gemini-2.5-pro`). |

> **Nota de entorno Dev vs Build:** En [next.config.ts](next.config.ts), `npm run dev` compila en `.next-dev` mientras `npm run build` / `npm run start` usan `.next`, evitando conflictos si compilas en paralelo. Además `devIndicators` está desactivado (`false`) para mantener limpia la interfaz de consola y topologías.

---

## Integración con GNS3 y Plantillas

1. **Auto-reparación al desplegar:** Al presionar **Iniciar Laboratorio en GNS3**, `/api/gns3/deploy` verifica si el proyecto `networkstudio-<slug>` existe, crea nodos/enlaces usando las plantillas del servidor y corrige automáticamente plantillas QEMU cuyo `hda_disk_interface` estuviera en `"none"` pasándolo a `"virtio"` con consola `telnet`.
2. **Consola Interactiva (`xterm.js`):** Haz **doble clic** sobre cualquier equipo del diagrama SVG o **clic derecho -> Abrir Consola CLI** para conectar en tiempo real, enviar `Ctrl+^` (`break`) o pegar configuraciones multi-línea en bloque.
3. **Wireshark en Vivo:** Haz **clic derecho sobre cualquier enlace** entre dos nodos para iniciar una captura PCAP en el servidor GNS3, inspeccionar tramas decodificadas en vivo desde el navegador o descargar el `.pcap` para abrirlo en Wireshark de escritorio.
4. **Inyección de IPs Base (Opcional):** Tras iniciar los equipos, puedes usar **Inyectar IPs Base** para empujar las direcciones IP iniciales de la tabla de direccionamiento por Telnet.

Para detalles de discos `.qcow2`, RAM, adaptadores y troubleshooting QEMU/Telnet, consulta [docs/REQUIREMENTS-AND-GNS3.md](docs/REQUIREMENTS-AND-GNS3.md).

---

## Configuración del Cerebro IA (Ollama / Gemini)

Desde la página **`/assistant`** haz clic en **Configurar Cerebro IA** (el ajuste se persiste en la tabla SQLite `user_settings`):

1. **Ollama Local (Privado / Sin API Key):**
   - Ejecuta `ollama serve` en tu equipo o servidor.
   - Descarga un modelo: `ollama pull llama3.1:8b` (o `qwen2.5:14b`).
   - En `/assistant` ingresa la URL (ej. `http://localhost:11434`), presiona **Detectar Modelos**, selecciona tu modelo y guarda en **Ollama Local** o **Auto**.
2. **Google Gemini:**
   - Coloca `GEMINI_API_KEY=...` en `.env` y reinicia el servidor.
   - Selecciona **Google Gemini API** (por defecto `gemini-2.5-flash`).
3. **Tutor dentro de cada Lab:** Dentro de cualquier laboratorio puedes pulsar **Pedir Pista al Tutor IA** para abrir un cajón lateral que envía automáticamente las tareas, tabla IP y checks fallidos del lab actual para recibir pistas sin revelar la solución completa.

---

## Comandos Disponibles (Scripts NPM)

| Comando | Acción |
| :--- | :--- |
| `npm run dev` | Inicia el servidor de desarrollo Next.js (`http://localhost:3000`, build en `.next-dev`). |
| `npm run build` | Compila el bundle optimizado de producción en `.next`. |
| `npm run start` | Sirve la aplicación compilada en producción (`http://localhost:3000`). |
| `npm run validate` | Ejecuta `tools/validate-content.mjs` validando módulos, lecciones, los 36 labs CCNA y los 84 labs multi-track. |
| `npm run dist:win` | Compila Next.js standalone y genera instalador Windows (`NetworkStudio-Setup-*.exe`) y ejecutable portable en `dist/`. |
| `npm run gns3:setup` | Ejecuta `tools/gns3/setup_templates.py` para verificar/crear las plantillas QEMU requeridas en GNS3. |
| `npm run gns3:lab` | Ejecuta `tools/gns3/provision.py` para aprovisionar/iniciar/detener un lab desde CLI. |

---

## Estructura del Proyecto y Rutas

```text
D:\NetworkStudio\
├── app/
│   ├── page.tsx                         # Panel principal (NOC Dashboard)
│   ├── catalog/page.tsx                 # Catálogo completo de las 6 rutas
│   ├── progress/page.tsx                # Analíticas globales, historial y salud GNS3/IA
│   ├── ccna/                            # Ruta CCNA: estudio (/ccna/study/[m]/[l]) y labs (/ccna/labs/[slug])
│   ├── tracks/[trackSlug]/              # Rutas multi-track (fortigate, ccna-security, linux-rhcsa, kali-linux, ccnp)
│   ├── manuals/                         # 26 manuales técnicos Markdown
│   ├── sandbox/page.tsx                 # Plantillas libres + Constructor Visual GNS3
│   ├── calculators/page.tsx             # 8 calculadoras IPv4/IPv6/VLSM/Wildcard/CIDR
│   ├── practice/subnetting/page.tsx     # Entrenador interactivo de subnetting con racha
│   ├── exam/ccna/page.tsx               # Simulador CCNA 200-301 (banco de 90 preguntas)
│   ├── assistant/page.tsx               # Chat Tutor IA + configurador Ollama/Gemini
│   └── api/
│       ├── gns3/{status,deploy,node,console,capture,evaluate}/route.ts
│       ├── assistant/{route.ts,config/route.ts}
│       ├── sandbox/route.ts
│       └── progress/route.ts
├── components/                          # AppShell, TopologyViewer, ConsoleTerminalModal, PacketCapturePanel, LabTutorDrawer, QuizWidget...
├── content/
│   ├── ccna/                            # 6 módulos, 43 lecciones y 36 laboratorios
│   ├── tracks/                          # fortigate (8), ccna-security (20), linux-rhcsa (21), kali-linux (1), ccnp (34)
│   ├── manuals/                         # 26 archivos Markdown técnicos
│   └── exams/ccna-practice.json         # Banco de 90 preguntas CCNA 200-301 v1.1
├── lib/
│   ├── content.ts                       # Cargadores tipados de módulos, lecciones, labs, tracks y manuales
│   ├── db.ts                            # Inicialización y migración automática de SQLite
│   ├── gns3-client.ts                   # Cliente HTTP GNS3 API v2 + streaming PCAP acotado
│   ├── pcap-parser.ts                   # Decodificador binario PCAP en TypeScript
│   └── ai-config.ts                     # Lectura de configuración IA y sondeo Ollama /api/tags
├── tools/
│   ├── validate-content.mjs             # Validador integral de contenido JSON/Markdown
│   └── gns3/{setup_templates.py,provision.py}
├── docs/
│   ├── CONTENT-SPEC.md                  # Especificación de formato de lecciones y labs
│   └── REQUIREMENTS-AND-GNS3.md         # Requisitos detallados, imágenes GNS3 y troubleshooting
├── .env.example                         # Plantilla segura de variables de entorno
└── next.config.ts                       # distDir separado (.next-dev/.next) + devIndicators: false
```

---

## Base de Datos Local (SQLite)

Se crea y migra automáticamente en el primer arranque en `DATABASE_PATH` (`data/networkstudio.db`). Contiene las tablas:
- `user_settings`: host/usuario/clave GNS3 y preferencias del cerebro IA (`ai_provider`, `ollama_base_url`, `ollama_model`, `gemini_model`).
- `lesson_progress`: estado de lecciones completadas y puntuación de quizzes.
- `lab_progress`: estado, porcentaje, intentos, checklist de tareas y últimos resultados de evaluación por laboratorio.
- `exam_attempts`: historial de puntajes (escala 300–1000) y desglose por dominios del simulador.
- `subnet_stats`: intentos, aciertos y rachas del entrenador de subneteo.
- `gns3_sessions`: mapeo de proyectos desplegados en GNS3 por slug.
- `custom_topologies`: topologías diseñadas por el usuario en el Constructor Visual del Sandbox.

---

## Documentación Adicional

- [docs/REQUIREMENTS-AND-GNS3.md](docs/REQUIREMENTS-AND-GNS3.md) — Requisitos detallados de hardware, imágenes QEMU/VPCS, puertos de red, configuración de Ollama/Gemini y solución de problemas.
- [docs/CONTENT-SPEC.md](docs/CONTENT-SPEC.md) — Esquema técnico para autorar nuevas lecciones, laboratorios y comprobaciones CLI.
