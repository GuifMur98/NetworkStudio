# Manipulación de atributos BGP (Weight, MED, AS-Path)

## Objetivos

- Dominar la jerarquía de desempate (*Best Path Selection*) en BGP manipulando `Weight`, `Local Preference`, `AS-Path` y `MED`.
- Configurar `Weight` en `R1` para forzar localmente un salto preferido sin afectar a otros routers del dominio.
- Utilizar `AS-Path Prepend` y `MED` (*Multi-Exit Discriminator*) en actualizaciones salientes para orientar la decisión del sistema autónomo vecino.
- Inspeccionar la tabla BGP completa (`show ip bgp`) y verificar los criterios reales por los que una ruta resulta elegida como `best` (`>`).

## Topología

```text
           [ R2 (AS 65100) ]
            Gi0/0        Gi0/1
           /                  \
     Gi0/0                      Gi0/0
[ R1 (AS 65001) ] ---------- [ R3 (AS 65200) ]
                Gi0/1    Gi0/1
```

- **R1 (`vios-l3`)**: Router corporativo en `AS 65001`. Conectado a `R2` (`Gi0/0`) y a `R3` (`Gi0/1`).
- **R2 (`vios-l3`)**: Proveedor/par en `AS 65100`. Conectado a `R1` (`Gi0/0`) y a `R3` (`Gi0/1`).
- **R3 (`vios-l3`)**: Proveedor/par en `AS 65200`. Conectado a `R2` (`Gi0/0`) y a `R1` (`Gi0/1`).

## Direccionamiento

| Dispositivo | Interfaz | Dirección IP | Rol |
|---|---|---|---|
| R1 | Lo0 | 10.3.1.1/30 | Router-ID (`AS 65001`) |
| R1 | Lo1 | 172.16.10.1/24 | Prefijo corporativo anunciado por R1 |
| R1 | Gi0/0 | 10.3.12.1/30 | Enlace eBGP hacia R2 |
| R1 | Gi0/1 | 10.3.13.1/30 | Enlace eBGP hacia R3 |
| R2 | Lo0 | 10.3.2.1/30 | Router-ID (`AS 65100`) |
| R2 | Lo1 | 198.51.100.1/24 | Prefijo de prueba A (anunciado por R2 y R3) |
| R2 | Lo2 | 203.0.113.1/24 | Prefijo de prueba B (anunciado por R2 y R3) |
| R2 | Gi0/0 | 10.3.12.2/30 | Enlace eBGP hacia R1 |
| R2 | Gi0/1 | 10.3.23.1/30 | Enlace eBGP hacia R3 |
| R3 | Lo0 | 10.3.3.1/30 | Router-ID (`AS 65200`) |
| R3 | Lo1 | 198.51.100.1/24 | Prefijo de prueba A (anunciado por R2 y R3) |
| R3 | Lo2 | 203.0.113.1/24 | Prefijo de prueba B (anunciado por R2 y R3) |
| R3 | Gi0/0 | 10.3.23.2/30 | Enlace eBGP hacia R2 |
| R3 | Gi0/1 | 10.3.13.2/30 | Enlace eBGP hacia R1 |

## Tareas

1. **Configuración IP base y levantamiento de malla eBGP**:
   - Configura las interfaces físicas y `Loopback` en `R1`, `R2` y `R3` según la tabla de direccionamiento.
   - Configura BGP en los tres routers (`AS 65001`, `65100` y `65200`) anunciando `172.16.10.0/24` en `R1` y `198.51.100.0/24` + `203.0.113.0/24` en `R2` y `R3`.

2. **Manipulación selectiva con Weight, MED y AS-Path Prepend**:
   - En `R1`, define un `prefix-list` para `198.51.100.0/24` y un `route-map SET-WEIGHT-R3` entrante desde `R3` (`10.3.13.2`) que asigne `weight 500` únicamente a `198.51.100.0/24` (permitiendo el resto de prefijos con `weight` estándar `0`).
   - En `R1`, crea un `route-map AS-PREPEND` saliente hacia `R3` (`10.3.13.2`) con `set as-path prepend 65001 65001` y un valor de `MED` (`set metric 200`) mayor frente al `set metric 50` anunciado hacia `R2` (`10.3.12.2`).
   - En `R2`, establece `Local Preference 150` entrante hacia `R1` o permite la comparación estándar de rutas; aplica `clear ip bgp * soft` tras los cambios.

3. **Verificación del algoritmo Best Path**:
   - Inspecciona `show ip bgp` en `R1` para confirmar que `198.51.100.0/24` prefiere a `R3` (por `Weight 500`) mientras que `203.0.113.0/24` mantiene la selección estándar por menor `Router-ID`/antigüedad o hacia `R2`.
   - Comprueba en `R3` los atributos recibidos desde `R1` (`AS-Path` extendido y `MED 200`).

## Verificación

- `show ip bgp` en `R1` debe mostrar la cabecera con `Network`, `Next Hop`, `Metric`, `LocPrf`, `Weight` y `Path`, reflejando `Weight 500` para `198.51.100.0/24` vía `10.3.13.2`.
- `show ip bgp 172.16.10.0/24` en `R3` debe mostrar el `AS-Path` `65001 65001 65001` y `metric 200`.
- `show ip bgp 172.16.10.0/24` en `R2` debe mostrar `metric 50` recibido directamente desde `R1`.

## Preguntas de repaso

1. **¿Cuál es el alcance del atributo `Weight` en Cisco IOS y por qué nunca aparece en una captura de paquetes BGP UPDATE?**
   *`Weight` es un atributo propietario de Cisco de ámbito estrictamente local al router; nunca se envía en mensajes UPDATE a ningún vecino BGP.*
2. **En la tabla de atributos de BGP, ¿cuándo se evalúa el atributo `MED` (Metric) por defecto?**
   *Por defecto solo se compara entre rutas alternativas anunciadas por el mismo sistema autónomo vecino (a menos que se active `bgp always-compare-med`), y se prefiere el valor más bajo.*
3. **Si una ruta tiene `Weight 500` y otra tiene `Local Preference 300`, ¿cuál gana?**
   *Gana la ruta con `Weight 500`, ya que `Weight` es el primer criterio de selección en Cisco IOS, antes que `Local Preference`.*
4. **¿Qué ocurre si se configura un `route-map` con una única cláusula `permit 10` que filtra un `prefix-list` específico sin añadir una cláusula `permit 20` vacía al final?**
   *El `denegar implícito` al final del `route-map` bloqueará todos los demás prefijos no incluidos en la cláusula `10`.*
