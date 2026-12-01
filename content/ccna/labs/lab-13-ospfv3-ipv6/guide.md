# OSPFv3 (OSPF para IPv6) de área única

## Objetivos

- Comprender las diferencias fundamentales entre OSPFv2 (IPv4) y OSPFv3 (RFC 5340).
- Configurar OSPFv3 mediante la activación directa a nivel de interfaz.
- Asignar un Router-ID de 32 bits obligatorio en IPv6.
- Interpretar cómo OSPFv3 utiliza direcciones Link-Local como siguiente salto.

## Topología

```text
(Lo0: 2001:db8:acad:1::1/64) [ R1 ] === Gi0/0 (2001:db8:acad:12::/64) === [ R2 ] (Lo0: 2001:db8:acad:2::1/64)
```

## Direccionamiento

| Router | Interfaz | GUA IPv6 | Link-Local |
|---|---|---|---|
| R1 | Gi0/0 | 2001:db8:acad:12::1/64 | fe80::1 |
| R1 | Lo0 | 2001:db8:acad:1::1/64 | fe80::1 |
| R2 | Gi0/0 | 2001:db8:acad:12::2/64 | fe80::2 |
| R2 | Lo0 | 2001:db8:acad:2::1/64 | fe80::2 |

## Tareas

### Tarea 1 — Configuración de R1
1. Activa `ipv6 unicast-routing`.
2. Configura Gi0/0 y Lo0 con sus direcciones IPv6 y `fe80::1 link-local`.
3. Inicia el proceso: `ipv6 router ospf 1`:
   - `router-id 1.1.1.1`
4. En `interface Gi0/0` ingresa: `ipv6 ospf 1 area 0`.
5. En `interface Loopback0` ingresa: `ipv6 ospf 1 area 0` y márcala como pasiva si lo deseas.

### Tarea 2 — Configuración de R2
1. Repite los pasos en R2 asignando router-id 2.2.2.2 y habilitando OSPFv3 en Gi0/0 y Lo0 en área 0.

## Verificación

- `show ipv6 ospf neighbor` confirmando estado FULL con router-id 2.2.2.2.
- `show ipv6 route ospf` validando que la red de Loopback de R2 es alcanzable a través del link-local `fe80::2`.

## Preguntas de repaso

1. ¿Por qué OSPFv3 requiere un Router-ID en formato de 32 bits (IPv4) incluso si no se configura IPv4 en la red?
   *Porque el encabezado de los paquetes OSPFv3 mantiene el campo Router ID de 32 bits para compatibilidad del algoritmo SPF.*
2. ¿Cómo se publican redes en OSPFv3 a diferencia de OSPFv2?
   *En OSPFv3 se habilita directamente dentro de la interfaz (`ipv6 ospf <proceso> area <área>`) en lugar de usar comandos `network` en el proceso.*
3. ¿Qué dirección IPv6 se utiliza como next-hop en las rutas aprendidas por OSPFv3?
   *La dirección Link-Local (FE80::) del router vecino que envió el anuncio.*
