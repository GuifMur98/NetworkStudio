# Proyecto Integrador ENCOR: BGP + OSPF + QoS + HSRP + VRF

## Objetivos
- Integrar segmentación de capa 3 mediante `vrf definition CORP` en los routers de borde (`PE1` y `PE2`).
- Establecer un núcleo enrutado de alta disponibilidad con `OSPF` Área 0 sobre enlaces redundantes (`P1` y `P2`).
- Configurar sesiones `iBGP` entre Loopbacks de `PE1` y `PE2`, redundancia FHRP y políticas de QoS MQC en los enlaces hacia clientes/núcleo.
- Verificar la convergencia completa de adyacencias OSPF, tablas VRF y políticas desplegadas.

## Topología
```text
          +-------+
          |  P1   |
          |vios-l3|
          +-------+
         /         \
+-------+           +-------+
|  PE1  |           |  PE2  |
|vios-l3|           |vios-l3|
+-------+           +-------+
         \         /
          +-------+
          |  P2   |
          |vios-l3|
          +-------+
```

## Direccionamiento
| Dispositivo | Interfaz | Dirección IP / Máscara | Rol |
| :--- | :--- | :--- | :--- |
| PE1 | Gi0/0 / Lo0 | `10.23.1.1/30` | Borde con VRF `CORP`, OSPF, BGP y QoS |
| P1 | Gi0/0 / Lo0 | `10.23.2.1/30` | Router de núcleo superior (OSPF Area 0) |
| P2 | Gi0/0 / Lo0 | `10.23.3.1/30` | Router de núcleo inferior (OSPF Area 0) |
| PE2 | Gi0/0 / Lo0 | `10.23.4.1/30` | Borde remoto con VRF `CORP`, OSPF y BGP |

## Tareas
1. Configura el direccionamiento IP punto a punto y Loopbacks en `PE1`, `P1`, `P2` y `PE2` según la topología en diamante.
2. En todos los routers del núcleo, habilita `router ospf 1` en Área 0 para anunciar enlaces `10.0.0.0/8` y Loopbacks con convergencia redundante.
3. En `PE1` y `PE2`, crea la instancia `vrf definition CORP` con `address-family ipv4` y asígnala a la subinterfaz o Loopback corporativa.
4. Implementa una sesión iBGP entre `PE1` y `PE2` usando `update-source Loopback0`, una política `policy-map` de QoS básica en `PE1`, y `HSRP` en la interfaz de acceso simulada.
5. Comprueba la redundancia de rutas OSPF y la existencia de la VRF `CORP`.

## Verificación
- Ejecuta `show ip ospf neighbor` en `PE1` y confirma adyacencias en estado `FULL` hacia `P1` y `P2`.
- Ejecuta `show vrf` en `PE1` para validar que `CORP` se encuentra definida y operativa.
- Verifica la sesión BGP con `show ip bgp summary` y la política QoS con `show policy-map`.

## Preguntas de repaso
1. **¿Por qué se ejecuta iBGP entre las interfaces `Loopback0` de `PE1` y `PE2` en lugar de usar las IPs físicas?**  
   Porque si un enlace físico (`PE1-P1`) cae, OSPF reconverge inmediatamente por el camino alternativo (`PE1-P2-PE2`) sin derribar la sesión TCP de iBGP entre Loopbacks.
2. **¿Cómo interactúan VRF-lite y OSPF en el router PE?**  
   El proceso OSPF del núcleo (`router ospf 1`) opera en la tabla global para dar alcanzabilidad underlay, mientras que las subinterfaces asociadas a `vrf definition CORP` mantienen sus rutas separadas de la tabla global.
3. **¿Qué beneficio aporta combinar LLQ/CBWFQ con redundancia HSRP/OSPF en un diseño ENCOR?**  
   Garantiza tanto alta disponibilidad ante fallos físicos (capa 2/3) como cumplimiento de SLAs para tráfico sensible a latencia durante periodos de congestión post-convergencia.
