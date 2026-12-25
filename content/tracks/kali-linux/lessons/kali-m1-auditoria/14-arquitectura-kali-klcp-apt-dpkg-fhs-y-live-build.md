---
title: "Arquitectura Kali Linux (KLCP PEN-103): Valores por Defecto, APT/DPKG, FHS, Hardening y Live-Build"
order: 14
duration: 45
objectives:
  - "Explicar el modelo operativo de Kali Linux evaluado en KLCP (PEN-103): usuario no privilegiado `kali`, shell `zsh`, servicios de red deshabilitados por defecto y ramas `kali-rolling`."
  - "Gestionar paquetes e integridad del sistema basado en Debian mediante `dpkg`, `apt`, `apt-cache` y metapaquetes (`kali-linux-default`, `kali-tools-top10`)."
  - "Navegar el Estándar de Jerarquía del Sistema de Archivos (FHS), endurecer la máquina de auditoría (`ufw`/`nftables`, `lynis`) y construir imágenes ISO personalizadas con `live-build`."
examTopics: ["KLCP-1.0", "KLCP-2.0", "KLCP-4.0", "KLCP-5.0", "KLCP-7.0"]
lab: "kali-01-reconocimiento-cisco"
quiz:
  - q: "¿Por qué Kali Linux deshabilita por defecto los servicios de red (como `ssh`, `apache2` o `postgresql`) incluso tras instalarlos?"
    options:
      - "Por política de seguridad: al conectar la máquina de pentesting en redes de clientes, evita exponer puertos abiertos o servicios vulnerables innecesarios en el equipo auditor."
      - "Porque el kernel de Kali no soporta sockets TCP entrantes."
      - "Porque `systemd` está eliminado en todas las distribuciones Debian."
      - "Para impedir el funcionamiento de herramientas como Nmap."
    answer: 0
    explain: "Kali implementa una política `policy-rc.d` que bloquea el arranque automático de servicios de red recién instalados salvo habilitación explícita con `systemctl`."
  - q: "¿Qué rama oficial definida en `/etc/apt/sources.list` debe utilizar todo sistema Kali Linux estable actualizado continuamente?"
    options:
      - "`kali-experimental` únicamente."
      - "`kali-rolling` (con componentes `main contrib non-free non-free-firmware`)."
      - "`debian-sid-unstable`."
      - "`kali-legacy-1.0`."
    answer: 1
    explain: "`kali-rolling` provee las actualizaciones continuas probadas de Debian Testing más herramientas de seguridad actualizadas; añadir repositorios de Debian o Ubuntu externos rompe dependencias."
  - q: "¿Qué comando `dpkg` permite consultar a qué paquete instalado pertenece un binario o diccionario específico como `/usr/bin/nmap`?"
    options:
      - "`dpkg -S /usr/bin/nmap`"
      - "`dpkg -i /usr/bin/nmap`"
      - "`dpkg -P /usr/bin/nmap`"
      - "`apt-cache clean /usr/bin/nmap`"
    answer: 0
    explain: "`dpkg -S` (*search*) busca qué paquete instaló una ruta de archivo dada, mientras `dpkg -L <paquete>` lista todos los archivos instalados por un paquete."
  - q: "¿Qué herramienta oficial de Kali Linux permite compilar una imagen ISO Live personalizada con paquetes preseleccionados, scripts de arranque y claves SSH embebidas?"
    options:
      - "`kali-tweaks --build-iso`"
      - "`live-build` (configurando `kali-config/variant-*` y `build.sh`)"
      - "`dpkg-reconfigure kernel`"
      - "`mkfs.iso9660`"
    answer: 1
    explain: "El capítulo oficial de KLCP cubre `live-build` para generar ISOs personalizadas (por ejemplo sistemas de drop-box para red teaming o kits forenses de solo lectura)."
---
## Para qué sirve este tema

