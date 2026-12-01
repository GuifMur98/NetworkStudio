---
title: "Comandos Esenciales de GNU/Linux para Ingenieros de Redes"
order: 2
category: "Sistemas Operativos"
description: "Guía práctica de terminal Linux (Ubuntu / Rocky Linux): manipulación del sistema de archivos, permisos octales, administración de procesos, systemd, gestión de red con ip/nmcli y SSH."
readTimeMinutes: 30
---

# Manual de Comandos Esenciales de GNU/Linux

## 1. Estructura del Sistema de Archivos FHS

En Linux no existen unidades de disco con letras (`C:\`, `D:\`). Todos los dispositivos de almacenamiento, archivos y sockets virtuales se organizan bajo un árbol jerárquico único que nace en la raíz (`/`):

- `/bin` y `/usr/bin`: Binarios y comandos ejecutables fundamentales para todos los usuarios.
- `/sbin` y `/usr/sbin`: Comandos administrativos reservados para el superusuario `root`.
- `/etc`: Archivos de configuración de texto plano del sistema y servicios (ej. `/etc/network`, `/etc/ssh`).
- `/var`: Archivos de datos variables: logs del sistema (`/var/log`), bases de datos y colas de impresión.
- `/home`: Directorios personales de los usuarios regulares (ej. `/home/admin`).
- `/root`: Directorio personal exclusivo del usuario `root`.
- `/dev`: Nodos especiales que representan dispositivos físicos y virtuales (discos `/dev/sda`, terminales).
- `/proc` y `/sys`: Sistemas de archivos virtuales que exponen el estado en tiempo real del kernel y la memoria RAM.

---

## 2. Navegación y Manipulación de Archivos

```bash
# Directorio actual y listado detallado (con permisos, propietario y tamaño)
pwd
ls -la /etc

# Creación de carpetas jerárquicas
mkdir -p /opt/redes/backups

# Copia recursiva y movimiento de archivos
cp -r /var/log/syslog /opt/redes/backups/
mv /opt/redes/backups/syslog /opt/redes/backups/syslog.antiguo

# Búsqueda de archivos por nombre o modificación
find /etc -name "*.conf" 2>/dev/null
grep -rnw "192.168.1.1" /etc/
```

---

## 3. Permisos de Archivos y Notación Octal

Linux asigna permisos a tres niveles de entidades: **U**suario propietario (*User*), **G**rupo (*Group*) y **O**tros (*Others*):

| Permiso | Letra | Valor Binario | Valor Octal | Significado en Archivo | Significado en Directorio |
|---|---|---|---|---|---|
| Lectura | `r` | `100` | **4** | Ver el contenido del archivo | Listar archivos dentro de la carpeta (`ls`) |
| Escritura | `w` | `010` | **2** | Modificar el archivo | Crear o borrar archivos en la carpeta |
| Ejecución | `x` | `001` | **1** | Ejecutar como programa/script | Entrar y navegar la carpeta (`cd`) |

### Ejemplos Prácticos de `chmod` y `chown`:
```bash
# Asignar rwxr-xr-x (Propietario todo; Grupo y Otros solo lectura/ejecución)
chmod 755 script_backup.sh

# Asignar rw------- (Solo el propietario puede leer y escribir; esencial para llaves SSH privadas)
chmod 600 ~/.ssh/id_rsa

# Cambiar el usuario propietario y grupo
chown admin:administradores /opt/redes/ -R
```

---

## 4. Gestión de Redes Moderna: Suite `iproute2` y `nmcli`

Los comandos tradicionales `ifconfig` y `route` están obsoletos. El estándar moderno en Linux es la suite **`ip`** y NetworkManager:

```bash
# Ver direcciones IP y estado físico de los adaptadores
ip addr show
ip -br link show

# Asignar IP temporal a una interfaz
sudo ip addr add 192.168.10.50/24 dev eth0
sudo ip link set dev eth0 up

# Ver y modificar la tabla de enrutamiento
ip route show
sudo ip route add default via 192.168.10.1 dev eth0

# Inspeccionar puertos TCP/UDP abiertos y sockets activos (reemplazo de netstat)
ss -tulpn
```

### Configuración Persistente con NetworkManager (`nmcli`):
```bash
# Crear una conexión estática en eth0
nmcli con add type ethernet con-name "LAN_CORP" ifname eth0 ip4 192.168.10.50/24 gw4 192.168.10.1
nmcli con mod "LAN_CORP" ipv4.dns "8.8.8.8 1.1.1.1"
nmcli con up "LAN_CORP"
```

---

## 5. Control de Servicios con `systemd`

`systemd` es el administrador de sistema y servicios estándar en distribuciones como Ubuntu, Debian, Red Hat y Rocky Linux:

```bash
# Iniciar, detener y reiniciar un servicio
sudo systemctl start sshd
sudo systemctl stop nginx
sudo systemctl restart NetworkManager

# Habilitar un servicio para que inicie automáticamente con el sistema
sudo systemctl enable sshd

# Consultar el estado operativo detallado
sudo systemctl status sshd

# Inspeccionar los registros del diario del sistema (journald)
journalctl -u sshd -n 50 --no-pager
journalctl -f   # Seguir logs en tiempo real (similar a tail -f)
```

---

## 6. Acceso Remoto Seguro con Claves SSH

El acceso por contraseña es vulnerable a ataques de fuerza bruta. La mejor práctica de la industria es utilizar criptografía asimétrica de curvas elípticas:

```bash
# 1. Generar par de claves pública/privada Ed25519 en la máquina local
ssh-keygen -t ed25519 -C "admin@networkstudio"

# 2. Copiar la clave pública al servidor remoto
ssh-copy-id -i ~/.ssh/id_ed25519.pub usuario@192.168.10.20

# 3. Conectarse de forma instantánea sin contraseña
ssh usuario@192.168.10.20
```
