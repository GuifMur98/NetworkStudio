# Seguridad L2/Gestión: AAA TACACS+, RBAC Views y Hardening Switch

## Objetivos
- Configura vistas RBAC de CLI en Cisco IOS, autenticación AAA con fallback local y SSHv2 cifrado.
- Configurar, verificar y validar por CLI los resultados exigidos (Intermedio · ~40 min).
- Recursos recomendados en GNS3: **2 GB RAM (2x vios-l2)**.

## Topología
**SW-CORE1** (`vios-l2`), **SW-ACC1** (`vios-l2`).

## Direccionamiento
| Equipo | Interfaz | Dirección IP / Mask | Gateway |
| :--- | :--- | :--- | :--- |
| SW-CORE1 | `Vlan10` | `10.88.0.1/24` | — |
| SW-ACC1 | `Vlan10` | `10.88.0.2/24` | — |

## Tareas
1. Habilitar 'aaa new-model' con método login 'group tacacs+ local'.
2. Crear vista RBAC 'OPS-NOC' en SW-CORE1 permitiendo show ip interface y show vlan.
3. Aplicar 'transport input ssh' e 'ip ssh version 2' sobre VTY.

## Verificación
Ejecuta **Evaluar Laboratorio** tras aplicar la configuración; el evaluador automático verificará:
- **SW-CORE1**: `show parser view all` *(50 pts)*
- **SW-CORE1**: `show ip ssh` *(50 pts)*
