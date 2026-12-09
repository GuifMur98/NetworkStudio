# Firewall basado en host con firewalld / ufw

## Objetivos

- Habilitar e iniciar el servicio de firewall basado en host `firewalld` en `SRV1` de forma persistente.
- Permitir únicamente los servicios requeridos (`ssh` y `https`) de forma permanente en la zona activa (`public`).
- Implementar una regla enriquecida (*rich-rule*) que autorice tráfico ICMP únicamente desde la subred local de gestión `192.168.60.0/24`.
- Recargar las reglas con `firewall-cmd --reload` y validar los servicios y *rich-rules* activos.

## Topología

Un servidor Linux (`SRV1`) protegido por firewall local conectado a un router de acceso (`R1`):

- **Equipos**: `SRV1` (`noble-linux`) y `R1` (`vios-l3`).
- **Enlaces**:
  - `SRV1` (`ens3`, puerto `0`) ↔ `R1` (`Gi0/0`, puerto `0`)

## Direccionamiento

| Dispositivo | Interfaz | Dirección IP / Máscara | Gateway |
| :--- | :--- | :--- | :--- |
| `SRV1` | `ens3` | `192.168.60.10/24` | `192.168.60.1` |
| `R1` *(gateway)* | `Gi0/0` | `192.168.60.1/24` | `—` |

## Tareas

1. Configura la interfaz `ens3` de `SRV1` (`192.168.60.10/24`), instala si hace falta y habilita `firewalld` con arranque automático (`systemctl enable --now firewalld`), y permite de forma permanente los servicios `ssh` y `https`.
2. Agrega una `rich-rule` permanente en `firewalld` para aceptar protocolo `icmp` únicamente cuando el origen sea `192.168.60.0/24`, y ejecuta `--reload` para aplicar los cambios en tiempo de ejecución.

## Verificación

Ejecuta los siguientes comandos en `SRV1` para verificar los servicios habilitados y la regla ICMP:

- En `SRV1`: `sudo firewall-cmd --list-services` (debe incluir `ssh` y `https`).
- En `SRV1`: `sudo firewall-cmd --list-rich-rules` (debe mostrar la regla permitiendo ICMP desde `192.168.60.0/24`).

## Preguntas de repaso

1. **¿Qué ocurre si ejecutas `firewall-cmd --add-service=https` sin la bandera `--permanent` y luego reinicias el servidor o ejecutas `--reload`?**
   La regla se aplica solo en la configuración *runtime* actual y desaparecerá tras un `--reload` o reinicio del sistema.
2. **¿Por qué se utiliza una `rich-rule` en `firewalld` para permitir ICMP solo desde `192.168.60.0/24`?**
   Porque `--add-service` o `--add-protocol` abre el servicio para cualquier IP dentro de la zona, mientras que `--add-rich-rule` permite combinar familia IP, dirección origen específica (`source address="192.168.60.0/24"`), protocolo y acción.
3. **¿Por qué es importante mantener un firewall de host incluso cuando ya existe un firewall perimetral en la red?**
   Por defensa en profundidad: un firewall de host frena movimientos laterales internos dentro de la misma subred o VLAN cuando un equipo vecino ya ha sido comprometido.
4. **¿Qué comando permite inspeccionar toda la configuración activa de la zona predeterminada en `firewalld`?**
   `sudo firewall-cmd --list-all`, que muestra zona activa, interfaces asociadas, servicios, puertos y `rich-rules`.
