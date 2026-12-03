---
title: "Ataques L2: ARP Spoofing / MitM Controlado y Mitigación DAI"
order: 4
duration: 45
objectives:
  - "Comprender cómo el protocolo ARP sin estado permite envenenar cachés MAC-IP (`arpspoof` / `ettercap`) en dominios broadcast L2."
  - "Demostrar de forma controlada la interceptación de tráfico en laboratorio y observar la traza en Wireshark/tcpdump."
  - "Neutralizar completamente el ataque en Cisco IOS habilitando DHCP Snooping y Dynamic ARP Inspection (DAI)."
examTopics: ["KALI-2.1", "ARP-Spoofing", "DAI"]
lab: "kali-04-arp-spoofing-vs-dai"
quiz:
  - q: "¿Por qué acepta un host respuestas ARP (ARP Replies) aunque nunca haya enviado una petición previa (ARP Request)?"
    options:
      - "ARP es un protocolo sin estado (stateless) y sin autenticación criptográfica; el sistema operativo actualiza su caché con la última respuesta recibida"
      - "Porque ARP usa TLS 1.3"
      - "Porque el switch firma todas las tramas ARP"
      - "Solo ocurre en Windows XP"
    answer: 0
    explain: "El diseño original de Ethernet/ARP confía en cualquier anuncio ARP gratuito dentro del mismo segmento broadcast."
  - q: "¿Qué condición previa exige Cisco IOS para que Dynamic ARP Inspection (DAI) funcione correctamente sin depender de listas manuales ARP ACL?"
    options:
      - "Tener activo `ip dhcp snooping` y la tabla de enlaces DHCP Snooping Binding Database en esa VLAN"
      - "Tener BGP configurado"
      - "Desactivar PortFast"
      - "Activar HSRP exclusivamente"
    answer: 0
    explain: "DAI consulta la tabla confiable construida por DHCP Snooping (o ARP ACLs estáticas) para validar cada par IP-MAC."
  - q: "¿En qué estado queda un puerto de usuario cuando el atacante intenta enviar ráfagas ARP spoofing superando `ip arp inspection limit rate`?"
    options:
      - "Err-disabled (bloqueado automáticamente para proteger la VLAN)"
      - "Trunk dinámico"
      - "Root Bridge"
      - "Promiscuous"
    answer: 0
    explain: "El límite por defecto (15 pps) detecta tormentas de arpspoof y aísla el puerto malicioso en `err-disabled`."
  - q: "¿Qué puertos del switch deben declararse explícitamente como `ip arp inspection trust`?"
    options:
      - "Únicamente los enlaces uplinks hacia otros switches, routers o firewalls legítimos; nunca puertos de usuarios finales"
      - "Todos los puertos del switch sin excepción"
      - "Ningún puerto debe ser trust"
      - "Solo los puertos apagados"
    answer: 0
    explain: "Los puertos de usuario deben permanecer untrusted para ser inspeccionados; solo uplinks entre infraestructura son trusted."
---
## El Vector Más Común en LAN Corporativas: ARP Spoofing
Cuando una máquina atacante y sus víctimas comparten la misma VLAN, basta enviar respuestas ARP falsificadas indicando al PC víctima "el Gateway está en mi MAC" y al Gateway "el PC víctima está en mi MAC". Activando `sysctl -w net.ipv4.ip_forward=1`, el tráfico fluye silenciosamente a través de la estación auditora.

## Prueba Controlada vs Defensa Activa
1. **Antes de la defensa:** El PC muestra en `arp` que el Gateway cambió a la MAC de la máquina Linux (`arpspoof -i ens3 -t <victima> <gateway>`).
2. **Despliegue Blue Team en el Switch (`SW1`):**
```text
ip dhcp snooping
ip dhcp snooping vlan 10
ip arp inspection vlan 10
!
arp access-list ARP-STATIC-SERVERS
 permit ip host 10.10.10.1 mac host <MAC-GATEWAY>
ip arp inspection filter ARP-STATIC-SERVERS vlan 10
!
interface GigabitEthernet0/0   # Uplink al Gateway/Router
 ip dhcp snooping trust
 ip arp inspection trust
```
3. **Después de la defensa:** En cuanto Linux reanuda los paquetes ARP falsos en el puerto `untrusted`, IOS registra `%SW_DAI-4-DHCP_SNOOPING_DENY`, descarta las tramas fraudulentas y protege el tráfico.
