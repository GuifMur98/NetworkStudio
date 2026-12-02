---
title: "Seguridad Capa 2 Profunda: DHCP Snooping, DAI, IP Source Guard y Storm-Control"
order: 2
duration: 45
objectives:
  - "Encadenar la tríada defensiva L2 en switches Cisco: DHCP Snooping + Dynamic ARP Inspection (DAI) + IP Source Guard (IPSG)."
  - "Mitigar ataques de DHCP Starvation, Rogue DHCP, ARP Spoofing (MITM) y MAC Flooding."
  - "Configurar puertos trusted frente a untrusted y rate-limits de seguridad sin falsos positivos."
examTopics: ["SEC-3.1", "SEC-3.2"]
lab: "sec-23-ipsg-dai-snooping"
quiz:
  - q: "¿Qué tabla alimenta dinámicamente tanto a Dynamic ARP Inspection (DAI) como a IP Source Guard (IPSG)?"
    options:
      - "La DHCP Snooping Binding Table (MAC - IP - VLAN - Interface - Lease)"
      - "La tabla de vecinos OSPF"
      - "La tabla NAT del ISP"
      - "El archivo startup-config"
    answer: 0
    explain: "Sin DHCP Snooping activo previamente en la VLAN, ni DAI ni IPSG saben qué IP pertenece legítimamente a cada puerto/MAC."
  - q: "Al activar 'ip dhcp snooping' en un switch Cisco, ¿qué opción se inserta por defecto en peticiones DHCP haciendo que ciertos routers IOS DHCP Relay las descarten si no coincide?"
    options:
      - "DHCP Option 82 (Relay Agent Information con giaddr=0.0.0.0)"
      - "VLAN Tag 4095"
      - "BGP Community no-export"
      - "ARP Gratuito"
    answer: 0
    explain: "En switches de acceso sin ser relay real, conviene ejecutar 'no ip dhcp snooping information option' salvo que el servidor/relay espere Option 82."
  - q: "¿Qué verifica IP Source Guard ('ip verify source') que DAI por sí solo NO inspecciona?"
    options:
      - "Filtra todo tráfico IP entrante en el puerto comprobando su IP origen (y opcionalmente MAC) contra la tabla binding, bloqueando IP Spoofing aunque no envíe ARP"
      - "Cifra los paquetes con AES-128"
      - "Reemplaza al protocolo Spanning Tree"
      - "Habilita Voice VLAN"
    answer: 0
    explain: "DAI solo valida paquetes ARP; IPSG instala filtros de hardware por puerto bloqueando paquetes IPv4 con IP origen suplantada."
  - q: "¿Qué ocurre en un puerto 'untrusted' cuando un atacante envía 200 tramas ARP falsificadas por segundo sobre un puerto limitado con DAI rate-limit por defecto (15 pps)?"
    options:
      - "El puerto entra en estado err-disabled protegiendo la CPU del switch"
      - "El switch apaga el DHCP server"
      - "El switch reenvía todas las tramas sin límite"
      - "Cambia la VLAN nativa a 999"
    answer: 0
    explain: "DAI aplica rate-limit predeterminado de 15 pps en puertos untrusted; superar el límite pasa el puerto a err-disabled."
---
## Para qué sirve este tema

En una LAN plana sin seguridad Capa 2, cualquier empleado o visitante conectado a una toma Ethernet puede hacerse pasar por el servidor DHCP o lanzar **ARP Spoofing** para capturar tráfico de toda la oficina (**Man-in-the-Middle**). La tríada **DHCP Snooping + DAI + IP Source Guard** blinda la red desde el primer puerto de acceso.

## 1. Cadena de Defensa Capa 2

1. **Port Security:** limita MACs máximas por puerto (contra MAC Flooding / CAM table overflow).
2. **DHCP Snooping:** bloquea respuestas `DHCPOFFER`/`DHCPACK` en puertos untrusted y construye la tabla confiable `{MAC, IP, VLAN, Puerto}`.
3. **DAI (`ip arp inspection`):** valida paquetes ARP en puertos untrusted contra la binding table.
4. **IP Source Guard (`ip verify source`):** bloquea tráfico IPv4 normal con IP origen suplantada.

```cisco
ip dhcp snooping
ip dhcp snooping vlan 10,20
no ip dhcp snooping information option
!
ip arp inspection vlan 10,20
!
interface GigabitEthernet0/1
 description Uplink_Hacia_Router_DHCP
 switchport mode trunk
 ip dhcp snooping trust
 ip arp inspection trust
!
interface range GigabitEthernet0/2 - 10
 switchport mode access
 switchport access vlan 10
 switchport port-security
 switchport port-security maximum 2
 switchport port-security violation restrict
 ip dhcp snooping limit rate 15
 ip verify source
```

## Errores comunes

- Activar `ip dhcp snooping` y **olvidar marcar `trust` el puerto uplink** hacia el router/servidor DHCP, dejando a toda la oficina sin IP.
- Dejar `ip dhcp snooping information option` activo frente a un router Cisco IOS que actúa como servidor DHCP sin `ip dhcp relay information trust-all`.
- Habilitar DAI o IPSG en puertos con servidores con **IP estática** sin crear antes entradas manuales `arp access-list` / `ip source binding`.

## Checklist antes de avanzar

- [ ] Auditar tabla aprendida con `show ip dhcp snooping binding` y `show ip verify source`.
- [ ] Recordar cuándo usar `no ip dhcp snooping information option`.
- [ ] Crear excepciones `arp access-list` / `ip source binding` para hosts con IP fija.
