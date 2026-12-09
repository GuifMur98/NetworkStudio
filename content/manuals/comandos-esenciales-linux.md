---
title: "Comandos Esenciales de GNU/Linux para Ingenieros de Redes"
order: 2
category: "Sistemas Operativos"
description: "Guía práctica de terminal Linux (Ubuntu / Rocky Linux): manipulación del sistema de archivos, permisos octales, administración de procesos, systemd, gestión de red con ip/nmcli y SSH."
readTimeMinutes: 45
---

# Manual Técnico: Comandos Esenciales de GNU/Linux para Ingenieros de Redes

En infraestructuras modernas de telecomunicaciones y centros de datos, el ingeniero de redes ya no opera únicamente consolas seriales de routers y switches propietarios. Los servidores bastión (*jump hosts*), colectores de telemetría NetFlow/IPFIX y Syslog, balanceadores de carga, sistemas de automatización con Ansible o Python, controladores SDN y los propios nodos de emulación en laboratorios GNS3/EVE-NG corren sobre **GNU/Linux**. Además, los sistemas operativos de red contemporáneos (como SONiC, Cumulus Linux o la capa subyacente de NX-OS y Junos) exponen directamente el espacio de usuario y el stack de red del kernel Linux.

Este manual desarrolla de forma exhaustiva la base operativa sobre **Ubuntu LTS** y **Rocky Linux 9**, conectando la sintaxis de cada comando con la mecánica interna del **Filesystem Hierarchy Standard (FHS)**, los descriptores de archivo POSIX, la pila `netlink` de `iproute2`, los sockets del kernel y la gestión de demonios bajo `systemd`.

---

## 1. Arquitectura Linux FHS, Inodos y Descriptores de Red

![Arquitectura Linux FHS, permisos POSIX octales y flujo de tuberías y sockets](/illustrations/manuals/comandos-esenciales-linux.svg)

A diferencia de otros sistemas que dividen unidades físicas mediante letras de volumen, Linux unifica discos locales, particiones LVM, sistemas de archivos distribuidos por red (NFS/SMB) y pseudo-sistemas de memoria bajo un único árbol jerárquico que nace en la raíz (`/`). Todo recurso —un archivo de configuración, un disco físico, un puerto serial `/dev/ttyS0` o un socket TCP— se representa mediante una abstracción uniforme basada en **inodos** y **descriptores de archivo**.

El kernel mantiene dos estructuras críticas en tiempo de ejecución que todo ingeniero debe distinguir:
- **Sistemas de archivos persistentes en disco (`/etc`, `/var`, `/opt`, `/home`):** Almacenan configuraciones, bases de datos y registros en bloques mapeados por inodos.
- **Pseudo-filesystems virtuales en RAM (`/proc` y `/sys`):** No ocupan espacio en disco; exponen estructuras internas del kernel directamente como archivos legibles o modificables en caliente. Por ejemplo, consultar `/proc/net/tcp` lee la tabla hash de sockets TCP directamente desde la memoria del kernel, y escribir en `/proc/sys/net/ipv4/ip_forward` altera en microsegundos el comportamiento de reenvío L3 de la pila TCP/IP.

| Ruta FHS | Propósito Arquitectónico | Artefactos Críticos para Redes y Operaciones |
| :--- | :--- | :--- |
| `/bin` y `/usr/bin` | Binarios esenciales de usuario estándar | `ip`, `ping`, `curl`, `ssh`, `python3`, `grep`, `awk`, `ss` |
| `/sbin` y `/usr/sbin` | Binarios administrativos y de red privilegiados | `iptables`, `nft`, `tcpdump`, `sshd`, `systemctl`, `sysctl` |
| `/etc` | Configuraciones estáticas del host y demonios | `/etc/ssh/sshd_config`, `/etc/hosts`, `/etc/resolv.conf`, `/etc/netplan/`, `/etc/NetworkManager/` |
| `/var/log` | Bitácoras rotadas y auditoría del sistema | `/var/log/syslog` (Ubuntu), `/var/log/messages` y `/var/log/secure` (Rocky/RHEL) |
| `/home/<user>` | Directorios personales no privilegiados | `~/.ssh/authorized_keys`, `~/.ssh/id_ed25519`, inventarios Ansible |
| `/root` | Carpeta privada exclusiva del superusuario `root` | Respaldos críticos locales y scripts de recuperación |
| `/dev` | Nodos especiales de dispositivos de bloque y carácter | `/dev/sda`, `/dev/vda`, `/dev/null` (sumidero), `/dev/ttyS0` (consola serie) |
| `/proc` y `/sys` | Interfaces en memoria del kernel (`procfs` / `sysfs`) | `/proc/sys/net/ipv4/ip_forward`, `/sys/class/net/eth0/operstate` |
| `/tmp` y `/run` | Datos efímeros y archivos PID/sockets en ejecución | Capturas `.pcap` temporales en `/tmp`; sockets Unix y PIDs en `/run` |

