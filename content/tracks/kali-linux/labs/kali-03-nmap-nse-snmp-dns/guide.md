# Kali Enumeración: Nmap NSE, SNMPv2c Debil vs Remediación SNMPv3

## Objetivos
- Audita con Nmap NSE y `snmpwalk` un router Cisco expuesto con community `public` y verifica la remediación tras migrar a SNMPv3 authPriv.
- Configurar, verificar y validar por CLI los resultados exigidos (intermedio · ~40 min).
- Recursos recomendados en GNS3: **1 – 2 GB RAM**.

## Topología
**KALI-AUD** (`ubuntu-wireless-24-04-202604`), **SW-LAB** (`vios-l2`), **R-TARGET** (`vios-l3`).

## Direccionamiento
| Equipo | Interfaz | Dirección IP / Mask | Gateway |
| :--- | :--- | :--- | :--- |
| R-TARGET | `Gi0/0` | `10.88.0.1/24` | — |
| KALI-AUD | `ens3` | `10.88.0.50/24` | 10.88.0.1 |

## Tareas
1. En R-TARGET habilita inicialmente `snmp-server community public RO` para simular exposición y verifica extracción con `snmpwalk -v2c -c public 10.88.0.1` desde KALI-AUD.
2. Lanza `nmap -sV -sU -p 161 --script snmp-sysdescr 10.88.0.1` en KALI-AUD.
3. Aplica remediación en R-TARGET: `no snmp-server community public` y configura `snmp-server group SEC-NMS v3 priv` + usuario `AUDITOR`.

## Verificación
Ejecuta **Evaluar Laboratorio** tras aplicar la configuración; el evaluador automático verificará:
- **R-TARGET**: `show snmp group` *(50 pts)*
- **R-TARGET**: `show running-config | include snmp-server` *(50 pts)*
