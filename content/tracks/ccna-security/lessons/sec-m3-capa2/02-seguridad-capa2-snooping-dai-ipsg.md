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

En una red de área local sin controles de Capa 2, la confianza implícita del estándar Ethernet convierte cualquier toma de pared en un punto de ataque directo. Un usuario interno o visitante puede inundar la tabla MAC del switch, desplegar un servidor **Rogue DHCP** para convertirse en puerta de enlace maliciosa o lanzar **ARP Spoofing** para interceptar credenciales en tránsito (**Man-in-the-Middle**). La tríada defensiva de Cisco IOS —**DHCP Snooping + Dynamic ARP Inspection (DAI) + IP Source Guard (IPSG)**— combinada con **Port Security** y **Storm Control** blinda el perímetro desde el primer puerto de acceso.

## Cadena de defensa en Capa 2 y cómo interactúan sus controles

Cada mecanismo cubre un vector distinto y se apoya en la base de datos de confianza generada dinámicamente por DHCP Snooping:

| Control L2 | Ataque que mitiga | Base de decisión | Acción ante infracción |
| :--- | :--- | :--- | :--- |
| **Port Security** | MAC Flooding (desbordamiento de tabla CAM) y conexiones no autorizadas | Límite de MACs aprendidas o fijadas (`sticky`/estáticas) por puerto | `protect`, `restrict` (registra syslog) o `shutdown` (`err-disabled`) |
| **DHCP Snooping** | DHCP Starvation y Rogue DHCP Server (`DHCPOFFER`/`DHCPACK` falsos) | Clasificación de puertos `trusted` vs `untrusted` y rate-limit | Descarta mensajes de servidor DHCP en puertos `untrusted` |
| **DAI (`ip arp inspection`)** | ARP Spoofing / ARP Cache Poisoning (MitM) | Valida IP origen y MAC origen del payload ARP contra la Binding Table | Descarta tramas ARP inválidas; `err-disabled` si supera el rate-limit (15 pps) |
| **IPSG (`ip verify source`)** | IP Spoofing estático sin usar ARP ni DHCP | Instala ACLs de hardware por puerto desde la Binding Table (IP o IP+MAC) | Descarta paquetes IPv4 entrantes cuya IP origen no consta en el enlace |

## Mecánica interna: Binding Table, Option 82 y hosts con IP estática

Cuando `ip dhcp snooping` se habilita por VLAN, todos los puertos nacen en estado **untrusted**. Solo el uplink hacia el router o servidor DHCP legítimo se marca como `ip dhcp snooping trust`. Al completarse un proceso DORA válido, el switch intercepta el `DHCPACK` en el puerto `trusted` y registra en la **DHCP Snooping Binding Table** la tupla exacta: `{MAC, IP asignada, Tiempo de Lease, VLAN, Interfaz}`.

Un detalle crítico en Cisco IOS es la **DHCP Option 82 (Relay Agent Information)**: por defecto, el switch inserta Option 82 con campo `giaddr = 0.0.0.0` en los `DHCPDISCOVER` reenviados. Si el servidor DHCP corporativo o un router IOS actuando como DHCP server no tiene configurado `ip dhcp relay information trust-all`, rechazará silenciosamente las peticiones y ningún cliente obtendrá IP. En switches de acceso L2 que no actúan como relay real suele ejecutarse `no ip dhcp snooping information option`.

¿Qué ocurre con impresoras o servidores con **IP estática** en esa misma VLAN? Como nunca intercambian mensajes DHCP, no figuran en la Binding Table y serían bloqueados por DAI e IPSG. Para integrarlos sin desactivar la protección, el administrador declara excepciones explícitas mediante `arp access-list` (para DAI) e `ip source binding` (para IPSG).

## Configuración completa en Cisco IOS y verificación operativa

El siguiente bloque implementa la cadena completa en un switch de acceso con enlace troncal hacia el router/DHCP y puertos de usuario endurecidos:

```text
! 1. Activar DHCP Snooping y DAI por VLAN
ip dhcp snooping
ip dhcp snooping vlan 10,20
no ip dhcp snooping information option
!
ip arp inspection vlan 10,20
ip arp inspection validate src-mac dst-mac ip
!
! 2. Excepción para servidor o impresora con IP estática
arp access-list ACL_ARP_ESTATICO
 permit ip host 10.10.10.250 mac host 0050.5689.1122
ip arp inspection filter ACL_ARP_ESTATICO vlan 10
ip source binding 0050.5689.1122 vlan 10 10.10.10.250 interface GigabitEthernet0/10
!
! 3. Uplink confiable hacia el Core / Servidor DHCP
interface GigabitEthernet0/1
 description Uplink_Core_Router_DHCP
 switchport mode trunk
 ip dhcp snooping trust
 ip arp inspection trust
!
! 4. Puertos de acceso endurecidos (Port-Security + Snooping + DAI + IPSG + Storm-Control)
interface range GigabitEthernet0/2 - 9
 switchport mode access
 switchport access vlan 10
 switchport nonegotiate
 switchport port-security
 switchport port-security maximum 2
 switchport port-security violation restrict
 ip dhcp snooping limit rate 15
 ip verify source
 storm-control broadcast level 10.00
 storm-control action trap
```

Observa el añadido `ip arp inspection validate src-mac dst-mac ip`: fuerza al switch a comprobar también que la MAC origen de la cabecera Ethernet coincide con la MAC remitente dentro del paquete ARP, impidiendo técnicas evasivas donde se falsifica solo uno de los campos.

Para auditar el funcionamiento real en operación:

```text
SW1# show ip dhcp snooping binding
MacAddress          IpAddress        Lease(sec)  Type           VLAN  Interface
------------------  ---------------  ----------  -------------  ----  --------------------
00:50:79:66:68:01   10.10.10.15      86342       dhcp-snooping   10   GigabitEthernet0/2

SW1# show ip verify source
Interface  Filter-type  Filter-mode  IP-address       Mac-address        Vlan
---------  -----------  -----------  ---------------  -----------------  ----
Gi0/2      ip           active       10.10.10.15      permit-all         10

SW1# show ip arp inspection statistics vlan 10
 Vlan      Forwarded        Dropped     DHCP Drops      ACL Drops
 ----      ---------        -------     ----------      ---------
   10            412             18             18              0
```

## Errores comunes

- **Activar `ip dhcp snooping` y olvidar `ip dhcp snooping trust` en el uplink:** los `DHCPOFFER` legítimos serán descartados y los clientes perderán conectividad IP al renovar concesión.
- **Dejar Option 82 habilitada en acceso L2 (`no ip dhcp snooping information option`):** provoca descartes silenciosos en routers Cisco IOS DHCP server sin `relay information trust-all`.
- **Habilitar `ip verify source port-security` en imágenes sin soporte TCAM:** en plataformas virtuales (`vios-l2`), usa `ip verify source` por IP salvo que verifiques compatibilidad IP+MAC.
- **Omitir `errdisable recovery cause arp-inspection`:** un puerto que supere 15 pps quedará bloqueado hasta intervención manual.

## Checklist antes de avanzar

- [ ] Explicar cómo DHCP Snooping alimenta dinámicamente tanto a DAI como a IPSG.
- [ ] Configurar correctamente puertos `trust` frente a `untrusted` y manejar Option 82.
- [ ] Crear excepciones `arp access-list` e `ip source binding` para hosts con IP fija.
- [ ] Comprobar la tabla de enlaces y descartes reales con `show ip dhcp snooping binding`, `show ip verify source` y `show ip arp inspection statistics`.
