---
title: "SD-WAN en FortiOS: Zonas Virtuales, Performance SLA y Failover Inteligente"
order: 6
duration: 45
objectives:
  - "Agrupar múltiples enlaces WAN dentro de una interfaz lógica SD-WAN Zone."
  - "Configurar Performance SLAs midiendo activamente latencia, jitter y pérdida de paquetes."
  - "Crear SD-WAN Rules basadas en calidad frente a balanceo clásico ECMP."
examTopics: ["FG-5.1", "FG-5.2"]
lab: "fg-07-sdwan"
quiz:
  - q: "¿Qué métricas mide continuamente un Performance SLA en FortiGate SD-WAN?"
    options:
      - "Latencia, Jitter y Pérdida de Paquetes (Packet Loss)"
      - "Solo temperatura de CPU"
      - "Uso de memoria NVRAM"
      - "Únicamente Link UP/DOWN sin probes"
    answer: 0
    explain: "SD-WAN detecta degradación lógica midiendo latencia, jitter y packet loss aunque la interfaz esté UP."
  - q: "Antes de agregar port1 y port2 como miembros de la zona virtual SD-WAN, ¿qué requisito debes cumplir?"
    options:
      - "Eliminar referencias previas directas a port1/port2 en rutas estáticas y políticas"
      - "Formatear el disco flash"
      - "Desactivar DNS"
      - "Activar Transparent Mode"
    answer: 0
    explain: "FortiOS impide sumar una interfaz a SD-WAN si sigue referenciada en reglas o rutas previas."
  - q: "¿Qué hace una regla SD-WAN 'Lowest Cost (SLA)' si un enlace incumple el umbral SLA?"
    options:
      - "Conmuta automáticamente el tráfico al siguiente miembro que sí cumpla el SLA"
      - "Apaga la interfaz física permanentemente"
      - "Reinicia el firewall"
      - "Desactiva todas las políticas"
    answer: 0
    explain: "Desvía sesiones hacia enlaces saludables sin esperar caída física de puerto."
  - q: "¿Cómo apunta la ruta por defecto cuando usas SD-WAN en FortiOS 7.x?"
    options:
      - "set dst 0.0.0.0/0 hacia virtual-wan-link (sdwan-zone)"
      - "Solo con RIPv2"
      - "Apuntando a Null0"
      - "Hacia una Loopback"
    answer: 0
    explain: "Cada miembro SD-WAN define su gateway y la ruta estática apunta a la zona virtual SD-WAN."
---
## Para qué sirve este tema

Un failover WAN clásico basado únicamente en el estado físico del puerto (*link up/down*) o en un simple ping hacia el gateway local del ISP falla ante escenarios reales de degradación (*brownouts*): el cable Ethernet sigue activo, pero la red del proveedor presenta 350 ms de latencia, alto jitter o un 15 % de pérdida de paquetes que destruye llamadas VoIP y sesiones SaaS. **FortiGate SD-WAN** —integrado de forma nativa en FortiOS 7.x sin licencias adicionales— agrupa múltiples enlaces físicos y túneles VPN IPsec en zonas lógicas, mide continuamente la calidad real extremo a extremo mediante **Performance SLAs** y dirige cada aplicación por el mejor camino disponible.

## 1. Arquitectura SD-WAN: Zonas, Miembros y Rutas

En FortiOS 7.x la configuración reside bajo `config system sdwan`. La arquitectura separa la capa física de la capa lógica de políticas y rutas:

1. **Liberación de interfaces:** FortiOS no permite añadir `port1` o `port2` como miembros SD-WAN si esas interfaces siguen referenciadas en rutas estáticas previas, políticas de firewall o servidores DHCP conflictivos. Primero se eliminan esas referencias directas.
2. **SD-WAN Zones y Members:** Se crean miembros apuntando a `port1`, `port2` o túneles `VPN_*`, indicando su `gateway` (si es IP estática) y agrupándolos dentro de una zona como `virtual-wan-link` o una zona personalizada (por ejemplo `WAN_ZONE` y `OVERLAY_ZONE`).
3. **Ruta por defecto y Política unificada:** En `config router static`, una única ruta `0.0.0.0/0` apunta al dispositivo lógico de la zona SD-WAN (`set device "virtual-wan-link"`). De igual modo, las `Firewall Policies` apuntan `dstintf "virtual-wan-link"`, simplificando drásticamente la base de reglas sin importar cuántos enlaces WAN se agreguen después.

