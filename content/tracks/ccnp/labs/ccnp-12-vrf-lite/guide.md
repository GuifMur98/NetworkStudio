# VRF-lite: segmentación de tablas de enrutamiento L3

## Objetivos
- Crear múltiples instancias de tabla de enrutamiento virtual (`VRF`) independientes en un mismo router sin necesidad de MPLS.
- Asociar subinterfaces 802.1Q a cada VRF (`CLI_A` y `CLI_B`) manteniendo aislamiento completo de tráfico L3.
- Configurar procesos de enrutamiento OSPF por VRF (Multi-VRF OSPF) para intercambiar rutas dentro de cada dominio lógico.
- Verificar la separación de tablas RIB y conectividad aislada mediante comandos `ping vrf` y `show ip route vrf`.

## Topología
```text
          +-------+
          |  R2   |
          |vios-l3|
          +-------+
         /         \
 Gi0/0  /           \ Gi0/0
+-------+           +-------+
|  R1   |===========|  R3   |
|vios-l3|   Gi0/1   |vios-l3|
+-------+           +-------+
```

## Direccionamiento
| Dispositivo | Interfaz / Subinterfaz | Dirección IP / Máscara | VRF |
| :--- | :--- | :--- | :--- |
| R1 | Gi0/0.10 (VLAN 10) | `10.10.1.1/24` | `CLI_A` |
| R1 | Gi0/0.20 (VLAN 20) | `10.20.1.1/24` | `CLI_B` |
| R1 | Lo0 | `10.12.1.1/30` | Global / Gestión |
| R2 | Gi0/0.10 / Gi0/0.20 | `10.10.1.2/24` / `10.20.1.2/24` | `CLI_A` / `CLI_B` |
| R2 | Lo0 | `10.12.2.1/30` | Global / Gestión |
| R3 | Gi0/0 / Lo0 | `10.12.3.1/30` | Global / Gestión |

## Tareas
1. Crea las definiciones VRF `CLI_A` y `CLI_B` en `R1` y `R2` habilitando la familia de direcciones IPv4 (`address-family ipv4`).
2. Configura las subinterfaces `Gi0/0.10` (VLAN 10) y `Gi0/0.20` (VLAN 20) con `encapsulation dot1Q`, asígnalas a su VRF correspondiente y configura después sus direcciones IP.
3. Configura un proceso OSPF dedicado para cada VRF (`router ospf <id> vrf CLI_A` y `CLI_B`) anunciando las subredes correspondientes.
4. Verifica que dos subredes con direccionamiento potencialmente solapado o separado no puedan alcanzarse entre distintas VRF.

## Verificación
- Ejecuta `show vrf` en `R1` para confirmar la presencia de `CLI_A` y `CLI_B` junto con sus interfaces asociadas.
- Ejecuta `show ip route vrf CLI_A` y `show ip route vrf CLI_B` para comprobar la independencia de ambas tablas de enrutamiento.
- Valida conectividad intra-VRF con `ping vrf CLI_A 10.10.1.2`.

## Preguntas de repaso
1. **¿Qué ocurre si asignas `vrf forwarding` a una interfaz que ya tenía una dirección IP configurada?**  
   Cisco IOS elimina automáticamente la dirección IP existente al cambiar la interfaz de tabla de enrutamiento; por ello, siempre debe configurarse `vrf forwarding` antes de `ip address`.
2. **¿En qué se diferencia VRF-lite de MPLS L3VPN?**  
   VRF-lite solo virtualiza el plano de control y datos localmente en el router mediante subinterfaces o enlaces dedicados, sin utilizar etiquetas MPLS ni MP-BGP para transportar múltiples clientes sobre un mismo túnel.
3. **¿Es necesario configurar un Route Distinguisher (`rd`) en VRF-lite puro?**  
   No es obligatorio para enrutamiento local o OSPF por VRF, aunque `vrf definition` permite definirlo si posteriormente se integra con BGP o exportación de rutas.
