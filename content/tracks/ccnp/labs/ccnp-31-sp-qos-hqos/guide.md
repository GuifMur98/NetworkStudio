# QoS de Operador: Hierarchical QoS (HQoS) y MPLS EXP

## Objetivos
- Diseñar una política de QoS jerárquica (HQoS) de dos niveles (`PARENT-SHAPE` y `CHILD-LLQ`) en un router de borde Service Provider (`PE1`).
- Aplicar conformado de tráfico (`shape average`) en la política padre para limitar la tasa agregada hacia un cliente o subinterfaz.
- Anidar la política hija (`service-policy CHILD-LLQ`) para priorizar tráfico sensible dentro del límite conformado.
- Comprender la traducción de marcado DSCP a bits MPLS Experimental (`MPLS EXP`) en redes de operador.

## Topología
```text
          +-------+
          |  P1   |
          |vios-l3|
          +-------+
         /         \
+-------+           +-------+
|  PE1  |           |  PE2  |
|vios-l3|           |vios-l3|
+-------+           +-------+
         \         /
          +-------+
          |  P2   |
          |vios-l3|
          +-------+
```

## Direccionamiento
| Dispositivo | Interfaz | Dirección IP / Máscara | Rol HQoS |
| :--- | :--- | :--- | :--- |
| PE1 | Gi0/0 / Lo0 | `10.31.1.1/30` | Borde SP con `PARENT-SHAPE` + `CHILD-LLQ` |
| P1 | Gi0/0 / Lo0 | `10.31.2.1/30` | Core MPLS / tránsito |
| P2 | Gi0/0 / Lo0 | `10.31.3.1/30` | Core MPLS / tránsito alternativo |
| PE2 | Gi0/0 / Lo0 | `10.31.4.1/30` | Borde SP remoto |

## Tareas
1. Configura el direccionamiento IP base de enlaces y Loopbacks en `PE1`, `P1`, `P2` y `PE2`.
2. En `PE1`, crea el `policy-map` hijo `CHILD-LLQ` con clasificación de voz (`priority percent 20`) y encolamiento equitativo (`fair-queue`) para `class-default`.
3. Crea el `policy-map` padre `PARENT-SHAPE` aplicando `shape average 10000000` (10 Mbps) sobre `class-default` y anidando `service-policy CHILD-LLQ`.
4. Aplica `PARENT-SHAPE` en dirección `output` sobre la interfaz `Gi0/0` de `PE1`.
5. Verifica que ambas políticas figuran correctamente enlazadas en la configuración del router.

## Verificación
- Ejecuta `show policy-map` en `PE1` para confirmar la definición de `PARENT-SHAPE` y `CHILD-LLQ`.
- Ejecuta `show policy-map interface Gi0/0` para observar la jerarquía padre/hijo aplicada y los contadores de shaping/encolamiento.

## Preguntas de repaso
1. **¿Por qué se necesita Hierarchical QoS (HQoS) en interfaces de alta velocidad o subinterfaces?**  
   Porque `priority` o `bandwidth` requieren detectar congestión a velocidad física de puerto (ej. 1 Gbps); al aplicar `shape average 10000000` en la política padre, se crea una cola virtual de 10 Mbps dentro de la cual la política hija puede priorizar correctamente los flujos.
2. **¿Qué diferencia hay entre `shaping` y `policing` en redes Service Provider?**  
   `Shaping` almacena el tráfico excedente en búferes y lo suaviza a la tasa contratada (evitando descartes inmediatos), mientras `policing` descarta o remarca (`set mpls experimental`) los paquetes que superan el CIR.
3. **¿Cómo mantiene un núcleo MPLS la diferenciación QoS de paquetes IP del cliente?**  
   Los routers PE copian los 3 bits más significativos de IP Precedence/DSCP al campo `EXP` (3 bits) de la cabecera MPLS (modelo Uniform o Pipe), permitiendo que los routers `P` apliquen PHB sin inspeccionar la cabecera IP interna.
