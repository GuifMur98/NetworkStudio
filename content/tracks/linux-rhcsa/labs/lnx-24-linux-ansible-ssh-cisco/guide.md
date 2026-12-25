# Automatización NetOps desde Linux hacia Router Cisco vía SSH/Python

## Objetivos

- Configurar un router Cisco IOS (`R1-CORE`) con plano de gestión **SSH versión 2** seguro (hostname, domain-name, llaves RSA 2048, usuario `privilege 15` y líneas VTY restringidas).
- Verificar acceso SSH interactivo desde un nodo Linux de automatización (`MGMT-LINUX`, `10.88.0.10/24`).
- Ejecutar un script **Python (`paramiko` / `netmiko`)** o automatización SSH desde `MGMT-LINUX` para extraer `show running-config` y guardarlo localmente en `/tmp/backup-r1.cfg`.
- Comprender la importancia de la idempotencia, gestión de claves de host (`StrictHostKeyChecking`) y respaldos automatizados en NetOps / RHCSA.

## Topología

```text
[ MGMT-LINUX (noble-linux) ] eth0 <-------- 10.88.0.0/24 --------> Gi0/0 [ R1-CORE (vios-l3) ]
      10.88.0.10/24                                                            10.88.0.1/24
      Python / Netmiko / SSH
```

## Direccionamiento

| Dispositivo | Interfaz | Dirección IP / Máscara | Rol |
| :--- | :--- | :--- | :--- |
| `MGMT-LINUX` | `eth0` | `10.88.0.10/24` | Estación de automatización NetOps |
| `R1-CORE` | `Gi0/0` | `10.88.0.1/24` | Router gestionado vía SSHv2 |

## Tareas

1. **Acceso SSHv2 en `R1-CORE`:** Configura `Gi0/0` (`10.88.0.1/24`), `hostname R1-CORE`, `ip domain-name lab.local`, usuario `admin privilege 15 secret NetOps2026`, llaves RSA `2048` bits, `ip ssh version 2` y `line vty 0 4` con `login local` y `transport input ssh`.
2. **Red y prueba SSH desde `MGMT-LINUX`:** Asigna `10.88.0.10/24` en `eth0`, verifica `ping -c 3 10.88.0.1` y comprueba el handshake SSH hacia `admin@10.88.0.1` (nota: en IOS antiguos puede requerirse `-o KexAlgorithms=+diffie-hellman-group14-sha1` si OpenSSH es muy reciente).
3. **Respaldo automatizado en `/tmp/backup-r1.cfg`:** Crea y ejecuta en `MGMT-LINUX` un script Python (usando `netmiko` o `paramiko`) que conecte a `10.88.0.1`, ejecute `show running-config` y guarde la salida en `/tmp/backup-r1.cfg`.

## Verificación

- En `R1-CORE`: `show ip ssh` confirma `SSH Enabled - version 2.0`.
- En `MGMT-LINUX`: `ls -la /tmp/backup-r1.cfg` y `head -n 20 /tmp/backup-r1.cfg` muestran la configuración respaldada del router.

## Preguntas de repaso

1. **¿Por qué suele fallar la conexión desde OpenSSH 9+ hacia imágenes Cisco IOS clásicas si no se ajustan algoritmos KEX/Ciphers?**
   *OpenSSH moderno deshabilita por defecto algoritmos heredados como `diffie-hellman-group14-sha1` o `ssh-rsa` SHA-1; en el cliente o en Netmiko/Paramiko deben habilitarse explícitamente o usar algoritmos modernos en IOS-XE.*
2. **¿Qué parámetro de Cisco IOS evita que `show running-config` se detenga mostrando `--More--` en scripts?**
   *El comando `terminal length 0` en modo privilegiado (que Netmiko ejecuta automáticamente al conectar).*
3. **¿Qué riesgo tiene almacenar contraseñas en texto claro dentro de scripts Python o playbooks Ansible?**
   *Expone credenciales privilegiadas en repositorios Git o logs; en producción se protegen mediante variables de entorno, `ansible-vault` o gestores de secretos.*
4. **¿Qué diferencia hay entre scraping CLI con Netmiko frente a usar RESTCONF/NETCONF?**
   *Netmiko automatiza comandos CLI no estructurados para humanos, mientras NETCONF/RESTCONF operan directamente con datos estructurados YANG (XML/JSON) con validación de esquema.*
