# Redundancia FHRP: HSRPv2 y VRRPv3 con Track de Uplink

## Objetivos
- Configurar HSRPv2 en el segmento LAN compartido para proveer puerta de enlace redundante con direccionamiento virtual.
- Implementar Object Tracking sobre la interfaz de uplink para detectar pérdida de conectividad hacia la red externa.
- Ajustar prioridad, `preempt` y decremento dinámico de prioridad en HSRP ante caída del enlace superior.
- Comparar el comportamiento de transición entre HSRPv2 y VRRP en escenarios de alta disponibilidad.

## Topología
```text
          +-------+
          |  R2   |
          |vios-l3|
          +-------+
         /         \
 Gi0/0  /           \ Gi0/0
+-------+           +-------+
|  R1   |===========|  R3   |
|vios-l3|   Gi0/1   |vios-l3|
+-------+           +-------+
```

## Direccionamiento
| Dispositivo | Interfaz | Dirección IP / Máscara | Rol FHRP |
| :--- | :--- | :--- | :--- |
| R1 | Gi0/0 / Lo0 | `10.10.1.1/30` | Gateway Activo HSRP grupo 10 |
| R2 | Gi0/0 / Lo0 | `10.10.2.1/30` | Router de núcleo / Uplink |
| R3 | Gi0/0 / Lo0 | `10.10.3.1/30` | Gateway Standby HSRP grupo 10 |
| VIP | Grupo 10 | `192.168.10.1/24` | IP virtual compartida |

## Tareas
1. Configura el direccionamiento IP base y las interfaces Loopback en `R1`, `R2` y `R3` según la topología de laboratorio.
2. En `R1`, define un objeto de seguimiento (`track 10`) que supervise el estado `line-protocol` de la interfaz uplink `Gi0/1`.
3. Habilita HSRPv2 en la interfaz `Gi0/0` de `R1` y `R3` con el grupo `10` y la dirección virtual `192.168.10.1`.
4. Asigna prioridad `120` y `preempt` en `R1`, asociando el `track 10` con un decremento de `30` puntos, mientras `R3` mantiene prioridad por defecto (`100`) y `preempt`.
5. Simula un fallo en el uplink de `R1` y valida la conmutación automática hacia `R3`.

## Verificación
- Ejecuta `show standby brief` en `R1` para confirmar la versión HSRPv2, el grupo `10`, el estado `Active` y la IP virtual `192.168.10.1`.
- Ejecuta `show track 10` en `R1` para comprobar el estado `Up` del objeto monitoreado.
- Tras apagar temporalmente `Gi0/1` en `R1`, verifica que la prioridad baja de `120` a `90` y `R3` asume el rol `Active`.

## Preguntas de repaso
1. **¿Qué ventajas introduce HSRPv2 frente a HSRPv1?**  
   HSRPv2 amplía el rango de grupos de `0-255` a `0-4095`, soporta IPv6 nativo, usa la dirección multicast `224.0.0.102` y emplea un rango distinto de MAC virtuales (`0000.0c9f.fxxx`).
2. **¿Por qué es imprescindible configurar `preempt` junto con Object Tracking?**  
   Sin `preempt`, aunque la prioridad del router activo caiga por debajo de la del standby, el standby no tomará el rol activo, ni el router original recuperará el rol al restaurarse el uplink.
3. **¿Cómo calcular el valor de decremento en `standby 10 track 10 decrement`?**  
   Debe ser mayor que la diferencia entre la prioridad del router activo y la del standby (`120 - 100 = 20`, por lo que `30` garantiza que `90 < 100`).
