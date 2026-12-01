# Guía de Requisitos, Servidor GNS3, IA y Resolución de Problemas

Este documento detalla todos los requisitos técnicos de infraestructura para operar **NetworkStudio** al 100% de sus capacidades (despliegue automatizado, consola web `xterm.js`, capturas Wireshark, evaluador CLI multi-OS e IA local/nube).

---

## 1. Requisitos de Software en la Estación Local

| Componente | Versión Mínima / Probada | Uso en NetworkStudio |
| :--- | :--- | :--- |
| **Node.js** | `>= 20 LTS` *(probado con `v24.16.0`)* | Ejecuta Next.js 15, APIs REST, sockets Telnet y `better-sqlite3`. |
| **npm** | `>= 10` | Instalación de dependencias y scripts (`dev`, `build`, `validate`). |
| **Python 3** | `>= 3.10` *(probado con `3.14.0`)* | Solo para ejecutar `tools/gns3/setup_templates.py` y `provision.py`. No requiere librerías pip externas (usa stdlib). |
| **Wireshark (Opcional)** | Cualquier versión | Para abrir los archivos `.pcap` descargados desde el inspector web. *(El inspector integrado funciona 100% sin Wireshark instalado).* |
| **Navegador Web** | Chrome / Edge / Firefox actual | Renderizado SVG de topologías, terminal WebGL/Canvas `xterm.js` y reproductor TTS. |

---

## 2. Requisitos del Servidor GNS3 e Imágenes

NetworkStudio se conecta a un servidor **GNS3 Server v2.2.x** (local en `127.0.0.1` o remoto en LAN/VPN).

### 2.1 Conectividad y Puertos Firewall Requeridos
Desde la máquina que ejecuta Next.js hacia el servidor GNS3 deben estar permitidos:
1. **API REST HTTP(S):** TCP `80` (o `3080` según tu instalación de GNS3).
2. **Consolas Telnet de Nodos:** TCP `5000 – 6000` (el servidor Web de NetworkStudio conecta aquí directamente vía `net.Socket` para `xterm.js` y `/api/gns3/evaluate`).
3. **Acceso Directo desde el Navegador (opcional):** HTTP al puerto API si deseas abrir la **GNS3 Web UI** en pestaña externa.

### 2.2 Plantillas e Imágenes Virtuales Requeridas

El script `npm run gns3:setup` (`tools/gns3/setup_templates.py`) registra o repara las 5 plantillas QEMU sobre `/v2/templates`:

| Nombre de Plantilla en GNS3 | Tipo / Categoría | Imagen de Disco Esperada en GNS3 (`images/QEMU/`) | RAM / NICs | Notas Operativas |
| :--- | :--- | :--- | :--- | :--- |
| **`vios-l3`** | QEMU · Router | `vios-adventerprisek9-m.spa.159-3.m12.qcow2` *(o equivalente IOSv L3)* | `1024 MB` · `4 adapters` (`e1000`) | Base de todos los routers Cisco CCNA / Security / CCNP. |
| **`vios-l2`** | QEMU · Switch | `vios_l2-adventerprisek9-m.ssa.high_iron_20200929.qcow2` *(o equivalente IOSv-L2)* | `1024 MB` · `8 adapters` (`e1000`) | Soporta 802.1Q, RSTP/MST, LACP, Port Security, DHCP Snooping y DAI. |
| **`asav`** | QEMU · Firewall | `asav9-24-1.qcow2` *(o ASAv 9.x compatible)* | `2048 MB` · `4 adapters` (`e1000`) | Usado en labs de DMZ/NAT en `ccna-security`. Tarda ~40–60s en inicializar plano de control. |
| **`fortigate`** | QEMU · Firewall | `FGT_VM64_KVM-v7.2.4.F-build1396-FORTINET.out.kvm.qcow2` *(o FortiOS 7.x KVM)* | `2048 MB` · `4 adapters` (`e1000`) | Usuario inicial `admin` sin clave. En licencia de evaluación usar algoritmos compatibles (ej. `des-sha1` en IPsec). |
| **`noble-linux`** | QEMU · Guest | `noble-server-cloudimg-amd64.img` *(o imagen Linux con consola serial)* | `1024 MB` · `1 adapter` (`e1000`) | Hosts Linux para labs RHCSA/Ubuntu, servidores web/SSH y Kali/auditoría. |
| **`VPCS`** | Built-in · Guest | Integrado en GNS3 | Mínima | Hosts ligeros para pruebas `ip`, `dhcp`, `ping`, `trace`. |
| **`Ethernet switch` / `NAT` / `Cloud`** | Built-in | Integrados en GNS3 | Mínima | Disponibles en el **Constructor Visual del Sandbox**. |