---

## 2. Mecánica de Tuberías POSIX, Filtros de Texto y Redirección I/O

Cuando el shell ejecuta un comando, el kernel asigna automáticamente tres descriptores de archivo estándar al proceso recién bifurcado (`fork`/`execve`):
1. **Descriptor `0` (`stdin`):** Entrada estándar, vinculada por defecto al teclado o al flujo de salida de un proceso anterior.
2. **Descriptor `1` (`stdout`):** Salida estándar de resultados exitosos.
3. **Descriptor `2` (`stderr`):** Flujo independiente para errores y diagnósticos, evitando contaminar datos estructurados que viajan por tuberías.

La tubería (`|`) crea un buffer anónimo en memoria del kernel (*pipe*) conectando el `stdout` del proceso izquierdo con el `stdin` del proceso derecho de manera concurrente. Esto permite encadenar herramientas especializadas bajo la filosofía Unix para procesar gigabytes de logs o configuraciones de routers sin cargar el archivo completo en memoria.

```bash
# 1. Navegación y creación atómica de estructura de trabajo para NetOps
pwd
ls -lah /etc/ssh
mkdir -p /opt/netops/{backups,pcaps,scripts}

# 2. Respaldo preservando metadatos (-a) y estampado de fecha ISO
cp -a /etc/ssh/sshd_config /opt/netops/backups/sshd_config.bak
mv /opt/netops/backups/sshd_config.bak /opt/netops/backups/sshd_config.$(date +%F)

# 3. Búsqueda recursiva descartando errores de permiso (stderr -> /dev/null)
find /etc -type f -name "*.conf" 2>/dev/null
grep -rnE "192\.168\.[0-9]+\.[0-9]+" /etc/ 2>/dev/null

# 4. Pipeline analítico sobre bitácoras SSH para detectar fuerza bruta
# Extrae la IP atacante, ordena, cuenta ocurrencias únicas y muestra el Top 10
grep "Failed password" /var/log/auth.log | awk '{print $(NF-3)}' | sort | uniq -c | sort -nr | head -n 10
```

La redirección de flujos controla con precisión el destino de cada descriptor:
- `comando > salida.txt` trunca y sobrescribe `stdout`; `comando >> salida.txt` concatena al final del archivo.
- `comando 2> errores.log` aísla exclusivamente `stderr`.
- `comando > todo.log 2>&1` duplica el descriptor `2` hacia donde apunta el descriptor `1` (`dup2`), unificando resultados y fallos en una misma bitácora. Es crucial respetar el orden: `2>&1` debe escribirse *después* de `> todo.log`.
- `comando | tee captura.txt` bifurca `stdout` enviándolo simultáneamente a pantalla y a disco, muy útil al documentar ventanas de cambio en consola.

---

## 3. Modelo de Seguridad POSIX: Permisos Octales, Bits Especiales y Propiedad

Cada entrada en un sistema de archivos Linux (archivo regular, directorio o enlace simbólico) almacena en su inodo el **UID** del propietario, el **GID** del grupo y una máscara de **12 bits de modo** (3 bits especiales + 9 bits básicos distribuidos en **Propietario `u`**, **Grupo `g`** y **Otros `o`**).

El significado de los bits `r`, `w` y `x` varía sustancialmente según el inodo corresponda a un archivo regular o a un directorio:

