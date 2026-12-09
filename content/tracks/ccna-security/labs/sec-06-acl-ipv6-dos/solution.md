# Solución — ACL de IPv6 contra ataques de denegación de servicio

## Configuración completa

### R1 (`vios-l3`)

```cisco
enable
configure terminal
hostname R1
!
ipv6 unicast-routing
!
ipv6 access-list ANTI-DOS-V6
 permit icmp any any nd-ns
 permit icmp any any nd-na
 deny icmp any any router-advertisement log
 deny ipv6 host :: any log
 deny icmp any any echo-request log
 permit ipv6 any any
exit
!
interface GigabitEthernet0/0
 ipv6 address 2001:DB8:SEC::1/64
 ipv6 traffic-filter ANTI-DOS-V6 in
 no shutdown
exit
end
write memory
```

### R2 (`vios-l3` — Router remoto / enlace externo)

```cisco
enable
configure terminal
hostname R2
!
ipv6 unicast-routing
!
interface GigabitEthernet0/0
 ipv6 address 2001:DB8:SEC::2/64
 no shutdown
exit
end
write memory
```

## Explicación técnica

En IPv6, la resolución de capa 2 depende de ICMPv6 mediante Neighbor Discovery Protocol (NDP) en lugar de ARP. Por esta razón, la lista `ANTI-DOS-V6` comienza autorizando explícitamente `nd-ns` y `nd-na` para que `R1` y `R2` puedan descubrir sus direcciones MAC y mantener conectividad IPv6 operativa. Inmediatamente después, las reglas de bloqueo descartan anuncios `router-advertisement` no autorizados (mitigando secuestros de gateway), paquetes con dirección origen indefinida `::` y peticiones masivas `echo-request` procedentes del enlace externo para frenar ataques de reconocimiento o DoS ICMPv6, registrando las coincidencias con `log`. Finalmente, `ipv6 traffic-filter ANTI-DOS-V6 in` aplica el filtro en `Gi0/0`.

## Verificación esperada

```text
R1# show ipv6 access-list ANTI-DOS-V6
IPv6 access list ANTI-DOS-V6
    permit icmp any any nd-ns sequence 10
    permit icmp any any nd-na sequence 20
    deny icmp any any router-advertisement log sequence 30
    deny ipv6 host :: any log sequence 40
    deny icmp any any echo-request log sequence 50
    permit ipv6 any any sequence 60

R1# show ipv6 interface Gi0/0
GigabitEthernet0/0 is up, line protocol is up
  IPv6 is enabled, link-local address is FE80::...
  Global unicast address(es):
    2001:DB8:SEC::1, subnet is 2001:DB8:SEC::/64
  Inbound access list ANTI-DOS-V6
```
