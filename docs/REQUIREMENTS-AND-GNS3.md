# Guía de Requisitos, Servidor GNS3, IA y Resolución de Problemas

Este documento detalla todos los requisitos técnicos de infraestructura para operar **NetworkStudio** al 100% de sus capacidades tanto en **Aplicación Desktop Windows (`.exe`)** como en **Servidor Web desde código fuente**.

---

## 1. Requisitos Según Modo de Ejecución

### 1.1 Aplicación Desktop Windows (`.exe`) — Usuario Final
Si utilizas **`NetworkStudio Setup <version>.exe`** o **`NetworkStudio-Portable-<version>.exe`**:
- **Sistema Operativo:** Windows 10 / 11 x64.
- **No requiere Node.js, npm, Python ni Visual Studio:** El ejecutable incluye Electron `35.x` (`electron-builder`), Node.js runtime y el servidor Next.js compilado en modo `standalone`.
- **Almacenamiento persistente:** Guarda automáticamente `networkstudio.db` en `%APPDATA%\NetworkStudio\data\` (en Setup) o junto al ejecutable en `data/` (en Portable).
- **Espacio libre recomendado (solo si descargarás la `GNS3 VM.ova` desde `/setup`):** Mínimo **`45 GB` libres** en el disco destino seleccionado.

### 1.2 Estación de Desarrollo / Compilación desde Código Fuente

| Componente | Versión Mínima / Probada | Uso en NetworkStudio |
| :--- | :--- | :--- |
| **Node.js** | `>= 20 LTS` *(probado con `v24.16.0`)* | Ejecuta Next.js 15, APIs REST, sockets Telnet y `better-sqlite3` (v12). |
| **npm** | `>= 10` | Instalación de dependencias, compilación Desktop y scripts (`dev`, `build`, `validate`, `dist:win`). |
| **Python 3 (Opcional)** | `>= 3.10` *(probado con `3.14.0`)* | Solo para ejecutar los scripts CLI legados `tools/gns3/setup_templates.py` y `provision.py`. No es necesario para la UI (`/setup` y `/settings` operan directo en TypeScript). |
| **Wireshark (Opcional)** | Cualquier versión | Para abrir los archivos `.pcap` descargados desde el inspector web. *(El inspector integrado funciona 100% sin Wireshark instalado).* |
| **Navegador Web** | Chrome / Edge / Firefox actual *(si no usas el Desktop `.exe`)* | Renderizado SVG de topologías, terminal WebGL/Canvas `xterm.js` y reproductor TTS. |

---

## 2. Requisitos del Servidor GNS3, OVA e Imágenes

NetworkStudio se conecta a un servidor **GNS3 Server v2.2.x** (local en VMware/VirtualBox o remoto en LAN/VPN).

### 2.1 Conectividad y Puertos Firewall Requeridos
Desde la máquina que ejecuta NetworkStudio hacia el servidor GNS3 deben estar permitidos:
1. **API REST HTTP(S):** TCP `80` (o `3080` según tu instalación de GNS3).
2. **Consolas Telnet de Nodos:** TCP `5000 – 6000` (el servidor Web/Desktop conecta aquí directamente vía `net.Socket` para `xterm.js` y `/api/gns3/evaluate`).
3. **Acceso Directo desde el Navegador (opcional):** HTTP al puerto API si deseas abrir la **GNS3 Web UI** en pestaña externa.

### 2.2 Descarga Guiada de `GNS3 VM (.ova)` en `/setup` (Si aún no tienes VM ni imágenes)
Si el usuario no cuenta con GNS3 VM ni imágenes QEMU preinstaladas:
1. Abre **`/setup` (Paso 2)** y despliega **"¿No tienes la GNS3 VM ni las imágenes? Descargar GNS3 VM (.ova)"**.
2. Selecciona la carpeta destino (asegura **`>= 45 GB` libres** en disco; el asistente muestra el espacio disponible antes de descargar).
3. Elige fuente:
   - **OneDrive / URL Oficial** (`OVA_DOWNLOAD_URL` configurable en `/settings`): En la App Desktop `.exe`, abre la descarga gestionada por Chromium (`will-download` persistente) con progreso en vivo, pausa, reanudación, cancelación y botón **Abrir Carpeta**. En navegador web normal abre el enlace directo en pestaña aparte.
   - **Servidor LAN Local:** Si ejecutas el servidor Node en una PC con archivos `.ova` ubicados en `public/OVA-GNS3/`, `/api/ova?action=stream-local` transmite el archivo por LAN con `HTTP Range 206`.
4. **Importación en Hipervisor:**
   - Importa la `.ova` en **VMware Workstation Player/Pro** o **VirtualBox**.
   - Habilita virtualización anidada (**Intel VT-x / AMD-V**) en el procesador de la VM y configura red **Bridged** o **Host-Only**.
   - Enciende la VM, anota la IP mostrada en consola, ingrésala arriba en **`/setup`** (`URL / IP del Servidor GNS3`) y pulsa **1. Probar Conexión** y **2. Verificar / Reparar 5 Plantillas QEMU**.

*(Nota de repositorio: la carpeta `public/OVA-GNS3/` y extensiones `*.ova`, `*.vmdk`, `*.qcow2`, `*.img`, `*.part` están excluidas en `.gitignore` y `scripts/build-exe.ps1` para no incluirse ni en Git ni dentro de los `.exe`).*

### 2.3 Plantillas e Imágenes Virtuales Requeridas

El endpoint **`/api/gns3/templates`** (botón en `/setup` y `/settings`) o el script opcional `npm run gns3:setup` registran o reparan las 5 plantillas QEMU sobre `/v2/templates`:

| Nombre de Plantilla en GNS3 | Tipo / Categoría | Imagen de Disco Esperada en GNS3 (`images/QEMU/`) | RAM / NICs | Notas Operativas |
| :--- | :--- | :--- | :--- | :--- |
| **`vios-l3`** | QEMU · Router | `vios-adventerprisek9-m.spa.159-3.m12.qcow2` *(o equivalente IOSv L3)* | `1024 MB` · `4 adapters` (`e1000`) | Base de todos los routers Cisco CCNA / Security / CCNP. |
| **`vios-l2`** | QEMU · Switch | `vios_l2-adventerprisek9-m.ssa.high_iron_20200929.qcow2` *(o equivalente IOSv-L2)* | `1024 MB` · `8 adapters` (`e1000`) | Soporta 802.1Q, RSTP/MST, LACP, Port Security, DHCP Snooping y DAI. |
| **`asav`** | QEMU · Firewall | `asav9-24-1.qcow2` *(o ASAv 9.x compatible)* | `2048 MB` · `4 adapters` (`e1000`) | Usado en labs de DMZ/NAT en `ccna-security`. Tarda ~40–60s en inicializar plano de control. |
| **`fortigate`** | QEMU · Firewall | `FGT_VM64_KVM-v7.2.4.F-build1396-FORTINET.out.kvm.qcow2` *(o FortiOS 7.x KVM)* | `2048 MB` · `4 adapters` (`e1000`) | Usuario inicial `admin` sin clave. En licencia de evaluación usar algoritmos compatibles (ej. `des-sha1` en IPsec). |
| **`noble-linux`** | QEMU · Guest | `noble-server-cloudimg-amd64.img` *(o imagen Linux con consola serial)* | `1024 MB` · `1 adapter` (`e1000`) | Hosts Linux para labs RHCSA/Ubuntu, servidores web/SSH y Kali/auditoría. |
| **`VPCS`** | Built-in · Guest | Integrado en GNS3 | Mínima | Hosts ligeros para pruebas `ip`, `dhcp`, `ping`, `trace`. |
| **`Ethernet switch` / `NAT` / `Cloud`** | Built-in | Integrados en GNS3 | Mínima | Disponibles en **GNS3 Studio (`/sandbox`)** con edición completa de puertos VLAN/`dot1q`/UDP. |
| **QEMU / IOU / Dynamips / Docker adicionales** | Opcional | Detección automática (`/sandbox`) | Variable | Cualquier imagen instalada en GNS3 (`FMG`, `FAZ`, `ISE`, `CSR1000v`, `C8000v`, `Cat9kv`, `Nexus`, `IOU L2/L3`, `Dynamips`, etc.) aparece automáticamente en el Dock con registro en 1 clic y subida directa. |

> **Regla Crítica de Arranque QEMU:** Todas las plantillas QEMU deben tener **`hda_disk_interface = "virtio"`** y **`console_type = "telnet"`**. Si se crean con `hda_disk_interface = "none"`, la máquina virtual arranca sin disco y se queda colgada o en GRUB. Tanto `/api/gns3/templates` ([lib/gns3-templates.ts](../lib/gns3-templates.ts)), `tools/gns3/setup_templates.py` como el auto-despliegue (`app/api/gns3/deploy/route.ts`) corrigen automáticamente este parámetro antes de encender nodos.

### 2.4 Dimensionamiento de RAM Sugerido en el Servidor GNS3
- **Labs CCNA básicos (2 routers / 1 switch / 2 VPCS):** `2.5 – 3 GB` de RAM libre en el host GNS3.
- **Labs con Firewall (`fortigate` o `asav`) + Router + Linux:** `4 – 6 GB` de RAM libre.
- **Labs Integradores o CCNP SPCOR (4 routers `vios-l3`):** `4 – 5 GB` de RAM libre.

> **Seguridad de Plantillas y Subida de Imágenes (`/sandbox`):** Las subidas de imágenes en GNS3 Studio restringen el nombre base (`path.basename`) y permiten únicamente extensiones `.qcow2`, `.img`, `.vmdk`, `.iso`, `.bin` y `.image`; además, `isSafeHttpUrl` protege contra SSRF hacia endpoints de metadatos IPv4/IPv6 (`169.254.*`, `::ffff:169.254.*`, `fe80::`, `0.0.0.0`, `[::]`) permitiendo direcciones LAN/loopback para GNS3 y Ollama.

---

## 3. Requisitos del Tutor de IA (Ollama Local o Gemini)

NetworkStudio soporta tres modos de funcionamiento configurables en caliente en **`/setup`**, **`/settings`** o **`/assistant`**, y disponibles dentro de cada laboratorio mediante **Pedir Pista al Tutor IA** (con streaming SSE en tiempo real):

### Opción A: IA 100% Local y Privada con Ollama (Sin API Key)
1. Instala Ollama en tu PC o servidor: [https://ollama.com](https://ollama.com).
2. Inicia el servicio (si no corre como servicio en Windows/Linux):
   ```bash
   ollama serve
   ```
   *(Si Ollama corre en otra máquina de tu LAN, ejecuta con `OLLAMA_HOST=0.0.0.0:11434` y abre el puerto TCP `11434`).*
3. Descarga un modelo de lenguaje técnico recomendado (`>= 8 GB` RAM o GPU con VRAM `>= 6 GB`):
   ```bash
   ollama pull llama3.1:8b
   # Otras excelentes alternativas:
   # ollama pull qwen2.5:14b
   # ollama pull deepseek-r1:8b
   ```
4. En NetworkStudio ve a **Tutor Técnico IA (`/assistant`) -> Configurar Cerebro IA** (o **`/settings`** / **`/setup`**): los modelos instalados en **Ollama** (`/api/tags`) y los de **Google Gemini** (`v1beta/models`) se autodescubren automáticamente al cargar (o con **Detectar Modelos**).

### Opción B: Google Gemini API (Nube)
1. Obtén una API Key en Google AI Studio.
2. Ingresa tu `GEMINI_API_KEY` directamente en **`/settings`** o **`/setup`** (persistido en SQLite en caliente, sin reiniciar); el selector cargará automáticamente tus modelos compatibles con `generateContent` (`gemini-2.5-flash` por defecto). *(En `/settings` y `/setup`, los campos `OVA_DOWNLOAD_URL` y `GITHUB_REPO` son de solo lectura con botón rápido de copiado).*
3. Selecciona **Google Gemini API** (o **Auto**).

### Opción C: Modo Offline Heurístico
No requiere Internet ni GPU ni API Key. Si `AI_PROVIDER=local` o si Ollama y Gemini no están disponibles en modo `auto`, el backend utiliza respuestas técnicas locales curadas en español sobre OSPF, VLANs, STP, NAT, ACLs, subnetting y troubleshooting básico.

---

## 4. Solución de Problemas Frecuentes

### Los equipos QEMU no muestran prompt en consola o se quedan en blanco
1. Ejecuta **Verificar / Reparar 5 Plantillas QEMU** en `/setup` o `/settings` (o `npm run gns3:setup`) y confirma `"hda_disk_interface": "virtio"` y `"console_type": "telnet"`.
2. Ten presente el tiempo real de arranque tras encender por primera vez:
   - `VPCS`: `< 2 s`
   - `vios-l3` / `vios-l2`: `25 – 45 s` (al abrir consola presiona `Enter` una vez)
   - `fortigate`: `15 – 30 s` hasta `FortiGate-VM64-KVM login:`
   - `asav` / `noble-linux`: `30 – 60 s`
3. Si el proyecto ya existía en GNS3 con nodos rotos antiguos, haz clic en **Reiniciar / Reconstruir** dentro del laboratorio para recrear la topología limpia.

### La consola abre, pero el Evaluador CLI marca 0 puntos aunque configuré todo
- Verifica que la configuración esté **aplicada en ejecución** y las interfaces levantadas (`no shutdown`).
- En la pestaña **Evaluación**, despliega **"Ver salida CLI capturada"** debajo de cada check para observar exactamente qué respondió el router/switch/FortiGate al comando enviado por Telnet.
- Si estás en medio del asistente inicial de Cisco IOS (`Would you like to enter the initial configuration dialog?`), el evaluador responde `no` automáticamente, pero el equipo debe haber terminado de cargar su CLI.

### Descarga de `GNS3 VM (.ova)` en `/setup`
- **Advertencia de espacio insuficiente (`< 45 GB`):** Cambia la carpeta destino en Paso 2 a otra unidad con espacio suficiente usando el botón **Elegir Carpeta** (en Desktop `.exe`).
- **Enlace de OneDrive desde navegador web:** OneDrive presenta un portal web interactivo (`migratedtospo`), por lo que desde navegador web normal se abre en una nueva pestaña mientras que la **App Desktop `.exe`** captura automáticamente la descarga con `will-download` hacia la carpeta elegida.

### Error `next/font` al compilar sin conexión o `SyntaxError` en `package.json`
- Las fuentes de diseño (`Plus Jakarta Sans`, `IBM Plex Sans`, `JetBrains Mono`) ahora están auto-alojadas en `app/fonts/` mediante `next/font/local` para compilar de forma determinista y sin red externa.
- Al crear releases en Windows usa siempre [tools/release.ps1](../tools/release.ps1), que escribe JSON en **UTF-8 sin BOM** para evitar errores de `JSON.parse()` en Webpack o `electron-builder`.

### Error al instalar `better-sqlite3` en Windows
Si `npm install` falla compilando `better-sqlite3`:
1. Instala Node.js **LTS** (`v20` o `v22`/`v24`) para disponer de binarios precompilados N-API.
2. O instala las herramientas de compilación C++ de Visual Studio (`Visual Studio Build Tools` -> *Desarrollo para el escritorio con C++*).