Ser operador experto de **Kali Linux** no consiste únicamente en lanzar `nmap` o `metasploit`; la certificación oficial **KLCP (*Kali Linux Certified Professional*, PEN-103)** evalúa el dominio interno del sistema operativo derivado de Debian Testing. Comprender sus valores por defecto de seguridad, la jerarquía **FHS**, el mantenimiento limpio de **`dpkg` y `apt`**, el endurecimiento del equipo del pentester y la compilación de ISOs a medida con **`live-build`** evita sistemas rotos (*FrankenDebian*), fugas de información durante auditorías en clientes y pérdidas de herramientas en plena evaluación.

## Identidad y Valores por Defecto de Kali Linux

A diferencia de distribuciones de propósito general o de versiones muy antiguas de Kali (cuando se iniciaba sesión como `root`), el Kali moderno incorpora decisiones arquitectónicas diseñadas para auditorías seguras:

- **Usuario estándar no privilegiado (`kali` / `kali`):** las sesiones gráficas y terminales arrancan con privilegios normales y utilizan `sudo` (o `sudo -i`) únicamente cuando una herramienta (como escaneos SYN `nmap -sS` o `tcpdump`) requiere *raw sockets*.
- **Shell por defecto `zsh`:** configurado con autocompletado avanzado, resaltado de sintaxis y sugerencias desde historial (`~/.zshrc`), manteniendo compatibilidad POSIX/Bash en scripts (`#!/bin/bash`).
- **Servicios de red deshabilitados por defecto:** mediante `/usr/sbin/policy-rc.d` y presets de `systemd`, instalar `apache2`, `postgresql` o `openssh-server` **no** abre puertos automáticamente. El auditor decide exactamente qué servicio iniciar (`sudo systemctl start ssh`) para no exponer superficie de ataque en la LAN del cliente.
- **Metapaquetes modulares:** en lugar de instalar miles de binarios sin control, Kali organiza sus herramientas mediante metapaquetes: `kali-linux-core` (base mínima), `kali-linux-default` (kit estándar), `kali-tools-top10`, `kali-tools-web`, `kali-tools-wireless`, `kali-tools-passwords` y `kali-linux-everything`.

## Gestión Debian: `dpkg`, `apt`, `apt-cache` y `kali-rolling`

Todo sistema Kali actualizado apunta exclusivamente al repositorio oficial **`kali-rolling`** en `/etc/apt/sources.list`:

```text
deb http://http.kali.org/kali kali-rolling main contrib non-free non-free-firmware
```

| Herramienta | Propósito | Comandos esenciales KLCP |
| :--- | :--- | :--- |
| **`apt`** | Gestión de alto nivel con resolución automática de dependencias | `sudo apt update && sudo apt full-upgrade -y`, `apt search <pkg>`, `sudo apt install kali-tools-web` |
| **`apt-cache`** | Inspección local de caché, dependencias y prioridades | `apt-cache policy <pkg>`, `apt-cache depends <pkg>`, `apt-cache show <pkg>` |
| **`dpkg`** | Motor de bajo nivel para `.deb` individuales (sin resolver red) | `dpkg -i pkg.deb`, `dpkg -l`, `dpkg -L <pkg>` (listar ficheros), `dpkg -S /ruta` (buscar dueño) |
| **`apt-mark`** | Fijar versiones críticas para evitar actualizaciones indeseadas | `sudo apt-mark hold <pkg>`, `sudo apt-mark unhold <pkg>` |

## Jerarquía FHS (Filesystem Hierarchy Standard) en Kali Linux

Conocer dónde reside cada artefacto en el sistema agiliza la auditoría bajo presión:

