# Enrutamiento PE-CE con eBGP (AS-Override y AllowAS-in)

## Objetivos

- Construir el plano de transporte MPLS LDP sobre OSPF área 0 y la sesión MP-BGP VPNv4 entre `PE1` y `PE2`.
- Configurar sesiones eBGP PE-CE dentro de `address-family ipv4 vrf CUST-A` cuando dos sitios del mismo cliente comparten el mismo Sistema Autónomo (`AS 65100`).
- Implementar `as-override`, `allowas-in` y la comunidad extendida *Site-of-Origin* (`SoO`) para superar la protección contra bucles del `AS_PATH` de BGP sin comprometer la prevención de lazos en sitios dual-homed.
- Verificar la configuración de BGP por VRF mediante comandos `show` en el evaluador.

## Topología

La topología emplea cuatro routers Cisco IOSv (`vios-l3`) formando un núcleo MPLS en diamante:

- **Equipos:** `PE1` (`vios-l3`), `P1` (`vios-l3`), `P2` (`vios-l3`) y `PE2` (`vios-l3`).
- **Enlaces:**
  - `PE1` (`Gi0/0`, puerto `0`) ↔ `P1` (`Gi0/0`, puerto `0`)
  - `PE1` (`Gi0/1`, puerto `1`) ↔ `P2` (`Gi0/0`, puerto `0`)
  - `P1` (`Gi0/1`, puerto `1`) ↔ `PE2` (`Gi0/0`, puerto `0`)
  - `P2` (`Gi0/1`, puerto `1`) ↔ `PE2` (`Gi0/1`, puerto `1`)

## Direccionamiento

| Equipo | Interfaz | Dirección IP / Máscara | Rol / Observación |
| :--- | :--- | :--- | :--- |
| `PE1` | `Gi0/0` / `Lo0` | `10.27.1.1/30` / `10.27.0.1/32` | Hacia `P1 Gi0/0` (`10.27.1.2/30`) / Underlay & MP-BGP |
| `PE1` | `Gi0/1` / `Lo10` (VRF) | `10.27.14.1/30` / `192.168.100.1/30` | Hacia `P2 Gi0/0` / Segmento PE-CE VRF `CUST-A` (CE1: `.2`) |
| `P1` | `Gi0/0` / `Gi0/1` / `Lo0` | `10.27.1.2/30` / `10.27.2.1/30` / `10.27.0.2/32` | LSR de núcleo (`OSPF 1` + LDP) |
| `P2` | `Gi0/0` / `Gi0/1` / `Lo0` | `10.27.14.2/30` / `10.27.3.1/30` / `10.27.0.3/32` | LSR de núcleo (`OSPF 1` + LDP) |
| `PE2` | `Gi0/0` / `Gi0/1` / `Lo0` | `10.27.2.2/30` / `10.27.3.2/30` / `10.27.0.4/32` | Hacia `P1` y `P2` / Underlay & MP-BGP |
| `PE2` | `Lo10` (VRF) / `Lo1` | `192.168.200.1/30` / `10.27.4.1/30` | Segmento PE-CE VRF `CUST-A` (CE2: `.2`) / Ref. lab |

## Tareas

1. **Configurar direccionamiento IP de núcleo y Loopbacks para Enrutamiento PE-CE con eBGP (AS-Override y AllowAS-in).**
   - Configura OSPF área 0 y MPLS LDP en todas las interfaces de tránsito de `PE1`, `P1`, `P2` y `PE2`, utilizando `Loopback0` `/32` como LDP Router-ID e identificador BGP.
   - Crea la VRF `CUST-A` (`rd 65000:100`, `route-target both 65000:100`) y levanta la sesión MP-BGP VPNv4 entre `PE1` y `PE2`.

2. **Implementar la configuración principal de PE-CE eBGP, `as-override` y `Site-of-Origin`.**
   - Bajo `router bgp 65000` → `address-family ipv4 vrf CUST-A`, declara los vecinos CE de cliente pertenecientes al mismo AS (`65100`) en `PE1` (`192.168.100.2`) y en `PE2` (`192.168.200.2`).
   - Aplica `as-override` en la configuración del vecino eBGP en el `PE` para reemplazar el AS `65100` del cliente por el AS `65000` del proveedor al anunciar prefijos hacia el sitio remoto.
   - Define un `route-map` con `set extcommunity soo 65000:1` (en `PE1`) y `65000:2` (en `PE2`) o directamente el atributo `soo` en el vecino para impedir que un sitio dual-homed reimporte sus propias rutas.

3. **Validar las tablas de enrutamiento, sesiones y políticas con comandos `show` en el Evaluador.**
   - Revisa la sección `router bgp` en la configuración activa y confirma la presencia de `as-override` y la comunidad extendida `soo`.
   - Comprueba las sesiones MP-BGP VPNv4 entre `PE1` y `PE2` antes de pulsar **Evaluar Laboratorio**.

## Verificación

Ejecuta los siguientes comandos en consola antes de enviar el laboratorio:

- En `PE1`: `show running-config | section router bgp` — debe incluir `address-family ipv4 vrf CUST-A`, el vecino `192.168.100.2 remote-as 65100` y la directiva `as-override`. *(100 pts)*
- En `PE1` (adicional): `show bgp vpnv4 unicast all summary` y `show ip bgp vrf CUST-A neighbors` — verifica el intercambio de rutas VPNv4 y la política de reemplazo de AS / `SoO`.

## Preguntas de repaso

- **¿Por qué falla el enrutamiento PE-CE con eBGP cuando dos sedes de un cliente comparten el mismo AS privado (por ejemplo `65100`)?**
  Porque BGP descarta por defecto cualquier actualización entrante cuyo atributo `AS_PATH` contenga su propio número de Sistema Autónomo como mecanismo estándar de prevención de bucles; al llegar una ruta de la Sede 1 a la Sede 2 con el AS `65100`, el CE de la Sede 2 la rechaza.

- **¿En qué se diferencian `as-override` y `allowas-in`?**
  `as-override` se configura en el router `PE` del proveedor y sustituye el AS del cliente por el AS del proveedor en el `AS_PATH` saliente (transparente para el `CE`); `allowas-in` se configura en el router `CE` del cliente para aceptar rutas que contengan su propio AS hasta un número determinado de ocurrencias.

- **¿Qué papel cumple la comunidad extendida *Site-of-Origin* (`SoO`) cuando se usa `as-override`?**
  Al reemplazar el AS del cliente con `as-override`, un sitio con doble conexión (*dual-homed*) podría recibir de vuelta sus propios prefijos a través del segundo enlace; el atributo `SoO` etiqueta cada ruta con un identificador único de sitio para que el `PE` o `CE` filtre cualquier ruta originada en el mismo sitio.