| Permiso | Símbolo | Octal | Efecto en Archivo Regular | Efecto en Directorio |
| :--- | :---: | :---: | :--- | :--- |
| Lectura | `r` | `4` | Leer el contenido de bytes (`cat`, `less`, `head`) | Listar los nombres contenidos en la tabla del directorio (`ls`) |
| Escritura | `w` | `2` | Modificar o truncar el contenido del archivo | Crear, renombrar o eliminar entradas dentro del directorio (requiere `x`) |
| Ejecución | `x` | `1` | Cargar el binario en memoria o ejecutar script mediante intérprete | Atravesar el directorio (`cd`) y acceder a los inodos y metadatos de sus hijos |

Adicionalmente, el primer dígito de un modo octal de 4 cifras controla tres **bits especiales**:
- **SUID (`4000`):** Al ejecutarse un binario con SUID, el proceso hereda temporalmente el UID efectivo del propietario del archivo (por ejemplo, `/usr/bin/passwd` o `ping` en distribuciones clásicas).
- **SGID (`2000`):** En directorios compartidos de ingeniería, fuerza que cualquier archivo o subcarpeta creada dentro herede automáticamente el grupo propietario del directorio padre en lugar del grupo primario del usuario.
- **Sticky Bit (`1000`):** En directorios de escritura compartida (como `/tmp`), impide que un usuario elimine o renombre archivos que pertenecen a otro usuario, incluso teniendo permiso `w` sobre la carpeta.

```bash
# Asignar permisos estrictos de ejecución y confidencialidad
chmod 750 /opt/netops/scripts/backup.sh   # rwxr-x--- (propietario todo, grupo leer/ejecutar, otros nada)
chmod 600 ~/.ssh/id_ed25519               # rw------- (OpenSSH exige 600 o 400 en llaves privadas)
chmod 644 ~/.ssh/id_ed25519.pub           # rw-r--r-- (llave pública legible)
chown -R netadmin:netops /opt/netops      # Cambia propietario y grupo recursivamente

# Configurar carpeta colaborativa para respaldos TFTP/SFTP del equipo de redes
sudo mkdir -p /srv/netops-repo
sudo chown root:netops /srv/netops-repo
sudo chmod 2770 /srv/netops-repo          # SGID (2) + rwxrwx--- para herencia automática de grupo

# Verificar permisos numéricos y simbólicos exactos del inodo
stat -c "%a %U:%G %n" /srv/netops-repo ~/.ssh/id_ed25519
```

**Salida de verificación esperada:**
```text
2770 root:netops /srv/netops-repo
600 netadmin:netadmin /home/netadmin/.ssh/id_ed25519
```

---

## 4. Pila de Red Moderna: `iproute2`, `ss`, `nmcli` y Captura con `tcpdump`

Las antiguas utilidades `net-tools` (`ifconfig`, `route`, `arp`, `netstat`) utilizaban llamadas `ioctl` obsoletas incapaces de mostrar múltiples direcciones IP secundarias por interfaz, rutas basadas en políticas (*policy routing*), atributos avanzados de enlaces virtuales (`veth`, `vxlan`, `bridge`) o estados internos de sockets TCP. El estándar moderno es la suite **`iproute2`**, que interactúa directamente con el kernel mediante sockets **Netlink (`AF_NETLINK`)**.

### Inspección L1/L2/L3 y Sockets Activos
```bash
# Estado compacto de interfaces físicas/virtuales (L1/L2), direcciones IPv4 y vecinos ARP/NDP
ip -br link show
ip -br -4 addr show
ip neigh show
ip route show table all

# Configuración volátil inmediata en consola (ideal en contenedores o nodos Linux en GNS3)
sudo ip addr replace 10.10.20.50/24 dev eth0
sudo ip link set dev eth0 up
sudo ip route replace default via 10.10.20.1 dev eth0

# Habilitar el reenvío de paquetes IPv4 (convierte al host Linux en router L3)
sudo sysctl -w net.ipv4.ip_forward=1
# Hacerlo persistente entre reinicios:
echo "net.ipv4.ip_forward = 1" | sudo tee /etc/sysctl.d/99-router.conf
sudo sysctl --system

# Inspeccionar sockets en escucha (-l), TCP/UDP (-tu), numéricos (-n) y procesos (-p)
sudo ss -tulnp
sudo ss -s
```

