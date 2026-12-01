# Servidor DHCP en un router Cisco

## Objetivos

- Comprender el proceso de 4 pasos de DHCPv4: Discover, Offer, Request, Acknowledge (DORA).
- Excluir direcciones estáticas reservadas para routers, servidores e impresoras.
- Configurar un pool DHCP en Cisco IOS con opciones de default-gateway y DNS.
- Inspeccionar las asignaciones activas de direcciones y la tabla de vinculaciones (*binding*).

## Topología

```text
               [ R1 (Servidor DHCP IOS) ]
                           | Gi0/0 (192.168.10.1/24)
               [      SW1 (Switch)      ]
                  /                  \
           Gi0/1 /                    \ Gi0/2
         [ PC1 (DHCP) ]          [ PC2 (DHCP) ]
```

## Direccionamiento

| Elemento | Parámetro |
|---|---|
| Red del Pool | 192.168.10.0/24 |
| Rango Excluido | 192.168.10.1 a 192.168.10.10 |
| Default Gateway | 192.168.10.1 |
| DNS Server | 8.8.8.8 |

## Tareas

### Tarea 1 — Configurar Exclusiones e Interfaz en R1
1. Configura Gi0/0 con 192.168.10.1 255.255.255.0 y enciéndela.
2. Excluye el rango: `ip dhcp excluded-address 192.168.10.1 192.168.10.10`.

### Tarea 2 — Configurar el Pool DHCP
1. Crea el pool: `ip dhcp pool LAN_VENTAS`.
2. Asigna la red: `network 192.168.10.0 255.255.255.0`.
3. Asigna el gateway: `default-router 192.168.10.1`.
4. Asigna el servidor DNS: `dns-server 8.8.8.8`.

### Tarea 3 — Obtención de IP en Clientes
1. En PC1 ejecuta: `ip dhcp`. Debe recibir una IP a partir de 192.168.10.11.
2. En PC2 ejecuta: `ip dhcp`. Debe recibir la siguiente IP consecutiva.
3. Haz ping entre PC1 y PC2.

## Verificación

- `show ip dhcp binding` mostrando las direcciones MAC de los clientes asociadas a su IP.
- `show ip dhcp pool LAN_VENTAS` verificando concesiones activas.

## Preguntas de repaso

1. ¿Por qué es fundamental configurar `ip dhcp excluded-address` antes de levantar las interfaces del pool?
   *Para evitar que el router asigne por DHCP direcciones reservadas a servidores o a la propia interfaz del router, provocando conflictos de IP.*
2. ¿Qué puertos UDP utiliza DHCPv4 para el cliente y el servidor?
   *Puerto UDP 67 (Servidor) y puerto UDP 68 (Cliente).*
3. ¿Cómo detecta un router Cisco un conflicto de direcciones IP antes de entregar una concesión?
   *Envía pings ICMP de prueba antes de emitir la oferta (Offer); si recibe respuesta, marca la IP en la tabla de conflictos.*
