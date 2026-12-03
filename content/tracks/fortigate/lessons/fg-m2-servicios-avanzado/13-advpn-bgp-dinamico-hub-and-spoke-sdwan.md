---
title: "ADVPN (Auto-Discovery VPN) con BGP Dinámico en Arquitecturas Hub-and-Spoke"
order: 13
duration: 50
objectives:
  - "Analizar las limitaciones de latencia (tromboning) en topologías Hub-and-Spoke IPSec tradicionales."
  - "Configurar parámetros ADVPN (`auto-discovery-sender`, `auto-discovery-receiver`, `net-device`) e iBGP con Route Reflector en el Hub."
  - "Verificar túneles dinámicos On-Demand Shortcut establecidos directamente entre dos Spokes mediante CLI."
examTopics: ["ADVPN", "iBGP-RR", "Shortcut-Tunnels"]
lab: "fg-19-advpn-bgp-hub-spoke"
quiz:
  - q: "¿Qué problema resuelve ADVPN frente a una red Hub-and-Spoke IPSec clásica?"
    options:
      - "Permite crear túneles IPSec dinámicos directos Spoke-to-Spoke bajo demanda sin preconfigurar un Full-Mesh estático ni triangular tráfico por el Hub"
      - "Elimina el uso de direcciones IP en las interfaces WAN"
      - "Sustituye completamente el protocolo TCP"
      - "Cifra exclusivamente tráfico UDP SNMP"
    answer: 0
    explain: "Al detectar tráfico Spoke1 -> Spoke2, el Hub envía mensajes IKE Shortcut para que ambos Spokes negocien un túnel directo temporal."
  - q: "En una configuración ADVPN Phase 1 en el FortiGate **Hub**, ¿qué parámetro habilita al Hub para emitir sugerencias de atajo hacia los Spokes?"
    options:
      - "set auto-discovery-sender enable"
      - "set auto-discovery-receiver enable"
      - "set add-route disable"
      - "set nattraversal disable"
    answer: 0
    explain: "El Hub actúa como `auto-discovery-sender`, mientras cada Spoke configura `auto-discovery-receiver enable`."
  - q: "¿Por qué se recomienda activar `set route-reflector-client enable` en los vecinos iBGP del Hub dentro de una topología ADVPN?"
    options:
      - "Para que el Hub iBGP reanuncie las rutas aprendidas de un Spoke hacia todos los demás Spokes manteniendo intacto el `next-hop` de cada Spoke"
      - "Para borrar todas las rutas OSPF automáticamente"
      - "Para asignar direcciones DHCP por BGP"
      - "Porque BGP solo acepta 2 peers sin Route Reflector"
    answer: 0
    explain: "Con iBGP Route Reflector y sin `next-hop-self`, cada Spoke conoce la IP overlay exacta del otro Spoke para disparar el shortcut."
  - q: "¿Qué configuración crítica requiere la Phase 1 Dialup del Hub para tratar cada túnel de Spoke como interfaz dinámica independiente compatible con routing dinámico y SD-WAN?"
    options:
      - "set net-device disable en Hub (o dinámica peer-id con add-route disable según modo) junto a exchange-interface-ip enable"
      - "set mode aggressive sin preshared key"
      - "set ike-version 1 obligatorio con DES"
      - "Deshabilitar todas las políticas de firewall"
    answer: 0
    explain: "`set net-device disable` en el Hub y `exchange-interface-ip enable` optimizan escalabilidad BGP/ADVPN sobre interfaces overlay."
---
## Del Full-Mesh Imposible al On-Demand Shortcut
Configurar un mallado completo estático (`N*(N-1)/2` túneles IPSec) en 200 sucursales es inmanejable. Pero una red **Hub-and-Spoke** pura obliga a que el tráfico entre Sucursal A y Sucursal B viaje por el Data Center central (*hairpinning/tromboning*), sumando latencia y saturando el enlace del Hub. **ADVPN (Auto-Discovery VPN)** automatiza túneles directos **Spoke-a-Spoke** solo mientras exista tráfico entre ellas.

## Secuencia de Señalización ADVPN
1. Cada Spoke mantiene un túnel IPSec Dialup permanente contra el Hub y una sesión **iBGP** sobre direcciones overlay (`10.255.0.x`).
2. El Hub actúa como **BGP Route Reflector** anunciando los prefijos LAN de cada Spoke con el `next-hop` original del Spoke remoto (`next-hop-unchanged`).
3. Cuando Spoke-1 envía paquetes hacia la LAN de Spoke-2, el primer paquete atraviesa al Hub; el Hub detecta que origen y destino tienen `auto-discovery-sender` habilitado y envía un mensaje IKE **Shortcut Offer** a Spoke-1.
4. Spoke-1 y Spoke-2 intercambian sus IP públicas reales vía Hub y negocian un túnel IPSec directo `ADVPN-Shortcut` que desaparece al expirar su `idle-timeout`.

## Configuración Hub & Spoke (Fragmento Phase 1)
```text
# En HUB:
config vpn ipsec phase1-interface
    edit "HUB-VPN"
        set type dynamic
        set interface "port1"
        set peertype any
        set net-device disable
        set proposal aes256-sha256
        set auto-discovery-sender enable
        set exchange-interface-ip enable
        set psksecret <clave-compartida>
    next
end
# En SPOKE:
config vpn ipsec phase1-interface
    edit "TO-HUB"
        set interface "port1"
        set remote-gw 200.1.1.1
        set auto-discovery-receiver enable
        set exchange-interface-ip enable
        set add-route disable
    next
end
```
Verifica los atajos dinámicos activos mediante `get vpn ipsec tunnel summary` y `diagnose vpn ike gateway list` comprobando el prefijo `_0` del túnel shortcut creado automáticamente.
