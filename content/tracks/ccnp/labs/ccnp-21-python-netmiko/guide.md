# Automatización con Python, Paramiko y Netmiko sobre GNS3

## Objetivos
- Habilitar acceso administrativo seguro mediante SSHv2 (`ip ssh version 2`) en el router `R1`.
- Configurar autenticación local privilegiada (`privilege 15`) para permitir conexiones programáticas desde `CTRL-LINUX`.
- Verificar la disponibilidad del entorno Python 3 y las librerías `netmiko` / `paramiko` en la estación Linux.
- Ejecutar un script de automatización que recolecte estado operativo y aplique cambios idempotentes sobre `R1`.

## Topología
```text
+------------+   eth0 ---- Gi0/0   +-------+
| CTRL-LINUX |=====================|  R1   |
|noble-linux |    10.21.1.0/30     |vios-l3|
+------------+                     +-------+
```

## Direccionamiento
| Dispositivo | Interfaz | Dirección IP / Máscara | Rol |
| :--- | :--- | :--- | :--- |
| CTRL-LINUX | eth0 / Lo | `10.21.1.1/30` | Estación de control Python / Netmiko |
| R1 | Gi0/0 / Lo0 | `10.21.2.1/30` | Dispositivo administrado vía SSHv2 |

## Tareas
1. Configura la conectividad IP punto a punto entre `CTRL-LINUX` y `R1` según la tabla de direccionamiento.
2. En `R1`, establece `ip domain-name auto.lab`, genera llaves RSA de `2048` bits y fuerza `ip ssh version 2`.
3. Crea el usuario local `netauto` con privilegio `15` y secreto cifrado, habilitando `login local` y `transport input ssh` en las líneas `vty 0 4`.
4. Desde `CTRL-LINUX`, verifica `python3 --version` e instala o valida `netmiko` para conectarte mediante `ConnectHandler` (`device_type="cisco_ios"`).
5. Ejecuta un script que envíe comandos `show ip interface brief` y configure una interfaz Loopback de prueba automáticamente.

## Verificación
- Ejecuta `show ip ssh` en `R1` y confirma el mensaje `SSH Enabled - version 2.0`.
- Ejecuta `python3 --version` en `CTRL-LINUX` para validar el intérprete `Python 3`.
- Ejecuta el script de Netmiko y confirma la salida estructurada sin errores de autenticación ni timeout.

## Preguntas de repaso
1. **¿Qué ventaja ofrece `Netmiko` frente a usar `Paramiko` directamente?**  
   Netmiko envuelve Paramiko añadiendo manejo automático de prompts de red, paginación (`terminal length 0`), modos de privilegio (`enable()`), retardos de CLI y soporte multivendor (`cisco_ios`, `nxos`, `fortinet`, etc.).
2. **¿Por qué es obligatorio definir `ip domain-name` antes de generar llaves RSA en Cisco IOS?**  
   Porque IOS utiliza el nombre de host concatenado con el dominio (`hostname.domain-name`) para nombrar el par de claves criptográficas RSA almacenado en NVRAM.
3. **¿Cómo mejora TextFSM o Genie la automatización con Netmiko?**  
   Convierte la salida de texto plano de comandos `show` en diccionarios o listas JSON estructuradas (`use_textfsm=True`), evitando frágiles expresiones regulares manuales.
