# Virtual Wire Pair Inline L2 y Hardening con Local-In Policies

## Objetivos
- Insertar `FGT1` en línea a nivel de Capa 2 entre `R-WAN` y `SW-LAN` sin modificar direccionamiento IP mediante `virtual-wire-pair`.
- Habilitar inspección de seguridad inline (`ips-sensor` y `certificate-inspection`) sobre la política del Virtual Wire Pair.
- Endurecer el plano de gestión de `port1` mediante `config firewall local-in-policy` restringiendo HTTPS y SSH a la subred NOC.
- Verificar la conectividad transparente desde `PC1` hacia `R-WAN` y el filtrado de acceso administrativo local.

## Topología
La topología incluye **FGT1** (`fortigate`), **R-WAN** (`vios-l3`), **SW-LAN** (`vios-l2`) y **PC1** (`vpcs`). El enlace de datos entre `R-WAN` (`Gi0/0`) y `SW-LAN` (`Gi0/0`) atraviesa a `FGT1` por `port2` y `port3` configurados como **Virtual Wire Pair** transparente L2 (`PC1` conecta a `SW-LAN` `Gi0/1` usando a `R-WAN` como gateway directo). De forma separada, `port1` de `FGT1` conecta con `R-WAN` (`Gi0/1`) en la red de gestión NOC `10.99.24.0/24`.

## Direccionamiento
| Equipo | Interfaz | Dirección IP / Mask | Gateway |
| :--- | :--- | :--- | :--- |
| FGT1 | `port1` | `10.99.24.2/24` | — |
| FGT1 | `port2` (`VWP-INLINE`) | `Sin IP (Puente L2)` | — |
| FGT1 | `port3` (`VWP-INLINE`) | `Sin IP (Puente L2)` | — |
| R-WAN | `Gi0/0` | `192.168.24.1/24` | — |
| R-WAN | `Gi0/1` | `10.99.24.1/24` | — |
| SW-LAN | `Gi0/0 - Gi0/1` | `Switchport Acceso L2` | — |
| PC1 | `eth0` | `192.168.24.10/24` | `192.168.24.1` |

## Tareas
1. En `FGT1`, asigna `10.99.24.2/24` a `port1` con `allowaccess ping https ssh` y asegúrate de que `port2` y `port3` permanezcan sin dirección IP (`0.0.0.0 0.0.0.0`) ni subinterfaces. Configura `Gi0/0` (`192.168.24.1/24`) y `Gi0/1` (`10.99.24.1/24`) en `R-WAN`, habilita los puertos `Gi0/0` y `Gi0/1` en `SW-LAN` en modo acceso y configura la IP/gateway de `PC1`.
2. Configura un `virtual-wire-pair` llamado `VWP-INLINE` bajo `config system virtual-wire-pair` emparejando `port2` y `port3` y activando `wildcard-vlan enable`.
3. Crea la política de Virtual Wire Pair dentro de `config firewall policy` (en FortiOS 7.x la vista GUI *Virtual Wire Pair Policy* escribe en esta tabla) permitiendo el paso bidireccional entre `port2` y `port3` con `utm-status enable`, `ssl-ssh-profile "certificate-inspection"` e `ips-sensor "default"`, manteniendo NAT deshabilitado.
4. Crea el objeto de dirección `NET-NOC` (`10.99.24.0/24`) y configura `config firewall local-in-policy` sobre `port1`: la regla 1 debe aceptar `HTTPS` y `SSH` desde `NET-NOC`, y la regla 2 debe denegar `HTTPS` y `SSH` desde `all`.

## Verificación
Ejecuta **Evaluar Laboratorio** al finalizar; también puedes comprobar manualmente en `FGT1`:
- `show system virtual-wire-pair` (debe listar `VWP-INLINE` con miembros `port2` y `port3`).
- `show firewall policy` (debe mostrar la política bidireccional `port2`/`port3` con `ips-sensor "default"`).
- `show firewall local-in-policy` (debe mostrar la regla `accept` para `NET-NOC` seguida de `deny` para `all` en `port1`).
- Desde `PC1`: `ping 192.168.24.1` para confirmar la continuidad L2 a través del VWP.

## Preguntas de repaso
- **¿Por qué `port2` y `port3` no deben tener dirección IP ni rutas asociadas al formar parte de `VWP-INLINE`?**
  Porque un Virtual Wire Pair funciona como puente L2 transparente punto a punto; FortiGate reenvía tramas directamente entre ambos puertos sin enrutamiento IP ni tabla de vecindad L3 sobre esas interfaces.
- **¿Cuál es el papel de `set wildcard-vlan enable` en un Virtual Wire Pair?**
  Permite que tramas etiquetadas 802.1Q atraviesen el par sin tener que crear subinterfaces VLAN individuales, habilitando el filtrado granular con `vlan-filter` en la política.
- **¿Por qué no basta con `config firewall policy` para bloquear intentos SSH/HTTPS contra la IP de `port1`?**
  Porque `config firewall policy` evalúa tráfico en tránsito que entra por una interfaz y sale por otra; el tráfico dirigido a la propia IP del FortiGate solo se filtra con `config firewall local-in-policy`.
- **¿Qué ocurriría si invirtieses el orden de las reglas 1 y 2 dentro de `config firewall local-in-policy`?**
  Como la evaluación es de arriba hacia abajo (*first match*), la regla `deny` con `srcaddr "all"` coincidiría primero y bloquearía incluso a los administradores legítimos de `NET-NOC`.
