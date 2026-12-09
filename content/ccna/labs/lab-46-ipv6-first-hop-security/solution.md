# Solución — Lab 46 (IPv6 First-Hop Security: RA Guard y DHCPv6 Guard)

## Configuración en R1 (`vios-l3`)

Activa el enrutamiento IPv6 global y asigna la dirección GUA `2001:db8:10::1/64` en `GigabitEthernet0/0` para que `R1` emita anuncios *Router Advertisement* legítimos hacia el segmento de acceso:

```cisco
enable
configure terminal
hostname R1
!
ipv6 unicast-routing
!
interface GigabitEthernet0/0
 description Enlace hacia SW1
 ipv6 address 2001:db8:10::1/64
 no shutdown
 end
!
copy running-config startup-config
```

## Configuración en SW1 (`vios-l2`)

Define dos políticas de **IPv6 RA Guard** diferenciando estrictamente los puertos de acceso de usuario (`HOST-ROLE`, que descarta cualquier mensaje RA entrante) del puerto confiable hacia el router (`ROUTER-ROLE`), y complementa la defensa con **DHCPv6 Guard** en el puerto del host para bloquear servidores DHCPv6 falsos:

```cisco
enable
configure terminal
hostname SW1
!
ipv6 nd raguard policy HOST-ROLE
 device-role host
 exit
!
ipv6 nd raguard policy ROUTER-ROLE
 device-role router
 exit
!
ipv6 dhcp guard policy DHCPV6-HOST
 device-role client
 exit
!
interface GigabitEthernet0/0
 description Uplink confiable hacia R1
 switchport mode access
 ipv6 nd raguard attach-policy ROUTER-ROLE
 no shutdown
 exit
!
interface GigabitEthernet0/1
 description Acceso hacia HOST1
 switchport mode access
 ipv6 nd raguard attach-policy HOST-ROLE
 ipv6 dhcp guard attach-policy DHCPV6-HOST
 no shutdown
 end
!
copy running-config startup-config
```

## Explicación técnica y verificación esperada

1. **Mitigación de Rogue RA (RFC 6105)**: Sin RA Guard, un atacante conectado a `Gi0/1` puede inyectar mensajes ICMPv6 Tipo `134` con prioridad alta y convertirse en el *Default Gateway* de la VLAN (*Man-in-the-Middle* IPv6). Con `device-role host`, `SW1` inspecciona y descarta todo RA entrante por `Gi0/1`.
2. **Validación por CLI en ambos equipos**:

```text
SW1# show ipv6 nd raguard policy
Policy HOST-ROLE configuration:
  device-role host
  Target: Gi0/1
Policy ROUTER-ROLE configuration:
  device-role router
  Target: Gi0/0

R1# show ipv6 interface brief
GigabitEthernet0/0     [up/up]
    FE80::5054:FF:FE01:1000
    2001:DB8:10::1
```
