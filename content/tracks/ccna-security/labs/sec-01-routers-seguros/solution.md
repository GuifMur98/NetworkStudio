# Solución — Routers seguros: OSPF con MD5, NTP, Syslog y SSH

## Configuración completa

### R1 (`vios-l3`)

```cisco
enable
configure terminal
hostname R1
service password-encryption
security passwords min-length 10
service timestamps log datetime msec
!
ip domain-name sec.local
username netadmin secret CiscoSec2025!
crypto key generate rsa general-keys modulus 2048
ip ssh version 2
ip ssh authentication-retries 3
ip ssh time-out 60
!
line vty 0 4
 login local
 transport input ssh
 exec-timeout 5 0
exit
!
interface GigabitEthernet0/0
 ip address 10.1.12.1 255.255.255.252
 ip ospf message-digest-key 1 md5 SecOspfKey1
 no shutdown
exit
!
router ospf 1
 router-id 1.1.1.1
 area 0 authentication message-digest
 network 10.1.12.0 0.0.0.3 area 0
exit
!
ntp master 4
logging trap informational
logging host 10.1.12.2
end
write memory
```

### R2 (`vios-l3`)

```cisco
enable
configure terminal
hostname R2
service password-encryption
security passwords min-length 10
service timestamps log datetime msec
!
ip domain-name sec.local
username netadmin secret CiscoSec2025!
crypto key generate rsa general-keys modulus 2048
ip ssh version 2
!
line vty 0 4
 login local
 transport input ssh
 exec-timeout 5 0
exit
!
interface GigabitEthernet0/0
 ip address 10.1.12.2 255.255.255.252
 ip ospf message-digest-key 1 md5 SecOspfKey1
 no shutdown
exit
!
router ospf 1
 router-id 2.2.2.2
 area 0 authentication message-digest
 network 10.1.12.0 0.0.0.3 area 0
exit
!
ntp server 10.1.12.1
logging buffered 16384 informational
end
write memory
```

## Explicación técnica

Esta configuración blinda los tres planos de operación del router en ambos extremos del enlace `10.1.12.0/30`. En el **plano de gestión**, `security passwords min-length 10` impide contraseñas débiles y `service password-encryption` ofusca claves tipo 7; generar llaves RSA de 2048 bits junto con `ip ssh version 2` y `transport input ssh` elimina el acceso remoto en texto claro por Telnet. En el **plano de control**, `area 0 authentication message-digest` junto a la clave compartida `SecOspfKey1` (`key-id 1`) asegura que `R1` y `R2` validen criptográficamente sus paquetes Hello y LSA antes de formar la adyacencia en estado `FULL`. Finalmente, `ntp master` en `R1` sincroniza a `R2` para que los mensajes `logging` tengan marcas temporales consistentes.

## Verificación esperada

```text
R1# show ip ospf interface Gi0/0
GigabitEthernet0/0 is up, line protocol is up
  Internet Address 10.1.12.1/30, Area 0, Attached via Network Statement
  Message digest authentication enabled
    Youngest key id is 1

R1# show ip ssh
SSH Enabled - version 2.0

R2# show ip ospf neighbor
Neighbor ID     Pri   State           Dead Time   Address         Interface
1.1.1.1           1   FULL/DR         00:00:34    10.1.12.1       GigabitEthernet0/0
```
