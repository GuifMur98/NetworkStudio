# Gestión IOS: Resolución DNS, Copias TFTP y Administración SSH/SCP

## Objetivos
- Configurar resolución de nombres DNS y mapeo de hosts estáticos en Cisco IOS.
- Habilitar el servidor **SCP** sobre **SSHv2** como alternativa segura a TFTP/FTP.
- Auditar archivos de sistema en `flash:` y el registro `config-register 0x2102`.

## Topología
```text
 [ R1-OPS ] Gi0/0 ========= eth0 [ SRV-OPS (Ubuntu Linux) ]
 10.50.0.1/24                    10.50.0.50/24
```

## Direccionamiento
| Dispositivo | Interfaz | IP / Máscara |
| :--- | :--- | :--- |
| R1-OPS | Gi0/0 | 10.50.0.1/24 |
| SRV-OPS | eth0 | 10.50.0.50/24 |

## Tareas
1. Configura la IP `10.50.0.1/24` en `R1-OPS` y `10.50.0.50/24` en `SRV-OPS`.
2. Configura `ip domain-name ops.local`, `ip name-server 10.50.0.50` e `ip host SRV-TFTP 10.50.0.50`.
3. Genera llaves RSA 2048, habilita `ip ssh version 2`, `ip scp server enable` y `username opsadmin privilege 15 secret Ops#2026`.
4. Comprueba `dir flash:` y confirma `0x2102` en `show version`.

## Verificación
- `ping SRV-TFTP` desde `R1-OPS` resuelve el nombre a `10.50.0.50` y responde exitosamente.
- `show ip ssh` confirma SSH 2.0 activo.