**Salida de verificación típica de `ip -br` y `ss -tulnp`:**
```text
$ ip -br -4 addr show
lo               UNKNOWN        127.0.0.1/8
eth0             UP             10.10.20.50/24
eth1             UP             172.16.10.1/24

$ sudo ss -tulnp
Netid  State   Recv-Q  Send-Q  Local Address:Port   Peer Address:Port  Process
udp    UNCONN  0       0       127.0.0.53%lo:53     0.0.0.0:*          users:(("systemd-resolve",pid=612,fd=13))
tcp    LISTEN  0       128     0.0.0.0:22           0.0.0.0:*          users:(("sshd",pid=894,fd=3))
tcp    LISTEN  0       4096    10.10.20.50:514      0.0.0.0:*          users:(("rsyslogd",pid=920,fd=7))
```

### Persistencia con `nmcli` (NetworkManager) y Diagnóstico de Paquetes (`tcpdump`)
Mientras `ip addr` aplica cambios inmediatos en el kernel pero no sobrevive a un reinicio, **NetworkManager (`nmcli`)** en Rocky Linux/RHEL (o **Netplan** en Ubuntu Server mediante YAML en `/etc/netplan/`) guarda perfiles persistentes en disco. Por su parte, `tcpdump` usa filtros BPF (*Berkeley Packet Filter*) compilados en kernel para capturar tramas sin copiar tráfico irrelevante a espacio de usuario.

```bash
# Crear perfil persistente en NetworkManager (Rocky Linux / Fedora / Desktop)
sudo nmcli con add type ethernet con-name "LAN_CORP" ifname eth0 \
  ipv4.addresses 192.168.10.50/24 ipv4.gateway 192.168.10.1 \
  ipv4.dns "8.8.8.8 1.1.1.1" ipv4.method manual \
  connection.autoconnect yes
sudo nmcli con up "LAN_CORP"

# Capturar paquetes BGP (TCP/179), SSH (TCP/22) o ICMP sin resolución DNS (-nn)
# -i eth0: interfaz | -nn: sin resolver IPs ni puertos | -v: detalle cabeceras | -w: archivo pcap
sudo tcpdump -i eth0 -nn -v "icmp or port 179 or port 22" -w /tmp/lab_trace.pcap
# Leer posteriormente los primeros 20 paquetes filtrando solo SYN/RST
tcpdump -r /tmp/lab_trace.pcap -nn "tcp[tcpflags] & (tcp-syn|tcp-rst) != 0" -c 20
```

---

## 5. Control de Procesos, Demonios `systemd` y Acceso Seguro SSH

En Linux, toda tarea en ejecución posee un identificador único **PID** y responde a señales POSIX enviadas por el kernel o el administrador. Enviar `SIGTERM` (`-15`) solicita al proceso cerrar descriptores, vaciar buffers a disco y terminar limpiamente; enviar `SIGKILL` (`-9`) ordena al kernel destruir inmediatamente la tabla del proceso sin oportunidad de limpieza, por lo que debe reservarse para procesos bloqueados en estado irrecuperable.

```bash
# Monitorización de procesos por consumo de memoria o coincidencia de argumentos
ps aux --sort=-%mem | head -n 15
pgrep -af "python3|tcpdump"
kill -15 <PID>     # Terminación ordenada (SIGTERM)
kill -9 <PID>      # Terminación forzosa (SIGKILL) si el proceso no responde a SIGTERM

# Administración de unidades systemd y auditoría en journald
sudo systemctl enable --now sshd
sudo systemctl status sshd --no-pager
journalctl -u sshd -n 50 --no-pager
journalctl -f -p warning     # Seguimiento en vivo desde prioridad warning hacia arriba (err, crit)

# Generación de par de llaves Ed25519 (más rápida y segura que RSA 2048) y copia al bastión
ssh-keygen -t ed25519 -C "netadmin@networkstudio"
ssh-copy-id -i ~/.ssh/id_ed25519.pub netadmin@192.168.10.20
ssh -o IdentitiesOnly=yes netadmin@192.168.10.20
```

---

## 6. Escenario Práctico Resuelto: Bastión Linux como Router y Colector de Logs

