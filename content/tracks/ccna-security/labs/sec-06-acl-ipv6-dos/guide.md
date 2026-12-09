# ACL de IPv6 contra ataques de denegación de servicio

## Objetivos

- Habilitar el enrutamiento IPv6 (`ipv6 unicast-routing`) y configurar el enlace `2001:DB8:SEC::/64` entre `R1` y `R2`.
- Proteger Neighbor Discovery Protocol (NDP) permitiendo explícitamente mensajes esenciales ICMPv6 (`nd-ns`, `nd-na`) antes de aplicar filtros restrictivos.
- Mitigar ataques de *Rogue Router Advertisement* (RA) y barridos/inundaciones ICMPv6 entrantes mediante una ACL IPv6 (`ANTI-DOS-V6`).
- Aplicar `ipv6 traffic-filter ANTI-DOS-V6 in` en `Gi0/0` de `R1` y verificar la operación de filtrado.

## Topología

Dos routers Cisco IOS conectados punto a punto mediante IPv6 nativo:

- **Equipos**: `R1` (`vios-l3`) y `R2` (`vios-l3`).
- **Enlaces**:
  - `R1` (`Gi0/0`, puerto `0`) ↔ `R2` (`Gi0/0`, puerto `0`)

## Direccionamiento

| Dispositivo | Interfaz | Dirección IP / Máscara | Gateway |
| :--- | :--- | :--- | :--- |
| `R1` | `Gi0/0` | `2001:DB8:SEC::1/64` | `—` |
| `R2` *(par externo)* | `Gi0/0` | `2001:DB8:SEC::2/64` | `—` |

## Tareas

1. Habilita `ipv6 unicast-routing` en `R1` y `R2`, y asigna el direccionamiento `2001:DB8:SEC::/64` en sus interfaces `Gi0/0`.
2. Crea la lista de acceso `ipv6 access-list ANTI-DOS-V6` en `R1` permitiendo mensajes NDP esenciales (`nd-ns` y `nd-na`), denegando `router-advertisement` no autorizados, paquetes con origen indefinido (`host ::`) y peticiones `echo-request` masivas externas.
3. Aplica la ACL en sentido entrante mediante `ipv6 traffic-filter ANTI-DOS-V6 in` bajo la interfaz `Gi0/0` de `R1`.

## Verificación

Ejecuta los siguientes comandos en `R1` para validar la lista IPv6 y su aplicación en la interfaz:

- En `R1`: `show ipv6 access-list ANTI-DOS-V6` (debe contener `ANTI-DOS-V6` y sentencias `permit icmp`).
- En `R1`: `show ipv6 interface Gi0/0` (debe mostrar `ANTI-DOS-V6` aplicada en el sentido entrante).

## Preguntas de repaso

1. **¿Por qué nunca debes bloquear todo ICMPv6 con un `deny icmp any any` al inicio de una ACL IPv6?**
   Porque IPv6 no utiliza ARP; la resolución de direcciones MAC de capa 2 (NDP) depende de mensajes ICMPv6 *Neighbor Solicitation* (`nd-ns`) y *Neighbor Advertisement* (`nd-na`), y bloquearlos rompe por completo la conectividad de enlace local.
2. **¿Qué amenaza representa un mensaje ICMPv6 *Router Advertisement* (RA) no autorizado en una red?**
   Un atacante puede anunciar un gateway falso y prefijos propios para secuestrar el tráfico IPv6 de los hosts (ataque *MITM* o DoS mediante *Rogue RA*).
3. **¿Cuál es la diferencia sintáctica principal al aplicar una ACL en interfaz entre IPv4 e IPv6 en Cisco IOS?**
   En IPv4 se utiliza `ip access-group <nombre> in|out`, mientras que en IPv6 se emplea `ipv6 traffic-filter <nombre> in|out`.
4. **¿Qué reglas implícitas agrega Cisco IOS al final de toda `ipv6 access-list`?**
   Además del `deny ipv6 any any` implícito, las ACL IPv6 en Cisco IOS incluyen implícitamente reglas finales de permiso para `nd-ns` y `nd-na` si no fueron denegadas antes, aunque es buena práctica declararlas explícitamente arriba para control y auditoría.
