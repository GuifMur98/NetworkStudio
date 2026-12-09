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

## Preguntas de repaso

1. **¿Por qué en Router-on-a-Stick es obligatorio configurar `encapsulation dot1Q <vlan>` en cada subinterfaz?**
   *Porque el enlace físico `Gi0/0` entre `SW1` y `R1-EDGE` opera como trunk 802.1Q y el router necesita identificar la etiqueta VLAN de cada trama entrante para asociarla a su subinterfaz y puerta de enlace correspondiente.*
2. **¿Qué función cumple la palabra clave `overload` en la regla NAT sobre `Gi0/1`?**
   *Habilita PAT (Port Address Translation), permitiendo que múltiples hosts de `192.168.10.0/24` compartan simultáneamente la única dirección IP pública `203.0.113.2` diferenciándose por puerto origen TCP/UDP.*
3. **¿Por qué la ACL extendida que bloquea Telnet se aplica en sentido `in` en `Gi0/0.10` en lugar de `out` en `Gi0/1`?**
   *Las ACL extendidas deben ubicarse lo más cerca posible del origen del tráfico para descartar paquetes no deseados (como Telnet desde `192.168.10.0/24`) antes de que consuman enrutamiento y traducción NAT.*
4. **¿Qué verifica la combinación de `PortFast` y `Port Security` en el puerto `Gi0/1` de `SW1`?**
   *PortFast acelera la transición a Forwarding para que `PC-USER` obtenga su IP por DHCP sin retardos de STP, mientras Port Security limita la cantidad de MAC permitidas en ese puerto de acceso.*
