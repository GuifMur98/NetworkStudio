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

Un firewall único en el perímetro representa un punto crítico de fallo. **FGCP** enlaza dos FortiGate iguales para ofrecer tolerancia a fallos en milisegundos conservando sesiones TCP vivas mediante `session-pickup`.

## 1. Requisitos de un Cluster FGCP

- Mismo modelo/VM, mismo firmware y licencia equivalente.
- Interfaces Heartbeat dedicadas conectadas entre nodos (`set hbdev`).
- Mismo `group-id` y `password` en ambos equipos.

```fortios
config system ha
    set group-id 10
    set group-name "CLUSTER_NOC"
    set mode a-p
    set password ClusterPass2026
    set hbdev "port4" 50
    set session-pickup enable
    set monitor "port1" "port2"
    set override disable
    set priority 200
end
```

## 2. Verificación de Estado y Failover

```fortios
get system ha status
diagnose sys ha checksum cluster
execute ha manage 1 admin
```

- Con `session-pickup enable`, el secundario mantiene la tabla de sesiones TCP/UDP sincronizada en tiempo real.
- Con `monitor "port1" "port2"`, si cae el enlace físico externo del primario, FGCP conmuta automáticamente al secundario.

## Errores comunes

- Activar `override enable` sin planificación causando doble failover al recuperarse un nodo reiniciado.
- Repetir el mismo `group-id` en dos clusters distintos sobre la misma red L2 causando colisión de MAC virtual.

## Checklist antes de avanzar

- [ ] Verificar estado `Sync` y checksums iguales con `get system ha status`.
- [ ] Entender el rol de `monitor` y `hbdev` en HA.
- [ ] Ejecutar un failover práctico entre dos `fortigate` en GNS3.
