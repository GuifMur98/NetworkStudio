# Desafío Maestro Integrador CCNA 200-301 Completo

## Objetivos
- Integrar Switching L2 (`VLANs`, `802.1Q Trunk`, `PortFast`, `Port Security`), Router-on-a-Stick, Servicios IP (`DHCP`, `PAT Overload`) y Seguridad (`ACL Extendida`, `SSHv2`) en un único escenario real.

## Topología
```text
 [ PC-USER ] --- Gi0/1 [ SW1 ] Gi0/0 ===(Trunk)=== Gi0/0 [ R1-EDGE ] Gi0/1 --- Gi0/0 [ R2-ISP (8.8.8.8) ]
```

## Direccionamiento
| Dispositivo | Interfaz | IP / Máscara |
| :--- | :--- | :--- |
| R1-EDGE | Gi0/0.10 | 192.168.10.1/24 |
| R1-EDGE | Gi0/0.99 | 192.168.99.1/24 |
| R1-EDGE | Gi0/1 | 203.0.113.2/30 |
| R2-ISP | Gi0/0 / Lo0 | 203.0.113.1/30 · 8.8.8.8/32 |
| SW1 | Vlan99 | 192.168.99.2/24 (GW `192.168.99.1`) |
| PC-USER | Eth0 | DHCP (`192.168.10.0/24`) |

## Tareas
1. En `SW1`, crea VLAN 10 y 99, habilita `trunk` en `Gi0/0`, y configura `Gi0/1` en acceso VLAN 10 con `spanning-tree portfast` y `switchport port-security maximum 2`.
2. En `R1-EDGE`, crea subinterfaces `Gi0/0.10` y `Gi0/0.99`, un pool DHCP `POOL-VLAN10`, ruta por defecto hacia `203.0.113.1` y NAT Overload (`PAT`) sobre `Gi0/1`.
3. En `R1-EDGE`, habilita SSHv2 y aplica una ACL extendida en `Gi0/0.10` bloqueando TCP puerto 23 (`telnet`) y permitiendo el resto de tráfico.
4. En `PC-USER`, solicita IP con `ip dhcp` y haz `ping 8.8.8.8`.

## Verificación
- `show ip dhcp binding` en `R1-EDGE` confirma la IP entregada a `PC-USER`.
- `show ip nat translations` muestra la traducción PAT a `203.0.113.2`.
- `show port-security` en `SW1` confirma la seguridad activa en `Gi0/1`.
