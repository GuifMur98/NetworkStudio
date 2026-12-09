# QoS con MQC: marca en la LAN y prioriza LLQ en la WAN

## Objetivos
- Clasificar tráfico de voz y datos críticos mediante `class-map` utilizando valores DSCP (`EF` y `AF21`/`AF41`).
- Diseñar políticas de encolamiento jerárquico con MQC (`policy-map`) combinando Low Latency Queueing (`LLQ`) y `CBWFQ`.
- Garantizar baja latencia y jitter para voz con `priority percent` y ancho de banda mínimo para aplicaciones con `bandwidth percent`.
- Aplicar políticas de QoS en interfaces WAN salientes y validar contadores de paquetes clasificados y descartados.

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
| Dispositivo | Interfaz | Dirección IP / Máscara | Rol QoS |
| :--- | :--- | :--- | :--- |
| R1 | Gi0/0 / Lo0 | `10.11.1.1/30` | Borde WAN con política `PM-WAN-OUT` |
| R2 | Gi0/0 / Lo0 | `10.11.2.1/30` | Núcleo de tránsito DSCP |
| R3 | Gi0/0 / Lo0 | `10.11.3.1/30` | Extremo remoto y generación de flujo |

## Tareas
1. Configura el direccionamiento IP de enlaces y Loopbacks en `R1`, `R2` y `R3`, asegurando conectividad IP básica entre nodos.
2. En `R1`, crea dos mapas de clase: `CM-VOZ` para coincidir con `dscp ef` y `CM-DATOS` para coincidir con `dscp af21`.
3. Define el mapa de política `PM-WAN-OUT` asignando cola estricta de prioridad (`priority percent 20`) a `CM-VOZ`, ancho de banda garantizado (`bandwidth percent 40`) a `CM-DATOS` y `fair-queue` a `class-default`.
4. Aplica `PM-WAN-OUT` en dirección `output` sobre la interfaz `Gi0/0` de `R1`.
5. Verifica la política activa y los parámetros de reserva de ancho de banda en el router de borde.

## Verificación
- Ejecuta `show policy-map` en `R1` para confirmar la definición de `PM-WAN-OUT`, sus clases `CM-VOZ`, `CM-DATOS` y la cola `priority`.
- Ejecuta `show policy-map interface Gi0/0` en `R1` para inspeccionar paquetes coincidentes, tasas en bps y descartes por congestión.

## Preguntas de repaso
1. **¿Qué función cumple el comando `priority percent` dentro de un `policy-map`?**  
   Crea una cola LLQ de prioridad estricta que atiende primero los paquetes de voz/tiempo real, aplicando además un policer implícito en congestión para no ahogar el resto de clases.
2. **¿Por qué la suma de porcentajes de `priority` y `bandwidth` no debe superar el 75 % por defecto?**  
   Cisco IOS reserva por defecto el 25 % del ancho de banda de la interfaz para tráfico de control (protocolos de enrutamiento, keepalives y gestión) salvo que se modifique `max-reserved-bandwidth`.
3. **¿Cuál es la diferencia entre `match-all` y `match-any` en un `class-map`?**  
   `match-all` exige que el paquete cumpla todos los criterios listados (AND lógico), mientras que `match-any` clasifica el paquete si cumple al menos uno (OR lógico).
