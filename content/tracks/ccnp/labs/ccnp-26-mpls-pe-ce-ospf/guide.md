# Enrutamiento PE-CE con OSPF sobre MPLS L3VPN (Superbackbone)

## Objetivos

- Desplegar el núcleo MPLS LDP sobre OSPF área 0 y la sesión MP-BGP VPNv4 entre `PE1` y `PE2`.
- Configurar instancias OSPF específicas por VRF (`router ospf 10 vrf CUST-A`) para el intercambio de rutas PE-CE mediante el concepto de OSPF Superbackbone.
- Ajustar el `domain-id` y comprender la función del `sham-link` y del bit Down (`DN`) en la prevención de bucles entre sitios OSPF conectados a la misma L3VPN.
- Validar la presencia del proceso OSPF asociado a la VRF y la redistribución bidireccional con MP-BGP mediante comandos `show`.

## Topología

La topología mantiene el núcleo de cuatro routers Cisco IOSv (`vios-l3`) en diamante:

- **Equipos:** `PE1` (`vios-l3`), `P1` (`vios-l3`), `P2` (`vios-l3`) y `PE2` (`vios-l3`).
- **Enlaces:**
  - `PE1` (`Gi0/0`, puerto `0`) ↔ `P1` (`Gi0/0`, puerto `0`)
  - `PE1` (`Gi0/1`, puerto `1`) ↔ `P2` (`Gi0/0`, puerto `0`)
  - `P1` (`Gi0/1`, puerto `1`) ↔ `PE2` (`Gi0/0`, puerto `0`)
  - `P2` (`Gi0/1`, puerto `1`) ↔ `PE2` (`Gi0/1`, puerto `1`)

## Direccionamiento

| Equipo | Interfaz | Dirección IP / Máscara | Rol / Observación |
| :--- | :--- | :--- | :--- |
| `PE1` | `Gi0/0` / `Lo0` | `10.26.1.1/30` / `10.26.0.1/32` | Hacia `P1 Gi0/0` (`10.26.1.2/30`) / Underlay & MP-BGP |
| `PE1` | `Gi0/1` / `Lo10` (VRF) | `10.26.14.1/30` / `172.26.1.1/24` | Hacia `P2 Gi0/0` / Interfaz PE-CE VRF `CUST-A` |
| `P1` | `Gi0/0` / `Gi0/1` / `Lo0` | `10.26.1.2/30` / `10.26.2.1/30` / `10.26.0.2/32` | LSR de núcleo (`OSPF 1` + LDP) |
| `P2` | `Gi0/0` / `Gi0/1` / `Lo0` | `10.26.14.2/30` / `10.26.3.1/30` / `10.26.0.3/32` | LSR de núcleo (`OSPF 1` + LDP) |
| `PE2` | `Gi0/0` / `Gi0/1` / `Lo0` | `10.26.2.2/30` / `10.26.3.2/30` / `10.26.0.4/32` | Hacia `P1` y `P2` / Underlay & MP-BGP |
| `PE2` | `Lo10` (VRF) / `Lo1` | `172.26.2.1/24` / `10.26.4.1/30` | Interfaz PE-CE VRF `CUST-A` / Ref. lab |

## Tareas

1. **Configurar direccionamiento IP de núcleo y Loopbacks para Enrutamiento PE-CE con OSPF sobre MPLS L3VPN (Superbackbone).**
   - Configura el plano base OSPF área 0 (proceso `1`) + MPLS LDP en `PE1`, `P1`, `P2` y `PE2`.
   - Define la VRF `CUST-A` (`rd 65000:100`, `route-target both 65000:100`) y la sesión MP-BGP VPNv4 entre `PE1` y `PE2`.

2. **Implementar la configuración principal de PE-CE OSPF, Sham-Link y Domain-ID.**
   - En `PE1` y `PE2`, crea el proceso OSPF de cliente `router ospf 10 vrf CUST-A`, configurando el mismo `domain-id` en ambos extremos para que el Superbackbone MPLS preserve las rutas como inter-área (`O IA`) en lugar de externas (`O E2`).
   - Redistribuye BGP `65000` dentro de `ospf 10 vrf CUST-A` (con `subnets`) y redistribuye `ospf 10` (rutas internas y externas) dentro de `router bgp 65000` bajo `address-family ipv4 vrf CUST-A`.
   - Declara un `area 0 sham-link` entre direcciones `/32` de VRF en `PE1` y `PE2` para simular el enlace lógico intra-área cuando exista un backdoor de cliente.

3. **Validar las tablas de enrutamiento, sesiones y políticas con comandos `show` en el Evaluador.**
   - Verifica que el proceso OSPF de la VRF aparezca activo y con el `Domain ID` esperado.
   - Comprueba en la tabla BGP VPNv4 las comunidades extendidas OSPF (`OSPF DOMAIN ID`, `OSPF RT`) generadas automáticamente al redistribuir.

## Verificación

Ejecuta los siguientes comandos en consola antes de pulsar **Evaluar Laboratorio**:

- En `PE1`: `show ip ospf` — debe mostrar tanto el proceso global `ospf 1` como el proceso asociado a la VRF (`Routing Process "ospf 10" with ID ...` junto a `Connected to MPLS VPN Superbackbone` y `VRF CUST-A`). *(100 pts)*
- En `PE1` (adicional): `show bgp vpnv4 unicast vrf CUST-A` y `show ip route vrf CUST-A` — confirma los atributos extendidos OSPF en MP-BGP y la propagación de subredes entre ambos `PE`.

## Preguntas de repaso

- **¿Para qué sirve configurar el mismo `domain-id` OSPF en `PE1` y `PE2`?**
  Cuando el `domain-id` coincide en ambos `PE`, el protocolo transforma las rutas OSPF transportadas por MP-BGP en LSAs Tipo 3 (`O IA`) al reinyectarlas en el sitio remoto; si difieren, las inyecta como LSAs Tipo 5 (`O E2`), perdiendo su jerarquía intra/inter-área original.

- **¿En qué escenario es imprescindible configurar un `sham-link` sobre MPLS L3VPN?**
  Cuando el cliente posee un enlace *backdoor* directo entre dos sitios pertenecientes al mismo área OSPF: como OSPF siempre prefiere rutas intra-área (`O`) sobre inter-área (`O IA` del Superbackbone), el `sham-link` crea una adyacencia punto a punto lógica sobre la L3VPN para que el tráfico siga prefiriendo el núcleo del operador según el coste configurado.

- **¿Cómo evita OSPF los bucles de enrutamiento en sitios dual-homed conectados a una L3VPN?**
  El `PE` marca las LSAs Tipo 3, 5 y 7 generadas desde MP-BGP con el bit `DN` (Down bit) o un *route-tag* específico del dominio; si otro `PE` recibe esa LSA desde el `CE`, la ignora y no la redistribuye de vuelta hacia MP-BGP.
