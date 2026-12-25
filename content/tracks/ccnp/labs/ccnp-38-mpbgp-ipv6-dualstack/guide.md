# MP-BGP IPv6 Unicast (Address-Family IPv6) sobre Dual-Stack

## Objetivos

- Comprender la arquitectura **Multiprotocol BGP (MP-BGP, RFC 4760)** y por qué desactivar `bgp default ipv4-unicast` evita adyacencias IPv4 accidentales sobre sesiones diseñadas para IPv6.
- Configurar sesiones eBGP IPv6 nativas (`address-family ipv6 unicast`) entre dos sistemas autónomos (`AS 65100` y `AS 65200`) intercambiando prefijos globales `2001:DB8::/32`.
- Definir explícitamente un `bgp router-id` de 32 bits en formato IPv4 cuando un router solo anuncia rutas IPv6 sin interfaces IPv4 configuradas.
- Verificar el plano de control BGP IPv6 y la instalación de prefijos aprendidos en la tabla de enrutamiento (`show bgp ipv6 unicast summary` y `show ipv6 route bgp`).

## Topología

```text
[ R1-AS100 (vios-l3) ] Gi0/0 <---2001:DB8:12::/64---> Gi0/0 [ R2-AS200 (vios-l3) ]
  AS 65100                                                      AS 65200
  Lo0: 2001:DB8:100::1/64                                       Lo0: 2001:DB8:200::1/64
  Router-ID: 1.1.1.1                                            Router-ID: 2.2.2.2
```

## Direccionamiento

| Dispositivo | Interfaz | Dirección IPv6 / Prefijo | Gateway / Uso |
| :--- | :--- | :--- | :--- |
| `R1-AS100` | `Gi0/0` | `2001:DB8:12::1/64` | Enlace eBGP hacia `R2-AS200` |
| `R1-AS100` | `Loopback0` | `2001:DB8:100::1/64` | Prefijo anunciado por AS 65100 |
| `R2-AS200` | `Gi0/0` | `2001:DB8:12::2/64` | Enlace eBGP hacia `R1-AS100` |
| `R2-AS200` | `Loopback0` | `2001:DB8:200::1/64` | Prefijo anunciado por AS 65200 |

## Tareas

1. **Habilitar enrutamiento IPv6 e interfaces:** Activa `ipv6 unicast-routing` en `R1-AS100` y `R2-AS200`, y asigna las direcciones IPv6 en `Gi0/0` y `Loopback0` según la tabla. Comprueba conectividad directa con `ping 2001:DB8:12::2`.
2. **Proceso MP-BGP sin IPv4 por defecto:** Configura `router bgp 65100` en `R1-AS100` (`bgp router-id 1.1.1.1`) y `router bgp 65200` en `R2-AS200` (`bgp router-id 2.2.2.2`), ejecutando `no bgp default ipv4-unicast` en ambos routers.
3. **Activar `address-family ipv6 unicast`:** Declara al vecino por su IP IPv6 física, entra en `address-family ipv6 unicast`, activa el vecino (`neighbor ... activate`) y anuncia la red `Loopback0` (`/64`) mediante `network`.
4. **Verificación extremo a extremo:** Comprueba la sesión establecida, los prefijos recibidos y realiza un `ping 2001:DB8:200::1 source Loopback0` desde `R1-AS100`.

## Verificación

- En `R1-AS100`: `show bgp ipv6 unicast summary` debe mostrar al vecino `2001:DB8:12::2` con estado numérico (`1` prefijo recibido, sin `Idle`/`Active`).
- En `R1-AS100`: `show ipv6 route bgp` debe mostrar la ruta `B   2001:DB8:200::/64` aprendida vía `2001:DB8:12::2`.
- En `R2-AS200`: `show bgp ipv6 unicast` confirma la ruta `2001:DB8:100::/64` válida (`*>`) con AS-Path `65100`.

## Preguntas de repaso

1. **¿Por qué es obligatorio configurar `bgp router-id <x.x.x.x>` en routers IPv6-only?**
   *El identificador de BGP (RFC 4271) siempre es un entero de 32 bits representado como IPv4; si el router no posee ninguna interfaz IPv4 activa, el proceso BGP no podrá arrancar hasta definir manualmente `bgp router-id`.*
2. **¿Qué función cumple `no bgp default ipv4-unicast` en MP-BGP?**
   *Impide que Cisco IOS active automáticamente los nuevos vecinos declarados bajo la familia IPv4 Unicast, obligando a activarlos explícitamente solo dentro de `address-family ipv6 unicast` (o VPNv4/EVPN).*
3. **Si anuncias prefijos IPv6 sobre una sesión BGP establecida con direcciones IPv4 en Dual-Stack, ¿qué problema aparece en el `NEXT_HOP`?**
   *BGP codificaría un next-hop IPv4 mapeado (`::ffff:x.x.x.x`) que es inválido para reenviar paquetes IPv6 nativos, exigiendo un `route-map` con `set ipv6 next-hop`.*
4. **¿Qué comando verifica específicamente las tablas MP-BGP de IPv6 frente a la tabla de enrutamiento global?**
   *`show bgp ipv6 unicast` muestra el RIB-In/Loc-RIB de BGP IPv6, mientras `show ipv6 route bgp` muestra los mejores caminos instalados finalmente en la RIB IPv6.*
