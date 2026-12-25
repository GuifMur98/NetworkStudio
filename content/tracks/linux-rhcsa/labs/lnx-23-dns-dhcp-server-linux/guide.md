# Servicios de Red Linux: Servidor DHCP + DNS Local con dnsmasq

## Objetivos

- Configurar una interfaz de red estática en Ubuntu/Linux (`NET-SRV`, `192.168.85.1/24`) para prestar servicios centrales de infraestructura.
- Desplegar **dnsmasq** como servidor combinado **DHCPv4** (`UDP 67/68`) y **DNS local** (`UDP/TCP 53`) con rango dinámico `192.168.85.50–100`, máscara, puerta de enlace y registros `host-record`.
- Solicitar y verificar el arrendamiento dinámico (*DORA: Discover, Offer, Request, ACK*) desde `CLIENT-PC` (`vpcs`).
- Auditar puertos activos (`ss -ulnp`), tabla de concesiones (`/var/lib/misc/dnsmasq.leases`) y logs del servicio (`journalctl -u dnsmasq`).

## Topología

```text
[ NET-SRV (noble-linux) ] eth0 <-------- 192.168.85.0/24 --------> Ethernet0 [ CLIENT-PC (vpcs) ]
     192.168.85.1/24                                                          IP via DHCP (.50-.100)
     DHCP + DNS (dnsmasq)
```

## Direccionamiento

| Dispositivo | Interfaz | Dirección IP / Máscara | Gateway / DNS |
| :--- | :--- | :--- | :--- |
| `NET-SRV` | `eth0` | `192.168.85.1/24` | `—` |
| `CLIENT-PC` | `Ethernet0` | `DHCP (192.168.85.50–100/24)` | `192.168.85.1` |

## Tareas

1. **Preparar servidor `NET-SRV`:** Asigna la IP estática `192.168.85.1/24` en `eth0` (`ip addr replace 192.168.85.1/24 dev eth0 && ip link set eth0 up`) e instala o verifica el paquete `dnsmasq`.
2. **Configurar `/etc/dnsmasq.conf`:** Define `interface=eth0`, `bind-interfaces`, el pool DHCP `dhcp-range=192.168.85.50,192.168.85.100,255.255.255.0,12h`, puerta de enlace `dhcp-option=3,192.168.85.1`, servidor DNS `dhcp-option=6,192.168.85.1` y un registro interno `host-record=portal.lab.local,192.168.85.1`.
3. **Reiniciar y comprobar sockets:** Valida la sintaxis con `dnsmasq --test`, reinicia el servicio (`systemctl restart dnsmasq`) y verifica con `ss -ulnp` que escucha en los puertos `:67` (DHCP) y `:53` (DNS).
4. **Obtener IP en `CLIENT-PC`:** En la consola VPCS de `CLIENT-PC`, ejecuta `ip dhcp`, verifica la concesión recibida con `show ip` y prueba conectividad con `ping 192.168.85.1`.

## Verificación

- En `CLIENT-PC`: `show ip` confirma una dirección asignada dentro de `192.168.85.50–100` con gateway `192.168.85.1`.
- En `NET-SRV`: `ss -ulnp` muestra `dnsmasq` escuchando en `*:67` (y `192.168.85.1:53`).
- En `NET-SRV`: `cat /var/lib/misc/dnsmasq.leases` registra la MAC e IP entregada al cliente.

## Preguntas de repaso

1. **¿Por qué suele fallar `dnsmasq` al arrancar en sistemas Ubuntu modernos si `systemd-resolved` está activo en el puerto 53?**
   *Porque `systemd-resolved` ocupa `127.0.0.53:53`; configurar `bind-interfaces` junto a `listen-address=192.168.85.1` (o `port=0` si solo se usara DHCP) evita conflictos de socket en loopback.*
2. **¿Qué indican las opciones DHCP `option 3` y `option 6` en `dnsmasq.conf`?**
   *La opción `3` entrega la dirección del Default Gateway (Router) y la opción `6` entrega la dirección IP del servidor DNS al cliente.*
3. **¿Cuáles son los cuatro paquetes del proceso de asignación DHCPv4 (DORA)?**
   *`DHCPDISCOVER` (broadcast cliente), `DHCPOFFER` (oferta servidor), `DHCPREQUEST` (aceptación cliente) y `DHCPACK` (confirmación final servidor).*
4. **¿Qué utilidad tiene `dnsmasq --test` antes de reiniciar el demonio?**
   *Valida la sintaxis completa de `/etc/dnsmasq.conf` y `/etc/dnsmasq.d/*` evitando que un error tipográfico tumbe los servicios DHCP/DNS en producción.*
