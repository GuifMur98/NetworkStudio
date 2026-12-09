# eBGP con dos proveedores: vecinos y mejor camino

## Objetivos

- Configurar adyacencias eBGP directas entre un sistema autónomo empresarial (`AS 65001`) y dos proveedores de tránsito (`AS 65100` y `AS 65200`).
- Influir en la selección de salida de tráfico (*outbound path selection*) mediante el atributo `Local Preference` con `route-map`.
- Influir en la ruta de retorno (*inbound path selection*) anunciando prefijos con `AS-Path Prepend` hacia el proveedor secundario.
- Validar las sesiones BGP, la tabla BGP (`RIB`) y la instalación de mejores rutas en la tabla de enrutamiento IP.

## Topología

```text
           [ R2 (ISP1 - AS 65100) ]
            Gi0/0            Gi0/1
           /                      \
     Gi0/0                          Gi0/0
[ R1 (Edge - AS 65001) ] -------- [ R3 (ISP2 - AS 65200) ]
                 Gi0/1      Gi0/1
```

- **R1 (`vios-l3`)**: Router de borde empresarial en `AS 65001`. Conectado a `R2` por `Gi0/0` (enlace primario) y a `R3` por `Gi0/1` (enlace secundario).
- **R2 (`vios-l3`)**: Router del proveedor ISP1 en `AS 65100`. Conectado a `R1` por `Gi0/0` y a `R3` por `Gi0/1`.
- **R3 (`vios-l3`)**: Router del proveedor ISP2 en `AS 65200`. Conectado a `R2` por `Gi0/0` y a `R1` por `Gi0/1`.

## Direccionamiento

| Dispositivo | Interfaz | Dirección IP | Rol / Sistema Autónomo |
|---|---|---|---|
| R1 | Lo0 | 10.1.1.1/30 | Router-ID / Red núcleo (`AS 65001`) |
| R1 | Lo1 | 192.168.10.1/24 | Prefijo corporativo anunciado a ISPs |
| R1 | Gi0/0 | 10.1.12.1/30 | Enlace eBGP hacia R2 (ISP1) |
| R1 | Gi0/1 | 10.1.13.1/30 | Enlace eBGP hacia R3 (ISP2) |
| R2 | Lo0 | 10.1.2.1/30 | Router-ID (`AS 65100`) |
| R2 | Lo1 | 203.0.113.1/24 | Prefijo de Internet simulado |
| R2 | Gi0/0 | 10.1.12.2/30 | Enlace eBGP hacia R1 |
| R2 | Gi0/1 | 10.1.23.1/30 | Enlace eBGP inter-ISP hacia R3 |
| R3 | Lo0 | 10.1.3.1/30 | Router-ID (`AS 65200`) |
| R3 | Lo1 | 203.0.113.1/24 | Prefijo de Internet simulado |
| R3 | Gi0/0 | 10.1.23.2/30 | Enlace eBGP inter-ISP hacia R2 |
| R3 | Gi0/1 | 10.1.13.2/30 | Enlace eBGP hacia R1 |

## Tareas

1. **Direccionamiento IP de núcleo, enlaces WAN y Loopbacks**:
   - Configura las interfaces `Loopback0`, `Loopback1`, `Gi0/0` y `Gi0/1` en `R1`, `R2` y `R3` según la tabla de direccionamiento.
   - Verifica la conectividad IP directa entre vecinos antes de levantar las sesiones BGP.

2. **Sesiones eBGP y políticas de selección de camino**:
   - En `R1` (`AS 65001`), establece vecindades eBGP con `R2` (`AS 65100`) y `R3` (`AS 65200`), anuncia el prefijo corporativo `192.168.10.0/24` y desactiva `auto-summary` y `synchronization`.
   - En `R2` y `R3`, configura las sesiones eBGP hacia `R1` y entre ambos proveedores, anunciando el prefijo externo `203.0.113.0/24`.
   - En `R1`, crea un `route-map` entrante (`PREF-ISP1`) aplicado al vecino `10.1.12.2` para asignar `Local Preference 200` a las rutas recibidas de ISP1.
   - En `R1`, crea un `route-map` saliente (`AS-PREPEND`) aplicado al vecino `10.1.13.2` que añada dos veces `65001` al `AS-Path` hacia ISP2, manteniendo un `permit 20` para las rutas no modificadas si hubiera cláusulas previas.
   - Fuerza un reinicio suave (`clear ip bgp * soft`) para aplicar las políticas sin derribar las sesiones TCP.

3. **Validación de sesiones, atributos y tabla de enrutamiento**:
   - Comprueba que las sesiones eBGP se encuentren en estado `Established` y que `R1` seleccione a `R2` como mejor camino (`>`) hacia `203.0.113.0/24`.
   - Confirma en `R2` y `R3` que la ruta de retorno hacia `192.168.10.0/24` muestra el `AS-Path` alargado cuando proviene vía `R3`.

## Verificación

- `show ip bgp summary` en `R1` debe mostrar ambos vecinos (`10.1.12.2` y `10.1.13.2`) en estado `Established` (columna `State/PfxRcd` con un número entero).
- `show running-config | section router bgp` en `R1` debe reflejar las sentencias `neighbor ... route-map ...`.
- `show ip bgp 203.0.113.0/24` en `R1` debe indicar `best` sobre el camino con `localpref 200` vía `10.1.12.2`.
- `show ip bgp 192.168.10.0/24` en `R3` debe mostrar el `AS-Path` `65001 65001 65001` aprendido directamente desde `R1`.

## Preguntas de repaso

1. **¿Por qué `Local Preference` solo tiene efecto dentro de un mismo sistema autónomo y no se propaga en actualizaciones eBGP?**
   *Es un atributo bien conocido discrecional exclusivo de iBGP; cuando un router anuncia un prefijo por eBGP, elimina su valor de Local Preference.*
2. **¿Qué criterio del algoritmo Best Path de BGP se evalúa primero entre `Weight`, `Local Preference` y longitud de `AS-Path`?**
   *Primero se evalúa `Weight` (mayor valor, local al router), luego `Local Preference` (mayor valor) y posteriormente la longitud más corta de `AS-Path`.*
3. **¿Por qué el uso de `AS-Path Prepend` en sentido saliente no garantiza al 100 % el tráfico entrante desde todo Internet?**
   *Porque el proveedor remoto o sus pares pueden aplicar políticas propias (como un `Local Preference` mayor o filtros de ruta) que anulen la longitud del `AS-Path`.*
4. **¿Qué comando permite reaplicar una política BGP sin reiniciar la sesión TCP subyacente?**
   *`clear ip bgp <ip-vecino | *> soft [in | out]` (utilizando Route Refresh RFC 2918 o `soft-reconfiguration inbound`).*
