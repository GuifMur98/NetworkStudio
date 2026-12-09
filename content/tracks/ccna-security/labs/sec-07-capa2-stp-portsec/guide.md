# Seguridad de capa 2: STP protegido y port security

## Objetivos

- Proteger los puertos de acceso de usuario (`Gi0/0` y `Gi0/1`) activando PortFast y BPDU Guard para prevenir bucles y switches no autorizados.
- Mitigar ataques de *MAC Flooding* y suplantación en capa 2 mediante Port Security con aprendizaje `sticky`, límite de 2 MAC y acción `restrict`.
- Blindar la topología Spanning Tree aplicando `spanning-tree guard root` en el enlace troncal de bajada hacia switches externos (`Gi0/2`).
- Verificar los contadores de Port Security y el estado global de Spanning Tree en `SW1`.

## Topología

Un switch de acceso conecta dos estaciones de usuario finales y mantiene un puerto disponible para enlaces descendentes:

- **Equipos**: `SW1` (`vios-l2`), `PC1` (`vpcs`) y `PC2` (`vpcs`).
- **Enlaces**:
  - `SW1` (`Gi0/0`, puerto `0`) ↔ `PC1` (`Ethernet0`, puerto `0`)
  - `SW1` (`Gi0/1`, puerto `1`) ↔ `PC2` (`Ethernet0`, puerto `0`)

## Direccionamiento

| Dispositivo | Interfaz | Dirección IP / Máscara | Gateway |
| :--- | :--- | :--- | :--- |
| `SW1` | `Gi0/0, Gi0/1` | `L2 Access Ports` | `—` |
| `PC1` | `Ethernet0` | `192.168.10.10/24` *(opcional para pruebas L2)* | `—` |
| `PC2` | `Ethernet0` | `192.168.10.20/24` *(opcional para pruebas L2)* | `—` |

## Tareas

1. Configura `Gi0/0` y `Gi0/1` en `SW1` como puertos de acceso (`switchport mode access`) con PortFast y BPDU Guard habilitados (a nivel global o por interfaz).
2. Activa `switchport port-security` en ambos puertos de acceso estableciendo un máximo de `2` direcciones MAC, aprendizaje dinámico persistente (`mac-address sticky`) y modo de violación `restrict`.
3. Aplica `spanning-tree guard root` en el puerto troncal de bajada (`Gi0/2`) hacia switches externos para evitar el secuestro del *Root Bridge*.

## Verificación

Ejecuta los siguientes comandos en `SW1` para confirmar la postura de seguridad L2:

- En `SW1`: `show port-security interface Gi0/0` (debe mostrar `Enabled`, `Restrict` y `Maximum MAC Addresses : 2`).
- En `SW1`: `show spanning-tree summary` (debe confirmar `PortFast` y `BPDU Guard` activos por defecto).

## Preguntas de repaso

1. **¿Qué diferencia existe entre los modos de violación `protect`, `restrict` y `shutdown` en Port Security?**
   `protect` descarta tramas de MAC no autorizadas en silencio; `restrict` las descarta incrementando el contador de violaciones y enviando alertas Syslog/SNMP; `shutdown` coloca el puerto inmediatamente en estado `err-disabled`.
2. **¿Cómo protege BPDU Guard la estabilidad de Spanning Tree en puertos de acceso?**
   Si un puerto con BPDU Guard recibe una trama BPDU (por ejemplo, al conectar un switch pirata o generar un bucle), pasa automáticamente a estado `err-disabled` para impedir cambios en la topología STP.
3. **¿Qué hace `spanning-tree guard root` cuando recibe una BPDU superior en el puerto donde está aplicado?**
   Coloca el puerto en estado `root-inconsistent` (bloqueando el reenvío de datos) hasta que dejen de recibirse BPDUs superiores, evitando que un switch externo tome el rol de Root Bridge.
4. **¿Para qué sirve `switchport port-security mac-address sticky`?**
   Convierte automáticamente las direcciones MAC aprendidas dinámicamente en entradas seguras dentro de la configuración activa (`running-config`), evitando tener que ingresar cada MAC manualmente.
