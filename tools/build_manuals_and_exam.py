# -*- coding: utf-8 -*-
r"""
Generador de manuales técnicos y banco de examen CCNA para NetworkStudio
"""

import os
import json

BASE_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "content")
MANUALS_DIR = os.path.join(BASE_DIR, "manuals")
EXAMS_DIR = os.path.join(BASE_DIR, "exams")

os.makedirs(MANUALS_DIR, exist_ok=True)
os.makedirs(EXAMS_DIR, exist_ok=True)

# 1. Manuales
MANUALS = [
    {
        "filename": "fundamentos-redes-ip.md",
        "title": "Fundamentos de Redes IP: De Capa Física a Enrutamiento",
        "category": "Fundamentos",
        "description": "Manual integral de ingeniería sobre arquitectura de redes, modelos OSI y TCP/IP, Ethernet, direccionamiento IPv4, cálculo VLSM y conmutación de paquetes.",
        "readTimeMinutes": 35,
        "content": r"""# Manual Completo de Fundamentos de Redes IP

## 1. El Modelo de Referencia OSI y el Modelo TCP/IP

La comunicación de datos a través de una red informática se rige por arquitecturas de capas. Una arquitectura en capas permite la modularidad, donde cada nivel resuelve un conjunto específico de problemas y ofrece servicios a la capa superior mediante interfaces estandarizadas.

### Comparativa de Capas OSI vs TCP/IP

```text
[ Modelo OSI (7 Capas) ]                   [ Modelo TCP/IP (4/5 Capas) ]
7. Aplicación                              5. Aplicación (HTTP, DNS, SSH, BGP, OSPF)
6. Presentación (Cifrado, Formato)          
5. Sesión (Diálogos de conexión)            
4. Transporte (TCP, UDP)                   4. Transporte (TCP, UDP)
3. Red (IP, ICMP, ARP)                     3. Internet / Red (IPv4, IPv6, ICMP)
2. Enlace de Datos (Ethernet, Wi-Fi)       2. Enlace de Datos (Ethernet, 802.11, PPP)
1. Física (Cables, Señales, Bits)          1. Física (Cobre UTP, Fibra Óptica, RF)
```

### Encapsulación y Unidades de Datos de Protocolo (PDU)
A medida que la información desciende desde la aplicación del usuario hacia el medio físico:
1. **Datos (Data)**: Carga útil generada por la aplicación (ej. una petición HTTP `GET /index.html`).
2. **Segmento (Segment - Capa 4)**: Se agrega la cabecera TCP o UDP con los puertos de origen y destino.
3. **Paquete (Packet - Capa 3)**: Se encapsula el segmento con la cabecera IP que contiene las direcciones IP de origen y destino.
4. **Trama (Frame - Capa 2)**: Se agrega la cabecera de enlace (direcciones MAC de origen y destino) y la cola FCS (Frame Check Sequence con CRC32 para detección de errores).
5. **Bits (Capa 1)**: La trama se codifica en impulsos eléctricos, destellos de luz o frecuencias de radio.

---

## 2. Ethernet y la Capa de Enlace de Datos (IEEE 802.3)

Ethernet es el estándar omnipresente para redes de área local cableadas (LAN).

### Formato de la Trama Ethernet II
```text
[ Preámbulo (7 B) + SFD (1 B) ] [ MAC Destino (6 B) ] [ MAC Origen (6 B) ] [ Type (2 B) ] [ Payload (46 - 1500 B) ] [ FCS (4 B) ]
```
- **Dirección MAC (Media Access Control)**: Identificador físico de 48 bits (6 bytes) grabado en la tarjeta de red (NIC).
  - Los primeros 24 bits representan el **OUI (Organizationally Unique Identifier)** asignado al fabricante por el IEEE.
  - Los últimos 24 bits son asignados de forma exclusiva por el fabricante.
  - Ejemplo: `00:1A:2B:3C:4D:5E`.
- **Campo EtherType**: Identifica el protocolo de capa de red contenido en la carga útil.
  - `0x0800`: IPv4
  - `0x86DD`: IPv6
  - `0x0806`: ARP (Address Resolution Protocol)

### Conmutación y la Tabla CAM
Los switches Ethernet operan en capa 2 examinando la dirección **MAC de origen** para aprender dinámicamente en qué puerto físico reside cada dispositivo, guardándolo en la tabla **CAM (Content Addressable Memory)**. Cuando deben reenviar una trama:
- Si la MAC de destino está en la tabla CAM, la conmutan exclusivamente por ese puerto (**Unicast Forwarding**).
- Si la MAC de destino no existe en la tabla (*Unknown Unicast*) o es de difusión (`FF:FF:FF:FF:FF:FF`), la inundan por todos los puertos excepto por el que entró (**Flooding**).

---

## 3. Direccionamiento IPv4 y Subnetting

El protocolo IPv4 (RFC 791) utiliza direcciones lógicas de **32 bits**, divididas en 4 octetos expresados en formato decimal con puntos (ej. `192.168.10.1`).

### Estructura de una Dirección IPv4
Toda dirección IPv4 contiene dos componentes:
$$\text{Dirección IP} = [\text{Porción de Red}] + [\text{Porción de Host}]$$

La **Máscara de Subred** es una secuencia ininterrumpida de bits `1` seguidos de bits `0`. Los bits en `1` fijan la porción de red; los bits en `0` definen el espacio para enumerar hosts.

### Cálculo de Subredes: Las Fórmulas de Oro
Para una máscara que toma $n$ bits prestados de la porción de host:
- Número de subredes utilizables: $2^n$
- Número de hosts utilizables por subred: $2^h - 2$ (donde $h$ es el número de bits en 0, restando la dirección de red y la de broadcast).

### Rango de Direcciones Privadas (RFC 1918)
- **Clase A**: `10.0.0.0` a `10.255.255.255` (`10.0.0.0/8`, 16.7 millones de hosts).
- **Clase B**: `172.16.0.0` a `172.31.255.255` (`172.16.0.0/12`, 16 bloques /16).
- **Clase C**: `192.168.0.0` a `192.168.255.255` (`192.168.0.0/16`, 256 bloques /24).

---

## 4. Capa de Transporte: TCP vs UDP

| Característica | TCP (Transmission Control Protocol) | UDP (User Datagram Protocol) |
|---|---|---|
| **Orientación a conexión** | Sí (Handshake de 3 vías: SYN, SYN-ACK, ACK) | No (Sin conexión previa, envía directamente) |
| **Confiabilidad** | Sí (Acuses de recibo ACK, retransmisiones automáticas) | No (Mejor esfuerzo - Best-effort) |
| **Control de flujo** | Sí (Ventana deslizante - Window Size) | No |
| **Sobrecarga de encabezado** | 20 bytes mínimos (hasta 60 con opciones) | 8 bytes fijos |
| **Casos de uso** | Web (HTTP/HTTPS), SSH, FTP, BGP, descargas críticas | Voz (VoIP), Video streaming, DNS, DHCP, SNMP |

---

## 5. El Proceso de Enrutamiento IP

Cuando una estación de trabajo quiere comunicarse con otro equipo:
1. Compara su propia IP y máscara con la IP destino mediante una operación lógica **AND**.
2. Si el destino está en su misma subred, utiliza **ARP** para obtener la MAC del host y le envía la trama directamente.
3. Si el destino está en una subred diferente, envía la trama a la dirección MAC de su **Default Gateway (Router)**.
4. El router recibe la trama, verifica el FCS, retira la cabecera Ethernet de capa 2 y examina la IP de destino en su tabla de enrutamiento.
5. El router busca el **Longest Prefix Match** (prefijo más específico), decrementa el campo **TTL (Time to Live)** en 1, genera un nuevo encabezado de capa 2 con la MAC del siguiente salto y transmite el paquete.
"""
    },
    {
        "filename": "primeros-pasos-fortigate.md",
        "title": "Primeros Pasos con Fortinet FortiGate: Configuración y Políticas",
        "category": "Seguridad de Redes",
        "description": "Manual práctico para administradores de seguridad: interfaz gráfica y CLI de FortiOS 7.x, arquitectura de interfaces, enrutamiento estático, políticas de firewall y NAT.",
        "readTimeMinutes": 30,
        "content": r"""# Manual Técnico: Primeros Pasos con Fortinet FortiGate

## 1. Arquitectura de FortiOS y Modos de Operación

Los firewalls de nueva generación (**NGFW**) FortiGate de Fortinet operan bajo el sistema operativo **FortiOS**, acelerado por chips de hardware propietarios:
- **Network Processors (NP)**: Aceleran el reenvío de tráfico de red y cifrado IPsec en hardware (FastPath).
- **Content Processors (CP)**: Aceleran la inspección criptográfica SSL/TLS y el análisis de firmas antivirus e IPS.
- **Security Processors (SPU / SOC)**: Combinan CPU y procesadores de seguridad en un único silicio para equipos de acceso.

### Modos de Despliegue:
1. **Modo NAT / Route (Predeterminado)**: El FortiGate actúa como un router de capa 3 con interfaces en diferentes subredes lógicas, realizando enrutamiento e inspección entre zonas.
2. **Modo Transparente (Transparent Mode)**: El FortiGate se inserta en un segmento existente como un puente (bridge) de capa 2 sin modificar las IPs de los routers ni de los servidores.

---

## 2. Acceso Inicial a la Consola y CLI

Por defecto de fábrica, el FortiGate posee la dirección IP **`192.168.1.99`** en el puerto `port1` (o interfaz `mgmt` o `internal`) con máscara `255.255.255.0`.
- **Usuario predeterminado**: `admin`
- **Contraseña predeterminada**: vacía (en blanco). En el primer inicio, FortiOS exige obligatoriamente asignar una contraseña nueva.

### Comandos Esenciales de CLI de FortiOS
A diferencia de Cisco IOS, la jerarquía de comandos de FortiOS se basa en bloques de configuración (`config`, `edit`, `set`, `end`):

```fortigate
# Ver configuración activa completa
get system status
show system interface

# Configurar IP y protocolos de acceso en una interfaz
config system interface
    edit "port1"
        set mode static
        set ip 192.168.1.99 255.255.255.0
        set allowaccess ping https ssh http
        set alias "LAN_ADMIN"
    next
end
```

---

## 3. Interfaces y Zonas de Red

FortiOS organiza las interfaces lógicas para aplicar el principio de menor privilegio:
- **Interfaces Físicas**: Puertos RJ-45 o SFP+ (ej. `port1`, `port2`).
- **Interfaces VLAN**: Subinterfaces 802.1Q asociadas a un puerto físico padre.
- **Zonas de Seguridad (Zones)**: Agrupaciones lógicas de múltiples interfaces que comparten las mismas políticas de seguridad (ej. agrupar `port3` y `port4` en la zona `DMZ_SERVIDORES`).

```fortigate
config system zone
    edit "ZONA_USUARIOS"
        set interface "port2" "port3"
    next
end
```

---

## 4. Enrutamiento Estático en FortiOS

Para que el FortiGate alcance Internet a través de un módem o router de proveedor:

```fortigate
config router static
    edit 1
        set dst 0.0.0.0 0.0.0.0
        set gateway 203.0.113.1
        set device "port1"
    next
end
```

Verificación en la consola:
```fortigate
get router info routing-table all
execute ping 8.8.8.8
```

---

## 5. Políticas de Firewall y NAT

En FortiOS, **todo el tráfico entre interfaces está denegado por defecto** (mediante la regla implícita `Implicit Deny`). Para que el tráfico fluya, es obligatorio crear una política explícita de firewall.

### Anatomía de una Política de Firewall:
Una política en FortiGate requiere definir:
1. Interfaz de entrada (**Incoming Interface**).
2. Interfaz de salida (**Outgoing Interface**).
3. Dirección de origen (**Source Address** - Objeto de dirección).
4. Dirección de destino (**Destination Address**).
5. Horario (**Schedule** - normalmente `always`).
6. Servicio (**Service** - ej. `HTTP`, `HTTPS`, `DNS` o `ALL`).
7. Acción (**Action**: `accept` o `deny`).
8. Traducción de direcciones (**NAT**: activar para salida a Internet).

```fortigate
! 1. Crear el objeto de red para la subred interna
config firewall address
    edit "LAN_CORPORATIVA"
        set subnet 192.168.10.0 255.255.255.0
    next
end

! 2. Crear la política de salida a Internet con NAT activado
config firewall policy
    edit 1
        set name "Salida_Internet_LAN"
        set srcintf "port2"
        set dstintf "port1"
        set srcaddr "LAN_CORPORATIVA"
        set dstaddr "all"
        set action accept
        set schedule "always"
        set service "ALL"
        set nat enable
    next
end
```

---

## 6. Monitoreo y Diagnóstico con FortiView

- **FortiView**: Consola visual de telemetría en tiempo real que muestra orígenes, destinos, aplicaciones, consumo de ancho de banda y amenazas detectadas.
- **Registro de Tráfico (Log & Report)**: Registro detallado de cada sesión permitida o bloqueada por las políticas de firewall.
- **Sniffer de paquetes en CLI**:
  ```fortigate
  diagnose sniffer packet any "host 8.8.8.8 and icmp" 4 0 l
  diagnose debug flow filter addr 192.168.10.50
  diagnose debug flow show console enable
  diagnose debug enable
  ```
"""
    },
    {
        "filename": "comandos-esenciales-linux.md",
        "title": "Comandos Esenciales de GNU/Linux para Ingenieros de Redes",
        "category": "Sistemas Operativos",
        "description": "Guía práctica de terminal Linux (Ubuntu / Rocky Linux): manipulación del sistema de archivos, permisos octales, administración de procesos, systemd, gestión de red con ip/nmcli y SSH.",
        "readTimeMinutes": 30,
        "content": r"""# Manual de Comandos Esenciales de GNU/Linux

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
"""
    },
    {
        "filename": "diseno-redes-proveedor.md",
        "title": "Diseño de Redes de Proveedor de Servicios: Fundamentos de MPLS y BGP",
        "category": "Service Provider",
        "description": "Manual introductorio a la arquitectura de Carrier Networks (CCNP 350-501 SPCOR): conmutación por etiquetas MPLS, routers P y PE, VRF-lite, BGP de frontera y principios de L3VPN.",
        "readTimeMinutes": 35,
        "content": r"""# Manual Técnico: Diseño de Redes de Proveedor (Service Provider)

## 1. La Arquitectura de una Red de Telecomunicaciones (Carrier Core)

Las redes de los proveedores de servicios (ISPs y operadoras de telecomunicaciones) difieren radicalmente de las redes de campus empresarial. Un proveedor debe transportar el tráfico de **miles de clientes corporativos diferentes** sobre una única infraestructura física compartida, garantizando que el tráfico de una empresa sea 100% invisible para las demás y ofreciendo acuerdos de nivel de servicio (**SLA**) estrictos.

```text
[ Red Cliente A ] ---> [ PE 1 ] =================================== [ PE 2 ] ---> [ Red Cliente A ]
                       /      \                                     /      \
                      /        \     Núcleo MPLS de Alta Velocidad /        \
[ Red Cliente B ] ---+          [ P 1 ] ------------------ [ P 2 ] +          +--> [ Red Cliente B ]
```

### Roles de Dispositivos en la Red del Proveedor:
1. **CE (Customer Edge)**: Router o switch situado en las instalaciones del cliente. No tiene conocimiento de MPLS ni de la red interna del ISP; solo intercambia rutas con el proveedor mediante una ruta estática, BGP o un protocolo IGP.
2. **PE (Provider Edge)**: Router de borde del ISP conectado físicamente a los CEs de los clientes. Es el equipo más complejo: ejecuta **VRF (Virtual Routing and Forwarding)** para aislar a cada cliente, asigna etiquetas MPLS de servicio e intercambia rutas con otros PEs mediante **MP-BGP (Multiprotocol BGP)**.
3. **P (Provider Core Router)**: Routers situados en el núcleo ultra-rápido del ISP. **No tienen rutas de los clientes ni tablas de enrutamiento de Internet completas**. Su única tarea es conmutar paquetes a velocidades de terabits basándose exclusivamente en **etiquetas MPLS** (Label Swapping).

---

## 2. Conmutación por Etiquetas: MPLS (Multi-Protocol Label Switching)

El enrutamiento IP tradicional requiere que cada router intermedio examine la cabecera IP completa de 20 bytes y busque el prefijo más largo en una tabla de rutas gigantesca. **MPLS (RFC 3031)** acelera y flexibiliza esto anteponiendo una pequeña **etiqueta de 32 bits (4 bytes)** delante del paquete IP.

### Estructura de la Etiqueta MPLS (Shim Header):
```text
 0                   1                   2                   3
 0 1 2 3 4 5 6 7 8 9 0 1 2 3 4 5 6 7 8 9 0 1 2 3 4 5 6 7 8 9 0 1
+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+
|                Label (20 bits)        | TC/Exp |S|  TTL (8 b) |
+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+
```
- **Label (20 bits)**: Valor numérico de la etiqueta (rango de 0 a 1,048,575). Determina el camino de reenvío (**LSP - Label Switched Path**).
- **TC / EXP (Traffic Class - 3 bits)**: Utilizado para Calidad de Servicio (QoS), equivalente a los bits CoS o IP Precedence.
- **S (Bottom of Stack - 1 bit)**: Indica si es la última etiqueta de la pila (`1`) o si hay etiquetas anidadas adicionales debajo (`0`).
- **TTL (Time to Live - 8 bits)**: Previene bucles infinitos de conmutación.

### Operaciones MPLS:
- **Push**: El router PE de entrada recibe un paquete IP estándar e inserta una o más etiquetas MPLS.
- **Swap**: Los routers P del núcleo reemplazan la etiqueta entrante por una nueva etiqueta saliente consultando la tabla **LFIB (Label Forwarding Information Base)**.
- **Pop**: El penúltimo router o el router PE de salida retira la etiqueta MPLS para entregar el paquete IP nativo al cliente (**PHP - Penultimate Hop Popping**).

---

## 3. Aislamiento de Clientes con VRF (Virtual Routing and Forwarding)

**VRF** es el equivalente en capa 3 a lo que las VLANs son en capa 2: permite que un único router físico mantenga **múltiples tablas de enrutamiento completamente independientes y aisladas**. 

Esto significa que el Cliente A y el Cliente B pueden utilizar exactamente el mismo direccionamiento IP privado (`192.168.1.0/24`) en sus sedes sin que se produzca ningún conflicto ni fuga de paquetes.

```cisco
! Configuración de VRF en un Router Cisco PE
Router(config)# ip vrf CLIENTE_BANCO
Router(config-vrf)# rd 65000:100          ! Route Distinguisher (identificador único de 64 bits)
Router(config-vrf)# route-target export 65000:100
Router(config-vrf)# route-target import 65000:100

Router(config)# interface GigabitEthernet0/0/1
Router(config-if)# description Enlace hacia Sede Banco
Router(config-if)# ip vrf forwarding CLIENTE_BANCO
Router(config-if)# ip address 10.1.1.1 255.255.255.252
```

---

## 4. Fundamentos de BGP (Border Gateway Protocol)

BGP (RFC 4271) es el protocolo de enrutamiento de vector de caminos (**Path Vector**) que hace funcionar la Internet global, interconectando decenas de miles de **Sistemas Autónomos (AS)**.

- **eBGP (External BGP)**: Se establece entre routers pertenecientes a diferentes Sistemas Autónomos (ej. entre tu empresa con AS 65001 y tu ISP con AS 3356). La Distancia Administrativa por defecto es **20**. Exige que los routers sean vecinos directos en capa 3 (TTL=1).
- **iBGP (Internal BGP)**: Se establece entre routers dentro del mismo Sistema Autónomo (ej. entre routers PE del mismo ISP). Su Distancia Administrativa es **200**. Requiere una malla completa (*Full Mesh*) o el uso de **Route Reflectors (RR)** para prevenir bucles de enrutamiento.

### Los Atributos de Camino de BGP (Path Attributes)
A diferencia de OSPF (que solo mira el ancho de banda), BGP toma decisiones evaluando una rica lista de atributos configurables por políticas de negocio:
1. **Weight**: Propietario de Cisco, de ámbito estrictamente local en el router (mayor es mejor).
2. **Local Preference**: Comunica a todo el AS qué enlace de salida preferir hacia el exterior (mayor es mejor; valor por defecto 100).
3. **Originate**: Prefiere rutas originadas localmente en el propio router.
4. **AS-Path**: Prefiere el camino que atraviese el **menor número de Sistemas Autónomos**.
5. **Origin Code**: IGP (`i`) es preferido sobre Exterior (`e`) e Incompleto (`?`).
6. **MED (Multi-Exit Discriminator)**: Sugiere al AS vecino cuál de sus enlaces de entrada preferir (menor es mejor).
7. **eBGP sobre iBGP**: Prefiere rutas aprendidas por eBGP sobre las aprendidas internamente.

---

## 5. El Futuro: Segment Routing (SR)

Tradicionalmente, MPLS requería que operaran simultáneamente tres protocolos diferentes: un IGP (OSPF/IS-IS) para conectividad IP, **LDP (Label Distribution Protocol)** para distribuir etiquetas y **RSVP-TE** para ingeniería de tráfico.

**Segment Routing (SR)** moderniza y simplifica las redes de proveedor eliminando LDP y RSVP:
- El propio protocolo IGP (OSPF o IS-IS) distribuye directamente las etiquetas (denominadas **Segment IDs - SIDs**).
- Opera bajo el paradigma de enrutamiento por origen (*Source Routing*): el router de entrada codifica toda la lista de saltos requeridos directamente en la cabecera del paquete, permitiendo que el núcleo permanezca completamente libre de estado (*Stateless Core*).
"""
    }
]

