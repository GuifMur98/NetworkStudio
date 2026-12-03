# FortiGate Identidad: Conector LDAP + Grupos en Políticas de Firewall

## Objetivos
- Integra FortiGate con un directorio OpenLDAP real en Linux para crear políticas de firewall basadas en identidad de usuario y grupo.
- Configurar, verificar y validar por CLI los resultados exigidos (intermedio · ~35 min).
- Recursos recomendados en GNS3: **3 GB RAM**.

## Topología
**FGT1** (`fortigate`), **SW1** (`vios-l2`), **LDAP-SRV** (`noble-linux`), **PC1** (`vpcs`).

## Direccionamiento
| Equipo | Interfaz | Dirección IP / Mask | Gateway |
| :--- | :--- | :--- | :--- |
| FGT1 | `port2 (LAN)` | `10.40.0.1/24` | — |
| LDAP-SRV | `ens3` | `10.40.0.50/24` | 10.40.0.1 |
| PC1 | `eth0` | `10.40.0.100/24` | 10.40.0.1 |

## Tareas
1. Configura port2 de FGT1 con IP 10.40.0.1/24 y port1 WAN en 200.10.0.2/30.
2. Define el servidor LDAP `OPENLDAP-CORP` apuntando a `10.40.0.50` con Base DN `dc=corp,dc=local` y `cnid uid`.
3. Crea el grupo de usuarios `GRP-TI-LDAP` vinculando el match contra `OPENLDAP-CORP`.
4. Crea la política de firewall `LAN-IDENTITY` exigiendo el grupo `GRP-TI-LDAP` para salir hacia `port1` con NAT.

## Verificación
Ejecuta **Evaluar Laboratorio** tras aplicar la configuración; el evaluador automático verificará:
- **FGT1**: `show user ldap OPENLDAP-CORP` *(40 pts)*
- **FGT1**: `show user group GRP-TI-LDAP` *(30 pts)*
- **FGT1**: `show firewall policy` *(30 pts)*
