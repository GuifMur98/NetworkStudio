# FortiGate: conoce la interfaz y acceso seguro

## Objetivos

- Realizar el aprovisionamiento inicial del NGFW FortiGate asignando el identificador de sistema (`hostname FGT-SEC`).
- Configurar las interfaces `port1` (zona WAN) y `port2` (zona LAN) con sus direcciones IPv4 correspondientes.
- Endurecer el plano de administración restringiendo `allowaccess` en la interfaz WAN exclusivamente a `ping` y eliminando protocolos inseguros (`http`, `telnet`).
- Habilitar el acceso administrativo cifrado (`https` y `ssh`) únicamente desde la interfaz interna `port2` y validar el resultado mediante CLI.

## Topología

Un firewall FortiGate conecta la red corporativa interna de `PC1` hacia el router simulado del proveedor (`ISP-R1`):

- **Equipos**: `FGT1` (`fortigate`), `ISP-R1` (`vios-l3`) y `PC1` (`vpcs`).
- **Enlaces**:
  - `FGT1` (`port1`, puerto `0`) ↔ `ISP-R1` (`Gi0/0`, puerto `0`)
  - `FGT1` (`port2`, puerto `1`) ↔ `PC1` (`Ethernet0`, puerto `0`)

## Direccionamiento

| Dispositivo | Interfaz | Dirección IP / Máscara | Gateway |
| :--- | :--- | :--- | :--- |
| `FGT1` | `port1` *(WAN)* | `10.0.12.1/30` | `10.0.12.2` |
| `FGT1` | `port2` *(LAN / Gestión)* | `192.168.10.1/24` | `—` |
| `ISP-R1` | `Gi0/0` | `10.0.12.2/30` | `—` |
| `PC1` | `Ethernet0` | `192.168.10.10/24` | `192.168.10.1` |

## Tareas

1. En `FGT1`, accede a `config system global` y establece el nombre del equipo en `FGT-SEC`.
2. Configura `port1` (`10.0.12.1/30`) como interfaz WAN externa y restringe `allowaccess` únicamente a `ping`, eliminando cualquier servicio de gestión expuesto a Internet.
3. Configura `port2` (`192.168.10.1/24`) como interfaz LAN de gestión interna permitiendo `ping`, `https` y `ssh`, junto con la ruta estática por defecto hacia `10.0.12.2`.

## Verificación

Ejecuta los siguientes comandos en la consola CLI de `FGT1` para comprobar el hostname y los parámetros administrativos de `port2`:

- En `FGT1`: `get system global` (debe reflejar `hostname : FGT-SEC`).
- En `FGT1`: `show system interface port2` (debe mostrar la IP `192.168.10.1` y `ssh` habilitado en `allowaccess`).

## Preguntas de repaso

1. **¿Por qué nunca debe habilitarse `http` ni `telnet` en `set allowaccess` sobre ninguna interfaz productiva de FortiGate?**
   Porque ambos transmiten credenciales de administrador y tokens de sesión en texto claro, permitiendo que cualquier atacante en el segmento capture la contraseña mediante *sniffing*.
2. **¿Qué superficie de ataque se reduce al limitar `port1` (WAN) a `set allowaccess ping`?**
   Se cierra la exposición pública del portal GUI (`HTTPS`), la consola remota (`SSH`) y APIs administrativas frente a escaneos masivos y ataques de fuerza bruta desde Internet.
3. **¿Qué diferencia existe entre los comandos `show` y `get` en la CLI de FortiOS?**
   `show` muestra únicamente la configuración explícita modificada respecto a los valores de fábrica, mientras que `get` muestra el estado operativo completo y todos los parámetros actuales, incluidos los valores por defecto.
4. **¿Qué mecanismo adicional en FortiOS permite restringir qué IPs de la LAN pueden autenticarse como administrador?**
   La propiedad `set trusthost1 ...` dentro de `config system admin`, que limita el inicio de sesión administrativo a subredes o hosts específicos de confianza.
