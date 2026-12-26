# Changelog

Todos los cambios notables de **NetworkStudio** se documentan en este archivo siguiendo [Keep a Changelog](https://keepachangelog.com/es-ES/1.0.0/) y [Semantic Versioning](https://semver.org/).

## [1.2.2] - 2026-12-26

### Añadido
- **Paridad GNS3 y Modo Borrador Offline en Sandbox Studio (`app/sandbox/page.tsx`, `lib/gns3-client.ts`, `lib/gns3-catalog.ts`, `app/api/gns3/*`):**
  - Propagación de `compute_id` en nodos, normalización de plantillas integradas (`resolveGns3Template`), creación/edición completa de plantillas personalizadas, acción `clear_canvas` validada, soporte de `symbol`/`drawings` en despliegue y catálogo de respaldo Cloud/Hub + exportación/importación JSON en modo offline.
  - Ampliación de `NodeConfigureModal.tsx` para IOU, Dynamips, Docker, VPCS y túneles UDP en Cloud (preservando puertos), pestaña `Inventario`, selector `inspector-node-console`, reconexión/desconexión en `ConsoleTerminalModal.tsx`, vistas Hex/ASCII y timestamps en nanosegundos en `PacketCapturePanel.tsx`/`lib/pcap-parser.ts`, migración aditiva `drawings_json` en SQLite (`lib/db.ts`) y soporte URI multi-protocolo en `lib/external-console.ts`.
- **Utilidad compartida de portapapeles (`lib/clipboard.ts`, `desktop/main.js`, `desktop/preload.js`):**
  - Nuevo canal IPC `ns:copy-text` y permiso `clipboard-sanitized-write`/`clipboard-read` limitado al origen local en Electron, junto con `copyToClipboard()` con respaldo `execCommand` en todos los botones de copiar de la plataforma.
- **Ruta unificada de Exámenes (`/exam`, `app/exam/page.tsx`) y Suites de Prueba (`tests/gns3-studio.test.mjs`, `tests/calc-practice.test.mjs`, `tests/exam-simulator.test.mjs`):**
  - Deep-linking con `?bank=` en `/exam` y `/exam/ccna`, enlaces directos desde `/tracks/[trackSlug]`, y ampliación de la suite de pruebas a **42 tests**.

### Mejorado y Corregido
- **Calculadoras IP, Prácticas y Simulador de Examen (`lib/subnet-utils.ts`, `NetworkCalculators.tsx`, `app/practice/subnetting/page.tsx`, `ExamSimulatorClient.tsx`, `QuizWidget.tsx`, `app/api/progress/route.ts`):**
  - Alineación y detección de desbordamiento VLSM, preservación `/cidr` en sumarización, expansión de prefijos cortos en EUI-64, paridad `/31` y `/32`, Wildcard bidireccional, compresión IPv6 RFC 5952, alternadores de bits binarios y acciones Copiar/Restablecer.
  - Esqueleto `aria-busy`, filtros de dificultad/enfoque y atajos (`1–4`, `Enter`/`N`) en `/practice/subnetting`, reporte visible de errores al guardar en `QuizWidget.tsx`, hidratación determinística SSR/CSR en el simulador de examen, modo `30P` en CCNA, *clamping* `90P` ↔ `60P`, temporizador proporcional estable en pausa/reanudación, filtros de revisión (`Todas | Incorrectas | Marcadas`) e historial ampliado a `20` intentos.
- **Consistencia NOC UI/UX, Formularios, Monitor Integrado y Metadatos (`app/globals.css`, `components/ui/*`, `app/settings/page.tsx`, `app/layout.tsx`):**
  - Definido `metadataBase` en `app/layout.tsx` (eliminando la advertencia de compilación de OpenGraph/Twitter).
  - Unificación global de `<select>`, `<input>` y `<textarea>` con `color-scheme: dark`, `.noc-select` / `.noc-input` / `.noc-textarea` y primitivas `components/ui/*` (`FormField`, `Button`, `Badge`, `Modal`).
  - Integración completa del monitor de procesos y consola en vivo directamente en `/settings#procesos` (eliminando la ventana separada redundante y redirigiendo `/monitor` hacia `/settings#procesos`).

## [1.2.1] - 2026-12-25

### Añadido
- **Ventana independiente de Monitor de Procesos (`app/monitor/page.tsx`, `desktop/main.js`):**
  - Nueva ruta `/monitor` con layout autónomo sin barra lateral en `AppShell`, KPIs en vivo (App Principal, Servidor Next.js, Puerto/Uptime, Memoria y Ventanas Activas), tabla de procesos auto-refrescada cada 3 s, consola de logs filtrable por stream/texto y acciones directas (`Ubicar Ejecutable`, `Ir a Configuración`, `Detener Todo y Salir`).
  - Actualizado `openProcessMonitorWindow()` en Electron (`desktop/main.js`), `preload.js` (`focusMainWindow`) y el botón **Abrir Ventana Monitor** en `/settings` para abrir la vista dedicada `/monitor`.

### Mejorado y Corregido
- **Rediseño UX en Configuración y Actualizaciones (`app/settings/page.tsx`):**
  - Cabecera de diagnóstico rápido con 4 tarjetas interactivas (GNS3, IA, Actualizaciones y Procesos), navegación por pestañas con teclado/hash (`#gns3`, `#ia`, `#updates`, `#datos`, `#procesos`) + vista **Ver todo**, alternador de visibilidad en contraseñas/API keys, barra flotante de cambios sin guardar, notificaciones *toast* y modal accesible de confirmación antes de restablecer overrides SQLite.
- **Banner inicial `needsSetup` (`lib/settings.ts`, `components/AppShell.tsx`, `app/setup/page.tsx`):**
  - Corregido el cálculo de `needsSetup` para que no reaparezca cuando GNS3 o el asistente ya están configurados (incluyendo sincronización en vivo vía evento `ns:settings-updated`, cambio de ruta y ocultamiento automático si GNS3 está en línea).

## [1.2.0] - 2026-12-25

### Añadido
- **Completitud Curricular Oficial en las 6 Rutas (`152` lecciones, `206` labs GNS3, `39` manuales ilustrados SVG, `390` preguntas de examen):**
  - **+9 lecciones Multi-Track y +1 lección CCNP Wireless reforzada (`87 → 96` Track, `152` totales):**
    - *CCNA Security (`17` lecciones):* `17-criptografia-simetrica-asimetrica-hash-y-dh.md` (AES-GCM/3DES, RSA/ECDSA, grupos DH 14/19/20, SHA-256/HMAC, firmas digitales, AH vs ESP e IKEv1/IKEv2).
    - *CCNP ENCOR & SPCOR (`32` lecciones):* `20-conmutacion-cef-fib-rib-tcam-y-ptp.md` (Process vs CEF, FIB, Adjacency Table, RIB, CAM/TCAM y PTP IEEE 1588), `20-arquitecturas-sp-transporte-5g-carrier-ethernet-y-transicion-ipv6.md` (DWDM, xPON, Routed Optical Network, 5G xHaul, Carrier Ethernet E-Line/E-Tree/E-LAN, Q-in-Q, PBB, ERPS, Y.1731, NSR/NSF, CGNAT/NAT64/DS-Lite/MAP-T), `21-seguridad-sp-rtbh-flowspec-bgpsec-ztp-y-gnmi.md` (RTBH, BGP Flowspec, BGPsec, LDP MD5, Secure ZTP, gRPC/gNMI mTLS) y refuerzo de `14-wireless-enterprise-flexconnect-roaming-qos.md` (RSSI/SNR, CAPWAP Option 43, EAPOL 4-way handshake y WebAuth).
    - *FortiGate FCP 7.4 (`16` lecciones):* `16-inspeccion-flujo-vs-proxy-dns-filter-rpf-y-admin.md` (Flow-based vs Proxy-based, Certificate vs Deep SSL + HSTS, DNS Filtering, Strict vs Loose RPF, Policy Routes y `trusthost`).
    - *GNU/Linux RHCSA EX200 (`17` lecciones):* `09-herramientas-esenciales-redireccion-enlaces-tar-y-ayuda.md` (redirección I/O, hard/soft links e inodos, `tar`/`gzip`/`bzip2`/`xz`, `find`, `scp`/`sftp`, `man`/`info`), `13-usuarios-grupos-sudoers-umask-y-procesos-nice.md` (`useradd`/`usermod`/`groupadd`, `sudoers`, `umask`, señales, `nice`/`renice`, `at`/`cron`/`systemd` timers) y `14-sistemas-archivos-xfs-ext4-vfat-nfs-autofs-y-flatpak.md` (VFAT/ext4/XFS, UUID/Label en `/etc/fstab`, NFS/AutoFS, IPv6 con `nmcli` + Flatpak).
    - *Kali Linux KLCP PEN-103 (`14` lecciones):* `14-arquitectura-kali-klcp-apt-dpkg-fhs-y-live-build.md` (`zsh`, usuario `kali`, `kali-rolling`, `dpkg`/`apt`, FHS, hardening `ufw`/`nftables`/`lynis` y `live-build`).
  - **+2 Laboratorios GNS3 Nuevos (`204 → 206` totales):**
    - `lab-50-terraform-iac-y-api-rest-auth` (CCNA `50` labs: verificación OS cliente `1.10`, autenticación REST API + CRUD `6.5` y Terraform HCL `6.6`).
    - `ccnp-53-cef-pbr-ptp-y-bgp-flowspec-rtbh` (CCNP `53` labs: verificación CEF/FIB/Adjacency, RTBH `Null0` vía comunidad `65535:666` y PBR con object tracking).
  - **+20 Preguntas Kali Linux / KLCP (`40 → 60` preguntas en `content/exams/tracks-practice.json`, `390` totales):** Paridad completa de `60P` en los 5 tracks especializados (`90` CCNA + `5 × 60` tracks).
- **Biblioteca Reutilizable de Primitivas UI (`components/ui/*`):** Nuevos componentes `Button`, `Badge`, `Panel`, `Modal`, `EmptyState` y `FormField` (`FieldLabel`, `TextInput`, `SelectInput`) con `useId()`, estilos NOC coherentes y accesibilidad ARIA integrada.
- **Validación Compartida y Suite de Seguridad (`lib/api-validation.ts`, `tests/security-api.test.mjs`):** Helpers `parseJsonBody`, `isValidGns3Id`, `sanitizeUploadFilename` e `isFiniteNonNegInt`, respaldados por **9 suites** de pruebas de seguridad y APIs en `tests/security-api.test.mjs` (`npm test` ejecuta `core.test.mjs` + `security-api.test.mjs`).

### Seguridad y Arquitectura
- **Next.js 15 & Middleware (`next.config.ts`, `middleware.ts`):** Desactivada cabecera `X-Powered-By` (`poweredByHeader: false`); añadida cabecera `Permissions-Policy: camera=(), microphone=(), geolocation=()` y `Content-Security-Policy` por petición con *nonce* criptográfico (`x-nonce` propagado en request y response); normalización loopback `[::1]` y verificación de fallback por `Referer` cuando falta `Origin` en mutaciones `/api/*`.
- **Electron 35 (`desktop/main.js`):** Bloqueo denegado por defecto en `setPermissionRequestHandler` para `defaultSession` y `persist:networkstudio-ova`, bloqueo de `will-attach-webview`, validación de origen en `assertLocalIpcSender` mediante `event.senderFrame.origin`, cabeceras defensivas en `onHeadersReceived` restringidas al origen local sin sobrescribir la CSP con nonce, y endurecimiento de rutas en `ns:show-in-folder` (rechazo de rutas relativas/UNC, verificación archivo/directorio) y `ns:launch-external-console` (validación sin `..` y verificación de binario existente).
- **SQLite `better-sqlite3` (`lib/db.ts`, `app/api/progress/route.ts`, `app/api/settings/route.ts`, `lib/settings.ts`):** Singleton global `globalThis.__networkstudio_db` + `__networkstudio_db_path` (con cierre limpio al cambiar `DATABASE_PATH` y hook `process.once("exit")`), pragmas `journal_mode = WAL`, `synchronous = NORMAL`, `busy_timeout = 5000` y `foreign_keys = ON`, migración DDL transaccional, actualización transaccional de `subnet_stats` con validación numérica estricta, `stripEnvNewlines` en exportación `?download=env` y `journal_mode = DELETE` en `?download=db`.
- **Protección SSRF, GNS3 & Telnet (`lib/security.ts`, `app/api/ova/route.ts`, `lib/gns3-client.ts`, `app/api/gns3/*`, `app/api/assistant/*`, `app/api/sandbox/route.ts`, `lib/gns3-telnet.ts`, `lib/content.ts`):**
  - Bloqueo de direcciones IPv6-mapped metadata (`::ffff:169.254.*`, `::ffff:100.100.100.200`), `0.0.0.0`, `[::]` y link-local `fe80::/10` en `isSafeHttpUrl`, y validación manual de redirecciones (máximo 5 saltos) más verificación de ruta contenida en `stream-local` en `/api/ova`.
  - Codificación `encodeURIComponent` de todos los IDs en `lib/gns3-client.ts`, validación `isValidGns3Id` en rutas `/api/gns3/*`, sanitización y lista blanca de extensiones (`.qcow2`, `.img`, `.vmdk`, `.iso`, `.bin`, `.image`) al subir imágenes en `catalog`, y lista blanca de campos permitidos en `update_template`.
  - Unificación de `POST /api/assistant/config` sobre `saveRuntimeConfig` validando `ollamaBaseUrl`, límites de tamaño/sesión en `/api/assistant` (`parseJsonBody`), validación `isSafeSlug` en `DELETE /api/sandbox`, cierre inmediato por evento `"close"` + `.unref()` del reaper en `lib/gns3-telnet.ts`, manejo seguro de JSON en `getCourseInfo()` y normalización del contrato `checks[].regex` (`string | string[]`) en `lib/content.ts`, `app/api/gns3/evaluate/route.ts` y `tools/validate-content.mjs`.

### Mejorado y Corregido (UI/UX y Currículo)
- **Accesibilidad Teclado/ARIA & Contraste (`app/globals.css`, `components/AppShell.tsx`, `components/ui/Modal.tsx`, `components/ToastContainer.tsx`, `components/CommandPalette.tsx`, `components/LabTutorDrawer.tsx`, `components/ConsoleTerminalModal.tsx`, `components/NodeConfigureModal.tsx`, `components/LinkFiltersModal.tsx`, `components/MarkdownRenderer.tsx`):**
  - Enlace `Saltar al contenido principal` (`#main-content`), anillo global `:focus-visible`, estados `aria-current="page"` y `aria-expanded`/`aria-controls` en navegación, región `aria-live` en `ToastContainer` y contraste WCAG AA (`>= 4.5:1`) en textos auxiliares.
  - Migración de modales a `Modal` accesible con trampa de foco (`Tab`/`Shift+Tab`), restauración de foco al cerrar y tecla `Escape`; atributos `role="combobox"`/`listbox`/`option` en `CommandPalette` y `aria-label` explícitos en botones de icono.
- **Responsividad, Rendimiento & Diálogos (`app/page.tsx`, `app/progress/page.tsx`, `app/assistant/page.tsx`, `app/sandbox/page.tsx`, `app/ccna/labs/[labSlug]/LabClientStudio.tsx`, `app/exam/ccna/ExamSimulatorClient.tsx`):**
  - Reemplazo de `100vh` por `100dvh` y ajuste de barras de pestañas en móviles (`360px`) sin desbordamiento horizontal; barras de progreso migradas a `transform: scaleX(...)` acelerado por GPU; eliminación de diálogos nativos bloqueantes (`alert()`, `window.confirm()`, `window.prompt()`) sustituidos por toasts y modales in-app.
  - Corrección de `ExamSimulatorClient` para habilitar el modo **`60P`** en todos los bancos de 60 preguntas (CCNP, FortiGate, CCNA Security, Linux RHCSA y Kali Linux) y actualización dinámica de conteos globales (`152` / `206` / `39` / `390`) en layout, dashboard, catálogo, asistente y APIs (`/api/search`, `/api/processes`, `/api/updates`).
- **Remediación Curricular y Calidad de Laboratorios (`content/**`, `tools/validate-content.mjs`):**
  - Incorporación de **Loop Guard** (`spanning-tree guard loop`) y **BPDU Filter** (`spanning-tree bpdufilter enable`) en `lab-31-rapid-stp-portfast-bpduguard` (CCNA v1.1 `2.5.d`).
  - Ampliación de guías y soluciones (`guide.md`/`solution.md` con configuraciones completas multi-equipo y verificación CLI) en **14 laboratorios** (`lab-14`, `lab-22`, `lab-45`, `sec-22`, `sec-27`, `sec-29`, `sec-30`, `ccnp-38`, `fg-10`, `lnx-22`, `lnx-23`, `lnx-24`, `lnx-30` y `kali-08`), reforzando el mínimo estricto de `70` palabras en `solution.md` dentro de `tools/validate-content.mjs`.

## [1.1.0] - 2026-12-08

### Añadido
- **Expansión Académica Completa — Fases A, B y C (`143` lecciones, `204` labs GNS3, `39` manuales ilustrados SVG, `370` preguntas de examen):**
  - **CCNA 200-301 v1.1 (`56` lecciones / `49` labs / `90` preguntas):** Nuevas lecciones de medios físicos de cobre y cableado estructurado, fibra óptica y transceivers SFP/SFP+, verificación IP en clientes Windows/macOS/Linux, Spanning Tree MST (802.1s) y protección avanzada, arquitectura/seguridad DNS y automatización Python Netmiko + RESTCONF/Ansible (`lab-48`, `lab-49`), junto con 6 manuales completos de referencia CCNA e ilustraciones SVG técnicas.
  - **CCNP ENCOR & SPCOR (`29` lecciones / `52` labs / `60` preguntas):** Nuevos módulos y laboratorios sobre IS-IS multiárea y wide metrics (`ccnp-52`), EIGRP Named Mode/Stub/SIA, redistribución y PBR, Cisco Meraki Dashboard, Cisco ACI (APIC, Tenants, EPG, Contratos), Cisco ISE arquitectura/802.1X/posture, Cisco SD-Access (LISP/VXLAN/CTS), Cisco NSO / IOS-XR RPL / SRv6, QoS avanzado (marking, policing, shaping, WRED), virtualización/NFV y automatización con EEM + IP SLA (`ccnp-51`).
  - **Fortinet NSE4/FCP (`15` lecciones / `24` labs / `60` preguntas):** VDOMs multi-tenancy e inter-VDOM (`fg-23`), Virtual Wire Pair y hardening `local-in-policy` (`fg-24`), más manuales completos de SSL-VPN/Explicit Proxy (`fortigate-17`), FortiManager ADOMs (`fortigate-18`) y FortiAnalyzer SIEM/Playbooks (`fortigate-19`).
  - **CCNA Security (`16` lecciones / `34` labs / `60` preguntas):** Cisco ISE NAC (`802.1X`/MAB), gestión de riesgo/GRC/CVSS/OWASP Top 10, seguridad de email/web (SPF/DKIM/DMARC/Proxy TLS, `sec-33`), Cloud Security/SASE/EDR-XDR y SOC/SIEM/Incident Response PICERL (`sec-34`), más manuales dedicados de FTD/FMC, ISE NAC y SecOps.
  - **GNU/Linux RHCSA EX200 (`14` lecciones / `32` labs / `60` preguntas) & Kali Linux (`13` lecciones / `13` labs / `40` preguntas):** Bash Scripting, DNF/AppStreams/RPM, Chrony/Tuned/KVM, PowerShell 7 en Linux, explotación Metasploit (`kali-11`), cracking offline John/Hashcat (`kali-12`), Active Directory/Wireless/reporte pentest (`kali-13`) y manuales ilustrados extendidos.
- **Seguridad, Middleware y Validación (`middleware.ts`, `lib/security.ts`, `lib/sse-client.ts`):**
  - Verificación `Sec-Fetch-Site` y `Origin`/`Host` en rutas `/api/*` mutables y cabeceras HTTP defensivas (`X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options`).
  - Sanitización de slugs, URLs HTTP(S), colores SVG, rutas OVA y prevención de inyección de comandos en consola Telnet/backup CLI; suite ampliada a 9 bloques en `tests/core.test.mjs`.
- **Documentación Arquitectónica por Directorios:** Archivos `README.md` estructurados para `app/`, `components/`, `lib/`, `scripts/`, `tools/` y `desktop/`.

### Mejorado (UI/UX & Design Engineering)
- **Motion System & Accesibilidad ([app/globals.css](app/globals.css)):** Curvas personalizadas (`--ease-out`, `--ease-in-out`, `--ease-drawer`), `panelReveal` ajustado a `200ms`, feedback táctil global en botones (`scale(0.97)` en `:active`), gating hover en `@media (hover: hover) and (pointer: fine)` (`.noc-hover-scale`), soporte `@starting-style` (`.ns-toast`, `.ns-modal-surface`, `.ns-popover-surface`, `.ns-drawer-right`) y degradación limpia bajo `@media (prefers-reduced-motion: reduce)`.
- **Notificaciones estilo Sonner ([components/ToastContainer.tsx](components/ToastContainer.tsx)):** Transiciones CSS interrumpibles con `@starting-style`, puente de hover y pausa/reanudación de temporizadores ante hover o pérdida de visibilidad de pestaña (`document.hidden`).
- **Drawer, Modales, Tablas e Ilustraciones ([components/LabTutorDrawer.tsx](components/LabTutorDrawer.tsx), [components/MarkdownRenderer.tsx](components/MarkdownRenderer.tsx), [components/QuizWidget.tsx](components/QuizWidget.tsx), [components/TopologyViewer.tsx](components/TopologyViewer.tsx)):** Cierre con `Escape` y atributos `role="dialog"`/`aria-modal="true"` en drawer y lightbox SVG, crossfade con blur en botón `Copiar` → `Copiado`, reemplazo de `alert()` en evaluaciones por toast no bloqueante, tablas Markdown y diagramas SVG corregidos sin desbordamientos de layout.
- **Rendimiento GPU en Progreso ([components/AppShell.tsx](components/AppShell.tsx), [app/progress/page.tsx](app/progress/page.tsx), [app/setup/page.tsx](app/setup/page.tsx), [components/ConsoleTerminalModal.tsx](components/ConsoleTerminalModal.tsx)):** Eliminación de `transition-all` y migración de barras de progreso a `transform: scaleX(...)` con `origin-left`.

## [1.0.5] - 2026-12-03

### Mejorado (UI/UX "Precision NOC Cockpit")
- **Sidebar & Topbar ([AppShell.tsx](file:///d:/NetworkStudio/components/AppShell.tsx)):** Iconos únicos por tecnología (`Compass`, `Shield`, `Flame`, `Terminal`, `Network`, `Crosshair`) con tooltips flotantes instantáneos en modo comprimido, densidad ajustada para encajar los 16 enlaces en `1440×900` sin recortes, breadcrumbs completos para `/tracks/*`, indicador **"Progreso Global"** y sistema unificado de notificaciones ([ToastContainer.tsx](file:///d:/NetworkStudio/components/ToastContainer.tsx)).
- **Cockpit Home & Filtros de Ruta ([page.tsx](file:///d:/NetworkStudio/app/page.tsx), [CCNAClientView.tsx](file:///d:/NetworkStudio/app/ccna/CCNAClientView.tsx)):** Tarjeta hero `.noc-surface-hero` conectada en vivo a SQLite (lecciones dominadas, labs aprobados y último simulacro), 6 tarjetas directas a tracks con barra de progreso individual y filtro `Todos / Pendientes / Completados` en CCNA.
- **Lectores Markdown con Copy & TOC ([MarkdownRenderer.tsx](file:///d:/NetworkStudio/components/MarkdownRenderer.tsx), [LessonOutlineClient.tsx](file:///d:/NetworkStudio/components/LessonOutlineClient.tsx)):** Cabecera de lenguaje y botón **Copiar** de 1 clic en todos los bloques de código, barra superior de progreso de lectura e índice lateral **"En esta lección"** en escritorio.
- **Glifos de Red SVG & Sandbox IDE `100vh` ([NetworkNodeGlyph.tsx](file:///d:/NetworkStudio/components/NetworkNodeGlyph.tsx), [Gns3StudioCanvas.tsx](file:///d:/NetworkStudio/components/Gns3StudioCanvas.tsx), [TopologyViewer.tsx](file:///d:/NetworkStudio/components/TopologyViewer.tsx), [sandbox/page.tsx](file:///d:/NetworkStudio/app/sandbox/page.tsx)):** Símbolos vectoriales diferenciados (`Router`, `Switch`, `Firewall`, `Host`, `Cloud`), vista IDE exacta a `100vh` (`900px`) sin footer extra y paneles izquierdo/derecho plegables con `PanelLeft`/`PanelRight`.
- **Dual-Pane Labs & `@media print` ([LabClientStudio.tsx](file:///d:/NetworkStudio/app/ccna/labs/%5BlabSlug%5D/LabClientStudio.tsx), [ExamSimulatorClient.tsx](file:///d:/NetworkStudio/app/exam/ccna/ExamSimulatorClient.tsx), [globals.css](file:///d:/NetworkStudio/app/globals.css)):** Vista dividida Dual-Pane sticky con botón `Vista Apilada / Vista Dual-Pane` en laboratorios y hoja `@media print` en papel claro para resultados del simulador e incorrectas.

## [1.0.4] - 2026-12-03

### Añadido
- **Expansión Total del Currículo a 100% de Cobertura (`112` lecciones, `193` labs GNS3, `250` preguntas de examen):**
  - **CCNA 200-301 (`+2` lecciones, `+3` labs -> `51` lecciones / `47` labs):** Despliegue práctico WLC + FlexConnect (`cisco-vwlc-8-7-102`, `lab-45`), IPv6 First-Hop Security RA Guard/DHCPv6 Guard (`lab-46`) y Recuperación ROMMON + Upgrade TFTP (`lab-47`).
  - **CCNP ENCOR & SPCOR (`+10` lecciones, `+10` labs -> `18` lecciones / `50` labs):** Multicast PIM-SM/RP/IGMPv3 (`ccnp-41`), DMVPN Fase 3 NHRP Shortcut (`ccnp-42`), VXLAN BGP EVPN Spine-Leaf (`ccnp-43`), RESTCONF/YANG Telemetry en C8000v (`ccnp-44`), SD-WAN Viptela vBond/vEdge (`ccnp-45`), MPLS TE RSVP/FRR (`ccnp-46`), IPv6 6VPE MP-BGP (`ccnp-47`), MACsec + AAA TACACS+ (`ccnp-48`), IP SLA + Object Tracking + PBR (`ccnp-49`) y FlexVPN IKEv2 (`ccnp-50`).
  - **Fortinet NSE4/FCP (`+6` lecciones, `+8` labs -> `14` lecciones / `22` labs):** FortiManager ADOMs & FGFM (`fg-15`), FortiAnalyzer SIEM OFTP (`fg-16`), SSL-VPN Tunnel/Web Portal (`fg-17`), FSSO + LDAP Identity (`fg-18`), ADVPN BGP Hub-Spoke (`fg-19`), Explicit Web Proxy & ZTNA (`fg-20`), Traffic Shaping + DoS Protection (`fg-21`) y Security Fabric Integrador (`fg-22`).
  - **CCNA Security (`+5` lecciones, `+7` labs -> `11` lecciones / `32` labs):** Cisco FTD + FMC NGFW (`sec-26`), FreeRADIUS + TACACS+ AAA real (`sec-27`), IEEE 802.1X y MAB (`sec-28`), OpenSSL PKI CA + IKEv2 RSA-Sig (`sec-29`), pfSense NGFW (`sec-30`), Storm-Control/PVLAN/RACL (`sec-31`) y Forense PCAP Wireshark + Hardening (`sec-32`).
  - **GNU/Linux & RHCSA EX200 (`+6` lecciones, `+8` labs -> `10` lecciones / `32` labs):** Particionado GPT/LVM (`lnx-25`), Extensión LV + Swap + `fstab` UUID (`lnx-26`), SELinux `fcontext`/`port`/`bool` (`lnx-27`), GRUB2/`rd.break`/Systemd (`lnx-28`), Pipelines `grep`/`awk`/`sed`/`tar` (`lnx-29`), AutoFS + Samba/NFS (`lnx-30`), Podman Rootless + Lingering (`lnx-31`) y Simulacro EX200 (`lnx-32`).
  - **Kali Linux Red/Blue Team (`+6` lecciones, `+8` labs, `+40P` Banco de Examen -> `8` lecciones / `10` labs / `40` preguntas):** Nmap NSE + SNMPv2c/v3 (`kali-03`), ARP Spoofing vs DAI (`kali-04`), CDP/STP/DTP vs BPDU Guard (`kali-05`), Auditoría Web Gobuster/Nikto (`kali-06`), Hydra vs Fail2ban (`kali-07`), Pivoting SSH SOCKS5 + Socat (`kali-08`), Forense PCAP (`kali-09`) y Blue Team Suricata IDS + FortiGate IPS (`kali-10`), más banco de **40 preguntas** `"kali-linux"` en `content/exams/tracks-practice.json`.
- **Simulador de Exámenes Mejorado (`/exam/ccna`):** Banco **Kali Linux 40P** añadido a `BANK_LABELS`, selector por **Dominio específico**, **Modo Flashcards interactivo** con conteo de tarjetas dominadas e **Impresión / Exportación PDF (`window.print()`)**.
- **Consola Web/VNC Embebida y Exportación de Sesión `.log` (`ConsoleTerminalModal.tsx`):** Alternancia directa Terminal VT100 <-> Consola Web/VNC en `iframe` y descarga limpia de transcripción CLI (`.log`).
- **Productividad GNS3 Studio (`/sandbox`, `/api/gns3/backup`):** Historial **Undo / Redo** (`Ctrl+Z` / `Ctrl+Y`), **Auto-Organizar Topología** (`Rejilla`, `Anillo`, `Estrella`), **Fijar / Soltar Todos (`lock`/`unlock`)**, **Backup Masivo CLI (`running-config` / `show full-configuration`)** y modal **IA Lab** para auditar la topología viva.
- **Pre-Flight Check en Laboratorios & Historial IA Persistente (`LabClientStudio.tsx`, `lib/db.ts`, `/api/assistant`):** Validación previa de imágenes disponibles en GNS3 y RAM estimada antes de desplegar, más tabla SQLite `ai_conversations` para conservar y limpiar conversaciones en `/assistant`.

## [1.0.3] - 2026-12-02

### Añadido
- **Expansión Integral del Catálogo Académico (`77` lecciones, `149` labs GNS3, `210` preguntas):**
  - **+34 lecciones teóricas nuevas con quizzes interactivos y audio TTS:** 6 lecciones de refuerzo en CCNA (`m01`–`m06`: ARP/ICMP/Wireshark, Voice VLAN/WLAN WPA3, Troubleshooting OSPF, Telemetría SNMPv3/NetFlow/NTP, IPv6 FHS/Hardening, Python Netmiko/RESTCONF) y **28 lecciones interactivas nuevas dentro de los 5 Tracks** (`/tracks/[trackSlug]/study/[moduleSlug]/[lessonSlug]`).
  - **+29 laboratorios GNS3 nuevos:** 8 en CCNA (`lab-37`–`lab-44`: Wireshark ARP/ICMP/DHCP, Voice VLAN/LLDP/STP, OSPF MD5 Auth, EIGRP Stub/Variance, NAT DMZ/Port Forward, DHCPv6/SLAAC/OSPFv3, SNMPv3/Syslog/NTP Auth, Desafío Final NOC Troubleshooting), 6 en Fortinet (`fg-09`–`fg-14`: VIP/DNAT DMZ, eBGP ISP, UTM/SSL/IPS/AppControl, Cluster HA, Troubleshooting `debug flow`, Integrador NSE4 SD-WAN+IPsec+OSPF), 6 en CCNP (`ccnp-35`–`ccnp-40`: Redistribución mutua + tags, BGP route-map Prepend/MED, OSPF Virtual-Link/NSSA, MP-BGP IPv6 Dual-Stack, VRF-Lite Route Leaking, CoPP/uRPF/BGP Hardening), 5 en CCNA Security (`sec-21`–`sec-25`: ASAv NAT/Object-Groups, ASAv-IOS IPsec VPN, IPSG/DAI/Snooping, ZPF DMZ/Self-Zone, FortiGate-Cisco IKEv2 Dual) y 4 en Linux/Kali (`lnx-22`–`lnx-24` + `kali-02`: Nginx TLS/`ss`, DNS/DHCP Linux, Ansible+SSH Cisco, Blue Team Hardening/Defensa).
  - **4 Nuevos Bancos de Examen (`120` preguntas adicionales en `content/exams/tracks-practice.json`):** Simuladores interactivos para **CCNP ENCOR/SPCOR (30P)**, **Fortinet NSE4/FCP (30P)**, **CCNA Security (30P)** y **Linux RHCSA EX200 (30P)** integrados en `/exam/ccna` (`210` preguntas totales).
- **Paleta de Comandos Global (`Ctrl+K`) y API `/api/search`:** Búsqueda instantánea sobre lecciones CCNA, lecciones de tracks, 149 laboratorios, 26 manuales, calculadoras y simuladores desde cualquier pantalla.
- **Consola Multi-Pestaña (`xterm.js`), Pegado por Líneas (`paste_lines`) y Chips por Sistema Operativo:** Cambio en 1 clic entre dispositivos encendidos del laboratorio sin cerrar la consola y comandos rápidos adaptados a Cisco IOS, FortiOS y GNU/Linux.
- **Zoom/Pan Interactivo y Accesibilidad en `TopologyViewer` SVG:** Botones `+`, `100%`, `-`, arrastre del lienzo y navegación por teclado en nodos (`Enter`/`Espacio`).
- **Tutor IA en Streaming SSE (`LabTutorDrawer` + `/api/assistant`):** Respuestas en tiempo real para Ollama, Google Gemini y fallback heurístico local cuando `stream: true`.
- **Autoconfiguración CLI Multi-OS (`/api/gns3/deploy`):** Inyección automática de IPs base para Cisco IOS (`vios-l3`/`vios-l2`), FortiGate (`fortigate`), Cisco ASA (`asav`) y Ubuntu/Linux (`noble-linux`), más checks `regex`/`anyOf` en `/api/gns3/evaluate`.
- **Suite Automática de Pruebas (`tests/core.test.mjs` / `npm test`):** Verificación unitaria con `node --test` de subnetting, VLSM, sumarización CIDR, decodificación PCAP binaria, validación de catálogo de imágenes GNS3 y consistencia del currículo (integrada en `.github/workflows/ci.yml`).
- **Sandbox Profesional Estilo GNS3 Studio (`/sandbox`):**
  - Entorno interactivo de 3 paneles conectado en vivo a la **API REST v2 de GNS3** (`/api/gns3/catalog`, `/api/gns3/projects`, `/api/gns3/studio`, [components/Gns3StudioCanvas.tsx](file:///d:/NetworkStudio/components/Gns3StudioCanvas.tsx)).
  - **Dock Unificado de Dispositivos + Gestor Completo de Imágenes (`QEMU` / `IOU` / `Dynamips` / `Docker`):** Detección automática multi-cómputo de todas las imágenes instaladas en GNS3 con presets corregidos para `FMG` (`fortimanager`), `FAZ` (`fortianalyzer`), `ISE` (`cisco-ise`), IOU y Dynamips, registro individual o masivo (`Registrar Todas`), renombrado/eliminación de plantillas y subida directa de imágenes (`.qcow2`/`.img`/`.bin`/`.iso`) al servidor GNS3.
  - **Lienzo SVG con Paridad GUI Completa de GNS3:** Selección múltiple por caja de arrastre (`marquee`), `Ctrl+Clic` y `Ctrl+A`, arrastre y acciones por lote (`Iniciar`/`Suspender`/`Reiniciar`/`Detener`/`Duplicar`/`Alinear`/`Distribuir`/`Fijar`/`Eliminar`), modo **Mano** (`pan`) + rueda zoom, visualización completa de **nombres reales de interfaces por equipo** (`GigabitEthernet0/0`, `ether1`, `port1`) sin truncar, figuras y notas con capas `Z` (`Nota`, `Zona Rectángulo`, `Elipse`, `Línea`), selector de símbolos y `custom_adapters` en [NodeConfigureModal.tsx](file:///d:/NetworkStudio/components/NodeConfigureModal.tsx), suspensión y **Filtros de Paquetes** en enlaces (`LinkFiltersModal.tsx`: latencia/jitter/packet loss/drop/corrupt/BPF), **Snapshots GNS3** (crear/restaurar/eliminar), **Propiedades de Proyecto** (`Props`: `auto_open`, `auto_close`, `auto_start`, escena, cerrar), consola **AUX**, **PuTTY Todos**, importación/clonado de `.gns3project` y telemetría de CPU/RAM (`Computes`).
- **Cliente de Consola Externa Configurable (`/settings`, `lib/external-console.ts`, `desktop/main.js`):** Soporte directo para lanzar PuTTY (`putty.exe -telnet` en Windows o protocolo `telnet://` / `vnc://`), Windows Terminal o comando personalizado con marcadores `{host}`/`{port}`/`{node}` tanto en GNS3 Studio como en laboratorios guiados.
- **Autodescubrimiento de Modelos IA (`/assistant`, `/settings`, `/setup`):** Consulta automática al cargar y bajo demanda de modelos locales de **Ollama** (`/api/tags`) y catálogo en vivo de **Google Gemini** (`v1beta/models`) mediante `POST /api/assistant/config` (`action: "discover"`).

### Mejorado y Corregido
- **Auto-Actualizador Windows (`desktop/package.json` `nsis.artifactName`):** Definido `artifactName: "${productName}-Setup-${version}.${ext}"` para generar `NetworkStudio-Setup-<version>.exe` con guiones exactos compatibles con `latest.yml` y evitar que GitHub Releases convierta espacios en puntos (`.`), eliminando errores `404` al actualizar vía `electron-updater`.
- **Terminal Integrada con Minimizar y Ajuste Exacto (`ConsoleTerminalModal.tsx`):** Separado el padding del contenedor `xterm.js` junto con `shrink-0` en cabeceras/pestañas y `FitAddon.fit()` por `requestAnimationFrame` para evitar que el texto quede oculto debajo de las opciones de la ventana, además de botón **Minimizar** flotante que mantiene viva la sesión Telnet mientras despeja la topología y botón rápido **PuTTY / Externo**.
- **Campos Protegidos de Solo Lectura + Copiado (`/settings`, `/setup`):** `OVA_DOWNLOAD_URL` y `GITHUB_REPO` pasan a modo `readOnly` con botón **Copiar**.
- **Layout, Tablas e IPs en Una Línea + Sidebar Fluido (`app/globals.css`, `AppShell.tsx`):** Eliminados cortes en 2 líneas de IPs/términos dentro de tablas Markdown (`192.168.1.50`, `Outside Global`), ampliados los lectores de estudio/manuales a `max-w-6xl`, corregido el scroll horizontal en `/assistant` (agregando streaming SSE en el chat principal) y unificado el botón de contraer/expandir del sidebar en posición superior fija con transición fluida (`cubic-bezier(0.22, 1, 0.36, 1)`).
- **Rendimiento & Caché (`lib/content.ts`, `/api/health`, `/api/updates`):** Caché global en memoria (`globalThis`, TTL `3000ms` en dev / permanente en producción), endpoint liviano `GET /api/health` utilizado en el arranque Desktop (`desktop/main.js`) y caché de 10 minutos para `/api/updates`.
- **Sincronización de Progreso sin Polling Redundante (`AppShell`):** Actualización reactiva mediante evento `ns:progress-updated` tras completar quizzes, exámenes o evaluaciones de laboratorio.
- **Validación Estricita y Resiliencia UI:** Rango de puerto TCP `1..65535` en `/api/gns3/console` y páginas globales `app/error.tsx`, `app/loading.tsx` y `app/not-found.tsx`.

## [1.0.2] - 2026-12-01

### Corregido
- **Empaquetado CI en Windows (`scripts/build-exe.ps1`):** Añadido `--publish never` a `electron-builder --win` para evitar que `electron-builder` intente autopublicar con `GH_TOKEN` cuando `CI=true` en GitHub Actions, delegando limpiamente la publicación del Release a `softprops/action-gh-release@v2` (`GITHUB_TOKEN`).
- **Workflow CI (`.github/workflows/ci.yml`):** Añadido disparador manual `workflow_dispatch`.

## [1.0.1] - 2026-12-01

### Añadido
- **Descarga Guiada de GNS3 VM (`.ova`) en Wizard (`/setup`) y `/api/ova`:**
  - Soporte dual: enlace oficial de OneDrive (sin contraseña) mediante gestor nativo `will-download` en Electron Desktop con pausa, reanudación, selector de carpeta y barra de progreso en vivo, más streaming local/HTTP con soporte `Range` (`206 Partial Content`) desde `public/OVA-GNS3/` cuando existe en el servidor LAN.
  - Verificación de espacio libre en disco (`>= 45 GB` recomendados) y guía rápida de importación en VMware/VirtualBox.
- **Variable `OVA_DOWNLOAD_URL` editable en `/settings` y `lib/settings.ts`:** Configurable en caliente desde UI con persistencia en SQLite.

### Corregido y Seguridad
- **Aislamiento de Binarios Pesados:** Exclusión explícita de `public/OVA-GNS3/`, `*.ova`, `*.vmdk`, `*.qcow2`, `*.img` y `*.part` en `.gitignore` y `scripts/build-exe.ps1` para mantener limpio el repositorio Git y el instalador `.exe` (~119 MB).
- **Workflow GitHub Release (`.github/workflows/release.yml`):** Añadido disparador manual `workflow_dispatch`, instalación explícita de `desktop/` y `NODE_OPTIONS=--dns-result-order=ipv4first` para compilación confiable en runners Windows.

## [1.0.0] - 2026-12-01

### Añadido
- **Currículo Completo & Multi-Track (120 Laboratorios en GNS3):**
  - **CCNA 200-301 v1.1:** 6 módulos, 43 lecciones con audio/quizzes y 36 laboratorios GNS3.
  - **CCNA Security:** 7 módulos, 20 laboratorios (OSPF MD5, AAA, ACLs v4/v6, DAI/Snooping, ZPF, Cisco ASA, FortiGate, IPsec, Linux).
  - **CCNP ENCOR & SPCOR:** 34 laboratorios (23 ENCOR + 11 SPCOR MPLS/Segment Routing).
  - **Fortinet FortiGate:** 8 laboratorios en FortiOS 7.x.
  - **Linux / RHCSA EX200:** 21 laboratorios (Ubuntu, Rocky/RHCSA y PowerShell 7).
  - **Kali Linux:** 1 laboratorio maestro con 9 ejercicios completos de auditoría y defensa ACL.
  - **26 Manuales Técnicos** en Markdown, **8 calculadoras IP**, **Entrenador de Subneteo** y **Simulador CCNA con 90 preguntas** (modos `15P`, `60P`, `90P`).
- **Terminal & Análisis en Vivo:**
  - Consola VT100 real basada en `@xterm/xterm` con pegado en bloque y reaper Telnet.
  - Capturas Wireshark/PCAP en vivo sobre cualquier enlace GNS3 (`lib/pcap-parser.ts`) con descarga `.pcap`.
  - Evaluador automático CLI multi-OS con vista previa de salida.
  - Constructor Visual en Sandbox libre (`/sandbox`) con persistencia en SQLite.
- **Tutor IA Configurable (`/assistant`):** Soporte intercambiable en caliente para **Ollama Local**, **Google Gemini** y modo heurístico offline, más cajón contextual dentro de cada laboratorio.
- **Onboarding Wizard (`/setup`), Configuración `.env` en UI (`/settings`) y Actualizaciones (`/api/updates`):**
  - Todas las variables de conexión y credenciales administrables desde UI con persistencia SQLite.
  - Verificación y reparación automática de plantillas QEMU en TypeScript puro sin requerir Python.
  - Comprobador de actualizaciones conectado a GitHub Releases y soporte `electron-updater`.
- **Empaquetado Desktop Windows & CI/CD GitFlow:**
  - Instalador Windows NSIS + ejecutable portable (`desktop/`, `scripts/build-exe.ps1`).
  - Workflows `.github/workflows/ci.yml` y `release.yml`, `CONTRIBUTING.md` y `tools/release.ps1`.
