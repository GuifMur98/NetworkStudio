# Acceso remoto seguro: SSH por clave pública y hardening

## Objetivos

- Generar un par de claves asimétricas modernas con algoritmo `Ed25519` (`ssh-keygen -t ed25519`) y preparar su uso en autenticación sin contraseña.
- Endurecer el demonio OpenSSH en `/etc/ssh/sshd_config` deshabilitando el acceso directo como `root` (`PermitRootLogin no`) y la autenticación por contraseña (`PasswordAuthentication no`).
- Verificar la integridad sintáctica de la configuración con `sshd -t` antes de reiniciar o recargar el servicio SSH.
- Comprobar las directivas activas en el archivo de configuración del servidor OpenSSH.

## Topología

Un servidor Linux (`SRV1`) conectado a la red local a través del router `R1`:

- **Equipos**: `SRV1` (`noble-linux`) y `R1` (`vios-l3`).
- **Enlaces**:
  - `SRV1` (`ens3`, puerto `0`) ↔ `R1` (`Gi0/0`, puerto `0`)

## Direccionamiento

| Dispositivo | Interfaz | Dirección IP / Máscara | Gateway |
| :--- | :--- | :--- | :--- |
| `SRV1` | `ens3` | `192.168.60.10/24` | `192.168.60.1` |
| `R1` *(gateway)* | `Gi0/0` | `192.168.60.1/24` | `—` |

## Tareas

1. Genera un par de llaves criptográficas Ed25519 en `SRV1` usando `ssh-keygen -t ed25519` e instala la clave pública en `~/.ssh/authorized_keys` con permisos seguros (`700` en `~/.ssh` y `600` en `authorized_keys`).
2. Edita `/etc/ssh/sshd_config` para establecer explícitamente `PermitRootLogin no` y `PasswordAuthentication no` (asegurando que no queden líneas comentadas o sobrescritas en `/etc/ssh/sshd_config.d/`).
3. Valida la sintaxis de OpenSSH ejecutando `sudo sshd -t` y recarga el servicio `ssh`.

## Verificación

Ejecuta el siguiente comando en `SRV1` para verificar que ambas directivas de endurecimiento quedaron activas:

- En `SRV1`: `grep -E 'PermitRootLogin|PasswordAuthentication' /etc/ssh/sshd_config` (debe mostrar `PermitRootLogin no` y `PasswordAuthentication no`).

## Preguntas de repaso

1. **¿Por qué se prefiere el algoritmo `Ed25519` frente a RSA 1024 o 2048 en llaves SSH actuales?**
   `Ed25519` ofrece un nivel de seguridad criptográfica equivalente o superior a RSA 3072 con llaves mucho más compactas, generación más rápida y mayor resistencia frente a ataques de canal lateral.
2. **¿Por qué es imprescindible probar `sudo sshd -t` antes de ejecutar `systemctl restart ssh`?**
   Porque si existe un error tipográfico en `/etc/ssh/sshd_config`, el demonio `sshd` fallará al reiniciarse y perderás el acceso remoto al servidor; `sshd -t` detecta errores antes de aplicar los cambios.
3. **¿Qué requisito previo debes cumplir antes de establecer `PasswordAuthentication no` en un servidor remoto?**
   Debes copiar tu clave pública a `~/.ssh/authorized_keys`, validar permisos (`700` para `.ssh` y `600` para `authorized_keys`) y probar exitosamente el acceso con clave privada en una segunda sesión sin cerrar la actual.
4. **¿Qué protege la directiva `PermitRootLogin no`?**
   Impide ataques de fuerza bruta o acceso directo como superusuario por SSH, obligando a los administradores a autenticarse con su cuenta nominal y escalar mediante `sudo` con trazabilidad.
