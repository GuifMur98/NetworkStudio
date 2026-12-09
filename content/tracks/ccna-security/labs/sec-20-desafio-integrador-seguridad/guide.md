# Desafío integrador de seguridad multi-tecnología

## Objetivos

- Integrar controles de seguridad perimetral en `R1-EDGE` mediante SSHv2 exclusivo y una ACL *anti-spoofing* en la interfaz externa.
- Desplegar segmentación de tres zonas (`outside=0`, `dmz=50`, `inside=100`), Dynamic PAT, inspección ICMP y acceso controlado a la DMZ en `ASA1`.
- Endurecer la capa de acceso en `SW1` activando DHCP Snooping, PortFast, BPDU Guard y Port Security con aprendizaje `sticky`.
- Validar de forma integral el plano de gestión, las zonas del firewall y los controles de capa 2 en los tres dispositivos clave.

## Topología

Arquitectura corporativa multicapa que une un router de borde, un firewall Cisco ASAv con DMZ, un switch de acceso L2, un servidor Linux en DMZ y una estación de usuario interna:

- **Equipos**: `R1-EDGE` (`vios-l3`), `ASA1` (`asav`), `SW1` (`vios-l2`), `SRV-DMZ` (`noble-linux`) y `PC1` (`vpcs`).
- **Enlaces**:
  - `R1-EDGE` (`Gi0/0`, puerto `0`) ↔ `ASA1` (`Gi0/0`, puerto `0`)
  - `ASA1` (`Gi0/1`, puerto `1`) ↔ `SW1` (`Gi0/0`, puerto `0`)
  - `ASA1` (`Gi0/2`, puerto `2`) ↔ `SRV-DMZ` (`ens3`, puerto `0`)
  - `SW1` (`Gi0/1`, puerto `1`) ↔ `PC1` (`Ethernet0`, puerto `0`)

## Direccionamiento

| Dispositivo | Interfaz | Dirección IP / Máscara | Gateway |
| :--- | :--- | :--- | :--- |
| `R1-EDGE` | `Gi0/0` | `203.0.113.1/30` | `—` |
| `ASA1` | `Gi0/0 (outside)` | `203.0.113.2/30` | `203.0.113.1` |
| `ASA1` | `Gi0/1 (inside)` | `10.10.10.1/24` | `—` |
| `ASA1` | `Gi0/2 (dmz)` | `172.16.10.1/24` | `—` |
| `SRV-DMZ` | `ens3` | `172.16.10.10/24` | `172.16.10.1` |
| `PC1` | `Ethernet0` | `10.10.10.10/24` | `10.10.10.1` |

## Tareas

1. Endurece `R1-EDGE` configurando el hostname, dominio, claves RSA 2048, `ip ssh version 2`, `transport input ssh` en VTY y una ACL *anti-spoofing* aplicada en `Gi0/0` (o interfaz externa).
2. Configura `ASA1` con las zonas `outside` (`security-level 0`), `dmz` (`security-level 50`) e `inside` (`security-level 100`), ruta por defecto hacia `203.0.113.1`, Dynamic PAT para `10.10.10.0/24`, ACL pública para TCP 80/443 hacia `SRV-DMZ` e `inspect icmp` en `global_policy`.
3. Configura `SW1` habilitando `ip dhcp snooping` (`Gi0/0` como puerto `trust`), `spanning-tree portfast default`, `spanning-tree portfast bpduguard default` y `switchport port-security` en el puerto de acceso `Gi0/1` hacia `PC1`.
4. Configura el direccionamiento de `SRV-DMZ` y `PC1` y verifica los controles de seguridad en `R1-EDGE`, `ASA1` y `SW1`.

## Verificación

Ejecuta los siguientes comandos en los tres equipos principales de red:

- En `R1-EDGE`: `show ip ssh` (debe confirmar `SSH Enabled` y versión `2.0`).
- En `ASA1`: `show nameif` (debe mostrar las interfaces `outside`, `inside` y `dmz`).
- En `SW1`: `show ip dhcp snooping` (debe confirmar `Switch DHCP snooping is enabled`).

## Preguntas de repaso

1. **¿Cómo colaboran el router de borde (`R1-EDGE`), el firewall (`ASA1`) y el switch (`SW1`) bajo el principio de defensa en profundidad?**
   `R1-EDGE` filtra tráfico falsificado y protege el acceso remoto con SSHv2; `ASA1` aísla la DMZ mediante inspección con estado y PAT; y `SW1` previene ataques internos de capa 2 (MAC flooding, switches pirata y Rogue DHCP).
2. **¿Por qué el puerto `Gi0/0` de `SW1` (conectado hacia `ASA1`) debe declararse como `ip dhcp snooping trust`, mientras `Gi0/1` (`PC1`) permanece *untrusted*?**
   Porque si `Gi0/1` fuera confiable, `PC1` podría actuar como servidor DHCP falso; mantener solo el enlace ascendente como `trust` asegura que únicamente concesiones legítimas pasen hacia los clientes.
3. **¿Por qué en `ASA1` los hosts `inside` pueden alcanzar a `SRV-DMZ` sin ACL explícita, pero `SRV-DMZ` no puede iniciar conexiones hacia `inside`?**
   Porque `inside` tiene `security-level 100` y `dmz` tiene `security-level 50`: el flujo de mayor a menor nivel está permitido por defecto, mientras que el flujo inverso (`50` → `100`) se bloquea sin una ACL explícita.
4. **¿Qué riesgo habría si en `R1-EDGE` se habilitara SSHv1 o Telnet en lugar de SSHv2?**
   Las sesiones administrativas podrían ser interceptadas en texto claro (Telnet) o explotadas por vulnerabilidades criptográficas conocidas (SSHv1), comprometiendo la frontera completa de la red.
