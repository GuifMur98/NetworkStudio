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
