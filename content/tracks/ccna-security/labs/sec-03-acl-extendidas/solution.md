# Solución — ACL extendidas numeradas y nombradas

## Configuración completa

### R1 (`vios-l3`)

```cisco
enable
configure terminal
hostname R1
!
interface GigabitEthernet0/0
 ip address 10.12.0.1 255.255.255.252
 no shutdown
exit
!
interface GigabitEthernet0/1
 ip address 192.168.10.1 255.255.255.0
 no shutdown
exit
!
ip route 192.168.20.0 255.255.255.0 10.12.0.2
!
ip access-list extended FILTRO-WEB
 deny tcp 192.168.10.0 0.0.0.255 192.168.20.0 0.0.0.255 eq telnet log
 permit tcp 192.168.10.0 0.0.0.255 192.168.20.0 0.0.0.255 eq www
 permit tcp 192.168.10.0 0.0.0.255 192.168.20.0 0.0.0.255 eq 443
 permit tcp 192.168.10.0 0.0.0.255 any established
 permit icmp 192.168.10.0 0.0.0.255 192.168.20.0 0.0.0.255
 deny ip any any log
exit
!
interface GigabitEthernet0/1
 ip access-group FILTRO-WEB in
exit
end
write memory
```

### R2 (`vios-l3`)

```cisco
enable
configure terminal
hostname R2
!
interface GigabitEthernet0/0
 ip address 10.12.0.2 255.255.255.252
 no shutdown
exit
!
interface GigabitEthernet0/1
 ip address 192.168.20.1 255.255.255.0
 no shutdown
exit
!
ip route 192.168.10.0 255.255.255.0 10.12.0.1
end
write memory
```

### PC1 y PC2 (`vpcs`)

```text
! PC1
ip 192.168.10.10/24 192.168.10.1

! PC2
ip 192.168.20.10/24 192.168.20.1
```

## Explicación técnica

Las rutas estáticas en `R1` y `R2` garantizan conectividad bidireccional entre `192.168.10.0/24` y `192.168.20.0/24` a través del enlace `10.12.0.0/30`. Sobre esa base, la ACL extendida nombrada `FILTRO-WEB` se aplica en sentido `in` en `Gi0/1` de `R1`, evaluando los paquetes antes de que ingresen al plano de reenvío del router. La primera regla bloquea explícitamente Telnet (`eq telnet`, puerto 23) generando un registro `log`; las reglas siguientes permiten HTTP (`eq www`), HTTPS (`eq 443`), sesiones TCP ya establecidas (`established`) e ICMP hacia `192.168.20.0/24`. El `deny ip any any log` explícito cierra la lista registrando cualquier otro tráfico no autorizado.

## Verificación esperada

```text
R1# show access-lists
Extended IP access list FILTRO-WEB
    10 deny tcp 192.168.10.0 0.0.0.255 192.168.20.0 0.0.0.255 eq telnet log
    20 permit tcp 192.168.10.0 0.0.0.255 192.168.20.0 0.0.0.255 eq www
    30 permit tcp 192.168.10.0 0.0.0.255 192.168.20.0 0.0.0.255 eq 443
    40 permit tcp 192.168.10.0 0.0.0.255 any established
    50 permit icmp 192.168.10.0 0.0.0.255 192.168.20.0 0.0.0.255
    60 deny ip any any log

R1# show ip interface Gi0/1
GigabitEthernet0/1 is up, line protocol is up
  Internet address is 192.168.10.1/24
  Outgoing access list is not set
  Inbound  access list is FILTRO-WEB
```
