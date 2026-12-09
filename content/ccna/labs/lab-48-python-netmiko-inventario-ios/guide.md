# Automatización con Python y Netmiko: Inventario SSHv2 e Interfaces en IOS

## Objetivos

- Habilitar un plano de gestión seguro mediante **SSHv2**, usuario local con **privilege 15** y VLAN de administración dedicada en Cisco IOS (`R1` y `SW1`).
- Conectar una estación de automatización Ubuntu (`AUTO-HOST`) hacia los dispositivos Cisco para validar alcanzabilidad IP y acceso SSH no interactivo.
- Desarrollar y ejecutar un script en **Python + Netmiko** que recopile `show ip interface brief` y `show version` y serialice los resultados en formato **JSON** (`inventario_red.json`).
- Recursos recomendados en GNS3: **2.5 GB RAM (`vios-l3` + `vios-l2` + `noble-linux`)**.

## Topología

```text
          [ R1 (vios-l3) ]
                 | Gi0/0 (10.60.10.1/24)
                 |
          [ SW1 (vios-l2) ] --- SVI Vlan10 (10.60.10.2/24)
                 | Gi0/1 (Access VLAN 10 - MGMT)
                 |
      [ AUTO-HOST (noble-linux) ]
            eth0 (10.60.10.10/24)
```

## Direccionamiento

| Dispositivo | Interfaz | Dirección IP / Máscara | Default Gateway |
| :--- | :--- | :--- | :--- |
| `R1` | `GigabitEthernet0/0` | `10.60.10.1/24` | — |
| `SW1` | `Vlan10` (`MGMT`) | `10.60.10.2/24` | `10.60.10.1` |
| `AUTO-HOST` | `eth0` | `10.60.10.10/24` | `10.60.10.1` |

## Tareas

### Tarea 1 — Preparar Switching de Gestión y SSHv2 en `SW1`
1. Crea la VLAN `10` con nombre `MGMT`.
2. Asigna `Gi0/0` y `Gi0/1` como puertos de acceso en la VLAN `10` (`switchport mode access`, `switchport access vlan 10`).
3. Configura `interface Vlan10` con la IP `10.60.10.2 255.255.255.0` y define `ip default-gateway 10.60.10.1`.
4. Configura el dominio `netops.lab`, genera llaves RSA de `2048` bits, habilita `ip ssh version 2`, crea el usuario `netops privilege 15 secret CiscoNetOps26` y restringe las líneas `vty 0 4` a `login local` y `transport input ssh`.

### Tarea 2 — Configurar Interfaz IP y SSHv2 en `R1`
1. Configura `GigabitEthernet0/0` con `10.60.10.1 255.255.255.0` y `no shutdown`.
2. Configura `ip domain-name netops.lab`, `crypto key generate rsa modulus 2048`, `ip ssh version 2`, usuario `netops privilege 15 secret CiscoNetOps26` y `transport input ssh` en `line vty 0 4`.
3. Guarda la configuración en NVRAM (`copy running-config startup-config`).

### Tarea 3 — Script Python + Netmiko en `AUTO-HOST`
1. Configura la interfaz `eth0` de `AUTO-HOST` con `10.60.10.10/24` y verifica `ping` a `10.60.10.1` y `10.60.10.2`.
2. Instala `netmiko` (si no está preinstalado) y crea un script `inventario_netmiko.py` usando variables de entorno o credenciales seguras de laboratorio.
3. El script debe conectarse vía `ConnectHandler` (`device_type="cisco_ios"`) a `10.60.10.1` y `10.60.10.2`, ejecutar `show ip interface brief` y `show version`, parsear información clave y guardar el resultado en `inventario_red.json`.

## Verificación

Ejecuta **Evaluar Laboratorio** tras completar la configuración; el evaluador automático verificará:
- **R1**: `show ip ssh` *(35 pts)* — debe mostrar `SSH Enabled` (versión 2.0).
- **R1**: `show ip interface brief` *(35 pts)* — debe confirmar `10.60.10.1` en estado `up`.
- **SW1**: `show vlan brief` *(30 pts)* — debe mostrar la VLAN `10` (`MGMT`) activa.

Adicionalmente, inspecciona en `AUTO-HOST` el archivo `inventario_red.json` generado con `cat inventario_red.json | python3 -m json.tool`.

## Preguntas de repaso

1. **¿Por qué se utiliza `device_type="cisco_ios"` en `ConnectHandler` de Netmiko en lugar de usar `paramiko` directamente?**
   *Netmiko envuelve Paramiko añadiendo detección automática de prompts (`>` vs `#`), desactivación de paginación (`terminal length 0`), manejo de modo `enable` y métodos seguros como `send_config_set()` y `save_config()`.*
2. **¿Qué ocurre si `R1` o `SW1` no tienen configurado `ip domain-name` antes de ejecutar `crypto key generate rsa`?**
   *Cisco IOS rechaza la generación de llaves RSA porque construye el nombre del par de claves combinando `<hostname>.<domain-name>`.*
3. **¿Por qué es importante manejar excepciones como `NetmikoTimeoutException` y `NetmikoAuthenticationException` en scripts de inventario?**
   *Evita que un equipo apagado o con credenciales desincronizadas aborte el bucle completo, permitiendo registrar el fallo de ese nodo y continuar auditando el resto de la red.*
