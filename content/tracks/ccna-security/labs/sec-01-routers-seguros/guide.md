# Routers seguros: OSPF con MD5, NTP, Syslog y SSH

## Objetivos

- Endurecer el plano de gestión de `R1` y `R2` mediante cifrado de contraseñas, longitud mínima de claves y acceso exclusivo por SSHv2 con llaves RSA de 2048 bits.
- Proteger el plano de control autenticando las adyacencias OSPF del Área 0 mediante hash criptográfico MD5 (`message-digest`).
- Sincronizar el reloj del sistema con NTP (maestro/par) y centralizar registros de auditoría mediante Syslog para correlación de incidentes.
- Validar el estado del protocolo SSH, la autenticación OSPF en interfaz y la adyacencia en estado `FULL`.

## Topología

La topología conecta dos routers Cisco IOS (`vios-l3`) en un enlace punto a punto:

- **Equipos**: `R1` (`vios-l3`) y `R2` (`vios-l3`).
- **Enlaces**:
  - `R1` (`Gi0/0`, puerto `0`) ↔ `R2` (`Gi0/0`, puerto `0`)

## Direccionamiento

| Dispositivo | Interfaz | Dirección IP / Máscara | Gateway |
| :--- | :--- | :--- | :--- |
| `R1` | `Gi0/0` | `10.1.12.1/30` | `—` |
| `R2` | `Gi0/0` | `10.1.12.2/30` | `—` |

## Tareas

1. En `R1` y `R2`, configura el nombre de host, habilita el cifrado de contraseñas en texto claro (`service password-encryption`) y exige una longitud mínima de 10 caracteres (`security passwords min-length 10`).
2. Configura un nombre de dominio, genera un par de claves RSA de 2048 bits, fuerza SSH versión 2 y restringe las líneas `vty 0 4` a autenticación local y transporte exclusivo SSH (`transport input ssh`).
3. Configura el direccionamiento IPv4 en `Gi0/0` y levanta OSPF proceso `1` en el Área 0 con autenticación MD5 habilitada tanto a nivel de interfaz (`ip ospf message-digest-key 1 md5 ...`) como de área (`area 0 authentication message-digest`).
4. Configura sincronización horaria NTP (por ejemplo, `R1` como `ntp master` y `R2` apuntando a `10.1.12.1`) y habilita el envío de eventos hacia un servidor Syslog corporativo.

## Verificación

Ejecuta los siguientes comandos para comprobar que cada control quedó operativo:

- En `R1`: `show ip ospf interface Gi0/0` (debe confirmar `Message digest authentication enabled`).
- En `R1`: `show ip ssh` (debe mostrar `SSH Enabled` y versión `2.0`).
- En `R2`: `show ip ospf neighbor` (la vecindad con `R1` debe encontrarse en estado `FULL`).

## Preguntas de repaso

1. **¿Por qué se prefiere autenticación MD5 (`message-digest`) sobre autenticación en texto claro en OSPF?**
   Porque evita que un atacante en el segmento intercepte la clave de enrutamiento mediante un sniffer y evita la inyección de rutas falsas (LSA spoofing) al validar cada paquete OSPF con un hash criptográfico.
2. **¿Qué ocurre si habilitas `area 0 authentication message-digest` en `R1` pero olvidas configurar `ip ospf message-digest-key` en `R2`?**
   Los paquetes Hello de ambos routers no coincidirán en su método o clave de autenticación y la adyacencia OSPF nunca alcanzará el estado `FULL` (quedará caída o sin formar vecino).
3. **¿Por qué es importante combinar NTP autenticado con Syslog centralizado en un router seguro?**
   Porque las marcas de tiempo (`timestamps`) de los registros Syslog solo permiten reconstruir líneas de tiempo forenses confiables si todos los dispositivos mantienen su reloj sincronizado.
4. **¿Qué función cumple `transport input ssh` en `line vty 0 4`?**
   Bloquea protocolos en texto claro como Telnet en las sesiones remotas, obligando a que todo acceso administrativo remoto viaje cifrado mediante SSH.
