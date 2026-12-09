# FortiGate: usuarios locales y políticas por identidad

## Objetivos

- Crear cuentas de usuario locales en FortiGate bajo `config user local`.
- Agrupar identidades en un grupo de usuarios de firewall (`config user group`) para simplificar el control de acceso.
- Configurar políticas de firewall basadas en identidad exigiendo pertenencia al grupo autorizado antes de permitir tráfico hacia la WAN.
- Validar las definiciones de usuarios, grupos y políticas mediante comandos CLI de FortiOS.

## Topología

Dispositivos desplegados en GNS3: **FGT1** (`fortigate`), **ISP-R1** (`vios-l3`) y **PC1** (`vpcs`).

**Enlaces de interconexión:**
- `FGT1` (puerto `0` / `port1`) ↔ `ISP-R1` (puerto `0` / `Gi0/0`)
- `FGT1` (puerto `1` / `port2`) ↔ `PC1` (puerto `0` / `eth0`)

## Direccionamiento

| Dispositivo | Interfaz | Dirección IP / Máscara | Gateway |
| :--- | :--- | :--- | :--- |
| `FGT1` | `port1` | `10.80.1.1/30` | `10.80.1.2` |
| `FGT1` | `port2` | `192.168.80.1/24` | `—` |

> **Nota de direccionamiento en pares:** `ISP-R1` utiliza `10.80.1.2/30` en `Gi0/0` y `PC1` utiliza `192.168.80.10/24` con gateway `192.168.80.1`.

## Tareas

1. Configura `port1` (`10.80.1.1/30`) y `port2` (`192.168.80.1/24`) en `FGT1`, la ruta estática por defecto hacia `10.80.1.2`, `Gi0/0` en `ISP-R1` y la dirección de `PC1`.
2. Crea los usuarios locales `ing_redes` y `auditor` de tipo `password` dentro de `config user local`.
3. Crea el grupo `GRP-TI` dentro de `config user group` e incluye a `ing_redes` y `auditor` como miembros.
4. Configura una política de firewall saliente de `port2` hacia `port1` restringida al grupo `GRP-TI` (`set groups "GRP-TI"`) para servicios `HTTP` y `HTTPS` con `nat enable`.
5. Verifica la configuración de usuarios, grupos y políticas de identidad desde la consola de `FGT1`.

## Verificación

Ejecuta **Evaluar Laboratorio** y comprueba en la CLI de `FGT1`:

- En `FGT1`: `show user local` (espera: entradas `edit "ing_redes"` y `edit "auditor"`).
- En `FGT1`: `show user group` (espera: `edit "GRP-TI"` con `set member "ing_redes" "auditor"`).
- En `FGT1`: `show firewall policy` (espera: `set groups "GRP-TI"`, `srcintf "port2"`, `dstintf "port1"`, `nat enable`).
- En `FGT1`: `diagnose firewall auth list` para inspeccionar sesiones de usuarios autenticados en tiempo real.

## Preguntas de repaso

- **¿Cómo realiza FortiGate la autenticación activa (*active authentication*) cuando un usuario coincide con una política basada en identidad?**
  Cuando el cliente inicia una conexión HTTP/HTTPS (o FTP/Telnet), FortiGate intercepta la solicitud y redirige al navegador hacia un portal cautivo de autenticación para solicitar credenciales antes de abrir la sesión hacia la WAN.
- **¿Por qué FortiOS recomienda asociar grupos (`config user group`) a las políticas de firewall en lugar de usuarios individuales?**
  Porque desacopla la administración de cuentas de la tabla de políticas; al dar de alta o revocar a un usuario basta con actualizar los miembros del grupo sin editar las reglas del firewall.
- **¿Qué ocurre si un usuario intenta enviar tráfico no interactivo (como ICMP `ping`) contra una política que exige autenticación activa?**
  Como el protocolo ICMP no soporta redirección a portal cautivo para solicitar usuario y contraseña, el tráfico será descartado salvo que el host ya cuente con una sesión de usuario autenticada activa en `diagnose firewall auth list`.
- **¿Qué diferencia hay entre `firewall` y `fsso` como tipo de grupo en `config user group`?**
  Un grupo de tipo `firewall` se usa para autenticación activa (usuarios locales, LDAP o RADIUS), mientras que un grupo `fsso` se vincula a eventos de inicio de sesión pasivos obtenidos desde un colector Fortinet Single Sign-On o Active Directory.
