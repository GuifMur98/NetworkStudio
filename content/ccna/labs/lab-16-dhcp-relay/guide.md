# DHCP centralizado con agente Relay

## Objetivos

- Comprender por qué los routers descartan los broadcasts de DHCP (255.255.255.255) por defecto.
- Configurar el comando `ip helper-address` en la interfaz LAN del router de acceso.
- Identificar cómo el agente Relay rellena el campo `giaddr` (Gateway IP Address) para que el servidor elija el pool correcto.
- Centralizar la gestión de direccionamiento en un solo servidor para múltiples sucursales.

## Topología

```text
[PC1 (Cliente LAN 20)] --- [ SW1 ] --- (Gi0/1) [ R1-RELAY ] (Gi0/0) === (Gi0/0) [ R2-SERVER (DHCP Server) ]
                                          helper: 10.0.12.2
```

## Direccionamiento

| Dispositivo | Interfaz | IP | Rol |
|---|---|---|---|
| R1-RELAY | Gi0/0 | 10.0.12.1/30 | WAN hacia servidor |
| R1-RELAY | Gi0/1 | 192.168.20.1/24 | LAN con helper-address |
| R2-SERVER | Gi0/0 | 10.0.12.2/30 | Servidor DHCP |

## Tareas

### Tarea 1 — Configurar el Servidor DHCP en R2
1. Configura Gi0/0 con 10.0.12.2 255.255.255.252.
2. Agrega la ruta de retorno hacia la LAN: `ip route 192.168.20.0 255.255.255.0 10.0.12.1`.
3. Excluye 192.168.20.1 a 192.168.20.10.
4. Crea el pool `REMOTE_LAN`:
   - `network 192.168.20.0 255.255.255.0`
   - `default-router 192.168.20.1`
   - `dns-server 8.8.8.8`

### Tarea 2 — Configurar el Agente Relay en R1
1. Configura Gi0/0 con 10.0.12.1 255.255.255.252.
2. Configura Gi0/1 con 192.168.20.1 255.255.255.0.
3. En Gi0/1 agrega: `ip helper-address 10.0.12.2`.

### Tarea 3 — Verificación en Cliente
1. En PC1 ejecuta `ip dhcp` y confirma que recibe una IP del rango 192.168.20.x y gateway 192.168.20.1.

## Verificación

- `show ip dhcp binding` en R2-SERVER mostrando la IP otorgada.
- Ping desde PC1 a 10.0.12.2.

## Preguntas de repaso

1. ¿Qué puertos y servicios UDP reenvía por defecto el comando `ip helper-address` además de DHCP?
   *Reenvía TFTP (69), DNS (53), Time (37), TACACS (49), NetBIOS name service (137) y NetBIOS datagram (138).*
2. ¿Cómo determina el servidor DHCP remoto cuál pool debe utilizar para responder al cliente?
   *Inspecciona el campo `giaddr` del paquete reenviado por el router relay, el cual contiene la IP de la interfaz que recibió el broadcast.*
3. ¿Qué tipo de paquete genera el router relay para reenviar la petición DHCP?
   *Un paquete Unicast con IP origen de su interfaz LAN y destino la IP del servidor configurada en el helper.*
