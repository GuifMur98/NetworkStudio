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

## Preguntas de repaso
1. **¿Qué hace `authentication order dot1x mab` en una interfaz de acceso?**
   - Intenta primero la autenticación 802.1X vía EAPOL; si el dispositivo no responde (ej. impresora o teléfono IP sin suplicante), pasa automáticamente a MAC Authentication Bypass (MAB).
2. **¿Por qué se requiere `dot1x system-auth-control` a nivel global antes de configurar puertos?**
   - Habilita el motor de control de acceso basado en puertos IEEE 802.1X en todo el switch; sin él, las interfaces ignoran las tramas EAPOL.
3. **¿Qué diferencia existe entre `authentication port-control auto` y `force-authorized`?**
   - En `auto`, el puerto permanece bloqueado (solo permite EAPOL/CDP/STP) hasta autenticar al cliente; en `force-authorized`, el tráfico pasa sin autenticación.
