---
title: "Arquitectura FortiOS, Interfaces, Zonas y Políticas Firewall Stateful"
order: 1
duration: 40
objectives:
  - "Navegar la jerarquía CLI de FortiOS ('config', 'edit', 'set', 'next', 'end') y comprender la tabla de sesiones stateful."
  - "Agrupar interfaces en Zonas de seguridad para escalar políticas sin reescribir reglas."
  - "Diseñar políticas ordenadas de lo específico a lo general respetando Implicit Deny."
examTopics: ["FG-1.1", "FG-1.2"]
lab: "fg-02-despliegue-basico"
quiz:
  - q: "¿En qué orden evalúa FortiGate las Firewall Policies cuando recibe el primer paquete de una sesión nueva?"
    options:
      - "De arriba hacia abajo (top-down, First Match) y denegando al final por Implicit Deny"
      - "Por ID numérico ascendente siempre"
      - "De más específica por IP automáticamente"
      - "Permite todo por defecto salvo regla deny explícita"
    answer: 0
    explain: "En FortiOS la secuencia visual en la lista (no el ID) determina qué regla aplica primero; si ninguna coincide, impacta Implicit Deny (ID 0)."
  - q: "¿Qué comando CLI de FortiOS guarda los cambios dentro de un bloque 'config ... edit ...'?"
    options:
      - "end (al salir del bloque config) o next (al guardar la entrada actual)"
      - "copy running-config startup-config"
      - "commit check"
      - "write memory"
    answer: 0
    explain: "FortiOS guarda los cambios en disco en cuanto ejecutas 'next' o 'end' (para cancelar usa 'abort')."
  - q: "¿Qué ventaja aporta agrupar port2 y port3 dentro de una Zona llamada 'ZONA_LAN' en FortiGate?"
    options:
      - "Simplifica las políticas apuntando a ZONA_LAN y bloquea tráfico intra-zona por defecto salvo habilitar intrazone"
      - "Convierte puertos en Ethernet hub"
      - "Desactiva inspección stateful"
      - "Activa BGP automático"
    answer: 0
    explain: "Las Zonas desacoplan reglas del puerto físico exacto y protegen tráfico intra-zona por defecto."
  - q: "¿Qué ajuste en interfaz FortiGate habilita administración HTTPS y ping desde LAN?"
    options:
      - "set allowaccess ping ssh https"
      - "set nat enable"
      - "set mode dhcp-relay"
      - "set security-level 100"
    answer: 0
    explain: "Sin 'allowaccess', el firewall ignora peticiones administrativas o ICMP dirigidas a la propia IP de su interfaz."
---
## Para qué sirve este tema

Fortinet FortiGate opera como un firewall **stateful Next-Generation (NGFW)** que evalúa sesiones completas y aplica inspección de capa 7 mediante políticas declarativas. A diferencia de un router tradicional que reenvía paquetes de forma stateless consultando únicamente la tabla de rutas, FortiOS combina el lookup de enrutamiento, la tabla de sesiones en memoria y el orden secuencial de las **Firewall Policies** para decidir si un flujo se permite, se inspecciona o se descarta. Dominar su jerarquía CLI, el flujo del primer paquete y el desacoplamiento con **Zonas** es esencial para operar FortiOS 7.x y preparar certificaciones NSE4/FCP.

## 1. Procesamiento Stateful y Flujo de Paquetes

Cuando una trama ingresa a una interfaz física o VLAN del FortiGate, el kernel distingue si pertenece a una sesión activa o al **primer paquete** de una conexión nueva:

1. **Primer paquete (Slow Path):** El paquete entra por la interfaz origen, valida integridad IP y ejecuta la búsqueda de rutas junto con el chequeo **RPF (Reverse Path Forwarding)** para confirmar que existe una ruta válida de retorno hacia la IP origen por esa interfaz. Luego, FortiOS evalúa las **Firewall Policies** de arriba hacia abajo (*top-down, First Match*) comparando `srcintf`, `dstintf`, `srcaddr`, `dstaddr`, `service` y `schedule`. Si ninguna regla coincide, el tráfico impacta **Implicit Deny (Policy ID 0)** y se descarta.
2. **Sesión creada y paquetes subsiguientes (Fast Path):** Si coincide una política `accept`, FortiOS registra la entrada en `diagnose sys session list` (IPs, puertos, interfaces, Policy ID, estado TCP y NAT). Los paquetes posteriores consultan directamente la tabla de sesiones sin recorrer de nuevo todas las reglas, pudiendo ser acelerados por procesadores **NP6/NP7/SPU** en hardware.

Por este diseño stateful, si añades una política `deny` para cortar tráfico ya establecido, las sesiones cacheadas seguirán activas hasta expirar o limpiarse manualmente.

