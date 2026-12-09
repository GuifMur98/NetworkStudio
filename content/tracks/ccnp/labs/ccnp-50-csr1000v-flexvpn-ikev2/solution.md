# Solución: FlexVPN IKEv2 DVTI Site-to-Site en Cisco CSR1000v

## Configuración de HUB-CSR (Virtual-Template DVTI)
```cisco
configure terminal
hostname HUB-CSR
!
crypto ikev2 keyring KEY-FLEX
 peer SPOKE
  address 203.0.113.2 255.255.255.255
  pre-shared-key FlexKey2026!
!
crypto ikev2 profile PROF-FLEX
 match identity remote address 203.0.113.2 255.255.255.255
 authentication remote pre-share
 authentication local pre-share
 keyring local KEY-FLEX
 virtual-template 1
!
crypto ipsec profile IPSEC-FLEX
 set ikev2-profile PROF-FLEX
!
interface GigabitEthernet1
 ip address 203.0.113.1 255.255.255.252
 no shutdown
!
interface Virtual-Template1 type tunnel
 ip address 172.20.0.1 255.255.255.0
 tunnel source GigabitEthernet1
 tunnel mode ipsec ipv4
 tunnel protection ipsec profile IPSEC-FLEX
end
```

## Configuración de SPOKE-R1 (IOSv)
```cisco
configure terminal
hostname SPOKE-R1
!
crypto ikev2 keyring KEY-FLEX
 peer HUB
  address 203.0.113.1 255.255.255.255
  pre-shared-key FlexKey2026!
!
crypto ikev2 profile PROF-FLEX
 match identity remote address 203.0.113.1 255.255.255.255
 authentication remote pre-share
 authentication local pre-share
 keyring local KEY-FLEX
!
crypto ipsec profile IPSEC-FLEX
 set ikev2-profile PROF-FLEX
!
interface GigabitEthernet0/0
 ip address 203.0.113.2 255.255.255.252
 no shutdown
!
interface Tunnel0
 ip address 172.20.0.2 255.255.255.0
 tunnel source GigabitEthernet0/0
 tunnel destination 203.0.113.1
 tunnel mode ipsec ipv4
 tunnel protection ipsec profile IPSEC-FLEX
end
```

## Explicación técnica y verificación
FlexVPN unifica las VPN Site-to-Site y de acceso remoto sobre IKEv2. En `HUB-CSR`, `crypto ikev2 profile PROF-FLEX` referencia a `virtual-template 1`, de modo que cuando `SPOKE-R1` inicia la negociación IKEv2 desde `203.0.113.2` usando `KEY-FLEX`, el Hub clona dinámicamente una interfaz `Virtual-Access` protegida por `IPSEC-FLEX` (`tunnel mode ipsec ipv4`). Con `show crypto ikev2 sa` y `show running-config interface Virtual-Template1` en `HUB-CSR` se verifica la sesión IKEv2 activa y la plantilla DVTI.
