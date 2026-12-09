# Post-Explotación Controlada: Conectividad Reverse Channel, Auditoría SUID y Remediación

## Objetivos
- Establecer enrutamiento entre segmentos de auditoría y destino en **R-EDGE** (`10.88.11.0/24` y `10.88.12.0/24`).
- Validar conectividad TCP controlada hacia un listener en **KALI-ATK** (puerto `4444`) y revisar la técnica de estabilización de terminal TTY con Python.
- Identificar binarios con bit **SUID** anómalo en **SRV-TARGET** mediante `find / -perm -4000` y ejecutar la remediación defensiva eliminando privilegios innecesarios.
- Verificar el estado endurecido final del sistema mediante comandos CLI reales.

## Topología
La topología consta de tres nodos conectados en línea: **KALI-ATK** (`noble-linux`) enlazado por su interfaz `ens3` al puerto `Gi0/0` de **R-EDGE** (`vios-l3`), y **R-EDGE** conectado por `Gi0/1` hacia la interfaz `ens3` de **SRV-TARGET** (`noble-linux`).

## Direccionamiento
| Equipo | Interfaz | Dirección IP / Mask | Gateway |
| :--- | :--- | :--- | :--- |
| KALI-ATK | `ens3` | `10.88.11.50/24` | `10.88.11.1` |
| R-EDGE | `Gi0/0` | `10.88.11.1/24` | — |
| R-EDGE | `Gi0/1` | `10.88.12.1/24` | — |
| SRV-TARGET | `ens3` | `10.88.12.20/24` | `10.88.12.1` |

## Tareas
1. Configura las interfaces `Gi0/0` y `Gi0/1` en **R-EDGE**, asigna las direcciones IP estáticas y rutas por defecto en **KALI-ATK** y **SRV-TARGET**, y comprueba la conectividad ICMP entre `10.88.11.50` y `10.88.12.20`.
2. En **KALI-ATK**, levanta un listener TCP de prueba en el puerto `4444` usando `nc` o un servidor socket en Python, y verifica desde **SRV-TARGET** que la conexión TCP saliente se establece correctamente a través de **R-EDGE**. Documenta los comandos necesarios para convertir una sesión básica en una TTY interactiva (`pty.spawn` y `stty raw -echo`).
3. En **SRV-TARGET**, prepara el escenario de práctica creando el archivo ejecutable `/usr/local/bin/audit-suid` con permiso SUID temporal (`chmod 4755`), enumera los binarios SUID presentes en el sistema con `find / -perm -4000 -type f 2>/dev/null` para detectarlo y, finalmente, aplica la remediación retirando el bit SUID con `chmod u-s` para dejarlo en modo `755`.

## Verificación
Ejecuta **Evaluar Laboratorio** tras completar las tareas; el evaluador automático comprobará las siguientes salidas:
- **R-EDGE**: `show ip interface brief` *(30 pts)* — debe confirmar `10.88.11.1` y `10.88.12.1` activas (`up/up`).
- **KALI-ATK**: `ip addr show ens3` *(20 pts)* — debe mostrar `10.88.11.50`.
- **SRV-TARGET**: `stat -c "%a %n" /usr/local/bin/audit-suid` *(50 pts)* — debe confirmar permisos `755` sin bit SUID.

## Preguntas de repaso
1. **¿Por qué suele preferirse un canal inverso (reverse) frente a un puerto a la escucha (bind) en redes detrás de NAT o firewall?**
   *Porque el host interno inicia la conexión saliente hacia la estación de auditoría, evitando bloqueos de conexiones entrantes en el perímetro y atravesando el NAT del router.*
2. **¿Qué riesgo representa un binario personalizado o intérprete con el bit SUID activado (`4755`) cuyo propietario es `root`?**
   *Cualquier usuario local sin privilegios que ejecute el binario heredará el EUID de `root` durante su ejecución, permitiendo potencial escalada de privilegios si el binario invoca subprocesos o lee archivos sensibles.*
3. **¿Qué función cumple `stty raw -echo; fg` al estabilizar una shell remota en Linux?**
   *Transfiere el control de secuencias de teclado (`Ctrl+C`, tabulador, flechas) y el eco directamente a la sesión remota para evitar que señales locales terminen el listener.*
4. **¿Qué medida de red complementa la eliminación de binarios SUID en `SRV-TARGET` para frenar canales inversos no autorizados?**
   *Implementar reglas de egress filtering en `R-EDGE` o firewall local que bloqueen conexiones salientes desde servidores hacia puertos arbitrarios como `4444/TCP`.*
