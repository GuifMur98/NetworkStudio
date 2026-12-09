# Solución — Seguridad de DHCP y ARP (Snooping + DAI)

## Configuración completa

### SW1 (`vios-l2`)

```cisco
enable
configure terminal
hostname SW1
!
vlan 10
 name LAN-USERS
exit
!
ip dhcp snooping
ip dhcp snooping vlan 1,10
no ip dhcp snooping information option
!
ip arp inspection vlan 1,10
!
interface GigabitEthernet0/2
 description UPLINK-SERVIDOR-DHCP
 switchport trunk encapsulation dot1q
 switchport mode trunk
 ip dhcp snooping trust
 ip arp inspection trust
 no shutdown
exit
!
interface range GigabitEthernet0/0 - 1
 switchport mode access
 switchport access vlan 1
 ip dhcp snooping limit rate 15
 ip arp inspection limit rate 15
 no shutdown
exit
end
write memory
```

## Explicación técnica

La combinación de DHCP Snooping y Dynamic ARP Inspection (DAI) blinda el segmento de acceso frente a dos ataques críticos de capa 2: *Rogue DHCP* y *ARP Spoofing (MITM)*. Por defecto, cuando se activa `ip dhcp snooping`, todos los puertos quedan en estado `untrusted`; solo el puerto `Gi0/2` se marca explícitamente como `trust` para aceptar respuestas `DHCPOFFER`/`DHCPACK` del servidor legítimo. El parámetro `no ip dhcp snooping information option` evita problemas de interoperabilidad cuando el router o servidor DHCP no espera Opción 82 desde un switch L2. Con los enlaces IP-MAC registrados en la *binding table*, `ip arp inspection vlan 1,10` inspecciona todos los paquetes ARP en `Gi0/0 - 1` y descarta aquellos cuya IP o MAC no coincida con la concesión legítima.

## Verificación esperada

```text
SW1# show ip dhcp snooping
Switch DHCP snooping is enabled
Switch DHCP probing is disabled
DHCP snooping is configured on following VLANs:
1,10
Insertion of option 82 is disabled
Interface                  Trusted    Allow option    Rate limit (pps)
-----------------------    -------    ------------    ----------------
GigabitEthernet0/0         no         no              15
GigabitEthernet0/1         no         no              15
GigabitEthernet0/2         yes        yes             unlimited

SW1# show ip arp inspection
Source Mac Validation      : Disabled
Destination Mac Validation : Disabled
IP Address Validation      : Disabled

 Vlan     Configuration    Operation   ACL Match          Static ACL
 ----     -------------    ---------   ---------          ----------
    1     Enabled          Active
   10     Enabled          Active
```

*(Nota: verifica también `show ip arp inspection interfaces` para confirmar el estado `Trusted` en `Gi0/2` y `Untrusted` en `Gi0/0 - 1`.)*
