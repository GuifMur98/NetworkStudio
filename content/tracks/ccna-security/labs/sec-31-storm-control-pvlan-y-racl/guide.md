# Switch L2 Avanzado: Storm-Control, Port-Security Sticky y RACL VLAN

## Objetivos
- Mitiga tormentas de broadcast/multicast en puertos de acceso mediante `storm-control`, bloquea MAC flooding y restringe acceso inter-VLAN con Router ACL.
- Configurar, verificar y validar por CLI los resultados exigidos (intermedio · ~35 min).
- Recursos recomendados en GNS3: **2 GB RAM**.

## Topología
**R-CORE** (`vios-l3`), **SW-ACC** (`vios-l2`), **PC1** (`vpcs`), **PC2** (`vpcs`).

## Direccionamiento
| Equipo | Interfaz | Dirección IP / Mask | Gateway |
| :--- | :--- | :--- | :--- |
| R-CORE | `Gi0/0.10` | `10.30.10.1/24` | — |
| R-CORE | `Gi0/0.20` | `10.30.20.1/24` | — |
| PC1 | `eth0` | `10.30.10.10/24` | 10.30.10.1 |
| PC2 | `eth0` | `10.30.20.10/24` | 10.30.20.1 |

## Tareas
1. Configura Gi0/1 y Gi0/2 en SW-ACC en VLAN 10 y VLAN 20 con `switchport port-security`, `maximum 2`, `mac-address sticky` y `violation restrict`.
2. Aplica `storm-control broadcast level 10.00` y `storm-control multicast level 15.00` en ambos puertos de acceso.
3. Configura Router-on-a-Stick en R-CORE y una ACL `ACL-ISOLATE-20` bloqueando VLAN 20 hacia VLAN 10 mientras permite tráfico hacia cualquier otro destino.

## Verificación
Ejecuta **Evaluar Laboratorio** tras aplicar la configuración; el evaluador automático verificará:
- **SW-ACC**: `show running-config interface GigabitEthernet0/1` *(50 pts)*
- **R-CORE**: `show access-lists ACL-ISOLATE-20` *(50 pts)*

## Preguntas de repaso
1. **¿Qué diferencia existe entre el modo de violación `restrict` y `shutdown` en `port-security`?**
   - `restrict` descarta las tramas de MACs no autorizadas, incrementa el contador de violaciones y genera syslog/SNMP sin apagar el puerto; `shutdown` coloca la interfaz en estado `err-disabled`.
2. **¿Qué mide el porcentaje configurado en `storm-control broadcast level 10.00`?**
   - El umbral máximo de ancho de banda de la interfaz (10%) que puede consumir tráfico broadcast antes de que el switch comience a descartar o bloquear ese tipo de tramas.
3. **¿Por qué es necesario añadir `permit ip any any` al final de `ACL-ISOLATE-20` tras la regla `deny`?**
   - Toda ACL en Cisco IOS termina con un `deny ip any any` implícito; sin un `permit` final, se bloquearía todo el tráfico de VLAN 20 hacia Internet y demás redes.
