---
title: "Alta Disponibilidad FortiGate (FGCP): Active-Passive, Heartbeat y Session Sync"
order: 7
duration: 45
objectives:
  - "Diseñar un cluster FGCP Active-Passive y Active-Active eliminando puntos únicos de fallo."
  - "Configurar prioridad, interfaces Heartbeat y port-monitoring para conmutación."
  - "Verificar sincronización de configuraciones y sesiones entre nodos."
examTopics: ["FG-6.1", "FG-6.2"]
lab: "fg-12-fortigate-ha-cluster"
quiz:
  - q: "¿Cuál es la diferencia entre HA Active-Passive y Active-Active en FortiOS FGCP?"
    options:
      - "Active-Passive procesa tráfico en el primario con respaldo sincronizado; Active-Active balancea inspección UTM pesada entre ambos"
      - "Active-Active no sincroniza sesiones"
      - "Active-Passive exige dos IPs LAN distintas"
      - "Active-Active admite firmwares distintos"
    answer: 0
    explain: "En ambos modos el primario recibe tramas L2 con MAC virtual; Active-Active reparte procesamiento UTM al secundario."
  - q: "En elección FGCP con 'override disabled', ¿qué tiene mayor precedencia antes del serial number?"
    options:
      - "Número de enlaces monitoreados activos (Failed monitor ports) y luego Uptime / Priority"
      - "Espacio de disco de logs"
      - "Orden alfabético del hostname"
      - "IP de gestión"
    answer: 0
    explain: "FGCP prioriza primero salud de enlaces monitoreados y luego mayor uptime (si override=disable) o prioridad (si override=enable)."
  - q: "¿Qué ocurre tras failover del primario al secundario en un cluster FGCP?"
    options:
      - "El secundario asume IP y MAC virtual del cluster enviando Gratuitous ARP a los switches"
      - "Cambia IPs por DHCP"
      - "Exige reconfigurar el router Cisco"
      - "Cierra puertos LAN"
    answer: 0
    explain: "Gratuitous ARP actualiza las tablas MAC de los switches en milisegundos sin cambiar direcciones IP."
  - q: "¿Qué comando verifica que ambos nodos HA tienen checksums sincronizados?"
    options:
      - "diagnose sys ha checksum show (y get system ha status)"
      - "show standby brief"
      - "get router info ha"
      - "execute ha ping"
    answer: 0
    explain: "get system ha status y diagnose sys ha checksum confirman estado de sincronización del cluster."
---
## Para qué sirve este tema

Un único firewall en el perímetro constituye un punto único de fallo (SPOF) capaz de desconectar toda la organización ante una caída eléctrica, fallo de hardware o actualización de firmware. **FGCP (FortiGate Clustering Protocol)** enlaza de dos a cuatro equipos FortiGate idénticos en un clúster de Alta Disponibilidad que conmuta en milisegundos mediante direcciones MAC virtuales, sincroniza la configuración en tiempo real y replica la tabla de sesiones TCP/UDP activas para que los usuarios ni siquiera perciban la caída del nodo primario.

## 1. Modos FGCP: Active-Passive vs Active-Active y Requisitos

Antes de formar un clúster FGCP es obligatorio verificar que los nodos cumplan requisitos estrictos de homogeneidad: mismo modelo físico o perfil de VM (vCPU y RAM equivalentes), exactamente la misma versión y build de firmware FortiOS, licencias FortiGuard equiparables y enlaces dedicados para el **Heartbeat (`hbdev`)**.

| Aspecto del clúster FGCP | Active-Passive (`mode a-p`) | Active-Active (`mode a-a`) |
| :--- | :--- | :--- |
| **Recepción de tramas L2** | El nodo Primario recibe el 100 % del tráfico mediante MAC virtual | El nodo Primario recibe el 100 % del tráfico y decide si deriva inspección |
| **Procesamiento de tráfico** | Todo el tráfico L3/L4 y UTM lo procesa el Primario; el Secundario queda en espera | Sesiones con inspección UTM/Proxy pesada se reparten entre Primario y Secundario |
| **Sincronización** | Config + rutas + tabla de sesiones (`session-pickup`) hacia el Secundario | Config + rutas + sesiones distribuidas entre los miembros del clúster |
| **Uso recomendado** | Estándar en el 90 % de despliegues por simplicidad de diagnóstico | Entornos con alto volumen de Deep SSL/AV/IPS que exceden un solo nodo |