> **Regla Crítica de Arranque QEMU:** Todas las plantillas QEMU deben tener **`hda_disk_interface = "virtio"`** y **`console_type = "telnet"`**. Si se crean con `hda_disk_interface = "none"`, la máquina virtual arranca sin disco y se queda colgada o en GRUB. Tanto `tools/gns3/setup_templates.py` como el auto-despliegue (`app/api/gns3/deploy/route.ts`) corrigen automáticamente este parámetro antes de encender nodos.

### 2.3 Dimensionamiento de RAM Sugerido en el Servidor GNS3
- **Labs CCNA básicos (2 routers / 1 switch / 2 VPCS):** `2.5 – 3 GB` de RAM libre en el host GNS3.
- **Labs con Firewall (`fortigate` o `asav`) + Router + Linux:** `4 – 6 GB` de RAM libre.
- **Labs Integradores o CCNP SPCOR (4 routers `vios-l3`):** `4 – 5 GB` de RAM libre.

---

## 3. Requisitos del Tutor de IA (Ollama Local o Gemini)

NetworkStudio soporta tres modos de funcionamiento en `/assistant` y en el cajón **Pedir Pista al Tutor IA**:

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
4. En NetworkStudio ve a **Tutor Técnico IA (`/assistant`) -> Configurar Cerebro IA**, verifica la URL (`http://localhost:11434`), pulsa **Detectar Modelos**, selecciona el modelo y guarda como **Ollama Local** o **Auto**.

### Opción B: Google Gemini API (Nube)
1. Obtén una API Key en Google AI Studio.
2. Agrégala a tu archivo `.env`:
   ```env
   GEMINI_API_KEY=tu_clave_aqui
   GEMINI_MODEL=gemini-2.5-flash
   ```
3. Reinicia el servidor Next.js y selecciona **Google Gemini API** (o **Auto**) en `/assistant`.

### Opción C: Modo Offline Heurístico
No requiere Internet ni GPU ni API Key. Si `AI_PROVIDER=local` o si Ollama y Gemini no están disponibles en modo `auto`, el backend utiliza respuestas técnicas locales curadas en español sobre OSPF, VLANs, STP, NAT, ACLs, subnetting y troubleshooting básico.

---

## 4. Solución de Problemas Frecuentes

### Los equipos QEMU no muestran prompt en consola o se quedan en blanco
1. Verifica en GNS3 Web UI o ejecutando `npm run gns3:setup` que la plantilla tenga `"hda_disk_interface": "virtio"` y `"console_type": "telnet"`.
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

### Error `Cannot find module './xxx.js'` o `ENOENT routes-manifest.json` en desarrollo
Esto sucedía únicamente si se ejecutaba `npm run build` mientras `npm run dev` seguía abierto en el mismo directorio `.next`. Desde la actualización en `next.config.ts`, `dev` escribe en `.next-dev` y `build` en `.next` de forma aislada. Si ves restos de una sesión anterior, simplemente detén `Ctrl+C`, borra `.next-dev` y vuelve a ejecutar `npm run dev`.

### Error al instalar `better-sqlite3` en Windows
Si `npm install` falla compilando `better-sqlite3`:
1. Instala Node.js **LTS** (`v20` o `v22`/`v24`) para disponer de binarios precompilados N-API.
2. O instala las herramientas de compilación C++ de Visual Studio (`Visual Studio Build Tools` -> *Desarrollo para el escritorio con C++*).
