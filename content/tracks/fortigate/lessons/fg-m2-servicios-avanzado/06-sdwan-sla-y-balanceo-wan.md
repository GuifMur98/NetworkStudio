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

Un failover clásico solo reacciona cuando un cable desconecta físicamente, pero falla si el enlace WAN pierde el 20% de los paquetes o tiene 400 ms de latencia. **FortiGate SD-WAN** monitoriza calidad en tiempo real y conmuta enlaces automáticamente sin coste adicional de licencia.

## 1. Flujo de Configuración SD-WAN

1. **Liberar interfaces:** quitar referencias previas a `port1`/`port2` en rutas y políticas.
2. **Definir Miembros & Zona:** agregar `port1` y `port2` en `virtual-wan-link` con sus gateways.
3. **Ruta y Política única:** apuntar `0.0.0.0/0` y políticas salientes hacia la zona SD-WAN.
4. **Performance SLA:** sondas ICMP/HTTP midiendo `latency`, `jitter` y `packetloss`.
5. **SD-WAN Rules:** reglas por app/destino usando **Best Quality** o **Lowest Cost (SLA)**.

```fortios
diagnose sys sdwan health-check
diagnose sys sdwan member
diagnose sys sdwan service
```

## Errores comunes

- Intentar añadir `port1` a SD-WAN manteniendo una ruta por defecto anterior sobre `port1`.
- Olvidar definir `gateway` en cada miembro con IP estática.
- Crear reglas sin SLA esperando conmutación por alta latencia.

## Checklist antes de avanzar

- [ ] Consultar salud de enlaces con `diagnose sys sdwan health-check`.
- [ ] Diferenciar *Lowest Cost (SLA)* de *Best Quality*.
- [ ] Probar failover degradando o desconectando un enlace WAN en GNS3.
