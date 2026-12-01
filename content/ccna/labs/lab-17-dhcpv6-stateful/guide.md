# DHCPv6 con estado (Stateful DHCPv6)

## Objetivos

- Diferenciar entre SLAAC, Stateless DHCPv6 y Stateful DHCPv6.
- Manipular los flags M (Managed) y O (Other) en los mensajes ICMPv6 Router Advertisement (RA).
- Configurar un pool DHCPv6 con estado que mantiene un registro de las direcciones asignadas (IA_NA).
- Comprobar la concesión dinámica de direcciones IPv6 y parámetros de red.

## Topología

```text
[ R1 (Servidor DHCPv6 Stateful) ] (Gi0/0) ======= (Eth0) [ PC1 (Cliente IPv6) ]
```

## Direccionamiento

| Dispositivo | Interfaz | IPv6 GUA | Link-Local |
|---|---|---|---|
| R1 | Gi0/0 | 2001:db8:acad:1::1/64 | fe80::1 |
| PC1 | Eth0 | Asignada por DHCPv6 | Auto |

## Tareas

### Tarea 1 — Configurar el Router
1. Habilita `ipv6 unicast-routing`.
2. Crea el pool DHCPv6:
   - `ipv6 dhcp pool IPV6_STATEFUL`
   - `address prefix 2001:db8:acad:1::/64`
   - `dns-server 2001:4860:4860::8888`
   - `domain-name cisco.local`
3. Entra a `interface GigabitEthernet0/0`:
   - `ipv6 address 2001:db8:acad:1::1/64`
   - `ipv6 address fe80::1 link-local`
   - `ipv6 dhcp server IPV6_STATEFUL`
   - `ipv6 nd managed-config-flag`
   - `no shutdown`

### Tarea 2 — Obtención de IP en PC1
1. En PC1 ejecuta: `ip dhcp -6` (o `ip dhcp`).
2. Comprueba con `show ip` que la dirección pertenezca al pool 2001:db8:acad:1::/64.

## Verificación

- `show ipv6 dhcp binding` mostrando el DUID del cliente y la dirección asignada.
- Ping desde PC1 a 2001:db8:acad:1::1.

## Preguntas de repaso

1. ¿Qué indica el flag M (Managed Address Configuration) en un mensaje RA de IPv6?
   *Indica a los hosts receptores que deben obtener su dirección IPv6 Global Unicast a través de un servidor DHCPv6 con estado.*
2. ¿Qué mensajes de 4 pasos utiliza DHCPv6 equivalentes a DORA de IPv4?
   *Solicit, Advertise, Request, Reply (SARR).*
3. ¿Qué dirección de multicast de todos los agentes/servidores DHCPv6 utiliza el cliente para enviar el mensaje Solicit?
   *FF02::1:2 (All-DHCPv6-Servers-and-Relay-Agents).*
