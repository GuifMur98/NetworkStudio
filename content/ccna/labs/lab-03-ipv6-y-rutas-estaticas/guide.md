# Direccionamiento IPv6 y rutas estáticas

## Objetivos

- Habilitar el enrutador IPv6 en Cisco IOS.
- Configurar direcciones IPv6 Global Unicast (GUA) y direcciones Link-Local fijas.
- Configurar rutas estáticas IPv6 hacia redes remotas.
- Comprobar la resolución de vecinos IPv6 (NDP) y la conectividad extremo a extremo con ping.

## Topología

```text
[PC1] --- (Gi0/1) [R1] (Gi0/0) === (Gi0/0) [R2] (Gi0/1) --- [PC2]
```

## Direccionamiento

| Equipo | Interfaz | Dirección IPv6 GUA | Link-Local | Gateway |
|---|---|---|---|---|
| R1 | Gi0/0 | 2001:db8:acad:12::1/64 | fe80::1 | — |
| R1 | Gi0/1 | 2001:db8:acad:1::1/64 | fe80::1 | — |
| R2 | Gi0/0 | 2001:db8:acad:12::2/64 | fe80::2 | — |
| R2 | Gi0/1 | 2001:db8:acad:2::1/64 | fe80::2 | — |
| PC1 | Eth0 | 2001:db8:acad:1::10/64 | Auto | 2001:db8:acad:1::1 |
| PC2 | Eth0 | 2001:db8:acad:2::10/64 | Auto | 2001:db8:acad:2::1 |

## Tareas

### Tarea 1 — Habilitar IPv6 y direccionamiento en R1
1. Activa el enrutamiento IPv6 con `ipv6 unicast-routing`.
2. Asigna las direcciones GUA y la dirección Link-Local `fe80::1 link-local` en Gi0/0 y Gi0/1.
3. Agrega la ruta estática hacia la LAN de R2: `ipv6 route 2001:db8:acad:2::/64 2001:db8:acad:12::2`.

### Tarea 2 — Configuración de R2
1. Activa `ipv6 unicast-routing`.
2. Asigna las direcciones GUA y `fe80::2 link-local` en Gi0/0 y Gi0/1.
3. Agrega la ruta estática hacia la LAN de R1: `ipv6 route 2001:db8:acad:1::/64 2001:db8:acad:12::1`.

### Tarea 3 — Configuración de Clientes y Verificación
1. En PC1 ejecuta: `ip 2001:db8:acad:1::10/64 2001:db8:acad:1::1`
2. En PC2 ejecuta: `ip 2001:db8:acad:2::10/64 2001:db8:acad:2::1`
3. Haz ping desde PC1 a 2001:db8:acad:2::10.

## Verificación

- `show ipv6 interface brief` en ambos routers para validar que las interfaces están up y con sus IPs correctas.
- `show ipv6 route static` verificando la ruta hacia la subred remota.
- `ping 2001:db8:acad:2::10` desde PC1.

## Preguntas de repaso

1. ¿Qué sucede en un router Cisco si configuras direcciones IPv6 en interfaces sin ingresar `ipv6 unicast-routing`?
   *El router puede responder a pings en sus propias interfaces pero no reenviará paquetes IPv6 entre interfaces distintas.*
2. ¿Por qué es una buena práctica asignar una dirección Link-Local fija y nemotécnica (como fe80::1) en lugar de usar EUI-64?
   *Facilita la identificación visual en tablas de enrutamiento y la configuración de default gateways en los clientes.*
3. ¿Qué protocolo reemplaza a ARP en IPv6 para la resolución de direcciones de capa 2?
   *El protocolo Neighbor Discovery Protocol (NDP), usando mensajes Neighbor Solicitation (NS) y Neighbor Advertisement (NA).*
