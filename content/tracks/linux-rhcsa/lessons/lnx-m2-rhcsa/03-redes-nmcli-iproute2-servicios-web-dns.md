---
title: "Redes Enterprise Linux: nmcli, iproute2, ss, Servidores Web TLS y DNS/DHCP"
order: 3
duration: 50
objectives:
  - "Configurar interfaces persistentes, rutas estáticas y DNS mediante NetworkManager (`nmcli`)."
  - "Inspeccionar sockets abiertos, tabla de ruteo y resolución con `ip a`, `ip r`, `ss -tulpn` y `dig`."
  - "Desplegar servicios de infraestructura reales en GNS3: Nginx/Apache con TLS autofirmado y DNS/DHCP (`dnsmasq`)."
examTopics: ["RHCSA-3.1", "RHCSA-3.2"]
lab: "lnx-22-nginx-tls-ss-troubleshooting"
quiz:
  - q: "¿Qué diferencia clave existe entre asignar una IP con 'ip addr add 10.0.0.10/24 dev eth0' frente a configurarla con 'nmcli con mod' + 'nmcli con up'?"
    options:
      - "ip addr add es volátil y desaparece al reiniciar; nmcli persiste la configuración en NetworkManager a través de reinicios"
      - "nmcli solo funciona para IPv6"
      - "ip addr add guarda automáticamente en /etc/fstab"
      - "Ambos persisten igual tras reiniciar"
    answer: 0
    explain: "iproute2 modifica el estado inmediato del kernel, mientras NetworkManager (nmcli) escribe perfiles persistentes."
  - q: "¿Qué combinación de flags en 'ss' muestra todos los sockets TCP y UDP en escucha con el nombre de proceso y puerto numérico?"
    options:
      - "ss -tulnp"
      - "ss -r"
      - "ss --flush"
      - "ping -c 4"
    answer: 0
    explain: "-t (TCP), -u (UDP), -l (Listening), -n (Numérico sin resolver DNS), -p (Proceso PID/nombre)."
  - q: "Para hacer permanente el enrutamiento IPv4 (IP Forwarding) entre dos NICs en un servidor Linux funcionando como router/gateway, ¿dónde debes declararlo?"
    options:
      - "/etc/sysctl.d/99-router.conf con net.ipv4.ip_forward = 1 (y aplicar con sysctl --system)"
      - "/etc/hosts"
      - "/etc/passwd"
      - "Solo en ~/.bashrc"
    answer: 0
    explain: "Escribir en /proc/sys se pierde al reiniciar; sysctl.d persiste parámetros del kernel."
  - q: "¿Qué servicio ligero en Linux permite entregar simultáneamente DHCPv4 (leases, gateway, DNS) y resolución DNS local para clientes VPCS en GNS3?"
    options:
      - "dnsmasq"
      - "cron"
      - "systemd-journald"
      - "rsyslog"
    answer: 0
    explain: "dnsmasq integra DNS forwarder/authoritative local + servidor DHCP muy compacto ideal para laboratorios y sucursales."
---
## Para qué sirve este tema

En un laboratorio realista de GNS3 (`noble-linux` o Rocky Linux) y en servidores de producción, un host Linux cumple funciones críticas de infraestructura: aloja servidores web **Nginx o Apache con TLS**, actúa como servidor **DHCP/DNS** para clientes de la LAN, o funciona como router/gateway entre segmentos. Para operar sin sorpresas tras un reinicio, es indispensable separar las herramientas de inspección y cambios efímeros en el kernel (`iproute2`, `ss`) de la gestión persistente mediante **NetworkManager (`nmcli`)** y parámetros del kernel (`sysctl.d`).

## 1. NetworkManager (`nmcli`) frente a `iproute2` (`ip`)

Un error clásico consiste en asignar una dirección IP con `ip addr add` y asumir que sobrevivirá al reinicio. El paquete `iproute2` modifica exclusivamente las estructuras en memoria del kernel, mientras que **NetworkManager** guarda perfiles de conexión persistentes en `/etc/NetworkManager/system-connections/` (formato keyfile en RHEL 9) o `/etc/netplan/` en Ubuntu.

| Tarea de red | Herramienta efímera (`iproute2`) | Herramienta persistente (`nmcli`) |
| :--- | :--- | :--- |
| **Asignar IPv4 y máscara** | `ip addr add 192.168.50.10/24 dev eth0` | `nmcli con mod eth0 ipv4.addresses 192.168.50.10/24 ipv4.method manual` |
| **Definir puerta de enlace** | `ip route add default via 192.168.50.1` | `nmcli con mod eth0 ipv4.gateway 192.168.50.1` |
| **Agregar ruta estática** | `ip route add 10.20.0.0/16 via 192.168.50.254` | `nmcli con mod eth0 +ipv4.routes "10.20.0.0/16 192.168.50.254"` |
| **Configurar servidores DNS** | Editar `/etc/resolv.conf` (sobrescrito por NM) | `nmcli con mod eth0 ipv4.dns "1.1.1.1 8.8.8.8"` |
| **Aplicar cambios en vivo** | Inmediato en RAM | Requiere `nmcli con up <nombre_conexion>` |

Observa el prefijo `+` en `+ipv4.routes` o `+ipv4.dns`: añade un elemento sin borrar los existentes, mientras que sin el signo `+` sobrescribe el valor anterior. Además, recuerda que el nombre del **perfil de conexión** (`nmcli con show`) puede diferir del nombre físico de la interfaz (`eth0`, `ens3`, `enp0s3`).

