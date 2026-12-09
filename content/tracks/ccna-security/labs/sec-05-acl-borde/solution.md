# Solución — ACL para mitigar ataques en routers de borde

## Configuración completa

### R1 (`vios-l3` — Router de Borde)

```cisco
enable
configure terminal
hostname R1
!
interface GigabitEthernet0/0
 description WAN-ISP
 ip address 203.0.113.2 255.255.255.252
 no shutdown
exit
!
interface Loopback0
 description PREFIJO-CORPORATIVO
 ip address 198.51.100.1 255.255.255.0
exit
!
ip route 0.0.0.0 0.0.0.0 203.0.113.1
!
ip access-list extended BORDE-INGRESS
 deny ip 10.0.0.0 0.255.255.255 any log
 deny ip 172.16.0.0 0.15.255.255 any log
 deny ip 192.168.0.0 0.0.255.255 any log
 deny ip 127.0.0.0 0.255.255.255 any log
 deny ip 169.254.0.0 0.0.255.255 any log
 deny ip 198.51.100.0 0.0.0.255 any log
 permit icmp any any echo-reply
 permit icmp any any time-exceeded
 permit icmp any any unreachable
 permit ip any any
exit
!
interface GigabitEthernet0/0
 ip access-group BORDE-INGRESS in
exit
end
write memory
```

### R2 (`vios-l3` — Simulador ISP)

```cisco
enable
configure terminal
hostname R2-ISP
!
interface GigabitEthernet0/0
 description LINK-TO-R1
 ip address 203.0.113.1 255.255.255.252
 no shutdown
exit
!
ip route 198.51.100.0 255.255.255.0 203.0.113.2
end
write memory
```

## Explicación técnica

La ACL extendida `BORDE-INGRESS` implementa defensa perimetral contra *IP spoofing* siguiendo BCP 38 / RFC 2827. Al aplicarse en sentido `in` en `Gi0/0`, `R1` inspecciona la IP origen de todo paquete que llega desde `R2` (ISP) antes de procesarlo o reenviarlo. Las primeras sentencias descartan con registro `log` direcciones privadas RFC 1918 (`10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16`), rangos reservados no enrutables (`127.0.0.0/8`, `169.254.0.0/16`) y el propio prefijo corporativo (`198.51.100.0/24`), ya que jamás deberían entrar desde Internet. Posteriormente, se autorizan respuestas ICMP diagnósticas (`echo-reply`, `time-exceeded`, `unreachable`) y el tráfico legítimo restante.

## Verificación esperada

```text
R1# show access-lists BORDE-INGRESS
Extended IP access list BORDE-INGRESS
    10 deny ip 10.0.0.0 0.255.255.255 any log
    20 deny ip 172.16.0.0 0.15.255.255 any log
    30 deny ip 192.168.0.0 0.0.255.255 any log
    40 deny ip 127.0.0.0 0.255.255.255 any log
    50 deny ip 169.254.0.0 0.0.255.255 any log
    60 deny ip 198.51.100.0 0.0.0.255 any log
    70 permit icmp any any echo-reply
    80 permit icmp any any time-exceeded
    90 permit icmp any any unreachable
    100 permit ip any any

R1# show ip interface Gi0/0
GigabitEthernet0/0 is up, line protocol is up
  Inbound  access list is BORDE-INGRESS
```
