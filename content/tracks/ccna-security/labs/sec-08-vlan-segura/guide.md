# Seguridad de VLAN: troncales y VLAN de gestión

## Objetivos

- Crear la VLAN dedicada de gestión (`VLAN 99 - MGMT`) con su interfaz virtual `Vlan99` y una VLAN aislada (`VLAN 999 - BLACKHOLE`) para puertos sin uso y VLAN nativa.
- Prevenir ataques de *Switch Spoofing* deshabilitando el protocolo DTP (`switchport nonegotiate`) en enlaces troncales 802.1Q estáticos.
- Mitigar ataques de *Double Tagging* cambiando la VLAN nativa del enlace troncal fuera de la VLAN 1 hacia la VLAN `999`.
- Aislar los puertos físicos no utilizados asignándolos a la VLAN `999` en estado administrativo `shutdown`.

## Topología

Un switch capa 2 conecta dos estaciones finales y dispone de un enlace troncal ascendente (`Gi0/2`) además de puertos de acceso libres:

- **Equipos**: `SW1` (`vios-l2`), `PC1` (`vpcs`) y `PC2` (`vpcs`).
- **Enlaces**:
  - `SW1` (`Gi0/0`, puerto `0`) ↔ `PC1` (`Ethernet0`, puerto `0`)
  - `SW1` (`Gi0/1`, puerto `1`) ↔ `PC2` (`Ethernet0`, puerto `0`)

## Direccionamiento

| Dispositivo | Interfaz | Dirección IP / Máscara | Gateway |
| :--- | :--- | :--- | :--- |
| `SW1` | `VLAN 99 (Mgmt)` | `10.99.99.2/24` | `—` |
| `PC1` / `PC2` | `Ethernet0` | `10.10.10.10/24` / `10.10.10.20/24` *(VLAN 10)* | `—` |

## Tareas

1. Crea las VLAN `10` (datos de usuario), `99` (`MGMT`) y `999` (`BLACKHOLE`) en `SW1`, y asigna la dirección `10.99.99.2/24` a `interface Vlan99`.
2. Configura `Gi0/2` como enlace troncal 802.1Q estático (`switchport mode trunk`), deshabilita la negociación DTP (`switchport nonegotiate`), fija la VLAN nativa a `999` y limita las VLAN permitidas (`10,99`).
3. Asigna `Gi0/0` y `Gi0/1` como puertos de acceso en la VLAN `10`, y mueve todos los puertos no utilizados (`Gi0/3`) a la VLAN `999` en estado `shutdown`.

## Verificación

Ejecuta los siguientes comandos en `SW1` para confirmar la configuración troncal y la base de datos de VLANs:

- En `SW1`: `show interfaces Gi0/2 switchport` (debe mostrar `Negotiation of Trunking: Off` y la VLAN nativa `999`).
- En `SW1`: `show vlan brief` (debe listar las VLAN `MGMT` y `BLACKHOLE`).

## Preguntas de repaso

1. **¿Qué vulnerabilidad se explota en un ataque de *Switch Spoofing* y cómo se mitiga?**
   Un atacante envía tramas DTP desde un puerto dejado en modo `dynamic auto` o `dynamic desirable` para negociar un enlace troncal y acceder a todas las VLAN; se mitiga forzando `switchport mode access` en puertos finales y `switchport nonegotiate` en troncales.
2. **¿Por qué cambiar la *Native VLAN* de la VLAN 1 a una VLAN sin uso (`999`) detiene ataques de *Double Tagging*?**
   Porque un switch atacante solo puede aprovechar el *Double Tagging* si su puerto de acceso comparte la misma VLAN que la *Native VLAN* del troncal; al usar `999` exclusivamente como nativa sin puertos activos en ella, la primera etiqueta nunca se elimina.
3. **¿Por qué es mala práctica administrar un switch a través de la SVI de VLAN 1?**
   Porque todos los puertos pertenecen por defecto a la VLAN 1 y concentra tráfico de control/usuario heterogéneo; separar el plano de gestión en una VLAN dedicada (`99`) restringe quién alcanza la IP de administración.
4. **¿Por qué se deben mover los puertos libres a una VLAN `BLACKHOLE` además de ejecutar `shutdown`?**
   Por defensa en profundidad: si alguien habilita administrativamente el puerto por error, seguirá aislado en una VLAN sin enrutamiento ni salida hacia el resto de la red.
