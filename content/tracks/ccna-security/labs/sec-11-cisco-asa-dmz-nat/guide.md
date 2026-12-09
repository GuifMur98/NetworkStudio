# Cisco ASA: firewall, DMZ, security-level y NAT

## Objetivos

- Configurar las tres zonas de seguridad en `ASA1` asignando `nameif` y `security-level` (`outside=0`, `dmz=50`, `inside=100`).
- Implementar Dynamic PAT (`nat (inside,outside) dynamic interface`) para traducir el tráfico saliente de la red interna hacia Internet.
- Publicar los servicios web (`TCP 80/443`) del servidor en DMZ (`172.16.50.10`) mediante reglas ACL entrantes en la interfaz `outside` y NAT estático cuando aplique.
- Activar la inspección de protocolo ICMP en `global_policy` (`inspect icmp`) para permitir tráfico de diagnóstico con retorno con estado (*stateful*).

## Topología

Un firewall Cisco ASAv segmenta la red en tres zonas independientes conectando el router WAN, la estación interna y un servidor Linux en zona desmilitarizada:

- **Equipos**: `ASA1` (`asav`), `R-WAN` (`vios-l3`), `PC-IN` (`vpcs`) y `SRV-DMZ` (`noble-linux`).
- **Enlaces**:
  - `ASA1` (`Gi0/0`, puerto `0`) ↔ `R-WAN` (`Gi0/0`, puerto `0`)
  - `ASA1` (`Gi0/1`, puerto `1`) ↔ `PC-IN` (`Ethernet0`, puerto `0`)
  - `ASA1` (`Gi0/2`, puerto `2`) ↔ `SRV-DMZ` (`ens3`, puerto `0`)

## Direccionamiento

| Dispositivo | Interfaz | Dirección IP / Máscara | Gateway |
| :--- | :--- | :--- | :--- |
| `ASA1` | `Gi0/0 (outside)` | `203.0.113.2/30 (sec 0)` | `203.0.113.1` |
| `ASA1` | `Gi0/1 (inside)` | `10.10.1.1/24 (sec 100)` | `—` |
| `ASA1` | `Gi0/2 (dmz)` | `172.16.50.1/24 (sec 50)` | `—` |
| `R-WAN` | `Gi0/0` | `203.0.113.1/30` | `—` |
| `PC-IN` | `Ethernet0` | `10.10.1.10/24` | `10.10.1.1` |
| `SRV-DMZ` | `ens3` | `172.16.50.10/24` | `172.16.50.1` |

## Tareas

1. Configura en `ASA1` el nombre lógico (`nameif`), nivel de seguridad (`security-level`) y direccionamiento IP de `Gi0/0` (`outside=0`), `Gi0/1` (`inside=100`) y `Gi0/2` (`dmz=50`), junto con la ruta por defecto hacia `203.0.113.1`.
2. Define el objeto de red de la LAN (`10.10.1.0/24`) con Dynamic PAT (`nat (inside,outside) dynamic interface`) para ocultar las estaciones internas tras la IP de `outside`.
3. Configura el objeto de publicación para `SRV-DMZ` (`172.16.50.10`) y crea la ACL entrante aplicada en `outside` permitiendo `TCP 80` y `TCP 443` hacia el servidor DMZ.
4. Habilita `inspect icmp` dentro de `class inspection_default` en `policy-map global_policy` para que las respuestas `echo-reply` atraviesen el firewall.

## Verificación

Ejecuta los siguientes comandos en `ASA1` para validar zonas, traducciones NAT e inspección de políticas:

- En `ASA1`: `show nameif` (debe mostrar `outside`, `inside` y `dmz` con sus respectivos niveles `0`, `100` y `50`).
- En `ASA1`: `show nat` (debe confirmar la regla dinámica de `inside` hacia `outside`).

## Preguntas de repaso

1. **¿Cómo determina Cisco ASA si un flujo entre interfaces se permite o bloquea de forma predeterminada cuando no hay ACL aplicada?**
   Por comparación de `security-level`: el tráfico originado en un nivel mayor hacia un nivel menor (por ejemplo, `100` → `50` o `100` → `0`) se permite automáticamente y su retorno queda habilitado en la tabla de conexiones; de menor a mayor nivel (`0` → `50` o `50` → `100`) se bloquea salvo que exista una ACL explícita.
2. **¿Por qué un `ping` desde `inside` hacia `outside` falla en Cisco ASA aunque `security-level` permita el tráfico saliente?**
   Porque de forma predeterminada `global_policy` no incluye `inspect icmp`, de modo que el ASA no crea entrada de estado para solicitudes ICMP y descarta el `echo-reply` al regresar por la interfaz `outside` (nivel 0).
3. **¿Cuál es la diferencia en la ACL entrante de `outside` en ASA OS 8.3+ respecto a la dirección IP destino tras un NAT estático?**
   En ASA OS 8.3 y posteriores (como ASAv), la ACL se escribe utilizando la **dirección IP real privada** del servidor en DMZ (`172.16.50.10`), no la dirección pública traducida.
4. **¿Qué función cumple la sentencia `nat (inside,outside) dynamic interface` dentro de un `object network`?**
   Implementa *Auto-NAT* (Network Object NAT) haciendo *Port Address Translation* (PAT) de toda la subred definida hacia la IP configurada en la interfaz `outside`.
