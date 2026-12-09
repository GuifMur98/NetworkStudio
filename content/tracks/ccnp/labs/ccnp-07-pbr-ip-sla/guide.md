# Policy-Based Routing (PBR) con seguimiento IP SLA

## Objetivos

- Implementar **Policy-Based Routing (PBR)** en `R1` para desviar tráfico específico fuera de la decisión estándar de la tabla de enrutamiento (*RIB*).
- Configurar sondas activas **IP SLA** (`icmp-echo`) hacia el siguiente salto primario (`R2`) y vincularlas a un objeto de seguimiento (**Object Tracking**).
- Integrar `set ip next-hop verify-availability ... track` dentro del `route-map PBR-WAN` con un salto de respaldo automático hacia `R3`.
- Verificar el conmutado por falla (*failover*) de la política PBR ante la caída del enlace o del destino monitoreado.

## Topología

```text
                [ R2 (WAN Primaria) ]
                 Gi0/0          Gi0/1
                /                    \
          Gi0/0                        Gi0/0
[ R1 (Borde PBR) ] ---------------- [ R3 (WAN Respaldo) ]
                 Gi0/1          Gi0/1
```

- **R1 (`vios-l3`)**: Router de borde donde se aplica `PBR-WAN`, `IP SLA 1` y `track 1`. Conectado a `R2` (`Gi0/0`) y a `R3` (`Gi0/1`).
- **R2 (`vios-l3`)**: Siguiente salto WAN primario (`10.7.12.2`) con acceso al destino de prueba `203.0.113.10/32` (`Lo1`).
- **R3 (`vios-l3`)**: Siguiente salto WAN de respaldo (`10.7.13.2`) con acceso al mismo destino `203.0.113.10/32` (`Lo1`).

## Direccionamiento

| Dispositivo | Interfaz | Dirección IP | Rol |
|---|---|---|---|
| R1 | Lo0 | 10.7.1.1/30 | Router-ID / Gestión |
| R1 | Lo1 | 192.168.70.1/24 | Subred LAN de origen para pruebas PBR |
| R1 | Gi0/0 | 10.7.12.1/30 | Enlace WAN primario hacia R2 |
| R1 | Gi0/1 | 10.7.13.1/30 | Enlace WAN de respaldo hacia R3 |
| R2 | Lo0 | 10.7.2.1/30 | Router-ID |
| R2 | Lo1 | 203.0.113.10/32 | Destino remoto simulado |
| R2 | Gi0/0 | 10.7.12.2/30 | Enlace hacia R1 |
| R2 | Gi0/1 | 10.7.23.1/30 | Enlace hacia R3 |
| R3 | Lo0 | 10.7.3.1/30 | Router-ID |
| R3 | Lo1 | 203.0.113.10/32 | Destino remoto simulado (respaldo) |
| R3 | Gi0/0 | 10.7.23.2/30 | Enlace hacia R2 |
| R3 | Gi0/1 | 10.7.13.2/30 | Enlace hacia R1 |

## Tareas

1. **Direccionamiento IP y rutas de referencia**:
   - Configura las interfaces físicas y `Loopback` de `R1`, `R2` y `R3` según la tabla de direccionamiento.
   - En `R1`, añade una ruta estática predeterminada o específica hacia `203.0.113.10/32` apuntando a `10.7.13.2` (`R3`) con el fin de demostrar cómo PBR prioriza `R2` mientras `IP SLA 1` esté operativo.
   - En `R2` y `R3`, añade rutas estáticas de retorno hacia `192.168.70.0/24` apuntando a `R1`.

2. **Configuración de IP SLA, Object Tracking y PBR**:
   - En `R1`, define `ip sla 1` enviando sondas `icmp-echo` cada `5` segundos hacia `10.7.12.2` y prográmalo de forma permanente (`life forever start-time now`).
   - Crea `track 1 ip sla 1 reachability` para monitorear el estado booleano (`Up`/`Down`) de la sonda.
   - Define una ACL extendida (`ACL-PBR-LAN`) que coincida con el tráfico procedente de `192.168.70.0/24` hacia `203.0.113.10`.
   - Configura `route-map PBR-WAN permit 10` con `match ip address ACL-PBR-LAN`, `set ip next-hop verify-availability 10.7.12.2 10 track 1` y como respaldo `set ip next-hop 10.7.13.2`.
   - Aplica la política tanto en tráfico local (`ip local policy route-map PBR-WAN`) para pruebas desde `Lo1` en `R1`, como en la interfaz de entrada correspondiente si hubiera tráfico en tránsito.

3. **Verificación y prueba de conmutación por falla**:
   - Comprueba el estado `OK` en `show ip sla statistics` y `Up` en `show track 1`.
   - Verifica con `show route-map PBR-WAN` y `traceroute 203.0.113.10 source 192.168.70.1` que el tráfico sale por `10.7.12.2` (`R2`), y luego apaga temporalmente `Gi0/0` en `R2` para validar el failover automático hacia `10.7.13.2` (`R3`).

## Verificación

- `show route-map` en `R1` debe mostrar `route-map PBR-WAN, permit, sequence 10` con el contador de paquetes coincidentes incrementándose.
- `show track 1` en `R1` debe indicar `Reachability is Up`.
- `show ip sla summary` en `R1` debe mostrar la operación `1` activa con código de retorno `OK`.
- `traceroute 203.0.113.10 source 192.168.70.1` en `R1` debe saltar primero a `10.7.12.2` cuando el enlace primario está activo, y a `10.7.13.2` cuando el track cae a `Down`.

## Preguntas de repaso

1. **¿En qué momento del procesamiento de un paquete se evalúa PBR respecto a la tabla de enrutamiento IP normal?**
   *PBR se evalúa antes del reenvío basado en la RIB/FIB normal, cuando el paquete ingresa a la interfaz con `ip policy route-map` (o al generarse localmente si se usa `ip local policy route-map`).*
2. **¿Qué ocurre si un `route-map` PBR utiliza `set ip next-hop` sin `verify-availability` y el siguiente salto deja de responder aunque la interfaz siga físicamente `up/up`?**
   *Sin `verify-availability` ni `track`, el router seguirá intentando enviar el tráfico hacia ese Next-Hop (o fallará por ARP incompleto), provocando un agujero negro (*blackhole*) sin conmutar al enlace de respaldo.*
3. **¿Por qué se utiliza `ip local policy route-map` en este laboratorio además de `ip policy route-map`?**
   *Porque `ip policy route-map` solo inspecciona tráfico en tránsito entrante por una interfaz, mientras que los `ping` o `traceroute` generados desde el propio router (`R1`) requieren `ip local policy route-map` para someterse a PBR.*
4. **¿Qué comando permite depurar en tiempo real si un paquete coincide o no con las cláusulas del `route-map` PBR?**
   *`debug ip policy` (aplicado con precaución en entornos de laboratorio).*
