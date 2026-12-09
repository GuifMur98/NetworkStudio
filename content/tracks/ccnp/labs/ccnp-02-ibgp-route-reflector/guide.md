# iBGP con Route Reflector y Loopbacks

## Objetivos

- Construir un plano de enrutamiento subyacente (*underlay* IGP con OSPFv2) que garantice alcanzabilidad entre todas las interfaces `Loopback0`.
- Desplegar vecindades iBGP estables basadas en `Loopback0` mediante `update-source Loopback0`.
- Eliminar el requisito de malla completa (*full-mesh*) en `AS 65001` configurando a `R2` como *Route Reflector* (`route-reflector-client`) para `R1` y `R3`.
- Asegurar la resolubilidad del *Next-Hop* en los clientes aplicando `next-hop-self` cuando el escenario incorpora rutas externas o límites eBGP.

## Topología

```text
                 [ R2 (Route Reflector) ]
                   Gi0/0          Gi0/1
                  /                    \
            Gi0/0                        Gi0/0
[ R1 (Cliente RR) ] - - - - - - - - - [ R3 (Cliente RR) ]
                 Gi0/1 (enlace IGP) Gi0/1
```

- **R1 (`vios-l3`)**: Cliente de *Route Reflector* en `AS 65001`. Conectado a `R2` por `Gi0/0` y a `R3` por `Gi0/1`.
- **R2 (`vios-l3`)**: *Route Reflector* central en `AS 65001`. Conectado a `R1` por `Gi0/0` y a `R3` por `Gi0/1`.
- **R3 (`vios-l3`)**: Cliente de *Route Reflector* en `AS 65001`. Conectado a `R2` por `Gi0/0` y a `R1` por `Gi0/1`.

## Direccionamiento

| Dispositivo | Interfaz | Dirección IP | Rol |
|---|---|---|---|
| R1 | Lo0 | 10.2.1.1/30 | Origen de sesión iBGP y Router-ID |
| R1 | Lo1 | 192.168.11.1/24 | Prefijo anunciado en iBGP por R1 |
| R1 | Gi0/0 | 10.2.12.1/30 | Enlace IGP hacia R2 |
| R1 | Gi0/1 | 10.2.13.1/30 | Enlace IGP hacia R3 |
| R2 | Lo0 | 10.2.2.1/30 | Origen de sesión iBGP (Route Reflector) |
| R2 | Gi0/0 | 10.2.12.2/30 | Enlace IGP hacia R1 |
| R2 | Gi0/1 | 10.2.23.1/30 | Enlace IGP hacia R3 |
| R3 | Lo0 | 10.2.3.1/30 | Origen de sesión iBGP y Router-ID |
| R3 | Lo1 | 192.168.33.1/24 | Prefijo anunciado en iBGP por R3 |
| R3 | Gi0/0 | 10.2.23.2/30 | Enlace IGP hacia R2 |
| R3 | Gi0/1 | 10.2.13.2/30 | Enlace IGP hacia R1 |

## Tareas

1. **Configuración de Loopbacks, enlaces físicos y IGP subyacente (OSPFv2)**:
   - Configura las direcciones IP en `Lo0`, `Lo1` (en `R1` y `R3`), `Gi0/0` y `Gi0/1` de los tres routers.
   - Habilita `OSPF` proceso `1` en Área `0` sobre los enlaces `10.2.12.0/30`, `10.2.23.0/30`, `10.2.13.0/30` y las interfaces `Loopback0` (configurando `ip ospf network point-to-point` en `Lo0` para preservar la máscara `/30`).

2. **Despliegue de iBGP con Route Reflector sobre Loopbacks**:
   - En `R2` (`AS 65001`), establece vecindades iBGP únicamente hacia `10.2.1.1` (`R1`) y `10.2.3.1` (`R3`) usando `update-source Loopback0`, `route-reflector-client` y `next-hop-self`.
   - En `R1` y `R3` (`AS 65001`), configura exclusivamente una sesión iBGP hacia `10.2.2.1` (`R2`) usando `update-source Loopback0` (sin sesión directa entre `R1` y `R3`) y anuncia `192.168.11.0/24` en `R1` y `192.168.33.0/24` en `R3`.

3. **Comprobación de reflexión de rutas y atributos**:
   - Verifica en `R2` que `R1` y `R3` aparecen marcados como `Route-Reflector Client`.
   - Comprueba en `R1` y `R3` que ambos reciben el prefijo remoto reflejado por `R2`, junto con los atributos `Originator-ID` y `Cluster-List` para prevención de bucles.

## Verificación

- `show ip bgp neighbors` en `R2` debe mostrar `Route-Reflector Client` en la descripción de los vecinos `10.2.1.1` y `10.2.3.1`.
- `show ip bgp summary` en `R1` y `R3` debe mostrar únicamente la sesión contra `10.2.2.1` en estado `Established`.
- `show ip bgp 192.168.33.0/24` en `R1` debe revelar el atributo `Originator: 10.2.3.1` y `Cluster list: 10.2.2.1`.
- `ping 192.168.33.1 source 192.168.11.1` desde `R1` debe responder con éxito al 100 %.

## Preguntas de repaso

1. **¿Qué regla de iBGP obliga normalmente a configurar una malla completa entre todos los routers del AS y cómo la resuelve un Route Reflector?**
   *La regla de horizonte dividido de iBGP prohíbe reenviar rutas aprendidas de un par iBGP a otro par iBGP; el Route Reflector relaja esta regla reflejando rutas recibidas de clientes hacia otros clientes y no clientes.*
2. **¿Por qué se utiliza `update-source Loopback0` en las vecindades iBGP?**
   *Para que la sesión TCP se establezca entre interfaces lógicas siempre activas, sobreviviendo a la caída de un enlace físico individual mientras exista una ruta alternativa en el IGP.*
3. **¿Qué función cumplen `Originator-ID` y `Cluster-List` en un entorno con Route Reflectors?**
   *Son atributos opcionales no transitivos que evitan bucles de enrutamiento en el plano de control iBGP: un router descarta cualquier actualización que contenga su propio `Router-ID` en `Originator-ID` o su propio `Cluster-ID` en `Cluster-List`.*
4. **¿En qué caso es indispensable incluir `next-hop-self` en un router BGP?**
   *Cuando un router redistribuye o reenvía rutas aprendidas por eBGP hacia sus pares iBGP internos, asegurando que el Next-Hop sea alcanzable sin necesidad de anunciar los enlaces eBGP externos en el IGP.*
