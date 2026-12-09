# Solución — Cisco ASA: firewall, DMZ, security-level y NAT

## Configuración completa

### ASA1 (`asav`)

```cisco
enable
configure terminal
hostname ASA1
!
interface GigabitEthernet0/0
 nameif outside
 security-level 0
 ip address 203.0.113.2 255.255.255.252
 no shutdown
exit
!
interface GigabitEthernet0/1
 nameif inside
 security-level 100
 ip address 10.10.1.1 255.255.255.0
 no shutdown
exit
!
interface GigabitEthernet0/2
 nameif dmz
 security-level 50
 ip address 172.16.50.1 255.255.255.0
 no shutdown
exit
!
route outside 0.0.0.0 0.0.0.0 203.0.113.1
!
object network OBJ-LAN
 subnet 10.10.1.0 255.255.255.0
 nat (inside,outside) dynamic interface
exit
!
object network OBJ-DMZ-WEB
 host 172.16.50.10
 nat (dmz,outside) static interface service tcp www www
exit
!
access-list OUT-IN extended permit tcp any host 172.16.50.10 eq www
access-list OUT-IN extended permit tcp any host 172.16.50.10 eq 443
access-group OUT-IN in interface outside
!
policy-map global_policy
 class inspection_default
  inspect icmp
 exit
exit
end
write memory
```

### R-WAN (`vios-l3`)

```cisco
enable
configure terminal
hostname R-WAN
interface GigabitEthernet0/0
 ip address 203.0.113.1 255.255.255.252
 no shutdown
exit
end
write memory
```

### PC-IN (`vpcs`) y SRV-DMZ (`noble-linux`)

```text
! PC-IN (vpcs)
ip 10.10.1.10/24 10.10.1.1

! SRV-DMZ (noble-linux)
sudo ip addr add 172.16.50.10/24 dev ens3
sudo ip link set ens3 up
sudo ip route add default via 172.16.50.1
```

## Explicación técnica

En Cisco ASAv, la arquitectura de seguridad gira en torno a tres pilares: zonas por `security-level`, objetos NAT e inspección con estado. `inside` (`100`) puede iniciar conexiones hacia `dmz` (`50`) y `outside` (`0`) sin reglas adicionales, mientras que `OBJ-LAN` aplica Dynamic PAT sobre la IP de `outside` para enmascarar las estaciones internas. En sentido inverso (`outside` → `dmz`), el menor nivel de seguridad bloquea todo tráfico por defecto; por ello, la ACL `OUT-IN` autoriza explícitamente los puertos `TCP 80` y `443` usando la IP real de `SRV-DMZ` (`172.16.50.10`), conforme a la sintaxis de ASA 8.3+. Por último, añadir `inspect icmp` en `global_policy` habilita la tabla de estado para tráfico ICMP, permitiendo validar conectividad mediante `ping`.

## Verificación esperada

```text
ASA1# show nameif
Interface                Name                     Security
GigabitEthernet0/0       outside                    0
GigabitEthernet0/1       inside                   100
GigabitEthernet0/2       dmz                       50

ASA1# show nat
Auto NAT Policies (Section 2)
1 (inside) to (outside) source dynamic OBJ-LAN interface
    translate_hits = 0, untranslate_hits = 0
2 (dmz) to (outside) source static OBJ-DMZ-WEB interface service tcp www www
    translate_hits = 0, untranslate_hits = 0
```
