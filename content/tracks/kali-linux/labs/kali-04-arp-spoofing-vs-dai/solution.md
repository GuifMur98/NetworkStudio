### R-GW (Router y Servidor DHCP)

```text
configure terminal
hostname R-GW
ip dhcp excluded-address 10.88.10.1 10.88.10.9
ip dhcp pool LAN10
 network 10.88.10.0 255.255.255.0
 default-router 10.88.10.1
 dns-server 10.88.10.1
!
interface GigabitEthernet0/0
 ip address 10.88.10.1 255.255.255.0
 no shutdown
end
```

### SW1 (Switch con DHCP Snooping y Dynamic ARP Inspection)

```text
configure terminal
hostname SW1
vlan 10
 name LAN-USERS
!
ip dhcp snooping
ip dhcp snooping vlan 10
no ip dhcp snooping information option
ip arp inspection vlan 10
!
interface GigabitEthernet0/0
 description Uplink hacia R-GW (Trusted)
 switchport mode access
 switchport access vlan 10
 ip dhcp snooping trust
 ip arp inspection trust
!
interface range GigabitEthernet0/1 - 2
 description Puertos de acceso cliente/auditor (Untrusted)
 switchport mode access
 switchport access vlan 10
 spanning-tree portfast
 ip arp inspection limit rate 15
end
```

### VICTIM-PC (VPCS)

```text
ip dhcp
show ip
```

### Explicación técnica y verificación

En una LAN sin controles de Capa 2, **KALI-AUD** puede enviar respuestas ARP gratuitas falsificadas hacia `VICTIM-PC` y `R-GW` para interceptar tráfico mediante Man-in-the-Middle. Al activar `ip dhcp snooping vlan 10` en **SW1**, el switch construye dinámicamente la **DHCP Snooping Binding Table** (asociando MAC, IP asignada, VLAN e interfaz) únicamente a partir de concesiones observadas en el puerto confiable `GigabitEthernet0/0`.

Posteriormente, **Dynamic ARP Inspection (DAI)** (`ip arp inspection vlan 10`) inspecciona cada paquete ARP recibido en los puertos `untrusted` (`Gi0/1` hacia `KALI-AUD` y `Gi0/2` hacia `VICTIM-PC`) comparando el par MAC/IP origen contra la tabla de enlaces DHCP. Cualquier respuesta ARP suplantada por `KALI-AUD` es descartada automáticamente y registrada por consola. Además, `no ip dhcp snooping information option` evita que el switch descarte paquetes DHCP cuando no actúa como relay agent con Opción 82, y `ip arp inspection limit rate 15` protege la CPU frente a inundaciones ARP.

Comandos de validación esperada en **SW1**:
```text
SW1# show ip dhcp snooping binding
SW1# show ip arp inspection vlan 10
SW1# show running-config interface GigabitEthernet0/0
```