- **`/usr/share/wordlists/`:** diccionarios estándar (`rockyou.txt.gz`, `dirb`, `wfuzz`, `seclists` si está instalado).
- **`/usr/share/exploitdb/`:** base local de `searchsploit`.
- **`/opt/`:** ubicación estándar para herramientas externas clonadas manualmente desde GitHub o binarios de terceros sin empaquetar en `.deb`.
- **`/etc/`:** archivos de configuración globales del sistema (`apt`, `proxychains4.conf`, `ssh`, `suricata`).
- **`/var/log/`:** registros de sistema, auditorías (`auditd`) y servicios de red.
- **`/usr/bin/` y `/usr/sbin/`:** binarios de usuario frente a binarios de administración/root.

## Hardening del Equipo Auditor y Construcción `live-build`

Un portátil o VM de pentesting maneja credenciales capturadas, volcados NTDS y reportes confidenciales de clientes, por lo que debe estar más protegido que los servidores auditados:
1. **Cifrado de disco completo (LUKS):** imprescindible en portátiles físicos por si el equipo es robado durante un trabajo presencial.
2. **Firewall local restrictivo (`ufw` / `nftables`):** bloquear todo tráfico entrante por defecto (`sudo ufw default deny incoming && sudo ufw enable`) y permitir únicamente puertos específicos cuando se espere una *reverse shell* controlada durante una ventana de prueba.
3. **Auditoría continua (`lynis`):** `sudo lynis audit system` evalúa kernel `sysctl`, permisos SSH, servicios activos y recomendaciones de endurecimiento.
4. **Imágenes a medida con `live-build`:** KLCP enseña a clonar `live-build-config` de Kali, añadir listas de paquetes personalizadas (`package-lists/kali.list.chroot`), scripts de configuración en `hooks/` o archivos de usuario en `includes.chroot/`, y compilar una ISO reproducible mediante `./build.sh --variant light --verbose` para generar dispositivos *drop-box* cifrados o USBs forenses estériles.

```bash
# Comandos KLCP de verificación de integridad, repositorios y live-build
cat /etc/apt/sources.list
apt-cache policy nmap
dpkg -S /usr/bin/nmap
dpkg -L proxychains4 | head -n 15

# Flujo resumido de creación de ISO Live personalizada con live-build
sudo apt install -y curl git live-build cdebootstrap
git clone https://gitlab.com/kalilinux/build-scripts/live-build-config.git
cd live-build-config
echo "nmap" >> kali-config/variant-default/package-lists/kali.list.chroot
# sudo ./build.sh --variant default --verbose
```

## Errores comunes

- **Mezclar repositorios de Ubuntu PPA o Debian Sid en `/etc/apt/sources.list`:** rompe la librería `libc6` y Python del sistema (*FrankenKali*), dejando inservibles decenas de herramientas de seguridad.
- **Usar `apt upgrade` en lugar de `apt full-upgrade` en una distribución *rolling release*:** deja paquetes críticos retenidos sin actualizar cuando cambian sus dependencias de sistema.
- **Dejar credenciales por defecto (`kali`/`kali`) con SSH habilitado durante una auditoría en red del cliente:** cualquier equipo comprometido o compañero en la LAN podría acceder a tu máquina auditora.
- **Desactivar o ignorar el firewall local al recibir shells reversas:** abrir puertos `0.0.0.0/0` de forma permanente expone tus listeners a escaneos externos; limita por IP origen (`ufw allow from <target-ip> to any port 4444 proto tcp`).

## Checklist antes de avanzar

- [ ] Explico las políticas por defecto de Kali moderno (`kali` + `sudo`, `zsh`, servicios deshabilitados con `policy-rc.d`).
- [ ] Administro paquetes e inspecciono ficheros/propietarios con `apt`, `apt-cache` y `dpkg` (`-S`, `-L`, `-l`) sobre `kali-rolling`.
- [ ] Ubico diccionarios, herramientas externas y configuraciones siguiendo el estándar **FHS** (`/usr/share/wordlists`, `/opt`, `/etc`, `/var/log`).
- [ ] Aplico endurecimiento en el host auditor (`LUKS`, `ufw`/`nftables`, `lynis`) y describo el flujo de compilación con `live-build`.