```bash
# Inspeccionar conexiones activas e interfaces
nmcli con show
nmcli device status

# Configurar perfil estático completo y reactivarlo
sudo nmcli con mod "eth0" ipv4.addresses 192.168.50.10/24 \
  ipv4.gateway 192.168.50.1 ipv4.dns "192.168.50.1 8.8.8.8" ipv4.method manual
sudo nmcli con mod "eth0" autoconnect yes
sudo nmcli con up "eth0"
```

## 2. Diagnóstico de Sockets, Enrutamiento y `sysctl`

Tras aplicar la red, valida sistemáticamente capa por capa: enlace e IP (`ip -br addr`), tabla de enrutamiento (`ip route`), puertos escuchando (`ss -tulnp`) y resolución de nombres (`dig` o `resolvectl status`). Si el servidor Linux debe reenviar paquetes entre dos interfaces como router o laboratorio NAT, es obligatorio activar el reenvío IPv4 de forma persistente en `/etc/sysctl.d/`:

```bash
# Verificación rápida de capa IP, rutas y sockets en escucha
ip -br addr
ip route show
ss -tulnp

# Habilitar IPv4 forwarding de forma permanente
echo "net.ipv4.ip_forward = 1" | sudo tee /etc/sysctl.d/99-router.conf
sudo sysctl --system
sysctl net.ipv4.ip_forward
```

Cuando `ss -tulnp` muestra `127.0.0.1:80` o `[::1]:443`, el servicio solo acepta conexiones locales; para atender clientes en la LAN debe enlazar `0.0.0.0:80` (`*:80`) o la IP específica de la interfaz de red.

## 3. Servicios Web con TLS y DNS/DHCP (`dnsmasq` y `firewalld`)

Para desplegar rápidamente un servidor web HTTPS de laboratorio con Nginx o Apache, genera un par clave/certificado X.509 autofirmado con `openssl`, configura el bloque `server` escuchando en `443 ssl`, permite el tráfico en `firewalld` y valida el handshake TLS con `curl -vk`:

```bash
# Generar certificado autofirmado RSA 2048 válido por 365 días
sudo openssl req -x509 -nodes -days 365 -newkey rsa:2048 \
  -keyout /etc/ssl/private/lab.key \
  -out /etc/ssl/certs/lab.crt \
  -subj "/CN=web.lab.local"

# Abrir puertos web en firewalld de forma persistente
sudo firewall-cmd --permanent --add-service=http
sudo firewall-cmd --permanent --add-service=https
sudo firewall-cmd --reload

# Validar respuesta HTTPS y certificado presentado
curl -vk https://192.168.50.10
```

En topologías GNS3 con clientes ligeros (VPCS), **`dnsmasq`** simplifica la entrega simultánea de DHCPv4 y DNS local. Basta con declarar `interface=eth0`, el rango `dhcp-range=192.168.50.100,192.168.50.200,12h`, `dhcp-option=3,192.168.50.1` (gateway) y registros locales `address=/web.lab.local/192.168.50.10` en `/etc/dnsmasq.d/lab.conf`, validando la sintaxis con `dnsmasq --test` antes de iniciar el servicio.

## 4. Integración Obligatoria con SELinux (`semanage port` y `fcontext`)

En **RHEL 9 / Rocky Linux 9**, abrir el puerto en `firewalld` no basta si **SELinux** está en modo `Enforcing`. Cuando despliegas Nginx o Apache sirviendo desde una ruta personalizada (como `/srv/web_corp`) o escuchando en un puerto no estándar (por ejemplo `TCP 82` o `8088`), el kernel bloqueará tanto la lectura del contenido como el enlace del socket hasta que etiquetes ambos objetos en la política SELinux:

```bash
# 1. Etiquetar ruta personalizada para lectura web persistente
sudo semanage fcontext -a -t httpd_sys_content_t '/srv/web_corp(/.*)?'
sudo restorecon -Rv /srv/web_corp

# 2. Autorizar puerto no estándar 8088 en la política SELinux de httpd
sudo semanage port -a -t http_port_t -p tcp 8088
sudo semanage port -l | grep http_port_t

# 3. Abrir puerto en firewalld y recargar
sudo firewall-cmd --permanent --add-port=8088/tcp
sudo firewall-cmd --reload
```

Si un servicio falla al iniciar con `Permission denied` en `journalctl`, inspecciona inmediatamente las alertas recientes mediante **`ausearch -m AVC,USER_AVC -ts recent`** o `sealert -a /var/log/audit/audit.log` antes de tocar permisos chmod inseguros.

## Errores comunes

- Ejecutar `nmcli con mod` y olvidar reactivar el perfil con `nmcli con up <nombre>`, dejando los cambios sin efecto en el kernel.
- Editar `/etc/resolv.conf` manualmente mientras NetworkManager sigue controlando el archivo, perdiendo los DNS en el siguiente enlace o reinicio.
- Abrir reglas de `firewall-cmd` sin `--permanent` (se pierden al reiniciar) o usar `--permanent` sin ejecutar `firewall-cmd --reload` (no aplican en caliente).
- Dejar `net.ipv4.ip_forward = 1` escrito únicamente con `sysctl -w` o `echo 1 > /proc/sys/net/ipv4/ip_forward`, rompiendo el enrutamiento tras un reboot.

## Checklist antes de avanzar

- [ ] Diferencio comandos efímeros (`ip addr`, `ip route`) de configuraciones persistentes (`nmcli`, `/etc/sysctl.d/`).
- [ ] Configuro perfiles IPv4 estáticos completos (IP, máscara, gateway, DNS y rutas) y los activo con `nmcli con up`.
- [ ] Diagnostico puertos en escucha (`0.0.0.0` vs `127.0.0.1`) con `ss -tulnp` y certificados TLS con `curl -vk`.
- [ ] Permito servicios en `firewalld` con `--permanent` + `--reload` y pruebo resolución/DHCP con `dnsmasq`.
