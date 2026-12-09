# Solución — DHCPv6 con Estado (Stateful DHCPv6)

## Configuración completa en R1

Para habilitar DHCPv6 con estado en Cisco IOS, es imprescindible activar el enrutamiento IPv6 global (`ipv6 unicast-routing`), declarar el pool `IPV6_STATEFUL` con el prefijo asignable, configurar la dirección GUA y Link-Local en `GigabitEthernet0/0` y activar el flag **M (*Managed Address Configuration*)** en los mensajes *Router Advertisement* (RA):

```cisco
enable
configure terminal
hostname R1
!
ipv6 unicast-routing
!
ipv6 dhcp pool IPV6_STATEFUL
 address prefix 2001:db8:acad:1::/64
 dns-server 2001:4860:4860::8888
 domain-name cisco.local
 exit
!
interface GigabitEthernet0/0
 description LAN DHCPv6
 ipv6 address 2001:db8:acad:1::1/64
 ipv6 address fe80::1 link-local
 ipv6 dhcp server IPV6_STATEFUL
 ipv6 nd managed-config-flag
 no shutdown
 end
!
copy running-config startup-config
```

## Obtención y prueba en PC1

```text
PC1> ip dhcp -6
PC1> show ipv6
NAME        : PC1[1]
LINK-LOCAL  : fe80::250:79ff:fe66:6800/64
GLOBAL      : 2001:db8:acad:1::/64 (Stateful DHCPv6)
GATEWAY     : fe80::1

PC1> ping 2001:db8:acad:1::1
2001:db8:acad:1::1 icmp6_seq=1 ttl=64 time=1.105 ms
```

## Explicación técnica y verificación

1. **Control mediante flags RA (`M=1`)**: Por defecto, cuando un router anuncia un prefijo `/64`, los hosts usan SLAAC para autoconfigurarse. El comando `ipv6 nd managed-config-flag` fija `M=1` en el mensaje ICMPv6 RA (tipo 134), instruyendo al cliente a solicitar su dirección Global Unicast completa mediante **SARR** (*Solicit, Advertise, Request, Reply*) hacia el servidor DHCPv6 (`FF02::1:2`, puerto UDP `547`).
2. **Gateway Link-Local (`fe80::1`)**: En IPv6, la puerta de enlace predeterminada que aprende el host es la dirección Link-Local del router emisor del RA, no su dirección global.
3. **Verificación en `R1`**:

```text
R1# show ipv6 dhcp binding
Client: FE80::250:79FF:FE66:6800
  DUID: 00030001005079666800
  IA NA: IA ID 0x00000001, T1 43200, T2 69120
    Address: 2001:DB8:ACAD:1:B42E:110F:921A:1001
```