## 2. Jerarquía CLI en FortiOS 7.x y Persistencia

En Cisco IOS las modificaciones permanecen en RAM hasta ejecutar `write memory`. En cambio, FortiOS organiza la configuración como un árbol jerárquico (`config` -> `edit` -> `set`) donde los cambios **se guardan y persisten en disco automáticamente al ejecutar `next` o `end`**. Para cancelar modificaciones no confirmadas del bloque actual antes de salir, debes usar `abort`.

| Comando CLI | Nivel / Contexto | Función operativa en FortiOS 7.x |
| :--- | :--- | :--- |
| `config system interface` | Tabla global | Abre el contexto de interfaces físicas, VLAN y agregados |
| `edit "port1"` | Objeto | Selecciona un objeto existente o crea uno nuevo |
| `set ip 10.10.10.1/24` | Atributo | Asigna parámetro; `unset` revierte al valor por defecto |
| `show` / `get` | Consulta | Lista parámetros modificados / estado y defaults completos |
| `next` / `end` | Confirmación | Guarda la entrada actual / sale del bloque y persiste |
| `abort` | Cancelación | Descarta los cambios pendientes del bloque actual |

El atributo `set allowaccess` controla qué servicios administrativos (`ping`, `ssh`, `https`, `fgfm`, `snmp`) responde la IP propia de esa interfaz. En interfaces `wan` conviene restringirlo al mínimo necesario, mientras que en interfaces `lan` o de gestión se habilitan los protocolos operativos requeridos.

```text
config system interface
    edit "port1"
        set vdom "root"
        set ip 203.0.113.2 255.255.255.252
        set allowaccess ping
        set role wan
    next
    edit "port2"
        set vdom "root"
        set ip 10.10.10.1 255.255.255.0
        set allowaccess ping ssh https
        set role lan
    next
    edit "port3"
        set vdom "root"
        set ip 10.10.20.1 255.255.255.0
        set allowaccess ping
        set role lan
    next
end
```

## 3. Zonas de Seguridad, Políticas y Orden de Evaluación

Vincular políticas a puertos físicos (`port2`, `port3`) dificulta migrar cables o añadir subinterfaces VLAN 802.1Q. Las **Zonas (`config system zone`)** agrupan varias interfaces bajo una entidad lógica (`ZONA_CORP`) para que las reglas apunten a la zona en lugar de duplicar políticas por puerto. Por defecto, FortiOS bloquea el tráfico **intra-zona** (`set intrazone deny`), aislando `port2` de `port3` salvo que habilites `intrazone allow` o definas políticas explícitas `ZONA_CORP -> ZONA_CORP`.

```text
config system zone
    edit "ZONA_CORP"
        set intrazone deny
        set interface "port2" "port3"
    next
end

config firewall address
    edit "NET_LAN_10"
        set subnet 10.10.10.0 255.255.255.0
    next
end

config firewall policy
    edit 1
        set name "CORP_TO_WAN_DNS"
        set srcintf "ZONA_CORP"
        set dstintf "port1"
        set action accept
        set srcaddr "NET_LAN_10"
        set dstaddr "all"
        set schedule "always"
        set service "DNS"
        set nat enable
        set logtraffic all
    next
    edit 2
        set name "CORP_TO_WAN_WEB"
        set srcintf "ZONA_CORP"
        set dstintf "port1"
        set action accept
        set srcaddr "all"
        set dstaddr "all"
        set schedule "always"
        set service "HTTP" "HTTPS"
        set nat enable
    next
end
```

El número indicado en `edit 1` o `edit 2` es únicamente el **Policy ID**, no el orden de evaluación. Para reordenar reglas en CLI utiliza `move POLICY_ID before TARGET_ID` o `move POLICY_ID after TARGET_ID`, y verifica contadores de aciertos con `diagnose firewall policy list`.

## Errores comunes

- Creer que el `Policy ID` define el orden de evaluación; verifica siempre la secuencia real con `show firewall policy` y reordena con `move`.
- Olvidar `set allowaccess ping` en `port2` y diagnosticar erróneamente una falla de capa 2 o ruteo.
- Referenciar objetos en `srcaddr`/`dstaddr` sin haberlos creado previamente en `config firewall address`.
- Activar `set intrazone allow` en una zona que mezcla usuarios corporativos e IoT sin requerirlo.

## Checklist antes de avanzar

- [ ] Diferenciar `next` y `end` frente a `abort` en el CLI de FortiOS 7.x.
- [ ] Explicar cómo FortiGate evalúa el primer paquete frente a sesiones cacheadas.
- [ ] Agrupar interfaces en una zona con `set intrazone deny` y políticas ordenadas de específico a general.
- [ ] Restringir `allowaccess` en WAN y habilitar `logtraffic all` para auditoría.
