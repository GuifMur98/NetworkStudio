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
## Para qué sirve este tema

Conectar cientos de sucursales mediante túneles IPsec estáticos en malla completa (*Full-Mesh*) requiere mantener `N*(N-1)/2` configuraciones separadas, volviendo inmanejable la operación ante cada nueva oficina o cambio de IP WAN. Por el contrario, una topología **Hub-and-Spoke** tradicional simplifica la gestión, pero obliga a que todo el tráfico entre Sucursal A y Sucursal B viaje hasta el Data Center central y regrese (*hairpinning / tromboning*), duplicando la latencia de voz/video y saturando el enlace del Hub. **ADVPN (Auto-Discovery VPN)** de Fortinet combina la simplicidad administrativa de Hub-and-Spoke con túneles **On-Demand Shortcut** dinámicos directos Spoke-a-Spoke creados automáticamente solo mientras existe tráfico activo.

## 1. Comparativa Topológica: Full-Mesh, Hub-and-Spoke y ADVPN

Entender las compensaciones arquitectónicas entre las tres opciones de interconexión VPN es clave en diseño NSE7 Enterprise Firewall / SD-WAN:

| Criterio de diseño | Full-Mesh Estático | Hub-and-Spoke Clásico | ADVPN + iBGP Route Reflector |
| :--- | :--- | :--- | :--- |
| **Escalabilidad de configuración** | Muy baja (`N*(N-1)/2` túneles manuales) | Alta (1 túnel por Spoke hacia el Hub) | Alta (solo se configuran túneles Dialup al Hub) |
| **Latencia Spoke-a-Spoke** | Óptima (salto directo) | Subóptima (doble salto pasando por el Hub) | Óptima tras el primer paquete (túnel shortcut directo) |
| **Consumo de ancho de banda en Hub** | Mínimo | Alto (todo tráfico inter-sucursal cruza el Hub) | Mínimo (solo señalización IKE/BGP y primer paquete) |
| **Soporte de SD-WAN Overlay** | Complejo de operar | Sencillo pero limitado al Hub | Nativo sobre múltiples overlays (ISP1 / ISP2) |

## 2. Secuencia de Señalización IKE Shortcut y Rol de iBGP

Para que ADVPN funcione sin configurar manualmente las IPs remotas entre sucursales, dos mecanismos cooperan de forma coordinada: el plano de enrutamiento **iBGP con Route Reflector** sobre el overlay VPN y los mensajes propietarios IKE **Shortcut Offer / Query / Reply**.

1. **Establecimiento del Overlay Base:** Cada Spoke negocia un túnel IPsec permanente contra el Hub (`type dynamic` en el Hub). Mediante `set exchange-interface-ip enable`, ambos extremos intercambian sus direcciones IP overlay (por ejemplo Hub `10.255.0.1`, Spoke-1 `10.255.0.11`, Spoke-2 `10.255.0.12`).
2. **Anuncio de Prefijos vía iBGP Route Reflector:** Cada Spoke forma vecindad iBGP hacia `10.255.0.1`. En el Hub se habilita `set route-reflector-client enable` **sin modificar el `next-hop`** (no usar `next-hop-self`). Así, Spoke-1 aprende que la LAN de Spoke-2 (`10.20.0.0/24`) es alcanzable vía `next-hop 10.255.0.12`, aunque la ruta recursiva inicial hacia `10.255.0.12` todavía apunte por el túnel hacia el Hub.
3. **Detección y Disparo del Shortcut:** Cuando un host en Spoke-1 envía paquetes hacia `10.20.0.50`, el tráfico inicial viaja hacia el Hub. Al reenviar ese paquete de un Spoke hacia otro, el Hub —configurado con `set auto-discovery-sender enable`— detecta que ambos extremos participan en ADVPN y envía un mensaje **IKE Shortcut Offer** hacia Spoke-1 indicando la IP pública WAN de Spoke-2.
4. **Negociación Directa y Teardown:** Spoke-1 inicia un **Shortcut Query**, Spoke-2 responde con **Shortcut Reply** a través del Hub y ambos negocian directamente un túnel IPsec dinámico (`TO-HUB_0`) basado en la plantilla Phase 1/2 existente. Al cesar el tráfico y vencer el `idle-timeout`, el túnel dinámico se destruye automáticamente liberando memoria y SAs.