**Contexto operativo:** Se requiere habilitar un servidor Ubuntu/Rocky con dos interfaces (`eth0` hacia red de gestión `10.10.20.0/24` y `eth1` hacia red de laboratorio `172.16.10.0/24`) para que enrute tráfico entre ambos segmentos y ejecute un script de respaldo nocturno con privilegios estrictos para el grupo `netops`.

**Resolución paso a paso:**
1. **Validar enlaces y direcciones IP:** Se ejecuta `ip -br link show` y se comprueba que `eth0` y `eth1` estén en estado `UP` con sus máscaras `/24` correctas.
2. **Habilitar enrutamiento IPv4 persistente:** Se aplica `sudo sysctl -w net.ipv4.ip_forward=1` y se registra en `/etc/sysctl.d/99-netops-routing.conf`. Sin este parámetro, el kernel descarta silenciosamente cualquier paquete recibido por `eth0` cuya IP destino pertenezca a `eth1`.
3. **Verificar rutas y tráfico en tránsito:** Se valida que ambas subredes conectadas aparezcan en `ip route show` y se ejecuta una captura simultánea en `eth1` con `sudo tcpdump -i eth1 -nn icmp` mientras un host de `10.10.20.10` lanza `ping 172.16.10.25`.
4. **Asegurar el repositorio de scripts y llaves SSH:** Se crea `/opt/netops/scripts` con propietario `root:netops`, permisos `2750` (SGID + lectura/ejecución para el grupo) y permisos `600` sobre la llave privada automatizada `~/.ssh/id_ed25519` utilizada para conectarse a los routers Cisco.

---

## Errores Comunes y Troubleshooting en Producción

1. **OpenSSH rechaza la clave privada (`WARNING: UNPROTECTED PRIVATE KEY FILE`):** Ocurre cuando `~/.ssh/id_ed25519` tiene permisos `644` o `664`. El cliente SSH aborta intencionalmente la autenticación por seguridad. **Solución:** Ejecutar `chmod 600 ~/.ssh/id_ed25519` y verificar que `~/.ssh` tenga modo `700`.
2. **El nodo Linux en GNS3 no reenvía paquetes entre interfaces:** Los hosts de ambas subredes hacen `ping` a la IP local del servidor Linux, pero no se alcanzan entre sí. **Causa:** `net.ipv4.ip_forward` está en `0` (valor por defecto en Linux) o la cadena `FORWARD` de `nftables`/`iptables`/`firewalld` bloquea el paso. **Solución:** Verificar `sysctl net.ipv4.ip_forward` y las reglas de firewall locales (`sudo nft list ruleset`).
3. **`ss -tuln` no muestra nombres de procesos ni PIDs:** Ejecutar `ss` sin `sudo` impide leer los descriptores de otros usuarios en `/proc/<pid>/fd`. **Solución:** Anteponer siempre `sudo ss -tulnp`.
4. **Uso de `>` en lugar de `>>` sobre configuraciones críticas:** Redirigir con `>` trunca el archivo destino a 0 bytes antes de ejecutar el comando. **Solución:** Para añadir líneas como root de forma segura, utilizar `echo "linea" | sudo tee -a /etc/archivo.conf`.
5. **Pérdida de configuración de red al reiniciar:** Aplicar cambios solo con `ip addr add` o `ip route add` modifica exclusivamente la memoria del kernel. **Solución:** Persistir siempre con `nmcli` (Rocky/RHEL) o `/etc/netplan/*.yaml` + `sudo netplan apply` (Ubuntu).

---

## Checklist de Dominio y Verificación Rápida

- [ ] Distingues el rol de `/etc`, `/var/log`, `/dev`, `/proc` y `/sys` dentro del estándar FHS.
- [ ] Combinas `grep`, `awk`, `sort`, `uniq` y redirecciones `2>/dev/null` o `2>&1` para auditar registros extensos.
- [ ] Calculas y aplicas permisos octales (`600`, `644`, `750`, `2770`) comprendiendo la diferencia entre archivos y directorios y el efecto del bit SGID.
- [ ] Inspeccionas interfaces, vecinos ARP, rutas y sockets activos usando `ip` y `ss` en lugar de utilidades obsoletas.
- [ ] Activas `ip_forward`, configuras perfiles persistentes con `nmcli`, capturas tráfico filtrado con `tcpdump -nn` y administras servicios con `systemctl` y `journalctl`.