| Modo de Regla SD-WAN (`mode`) | Criterio de selección de enlace | Cuándo utilizarlo en producción |
| :--- | :--- | :--- |
| **Manual** | Usa el primer miembro disponible según orden fijo en la regla | Enlaces Activo/Pasivo estrictos sin necesidad de medición |
| **Best Quality (`quality`)** | Selecciona dinámicamente el miembro con mejor métrica (latencia, jitter o packet loss) | Aplicaciones sensibles como voz, videollamadas o escritorios virtuales |
| **Lowest Cost (SLA)** | Prefiere el miembro de menor `cost` que cumpla los umbrales SLA; conmuta si los viola | Priorizar fibra óptica principal y desbordar a LTE/5G solo ante degradación |
| **Maximize Bandwidth (SLA)** | Balancea sesiones entre todos los miembros que cumplan el SLA | Tráfico web general para aprovechar el ancho de banda agregado de dos ISPs |

## 2. Performance SLAs y Reglas de Tráfico L7

El motor de **Performance SLA** (`config health-check`) envía sondas periódicas (`ping`, `http`, `dns` o `twamp`) hacia uno o dos servidores externos confiables (por ejemplo `1.1.1.1` y `8.8.8.8`) a través de cada miembro SD-WAN. Además de calcular `latency`, `jitter` y `packetloss`, un SLA puede opcionalmente habilitar `set update-static-route enable`: si **todos** los sondeos fallan en un miembro, FortiOS marca ese enlace como caído y retira sus rutas asociadas para forzar conmutación inmediata.

```text
config system sdwan
    set status enable
    config zone
        edit "virtual-wan-link"
        next
    end
    config members
        edit 1
            set interface "port1"
            set gateway 203.0.113.1
            set cost 10
        next
        edit 2
            set interface "port2"
            set gateway 198.51.100.1
            set cost 20
        next
    end
    config health-check
        edit "SLA_INTERNET"
            set server "1.1.1.1" "8.8.8.8"
            set protocol ping
            set interval 500
            set failtime 5
            set recoverytime 5
            set members 1 2
            config sla
                edit 1
                    set latency-threshold 80
                    set jitter-threshold 20
                    set packetloss-threshold 2
                next
            end
        next
    end
    config service
        edit 1
            set name "VOIP_BEST_QUALITY"
            set mode priority
            set dst "all"
            set protocol 17
            set start-port 5060
            set end-port 5061
            set health-check "SLA_INTERNET"
            set priority-members 1 2
        next
        edit 2
            set name "CORP_LOWEST_COST"
            set mode sla
            set dst "all"
            set health-check "SLA_INTERNET"
            set sla-compare-method number
            config sla
                edit "SLA_INTERNET"
                    set id 1
                next
            end
            set priority-members 1 2
        next
    end
end
```

## 3. Verificación de Estado SLA y Conmutación de Sesiones

Un detalle clave de arquitectura stateful es qué sucede con las sesiones activas cuando ocurre un failover SD-WAN: si `port1` incumple el SLA (sin caer físicamente), las **nuevas** sesiones usarán `port2`, mientras que las sesiones existentes permanecen en `port1` salvo que el enlace caiga por completo (`update-static-route`) o que las políticas habiliten `snat-route-change` y evaluación continua (`preserve-session-route disable`).

Los comandos de diagnóstico SD-WAN más importantes en FortiOS 7.x permiten auditar salud en tiempo real y comprobar qué miembro seleccionó cada regla:

```text
diagnose sys sdwan health-check
diagnose sys sdwan member
diagnose sys sdwan service
get router info routing-table all
```

En la salida de `diagnose sys sdwan health-check`, confirma que `state(alive)` figure en ambos miembros y observa los contadores exactos de `latency`, `jitter` y `packet loss`. Si un enlace aparece `dead`, verifica primero la conectividad del propio FortiGate hacia el servidor sonda (`execute ping-options source IP_WAN`).

## Errores comunes

- Intentar agregar `port1` o `port2` en `config members` sin haber eliminado antes sus políticas de firewall y rutas estáticas directas previas.
- Olvidar configurar el parámetro `set gateway` en un miembro SD-WAN con IP estática, provocando que el tráfico nunca salga hacia el router del ISP aunque la interfaz esté UP.
- Usar como servidor de sonda (`health-check`) únicamente la IP del gateway del ISP inmediato en lugar de un destino real de Internet; si el proveedor pierde salida troncal, la sonda seguirá respondiendo y nunca se disparará el failover.
- Configurar reglas SD-WAN sin asociar un `health-check` ni umbrales SLA, quedando reducidas a un simple balanceo estático sin reacción ante latencia o pérdida de paquetes.

## Checklist antes de avanzar

- [ ] Liberar interfaces físicas de políticas/rutas previas e integrarlas en una SD-WAN Zone con ruta `0.0.0.0/0`.
- [ ] Configurar un `health-check` con umbrales de latencia, jitter y packet loss y asociarlo a reglas `sla` o `priority`.
- [ ] Interpretar el estado de cada enlace y los valores medidos con `diagnose sys sdwan health-check` y `diagnose sys sdwan service`.
- [ ] Validar el failover degradando o desconectando el enlace primario mientras se mantiene tráfico continuo desde LAN.