## 3. Configuración ADVPN e iBGP en Hub y Spoke

El parámetro `set net-device disable` en el Hub junto con `set add-route disable` en Phase 1 permite gestionar cientos de Spokes dinámicos bajo un único túnel lógico sin generar rutas estáticas IKE automáticas que entren en conflicto con BGP. En `config vpn ipsec phase2-interface`, los selectores permanecen abiertos (`0.0.0.0/0` a `0.0.0.0/0`) porque el control de qué redes atraviesan el túnel recae sobre BGP y las Firewall Policies.

```text
# --- CONFIGURACIÓN EN EL HUB ---
config vpn ipsec phase1-interface
    edit "HUB_ADVPN"
        set type dynamic
        set interface "port1"
        set ike-version 2
        set peertype any
        set net-device disable
        set proposal aes256-sha256
        set auto-discovery-sender enable
        set exchange-interface-ip enable
        set add-route disable
        set psksecret AdvpnLabKey2026!
    next
end

config router bgp
    set as 65100
    set router-id 10.255.0.1
    config neighbor-group
        edit "SPOKE_PEERS"
            set remote-as 65100
            set route-reflector-client enable
        next
    end
    config neighbor-range
        edit 1
            set prefix 10.255.0.0 255.255.255.0
            set neighbor-group "SPOKE_PEERS"
        next
    end
end

# --- CONFIGURACIÓN EN EL SPOKE ---
config vpn ipsec phase1-interface
    edit "TO_HUB"
        set interface "port1"
        set ike-version 2
        set peertype any
        set proposal aes256-sha256
        set remote-gw 203.0.113.1
        set auto-discovery-receiver enable
        set exchange-interface-ip enable
        set add-route disable
        set psksecret AdvpnLabKey2026!
    next
end
```

Para comprobar en el Hub y los Spokes que los túneles shortcut dinámicos se crean al enviar tráfico entre sucursales, revisa la aparición de subinterfaces dinámicas terminadas en `_0`, `_1` junto con las rutas BGP aprendidas:

```text
get vpn ipsec tunnel summary
diagnose vpn ike gateway list
get router info bgp summary
get router info routing-table bgp
```

## Errores comunes

- Habilitar `set next-hop-self enable` en el Route Reflector iBGP del Hub: al sobrescribir el `next-hop` con la IP overlay del Hub, los Spokes nunca ven el `next-hop` del Spoke remoto y no disparan mensajes Shortcut hacia él (a menos que usen el modo BGP sobre loopback con extensiones específicas).
- Activar `set nat enable` en las políticas del Hub (`HUB_ADVPN -> HUB_ADVPN`) por donde transita el primer paquete antes de formarse el shortcut, alterando las direcciones origen/destino y rompiendo el enrutamiento extremo a extremo.
- Olvidar `set auto-discovery-receiver enable` en el Spoke o `set auto-discovery-sender enable` en el Hub; el tráfico seguirá fluyendo siempre haciendo tromboning por el Hub sin error aparente, pero el túnel directo nunca se negociará.
- Tener Spokes detrás de NAT estricto donde ambos extremos comparten puertos bloqueados sin `nat-traversal enable` o sin configuración adecuada de SD-WAN/IKEv2.

## Checklist antes de avanzar

- [ ] Explicar cómo **ADVPN** elimina el tromboning Spoke-Hub-Spoke sin mantener un Full-Mesh estático.
- [ ] Configurar `auto-discovery-sender` en el Hub, `auto-discovery-receiver` en Spokes y `net-device disable`.
- [ ] Desplegar **iBGP Route Reflector** con `neighbor-range` en el Hub conservando el `next-hop` original del Spoke.
- [ ] Validar el levantamiento dinámico de túneles shortcut (`_0`) con `get vpn ipsec tunnel summary` y `diagnose vpn ike gateway list`.
