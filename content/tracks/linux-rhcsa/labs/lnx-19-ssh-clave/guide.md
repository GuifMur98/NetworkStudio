# Acceso remoto: SSH por clave pública y SSH Agent

## Objetivos
- Generar pares de claves criptográficas modernas Ed25519 con `ssh-keygen`.
- Configurar autenticación sin contraseña agregando la clave pública al archivo `~/.ssh/authorized_keys`.
- Aplicar permisos estrictos exigidos por OpenSSH (`700` en `~/.ssh` y `600` en `authorized_keys`) y comprender el uso de `ssh-copy-id` y `ssh-agent`.

## Topología
Equipos en GNS3: **SRV1** (`noble-linux`), **SRV2** (`noble-linux`), **SW1** (`vios-l2`).

**Enlaces:**
- `SRV1` (puerto `0` / `ens3`) ↔ `SW1` (puerto `0`)
- `SRV2` (puerto `0` / `ens3`) ↔ `SW1` (puerto `1`)

## Direccionamiento
| Dispositivo | Interfaz | Dirección IP / Máscara | Gateway |
| :--- | :--- | :--- | :--- |
| `SRV1` | `ens3` | `192.168.100.10/24` | `—` |

*(Puedes asignar `192.168.100.20/24` en `SRV2` para probar el inicio de sesión remoto entre ambos nodos a través de `SW1`.)*

## Tareas
1. En **SRV1**, crea el directorio `~/.ssh` si no existe y genera un par de claves Ed25519 en `~/.ssh/id_ed25519` mediante `ssh-keygen -t ed25519`.
2. Añade el contenido de la clave pública (`~/.ssh/id_ed25519.pub`) en `~/.ssh/authorized_keys` (y opcionalmente cópiala hacia `SRV2` con `ssh-copy-id`).
3. Verifica y ajusta los permisos estrictos: `700` para el directorio `~/.ssh` y `600` para `~/.ssh/authorized_keys`.

## Verificación
Ejecuta **Evaluar Laboratorio** tras generar la clave y ajustar los permisos; el evaluador automático comprobará en `SRV1`:
- **SRV1**: `stat -c '%a' ~/.ssh/authorized_keys` — espera `600` *(50 pts)*
- **SRV1**: `test -f ~/.ssh/id_ed25519.pub && echo KEY_OK` — espera `KEY_OK` *(50 pts)*

## Preguntas de repaso
- **¿Por qué suele preferirse Ed25519 frente a RSA 2048 en despliegues actuales?** Ed25519 ofrece un nivel de seguridad equivalente o superior con claves mucho más cortas, firmas y verificaciones más rápidas, y menor superficie frente a errores de implementación.
- **¿Qué ocurre si `~/.ssh` o `~/.ssh/authorized_keys` tienen permisos de escritura para el grupo (`770` o `660`)?** Por defecto (`StrictModes yes` en `/etc/ssh/sshd_config`), el demonio `sshd` rechaza la autenticación por clave pública porque otro usuario del grupo podría inyectar su propia clave.
- **¿Para qué sirve `ssh-agent` junto con `ssh-add`?** Almacena en memoria las claves privadas descifradas por su *passphrase* durante la sesión, evitando tener que introducir la frase de paso en cada conexión SSH o salto *Agent Forwarding*.
