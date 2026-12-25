# CEF (FIB/Adjacency), PBR con Object Tracking y BGP RTBH (Null0 + Community 65535:666)

## Objetivos

- Analizar cómo el plano de control (OSPF/BGP en RIB) alimenta al plano de datos **CEF** (**FIB** + **Adjacency Table**) en `PE1`, `P1` y `PE2`.
- Implementar **Policy-Based Routing (PBR)** condicional mediante **IP SLA** y **Object Tracking** para evitar agujeros negros si falla el siguiente salto.
- Desplegar mitigación DDoS **RTBH (*Remotely Triggered Black Hole*)** anunciando un prefijo víctima (`198.51.100.10/32`) con la community bien conocida **BLACKHOLE `65535:666` (RFC 7999)** hacia `Null0`.
- Comparar el filtrado completo por destino de RTBH con las capacidades granulares de **BGP Flowspec** y la sincronización temporal **PTP** de infraestructura.

## Topología

```text
[ PE1 (Edge / Trigger Receiver) ] Gi0/0 <---10.53.12.0/30---> Gi0/0 [ P1 (Core) ] Gi0/1 <---10.53.23.0/30---> Gi0/0 [ PE2 (Trigger / Origin) ]
  Lo0: 10.53.0.1/32                                                   Lo0: 10.53.0.2/32                             Lo0: 10.53.0.3/32
  Null0 NH: 192.0.2.254/32                                                                                          Lo10: 198.51.100.10/32
```

## Direccionamiento

| Dispositivo | Interfaz | Dirección IP / Máscara | Rol |
| :--- | :--- | :--- | :--- |
| `PE1` | `Gi0/0` / `Loopback0` | `10.53.12.1/30` / `10.53.0.1/32` | Borde receptor RTBH y PBR |
| `P1` | `Gi0/0` / `Gi0/1` / `Lo0` | `10.53.12.2/30` / `10.53.23.1/30` / `10.53.0.2/32` | Router núcleo de tránsito |
| `PE2` | `Gi0/0` / `Lo0` / `Lo10` | `10.53.23.2/30` / `10.53.0.3/32` / `198.51.100.10/32` | Router trigger / prefijo víctima |

## Tareas

1. **Underlay OSPF e inspección CEF:** Configura las interfaces P2P y Loopbacks en `PE1`, `P1` y `PE2` con OSPF área 0. Verifica en `PE1` la resolución FIB y de adyacencia L2 hacia `10.53.0.3` mediante `show ip cef 10.53.0.3 255.255.255.255` y `show adjacency detail`.
2. **PBR con IP SLA Object Tracking:** En `PE1`, crea una sonda `ip sla 10` (`icmp-echo 10.53.12.2`), asóciala a `track 10 ip sla 10 reachability` y construye un `route-map RM-PBR-TRACK` con `set ip next-hop verify-availability 10.53.12.2 10 track 10`.
3. **Infraestructura RTBH en `PE1`:** Activa `ip bgp-community new-format`, crea la ruta negra estática `ip route 192.0.2.254 255.255.255.255 Null0`, define `ip community-list standard CL-BLACKHOLE permit 65535:666` y crea el `route-map RM-RTBH-IN` que reescriba el next-hop hacia `192.0.2.254` cuando coincida con `CL-BLACKHOLE`.
4. **Sesión iBGP y Trigger desde `PE2`:** Levanta iBGP AS `65000` entre `PE1` (`10.53.0.1`) y `PE2` (`10.53.0.3`) con `send-community`. Desde `PE2`, anuncia `198.51.100.10/32` adjuntando la community `65535:666` y confirma en `PE1` que la FIB (`show ip cef 198.51.100.10`) apunta ahora a `discard` / `Null0`.

## Verificación

- `PE1# show ip cef 10.53.0.3 255.255.255.255` debe mostrar siguiente salto `10.53.12.2`.
- `PE1# show adjacency detail` muestra la encapsulación L2 precalculada en `GigabitEthernet0/0` hacia `10.53.12.2`.
- `PE1# show ip route 192.0.2.254` confirma la ruta estática hacia `Null0`.
- `PE1# show ip bgp 198.51.100.10/32` muestra la community `65535:666` recibida.
- `PE1# show route-map` lista tanto `RM-RTBH-IN` como `RM-PBR-TRACK`.

## Preguntas de repaso

1. **¿Por qué `show ip cef 198.51.100.10` muestra `drop` o `discard` una vez aplicado RTBH?**
   *Porque el `route-map` de entrada en BGP reescribe el `NEXT_HOP` hacia `192.0.2.254`, cuya ruta apunta a `Null0`, programando una adyacencia de descarte inmediato en hardware CEF sin saturar la CPU.*
2. **¿Qué ocurre si omites `neighbor ... send-community` en una sesión iBGP de RTBH?**
   *Cisco IOS no envía communities estándar por defecto a vecinos BGP, por lo que `PE1` recibiría el prefijo sin la marca `65535:666` y no activaría el blackhole.*
3. **¿Qué problema evita `verify-availability ... track 10` dentro de una política PBR?**
   *Evita que el router siga forzando tráfico hacia un next-hop caído aunque la interfaz física local siga `up/up` (ej. caída detrás de un switch L2 o falla de extremo remoto), haciendo fallback automático a la tabla de rutas normal.*
4. **¿Cuándo preferirías BGP Flowspec frente a RTBH?**
   *Cuando necesitas mitigar un vector específico (ej. inundación UDP puerto 53 o DNS amplification) manteniendo operativo el tráfico web/HTTPS legítimo hacia la misma IP víctima.*
