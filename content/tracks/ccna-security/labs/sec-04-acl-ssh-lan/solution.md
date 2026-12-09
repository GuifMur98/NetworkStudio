# Solución — ACL extendida para restringir SSH entre LAN

## Configuración completa

### R1 (`vios-l3`)

```cisco
enable
configure terminal
hostname R1
!
ip domain-name sec.local
username admin secret cisco
crypto key generate rsa general-keys modulus 2048
ip ssh version 2
!
interface GigabitEthernet0/0
 ip address 10.12.0.1 255.255.255.252
 no shutdown
exit
!
interface GigabitEthernet0/1
 ip address 10.10.99.1 255.255.255.0
 no shutdown
exit
!
ip route 192.168.20.0 255.255.255.0 10.12.0.2
!
ip access-list standard ADMIN-SSH
 permit host 10.10.99.50
 deny any log
exit
!
line vty 0 4
 access-class ADMIN-SSH in
 login local
 transport input ssh
exit
!
ip access-list extended TRANSIT-SSH
 permit tcp host 10.10.99.50 192.168.20.0 0.0.0.255 eq 22
 deny tcp any 192.168.20.0 0.0.0.255 eq 22 log
 permit ip any any
exit
!
interface GigabitEthernet0/1
 ip access-group TRANSIT-SSH in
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
ip route 10.10.99.0 255.255.255.0 10.12.0.1
end
write memory
```

### PC1 y PC2 (`vpcs`)

```text
! PC1 (Estación de administración autorizada)
ip 10.10.99.50/24 10.10.99.1

! PC2 (Host destino en LAN remota)
ip 192.168.20.10/24 192.168.20.1
```

## Explicación técnica

Esta solución separa el control sobre el **plano de gestión** y el **plano de datos**. Para el acceso administrativo directo a `R1`, la ACL estándar `ADMIN-SSH` autoriza únicamente al host `10.10.99.50` y se vincula a las líneas `vty 0 4` mediante `access-class ADMIN-SSH in`, acompañada de `transport input ssh` para exigir cifrado SSHv2. Para proteger la subred remota `192.168.20.0/24` en tránsito, la ACL extendida `TRANSIT-SSH` aplicada en `Gi0/1` (`in`) permite conexiones al puerto TCP 22 únicamente si el origen es `10.10.99.50`, deniega con `log` cualquier otro intento SSH hacia `192.168.20.0/24` y mantiene el resto del tráfico operativo.

## Verificación esperada

```text
R1# show running-config | section line vty
line vty 0 4
 access-class ADMIN-SSH in
 login local
 transport input ssh

R1# show access-lists ADMIN-SSH
Standard IP access list ADMIN-SSH
    10 permit 10.10.99.50
    20 deny   any log
```
