# Switch Seguridad 802.1X y MAB contra Servidor RADIUS Corporativo

## Objetivos
- Habilita `dot1x system-auth-control` en un switch L2 Cisco IOS, configura puertos con autenticación ordenada `dot1x mab` y define fallback a VLAN restringida.
- Configurar, verificar y validar por CLI los resultados exigidos (avanzado · ~40 min).
- Recursos recomendados en GNS3: **2 GB RAM**.

## Topología
**SW-NAC** (`vios-l2`), **RAD-SRV** (`noble-linux`), **PC-CORP** (`vpcs`).

## Direccionamiento
| Equipo | Interfaz | Dirección IP / Mask | Gateway |
| :--- | :--- | :--- | :--- |
| SW-NAC | `Vlan10` | `10.10.10.2/24` | — |
| RAD-SRV | `ens3` | `10.10.10.50/24` | — |
| PC-CORP | `eth0` | `10.10.10.20/24` | — |

## Tareas
1. En SW-NAC, configura `aaa new-model`, `aaa authentication dot1x default group radius` y `dot1x system-auth-control`.
2. Define el servidor `radius server RAD-CORE` apuntando a `10.10.10.50`.
3. Configura `Gi0/1` como puerto access VLAN 10 con `authentication port-control auto`, `authentication order dot1x mab`, `dot1x pae authenticator` y `mab`.

## Verificación
Ejecuta **Evaluar Laboratorio** tras aplicar la configuración; el evaluador automático verificará:
- **SW-NAC**: `show running-config | include dot1x` *(50 pts)*
- **SW-NAC**: `show running-config interface GigabitEthernet0/1` *(50 pts)*
