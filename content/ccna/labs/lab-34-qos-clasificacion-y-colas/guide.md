# Calidad de Servicio (QoS) con MQC: Clasificación y Colas

## Objetivos
- Implementar **MQC (Modular QoS CLI)** separando clasificación (`class-map`), política (`policy-map`) y aplicación (`service-policy`).
- Marcar paquetes en capa 3 mediante **DSCP** (`EF` para voz, `AF21` para datos críticos).
- Configurar colas prioritarias **LLQ (Low Latency Queuing)** con `priority percent` y ancho de banda garantizado **CBWFQ** con `bandwidth percent`.

## Topología
```text
 [ R1-QOS (Lo0: 192.168.10.1/24) ] Gi0/0 ====== Gi0/0 [ R2-WAN (Lo0: 192.168.20.1/24) ]
                                     10.0.12.0/30
```

## Direccionamiento
| Dispositivo | Interfaz | IP / Máscara |
| :--- | :--- | :--- |
| R1-QOS | Gi0/0 | 10.0.12.1/30 |
| R1-QOS | Loopback0 | 192.168.10.1/24 |
| R2-WAN | Gi0/0 | 10.0.12.2/30 |
| R2-WAN | Loopback0 | 192.168.20.1/24 |

## Tareas
1. Configura interfaces y OSPF Área 0 entre `R1-QOS` y `R2-WAN`.
2. Crea la ACL `ACL-VOZ` (UDP rango 16384–32767) y `ACL-WEB` (TCP 80 y 443).
3. Define `class-map match-any CM-VOZ` y `CM-WEB`.
4. Crea `policy-map PM-WAN-OUT` con `priority percent 20` + `set dscp ef` para voz, `bandwidth percent 30` + `set dscp af21` para web y `fair-queue` en `class-default`.
5. Aplica `service-policy output PM-WAN-OUT` en `Gi0/0` de `R1-QOS`.

## Verificación
- `show policy-map interface GigabitEthernet0/0` muestra las clases activas, bytes marcados y colas configuradas.

## Preguntas de repaso

1. **¿Cuáles son los tres bloques modulares de MQC en Cisco IOS?**
   *Clasificación (`class-map`), definición de acciones y colas (`policy-map`), y aplicación a una interfaz en sentido `input` o `output` (`service-policy`).*
2. **¿Por qué se utiliza `priority percent 20` para VoIP en lugar de `bandwidth percent`?**
   *`priority` activa una cola estricta de baja latencia (LLQ) que atiende los paquetes de voz antes que cualquier otra cola, reduciendo jitter y retardo, mientras limita el máximo al 20% para no ahogar el resto del tráfico.*
3. **¿Qué significado tienen los valores DSCP `EF` y `AF21`?**
   *`EF` (Expedited Forwarding, DSCP 46) identifica tráfico en tiempo real sensible a latencia como VoIP; `AF21` (Assured Forwarding, DSCP 18) marca tráfico de datos prioritarios con baja probabilidad de descarte.*
4. **¿Qué función cumple `fair-queue` dentro de `class-default`?**
   *Aplica Weighted Fair Queuing (WFQ) al tráfico no clasificado para repartir dinámicamente el ancho de banda restante entre flujos y evitar que una descarga masiva monopolice la cola por defecto.*
