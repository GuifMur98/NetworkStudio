# Solución — Firewall por zonas (Zone-Based Firewall)

## Configuración completa

### R1 (`vios-l3` — Zone-Based Policy Firewall)

```cisco
enable
configure terminal
hostname R1
!
zone security INSIDE
zone security OUTSIDE
!
class-map type inspect match-any CM-INSPECT
 match protocol icmp
 match protocol http
 match protocol tcp
exit
!
policy-map type inspect PM-IN-OUT
 class type inspect CM-INSPECT
  inspect
 exit
 class class-default
  drop log
 exit
exit
!
zone-pair security IN-TO-OUT source INSIDE destination OUTSIDE
 service-policy type inspect PM-IN-OUT
exit
!
interface GigabitEthernet0/1
 ip address 192.168.10.1 255.255.255.0
 zone-member security INSIDE
 no shutdown
exit
!
interface GigabitEthernet0/0
 ip address 203.0.113.1 255.255.255.252
 zone-member security OUTSIDE
 no shutdown
exit
!
ip route 198.51.100.0 255.255.255.0 203.0.113.2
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
 ip address 203.0.113.2 255.255.255.252
 no shutdown
exit
!
interface GigabitEthernet0/1
 ip address 198.51.100.1 255.255.255.0
 no shutdown
exit
!
ip route 192.168.10.0 255.255.255.0 203.0.113.1
end
write memory
```

### PC1 y PC2 (`vpcs`)

```text
! PC1 (INSIDE)
ip 192.168.10.10/24 192.168.10.1

! PC2 (OUTSIDE)
ip 198.51.100.10/24 198.51.100.1
```

## Explicación técnica

El firewall basado en zonas (ZPF) en Cisco IOS utiliza la arquitectura modular C3PL (*Cisco Common Classification Policy Language*). Al asignar `Gi0/1` a `INSIDE` y `Gi0/0` a `OUTSIDE`, cualquier comunicación entre ambas queda bloqueada por defecto hasta definir un `zone-pair`. La política `PM-IN-OUT` aplicada en `IN-TO-OUT` inspecciona de forma *stateful* (`inspect`) el tráfico clasificado en `CM-INSPECT` (`icmp`, `http` y `tcp`), permitiendo dinámicamente las respuestas de `PC2` hacia `PC1` mientras rechaza todo tráfico iniciado desde `OUTSIDE` hacia `INSIDE` (ya que no existe un `zone-pair` en sentido inverso) y descarta el resto bajo `class-default`.

## Verificación esperada

```text
R1# show zone security
zone self
  Description: System defined zone

zone INSIDE
  Member Interfaces:
    GigabitEthernet0/1

zone OUTSIDE
  Member Interfaces:
    GigabitEthernet0/0

R1# show zone-pair security
Zone-pair name IN-TO-OUT
    Source-Zone INSIDE  Destination-Zone OUTSIDE
    service-policy PM-IN-OUT
```
