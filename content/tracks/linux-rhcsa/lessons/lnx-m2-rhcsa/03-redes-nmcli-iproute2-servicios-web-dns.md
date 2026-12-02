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

En un laboratorio real de GNS3 (`noble-linux`), tu servidor Linux no es un simple "ping-box": aloja **Nginx/Apache con certificados TLS**, actúa como **servidor DHCP/DNS** para PCs y clientes VPCS, o enruta paquetes entre subredes.

## 1. Gestión Persistente con `nmcli` vs Diagnóstico `iproute2`

```bash
nmcli con show
nmcli con mod "eth0" ipv4.addresses 192.168.50.10/24 \
  ipv4.gateway 192.168.50.1 ipv4.dns "8.8.8.8" ipv4.method manual
nmcli con up "eth0"
```

```bash
ip -br addr
ip route show
ss -tulnp
curl -vk https://localhost
```

## 2. Certificado TLS Autofirmado para Servicios Web en Lab

```bash
sudo openssl req -x509 -nodes -days 365 -newkey rsa:2048 \
  -keyout /etc/ssl/private/lab.key \
  -out /etc/ssl/certs/lab.crt \
  -subj "/CN=web.lab.local"
```

## Errores comunes

- Configurar cambios en `nmcli con mod` y olvidar reactivar el perfil con `nmcli con up <nombre>`.
- Ver un servicio escuchando solo en `127.0.0.1:80` en `ss -tulnp` y preguntarse por qué no responde desde la LAN (debe escuchar en `0.0.0.0:80` o en la IP de red).

## Checklist antes de avanzar

- [ ] Diferenciar cambios efímeros (`ip`) vs persistentes (`nmcli`, `sysctl.d`).
- [ ] Diagnosticar servicios caídos o mal vinculados con `ss -tulnp` y `curl -vk`.
- [ ] Configurar `dnsmasq` o servidor web TLS dentro de GNS3.
