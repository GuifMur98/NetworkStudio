# MST, Root Guard y BPDU Guard en Capa 2

## Objetivos

- Migrar el dominio de conmutación a **Multiple Spanning Tree (MST / IEEE 802.1s)** configurando región, nombre (`CORP-MST`), número de revisión y mapeo VLAN-a-instancia.
- Distribuir la carga de Capa 2 en enlaces troncales redundantes eligiendo a `SW1` como puente raíz para `MST 1` y a `SW2` como puente raíz para `MST 2`.
- Proteger la topología frente a puentes raíz no autorizados con **Root Guard** en puertos de distribución (`Gi0/2`) y proteger puertos de acceso contra bucles con **BPDU Guard** (`Gi0/3`).
- Validar las instancias MST, los estados de puerto (`ROOT`, `DESG`, `ALT`) y las protecciones de STP activas.

## Topología

```text
[ SW1 (Root MST 0/1) ] === Gi0/0 --- Gi0/0 === [ SW2 (Root MST 2) ]
                       === Gi0/1 --- Gi0/1 ===
  |-- Gi0/2 (Root Guard)                        |-- Gi0/2 (Root Guard)
  |-- Gi0/3 (PortFast + BPDU Guard)             |-- Gi0/3 (PortFast + BPDU Guard)
```

- **SW1 (`vios-l2`)**: Switch de distribución primario (`MST 0` y `MST 1` Root). Conectado a `SW2` mediante dos enlaces troncales redundantes (`Gi0/0` y `Gi0/1`).
- **SW2 (`vios-l2`)**: Switch de distribución secundario (`MST 2` Root). Conectado a `SW1` por `Gi0/0` y `Gi0/1`.

## Direccionamiento

| Dispositivo | Interfaz | Dirección IP | Rol |
|---|---|---|---|
| SW1 | Lo0 / Vlan10 | 10.8.1.1/30 (Lo0) / 10.8.10.1/24 (SVI) | Gestión / Root MST 0 y 1 |
| SW2 | Lo0 / Vlan10 | 10.8.2.1/30 (Lo0) / 10.8.10.2/24 (SVI) | Gestión / Root MST 2 |

## Tareas

1. **Creación de VLANs, SVIs de gestión y enlaces troncales 802.1Q**:
   - Crea las VLANs `10`, `20`, `30` y `40` en ambos switches.
   - Configura las interfaces `Gi0/0` y `Gi0/1` entre `SW1` y `SW2` como enlaces troncales `dot1q` permitiendo las VLANs `10,20,30,40`.
   - Configura la dirección IP de núcleo en `Loopback0` (`10.8.1.1/30` en `SW1` y `10.8.2.1/30` en `SW2`) y la interfaz `Vlan10` para gestión.

2. **Configuración de región MST (`CORP-MST`) y balanceo de raíces**:
   - Habilita `spanning-tree mode mst` en `SW1` y `SW2`.
   - Configura en ambos la misma región MST (`name CORP-MST`, `revision 1`), asignando `instance 1 vlan 10,20` e `instance 2 vlan 30,40`.
   - En `SW1`, asigna prioridad `4096` a las instancias `0` y `1` (y `8192` a la `2`); en `SW2`, asigna prioridad `4096` a la instancia `2` (y `8192` a la `0` y `1`) para lograr balanceo por instancia.

3. **Despliegue de Root Guard y BPDU Guard**:
   - En `SW1` y `SW2`, configura `spanning-tree guard root` en `Gi0/2` (puerto simulado hacia un switch de acceso downstream).
   - Configura `Gi0/3` como puerto de acceso en `VLAN 10` con `spanning-tree portfast` y `spanning-tree bpduguard enable`.

## Verificación

- `show spanning-tree mst configuration` en `SW1` debe mostrar el nombre `CORP-MST`, revisión `1` y el mapeo exacto de las instancias `1` y `2`.
- `show spanning-tree mst 1` en `SW1` debe indicar `This bridge is the root for MST1`, mientras `show spanning-tree mst 2` en `SW2` debe mostrar a `SW2` como raíz.
- `show spanning-tree interface Gi0/2 detail` y `show spanning-tree summary` deben confirmar que `Root Guard` y `BPDU Guard` están habilitados en los puertos respectivos.

## Preguntas de repaso

1. **¿Qué tres parámetros deben coincidir exactamente en todos los switches para pertenecer a la misma región MST?**
   *El nombre de configuración (`name`), el número de revisión (`revision`) y la tabla completa de mapeo VLAN-a-instancia.*
2. **¿Cuál es la diferencia en la acción tomada cuando se viola `Root Guard` frente a cuando se viola `BPDU Guard`?**
   *`Root Guard` coloca el puerto en estado `root-inconsistent` (bloqueado, pero se recupera automáticamente cuando dejan de llegar BPDUs superiores); `BPDU Guard` pasa el puerto a `err-disabled` al recibir cualquier BPDU, requiriendo intervención manual (`shutdown`/`no shutdown`) o `errdisable recovery`.*
3. **¿Para qué sirve la instancia `MST 0` (IST — Internal Spanning Tree) dentro de una región MST?**
   *Es la instancia por defecto a la que pertenecen todas las VLANs no mapeadas explícitamente; además, representa a toda la región frente a switches externos (CST/CIST).*
4. **¿Por qué no deben activarse `Root Guard` y `BPDU Guard` simultáneamente en el mismo puerto de usuario final?**
   *Porque `BPDU Guard` deshabilita el puerto ante cualquier BPDU recibida (superior o inferior), de modo que `Root Guard` nunca llegaría a actuar; `Root Guard` se reserva para puertos hacia otros switches de acceso/distribución.*
