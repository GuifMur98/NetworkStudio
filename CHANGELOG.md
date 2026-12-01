# Changelog

Todos los cambios notables de **NetworkStudio** se documentan en este archivo siguiendo [Keep a Changelog](https://keepachangelog.com/es-ES/1.0.0/) y [Semantic Versioning](https://semver.org/).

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