# 2. Banco de Examen CCNA de 15 Preguntas
EXAM_DATA = {
    "title": "Examen de Simulación CCNA 200-301 v1.1",
    "description": "Simulador oficial de práctica con 15 preguntas de nivel real Cisco CCNA, cubriendo los 6 dominios del examen con explicaciones técnicas detalladas y desglose porcentual.",
    "durationMinutes": 30,
    "passingScore": 825,
    "maxScore": 1000,
    "domains": [
        {"id": "1.0", "name": "Network Fundamentals", "weight": 20},
        {"id": "2.0", "name": "Network Access", "weight": 20},
        {"id": "3.0", "name": "IP Connectivity", "weight": 25},
        {"id": "4.0", "name": "IP Services", "weight": 10},
        {"id": "5.0", "name": "Security Fundamentals", "weight": 15},
        {"id": "6.0", "name": "Automation and Programmability", "weight": 10}
    ],
    "questions": [
        {
            "id": 1,
            "domain": "1.0",
            "question": "¿Cuál es la dirección de broadcast correspondiente a la subred en la que reside el host con dirección IP 172.20.138.45/20?",
            "options": [
                "172.20.143.255",
                "172.20.138.255",
                "172.20.159.255",
                "172.20.128.255"
            ],
            "answer": 0,
            "explanation": "La máscara /20 equivale a 255.255.240.0. El tercer octeto avanza en saltos de 256 - 240 = 16. Los múltiplos de 16 cercanos a 138 son 128 (16*8) y 144 (16*9). La subred de red es 172.20.128.0/20 y su dirección de broadcast es 172.20.143.255."
        },
        {
            "id": 2,
            "domain": "1.0",
            "question": "¿Qué tipo de dirección IPv6 se identifica por tener el prefijo fe80::/10 y solo ser válida y única dentro del enlace físico local?",
            "options": [
                "Link-Local Unicast",
                "Global Unicast",
                "Unique Local (ULA)",
                "Multicast Solicitado"
            ],
            "answer": 0,
            "explanation": "Las direcciones Link-Local residen en el bloque fe80::/10 (fe80:: a febf::) y son obligatorias en cada interfaz IPv6 para la comunicación local entre vecinos (NDP, OSPFv3) y no se enrutan más allá del router."
        },
        {
            "id": 3,
            "domain": "2.0",
            "question": "Un administrador conecta dos switches Catalyst mediante dos cables GigabitEthernet y configura 'channel-group 1 mode desirable' en el Switch A. ¿Qué modo debe configurarse en el Switch B para que se forme con éxito un EtherChannel bajo el protocolo PAgP?",
            "options": [
                "auto o desirable",
                "active o passive",
                "on exclusivamente",
                "passive exclusivamente"
            ],
            "answer": 0,
            "explanation": "PAgP es el protocolo propietario de Cisco que utiliza los modos 'auto' y 'desirable'. Un extremo en modo 'desirable' (que busca activamente negociar) formará canal si el otro extremo está en 'auto' o 'desirable'."
        },
        {
            "id": 4,
            "domain": "2.0",
            "question": "En el protocolo Spanning Tree IEEE 802.1D / 802.1w, ¿cuál es el criterio determinante para elegir el Root Bridge en caso de que todos los switches tengan la misma prioridad predeterminada de 32768?",
            "options": [
                "La dirección MAC de la placa base más baja.",
                "La dirección IP más alta configurada en la VLAN 1.",
                "El switch con mayor tiempo de encendido continuo (uptime).",
                "El switch con la mayor cantidad de puertos GigabitEthernet activos."
            ],
            "answer": 0,
            "explanation": "El Bridge ID está compuesto por Prioridad (2 bytes) + Dirección MAC (6 bytes). Ante un empate de prioridad, el switch con la dirección MAC numéricamente más baja se convierte en el Root Bridge."
        },
        {
            "id": 5,
            "domain": "2.0",
            "question": "¿Cuál es la función del comando 'spanning-tree portfast' aplicado a un puerto de switch de acceso?",
            "options": [
                "Hace que el puerto pase inmediatamente del estado Blocking al estado Forwarding sin esperar los temporizadores de Listening y Learning.",
                "Duplica la velocidad del puerto de 100 Mbps a 1000 Mbps.",
                "Deshabilita la negociación DTP y fuerza el modo troncal.",
                "Protege al switch contra ataques de bucles de broadcast bloqueando todas las BPDUs."
            ],
            "answer": 0,
            "explanation": "PortFast permite que interfaces conectadas a dispositivos finales (PCs, servidores, impresoras) alcancen el estado Forwarding de forma instantánea, evitando demoras de 30 segundos que causarían caídas en peticiones DHCP."
        },
        {
            "id": 6,
            "domain": "3.0",
            "question": "Un router recibe un paquete con dirección IP de destino 10.1.1.65. En su tabla de enrutamiento existen las siguientes 4 rutas:\n1) 10.1.1.0/24 vía 192.168.1.1 [110/20]\n2) 10.1.1.64/28 vía 192.168.1.2 [1/0]\n3) 10.1.1.64/26 vía 192.168.1.3 [90/3000]\n4) 0.0.0.0/0 vía 192.168.1.4 [1/0]\n¿Cuál ruta utilizará el router para reenviar el paquete?",
            "options": [
                "La ruta 2 (10.1.1.64/28)",
                "La ruta 3 (10.1.1.64/26)",
                "La ruta 1 (10.1.1.0/24)",
                "La ruta 4 (Ruta por defecto)"
            ],
            "answer": 0,
            "explanation": "Se aplica la regla del prefijo más largo (Longest Prefix Match). La máscara /28 abarca desde 10.1.1.64 hasta 10.1.1.79 y es el prefijo más específico (/28 > /26 > /24 > /0) que contiene a 10.1.1.65."
        },
        {
            "id": 7,
            "domain": "3.0",
            "question": "En una red Ethernet compartida donde operan 4 routers bajo OSPFv2, ¿a qué dirección multicast envían sus paquetes Link-State Update (LSU) los routers con rol DROther?",
            "options": [
                "224.0.0.6",
                "224.0.0.5",
                "224.0.0.1",
                "224.0.0.10"
            ],
            "answer": 0,
            "explanation": "Los routers DROther transmiten sus LSUs exclusivamente a la dirección 224.0.0.6 (AllDRouters) para ser procesadas por el DR y el BDR. El DR luego reenvía la actualización al resto de los routers utilizando 224.0.0.5."
        },
        {
            "id": 8,
            "domain": "3.0",
            "question": "¿Cuál es la Distancia Administrativa predeterminada de una ruta aprendida mediante EIGRP interno en Cisco IOS?",
            "options": [
                "90",
                "110",
                "120",
                "1"
            ],
            "answer": 0,
            "explanation": "La Distancia Administrativa de EIGRP interno es 90 (EIGRP externo es 170, OSPF es 110, RIP es 120 y estática es 1)."
        },
        {
            "id": 9,
            "domain": "3.0",
            "question": "En HSRPv2, ¿cuál es la dirección MAC virtual asignada cuando se configura el grupo HSRP número 10 (standby 10 ip 192.168.1.1)?",
            "options": [
                "0000.0c9f.f00a",
                "0000.0c07.ac0a",
                "0000.5e00.010a",
                "0007.b400.010a"
            ],
            "answer": 0,
            "explanation": "HSRPv2 utiliza el formato 0000.0c9f.fXXX, donde XXX es el número de grupo en hexadecimal. El decimal 10 equivale a '00a' en hexadecimal (0000.0c9f.f00a). (En HSRPv1 habría sido 0000.0c07.ac0a)."
        },
        {
            "id": 10,
            "domain": "4.0",
            "question": "¿Qué comando es obligatorio configurar en la interfaz LAN de un router para que los broadcasts DHCPDISCOVER de los clientes sean reenviados como paquetes unicast hacia un servidor DHCP ubicado en otra subred?",
            "options": [
                "ip helper-address <IP-Servidor>",
                "ip dhcp relay enable",
                "ip forward-protocol dhcp",
                "ip dhcp-server remote <IP>"
            ],
            "answer": 0,
            "explanation": "El comando 'ip helper-address' colocado en la interfaz de cara a los clientes convierte los broadcasts DHCP (UDP 67) en paquetes unicast dirigidos a la IP del servidor DHCP especificado."
        },
        {
            "id": 11,
            "domain": "4.0",
            "question": "¿Cuál es la severidad del mensaje Syslog %SYS-5-CONFIG_I: Configured from console by admin on vty0?",
            "options": [
                "Nivel 5 (Notice)",
                "Nivel 3 (Error)",
                "Nivel 1 (Alert)",
                "Nivel 6 (Informational)"
            ],
            "answer": 0,
            "explanation": "En la estructura de logs de Cisco '%FACILITY-SEVERITY-MNEMONIC', el dígito entre guiones indica el nivel de severidad. Un 5 corresponde a 'Notice' (evento normal pero significativo)."
        },
        {
            "id": 12,
            "domain": "5.0",
            "question": "¿Qué modo de violación de Port Security descarta el tráfico no autorizado, incrementa el contador de violaciones, envía un mensaje Syslog, pero NO apaga el puerto del switch?",
            "options": [
                "Restrict",
                "Protect",
                "Shutdown",
                "Disable"
            ],
            "answer": 0,
            "explanation": "El modo 'Restrict' descarta el tráfico no autorizado y genera registros de alerta (Syslog/SNMP) sin colocar el puerto en estado err-disabled. 'Protect' descarta silenciosamente sin avisar, y 'Shutdown' apaga el puerto."
        },
        {
            "id": 13,
            "domain": "5.0",
            "question": "Al aplicar una Lista de Control de Acceso (ACL) extendida para proteger un servidor de base de datos SQL (TCP 1433), ¿en qué lugar de la red debe aplicarse según las recomendaciones de mejores prácticas de Cisco?",
            "options": [
                "Lo más cerca posible del origen del tráfico en dirección IN.",
                "Lo más cerca posible del destino en dirección OUT.",
                "En el switch de distribución central en modo puente.",
                "En el gateway de Internet exclusivamente."
            ],
            "answer": 0,
            "explanation": "Las ACLs extendidas filtran por IP origen, destino y puerto específico. Deben ubicarse lo más cerca posible del origen para eliminar el tráfico no deseado antes de que consuma ancho de banda en los enlaces troncales y WAN."
        },
        {
            "id": 14,
            "domain": "6.0",
            "question": "En una arquitectura SDN moderna con Cisco DNA Center, ¿cómo se clasifica la API utilizada por un script de Python para consultar el inventario de dispositivos mediante peticiones HTTPS GET?",
            "options": [
                "Northbound API",
                "Southbound API",
                "Eastbound API",
                "Underlay API"
            ],
            "answer": 0,
            "explanation": "Las Northbound APIs (hacia el norte) conectan al controlador SDN con aplicaciones externas, scripts y orquestadores. Las Southbound APIs conectan al controlador con los switches y routers físicos subordinados."
        },
        {
            "id": 15,
            "domain": "6.0",
            "question": "¿Cuál es la característica principal de Ansible que lo diferencia de Puppet y Chef en la automatización de infraestructura de redes?",
            "options": [
                "Es Agentless (no requiere instalar ningún software en los routers o switches gestionados).",
                "Utiliza el modelo Pull donde el switch descarga su configuración cada 30 minutos.",
                "Requiere compilar los playbooks en binarios antes de ejecutarlos.",
                "Solo es compatible con sistemas operativos Microsoft Windows."
            ],
            "answer": 0,
            "explanation": "Ansible es 'Agentless': opera conectándose directamente a través de SSH o APIs nativas (NETCONF/RESTCONF) sin necesidad de instalar software o agentes residentes en los dispositivos de red."
        }
    ]
}

# Escribir manuales
print(f"Escribiendo {len(MANUALS)} manuales técnicos...")
for m in MANUALS:
    p = os.path.join(MANUALS_DIR, m["filename"])
    header = f"""---
title: "{m['title']}"
category: "{m['category']}"
description: "{m['description']}"
readTimeMinutes: {m['readTimeMinutes']}
---

"""
    with open(p, "w", encoding="utf-8") as f:
        f.write(header + m["content"].strip() + "\n")
    print(f"  ✓ {m['filename']}")

# Escribir examen
exam_path = os.path.join(EXAMS_DIR, "ccna-practice.json")
with open(exam_path, "w", encoding="utf-8") as f:
    json.dump(EXAM_DATA, f, indent=2, ensure_ascii=False)
print(f"✓ Examen CCNA generado con {len(EXAM_DATA['questions'])} preguntas en {exam_path}")