En ambos modos, el protocolo FGCP asigna **direcciones MAC virtuales** determinísticas basadas en el `group-id` y el índice de interfaz (`00:09:0f:09:GROUP_ID:VCLUSTER`). Cuando el Primario falla, el Secundario asume instantáneamente las IPs y esas MAC virtuales y transmite tramas **Gratuitous ARP (GARP)** por todos los puertos de datos para actualizar las tablas MAC de los switches Cisco/FortiSwitch en cuestión de milisegundos.

## 2. Elección del Nodo Primario, `override` y `port-monitoring`

Un concepto crucial de certificación NSE4/NSE7 es el orden de precedencia mediante el cual FGCP elige qué firewall asume el rol Primario. Con `set override disable` (el valor **por defecto y recomendado**), el orden de evaluación es:

1. **Mayor número de puertos monitoreados activos** (`set monitor "port1" "port2"`): si el Primario pierde `port1`, inmediatamente tiene menos enlaces sanos y cede el control.
2. **Mayor Uptime del sistema** (si la diferencia supera 5 minutos respecto al otro nodo).
3. **Mayor `priority`** configurada manualmente (`0–255`, por defecto `128`).
4. **Mayor Serial Number** alfabético en caso de empate absoluto.

Cuando `set override enable` está activo, la prioridad configurada (`priority`) pasa por delante del `uptime` (después de los puertos monitoreados). Esto provoca un **doble failover**: cuando un Primario reparado vuelve a encenderse, arrebata el rol activo al Secundario automáticamente, generando un breve microcorte adicional. Por ello en producción se mantiene `override disable` salvo ventanas planificadas.

```text
config system ha
    set group-id 10
    set group-name "CLUSTER_PERIMETRO"
    set mode a-p
    set password ClusterPass2026!
    set hbdev "port4" 50 "port5" 50
    set session-pickup enable
    set session-pickup-connectionless enable
    set monitor "port1" "port2"
    set override disable
    set priority 200
    set ha-mgmt-status enable
    config ha-mgmt-interfaces
        edit 1
            set interface "port6"
            set gateway 192.168.99.1
        next
    end
end
```

Observa dos buenas prácticas en el bloque anterior: definir **dos interfaces Heartbeat** (`port4` y `port5`) evita situaciones de *Split-Brain* si un cable se suelta, y configurar `ha-mgmt-status enable` permite acceder directamente por SSH/HTTPS a la IP dedicada de gestión del nodo Secundario sin pasar por el Primario.

## 3. Verificación de Sincronización y Gestión desde CLI

Una vez configurado el clúster en ambos equipos, se audita el estado de sincronización, los checksums de configuración y las estadísticas de failover mediante comandos específicos. Si necesitas acceder al CLI del nodo Secundario desde la consola del Primario sin cable de consola adicional, utiliza `execute ha manage INDEX_ID ADMIN_USER`.

```text
get system ha status
diagnose sys ha checksum cluster
diagnose sys ha history read
execute ha failover set 1
```

En `get system ha status` debes comprobar que `Model` y `Mode` coincidan, que ambos seriales aparezcan listados bajo `Primary` y `Secondary`, y que `Configuration Status` muestre `in-sync`. Si aparece `out-of-sync`, ejecuta `diagnose sys ha checksum show` en ambos nodos para identificar qué VDOM o tabla (`global`, `root`) presenta discrepancia y forzar resincronización con `execute ha synchronize start`.

## Errores comunes

- Habilitar `set override enable` sin justificación operativa, causando un segundo failover inesperado cada vez que el nodo reparado regresa en línea tras un reinicio o fallo eléctrico.
- Configurar el mismo `group-id` en dos clústeres independientes conectados al mismo dominio Broadcast L2, provocando colisiones idénticas de MAC virtuales `00:09:0f:09:...` en los switches.
- Usar un único enlace Heartbeat sin redundancia o enrutar el Heartbeat a través de un switch congestionado sin VLAN aislada, desencadenando escenarios de Split-Brain donde ambos nodos se declaran Primarios.
- Olvidar configurar el mismo `hbdev` o incluir interfaces WAN/LAN en `monitor` solo en uno de los nodos, desalineando la elección de clúster.

## Checklist antes de avanzar

- [ ] Explicar las diferencias arquitectónicas entre FGCP Active-Passive y Active-Active.
- [ ] Memorizar el orden de elección del Primario según `override disable` vs `override enable`.
- [ ] Configurar `hbdev` redundante, `session-pickup enable`, `monitor` e interfaz `ha-mgmt`.
- [ ] Confirmar estado `in-sync` y checksums idénticos con `get system ha status` y `diagnose sys ha checksum cluster`.
