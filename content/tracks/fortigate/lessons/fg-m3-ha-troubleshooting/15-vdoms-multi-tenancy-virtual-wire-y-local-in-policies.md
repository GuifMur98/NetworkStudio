---
title: "VDOMs Multi-Tenancy, Virtual Wire Pair y Local-In Policies"
order: 15
duration: 50
objectives:
  - "Segmentar un FortiGate en múltiples contextos virtuales mediante Multi-VDOM, diferenciando el VDOM de gestión (root) de los VDOMs de tráfico."
  - "Interconectar VDOMs con enlaces internos (npu0_vlink o vdom-link) y controlar su consumo mediante límites globales y por-VDOM."
  - "Desplegar inspección IPS/AV en capa 2 sin renumeración IP usando Virtual Wire Pair (VWP) sobre enlaces troncales 802.1Q."
  - "Endurecer el plano de control y gestión del firewall mediante políticas local-in-policy para HTTPS, SSH, IKE y BGP."
examTopics: ["FCP 7.4 Multi-VDOM", "FCP 7.4 Transparent/VWP", "FCP 7.4 Hardening"]
lab: "fg-23-vdoms-multi-tenancy-e-inter-vdom"
quiz:
  - q: "¿Qué ocurre inmediatamente en FortiOS 7.x tras ejecutar `set vdom-mode multi-vdom` dentro de `config system global`?"
    options:
      - "El firewall borra todas las interfaces y políticas existentes en el sistema."
      - "Todas las configuraciones previas migran al VDOM `root`, la sesión CLI/GUI se cierra para recargar el contexto y no requiere reinicio."
      - "El FortiGate cambia automáticamente todas sus interfaces a Transparent Mode."
      - "Se deshabilitan todas las rutas estáticas y sesiones activas de forma permanente."
    answer: 1
    explain: "Al habilitar `multi-vdom`, FortiOS traslada las interfaces y políticas previas al VDOM `root`, cierra la sesión actual para separar el ámbito global de los VDOMs y preserva el tráfico sin reiniciar."
  - q: "¿Cuál es la diferencia técnica entre `npu0_vlink0/1` y un `vdom-link` creado manualmente con `config system vdom-link`?"
    options:
      - "`npu0_vlink` aprovecha aceleración hardware NPU para tráfico inter-VDOM en appliances compatibles, mientras que `vdom-link` crea pares software disponibles también en FortiGate-VM."
      - "`vdom-link` solo funciona con IPv6 y no admite enrutamiento dinámico OSPF o BGP."
      - "`npu0_vlink` opera exclusivamente en Capa 2 sin permitir direcciones IP en sus extremos."
      - "Un `vdom-link` conecta dos FortiGates físicos distintos a través de un switch externo."
    answer: 0
    explain: "Los enlaces `npu0_vlink` se benefician del procesador NPU en modelos físicos, mientras que `config system vdom-link` permite crear múltiples pares virtuales software en cualquier FortiGate, incluidas las VM de laboratorio."
  - q: "¿Qué ventaja operativa ofrece un **Virtual Wire Pair (VWP)** frente al modo Transparent tradicional del VDOM?"
    options:
      - "Asigna automáticamente direcciones IP públicas por DHCP a los switches troncales."
      - "Permite activar BGP e IPsec VPN directamente sobre las interfaces puenteadas."
      - "Aplica inspección IPS/AV en Capa 2 solo entre dos puertos emparejados sin convertir todo el VDOM a modo transparente ni usar tablas MAC globales."
      - "Elimina la necesidad de configurar cualquier política en `config firewall policy`."
    answer: 2
    explain: "Un VWP empareja dos puertos en modo puente L2 dentro de un VDOM NAT/Route, evitando la tabla MAC global del Transparent Mode y permitiendo filtrado VLAN con `wildcard-vlan` y `vlan-filter`."
  - q: "¿Cómo evalúa FortiOS una `local-in-policy` configurada en `port1` frente a `allowaccess` de la interfaz?"
    options:
      - "`allowaccess` ignora por completo cualquier `local-in-policy` configurada en CLI."
      - "Las reglas de `config firewall local-in-policy` se evalúan primero de arriba hacia abajo; si hay coincidencia `accept` o `deny` se aplica esa acción, y solo si no hay coincidencia rigen los servicios de `allowaccess`."
      - "`local-in-policy` únicamente filtra tráfico en tránsito entre `port2` y `port3`."
      - "`local-in-policy` sustituye automáticamente a `trustedhost` en todos los administradores."
    answer: 1
    explain: "Las políticas `local-in` actúan antes sobre el tráfico destinado al propio FortiGate; por ello se coloca primero la regla `accept` para la subred NOC y debajo la regla `deny` para bloquear al resto."
---
## Para qué sirve este tema

En proveedores de servicios administrados (MSSP) y redes empresariales multi-departamento, consolidar varios firewalls lógicos en un solo chasis reduce costos sin sacrificar aislamiento. Con **Multi-VDOM**, cada inquilino (*tenant*) mantiene tabla de rutas, zonas, políticas y perfiles propios. Cuando se requiere insertar inspección IPS o antivirus delante de un núcleo existente sin renumerar subredes ni alterar el enrutamiento, **Virtual Wire Pair (VWP)** habilita una inserción transparente en Capa 2. Finalmente, **Local-In Policies** blinda el plano de control del propio FortiGate controlando qué orígenes pueden alcanzar servicios terminados en el equipo como HTTPS, SSH, IKE o BGP.

## 1. Segmentación Multi-VDOM, Inter-VDOM Links y Límites de Recursos

Por defecto, FortiGate opera en modo `no-vdom`. Al ejecutar `set vdom-mode multi-vdom` en `config system global`, el sistema separa la configuración en ámbito **Global** (administradores globales, HA, interfaces físicas, NTP y FortiGuard) y ámbito **VDOM** (políticas, objetos, VPN y enrutamiento). Las interfaces y reglas existentes permanecen en `root`, que funciona habitualmente como **Management VDOM** para telemetría hacia FortiAnalyzer, DNS del sistema y actualizaciones.

Los VDOMs de tráfico (como `CLIENTES`) operan completamente aislados. Si un VDOM requiere salida compartida a través de `root`, se interconectan internamente sin cableado físico mediante un **Inter-VDOM Link**: en appliances con hardware NPU existen pares como `npu0_vlink0`/`npu0_vlink1` con descarga por silicio, mientras que en FortiGate-VM o múltiples túneles lógicos se emplea `config system vdom-link`, asignando cada extremo a un VDOM distinto con un enlace `/30`. Para evitar que un VDOM agote recursos compartidos, se configuran topes en `config system resource-limits` (límites globales) y cuotas por inquilino en `config system vdom-property` (máximo y garantizado de sesiones, políticas o túneles; CPU y RAM siguen siendo dinámicos).

| Elemento Multi-VDOM | Contexto CLI | Función técnica |
| :--- | :--- | :--- |
| **Management VDOM (`root`)** | `config global` / `edit root` | Gestiona FortiGuard, NTP, DNS y envío de logs |
| **Traffic VDOM (`CLIENTES`)** | `config vdom` -> `edit CLIENTES` | Aísla RIB/FIB, tabla de sesiones, objetos y políticas |
| **Inter-VDOM (`npu0_vlink` / `vdom-link`)** | `config system vdom-link` | Interconecta dos VDOMs en L3 internamente |
| **Límites de recursos** | `resource-limits` / `vdom-property` | Fija topes globales y cuotas garantizadas por VDOM |

```text
config system global
    set vdom-mode multi-vdom
end
config global
    config system vdom-link
        edit "vlink-cli"
        next
    end
    config system interface
        edit "port2"
            set vdom "CLIENTES"
            set ip 192.168.23.1 255.255.255.0
        next
        edit "vlink-cli0"
            set vdom "root"
            set ip 172.16.23.1 255.255.255.252
        next
        edit "vlink-cli1"
            set vdom "CLIENTES"
            set ip 172.16.23.2 255.255.255.252
        next
    end
    config system vdom-property
        edit "CLIENTES"
            set session 50000 5000
        next
    end
end
```

## 2. Virtual Wire Pair (VWP) y Transparent Mode Inline L2

Para insertar un FortiGate entre un router y un switch sin modificar direccionamiento IP, existen dos enfoques en Capa 2: **Transparent Mode** (todo el VDOM pasa a modo puente con una IP de gestión) o **Virtual Wire Pair (VWP)** dentro de un VDOM NAT/Route. Un VWP empareja dos interfaces sin IP (`port2` y `port3`): el tráfico que entra por un puerto solo sale por su par tras evaluarse en `config firewall policy`.

Frente al Transparent Mode global, el VWP no comparte tabla MAC con otros puertos y coexiste con interfaces L3 en el mismo VDOM. Al habilitar `set wildcard-vlan enable`, el par inspecciona troncales 802.1Q sin crear subinterfaces y admite `set vlan-filter` en la política junto a perfiles IPS/AV.

| Modo | IP en puertos de tráfico | Alcance L2 / VLAN | Caso de uso principal |
| :--- | :--- | :--- | :--- |
| **NAT / Route** | Sí, en cada interfaz | Subinterfaces VLAN L3 | Perímetro, IPsec y SD-WAN |
| **Transparent Mode** | No; IP única del VDOM | Puente L2 en todo el VDOM | Inserción L2 legacy completa |
| **Virtual Wire Pair** | No en el par (`port2`/`port3`) | Puente 1:1 con `wildcard-vlan` | Inspección IPS/AV inline en trunks |

```text
config system virtual-wire-pair
    edit "VWP-TRUNK"
        set member "port2" "port3"
        set wildcard-vlan enable
    next
end
config firewall policy
    edit 10
        set name "INLINE-IPS-TRUNK"
        set srcintf "port2" "port3"
        set dstintf "port3" "port2"
        set srcaddr "all"
        set dstaddr "all"
        set action accept
        set schedule "always"
        set service "ALL"
        set vlan-filter "10,20"
        set utm-status enable
        set ssl-ssh-profile "certificate-inspection"
        set ips-sensor "default"
        set av-profile "default"
    next
end
```

## 3. Endurecimiento del Plano de Control con Local-In Policies

Las políticas de tránsito (`config firewall policy`) no filtran tráfico dirigido a las IPs propias del FortiGate. Aunque `allowaccess` habilita demonios locales y `trustedhost` valida credenciales, ninguno frena escaneos TCP ni protege servicios de control como IKE o BGP. Con **`config firewall local-in-policy`** (CLI por VDOM), FortiOS evalúa de arriba abajo qué orígenes pueden alcanzar el plano de gestión y control, descartando tráfico no autorizado antes de alcanzar los sockets locales.

```text
config firewall address
    edit "NET-NOC"
        set subnet 10.99.24.0 255.255.255.0
    next
end
config firewall local-in-policy
    edit 1
        set intf "port1"
        set srcaddr "NET-NOC"
        set dstaddr "all"
        set service "HTTPS" "SSH"
        set schedule "always"
        set action accept
    next
    edit 2
        set intf "port1"
        set srcaddr "all"
        set dstaddr "all"
        set service "HTTPS" "SSH"
        set schedule "always"
        set action deny
    next
end
diagnose firewall local-in-policy list
diagnose sys vd list
```

## Errores comunes

- Ejecutar comandos de política o rutas sin entrar al ámbito correcto (`config global` frente a `config vdom` y `edit nombre_vdom`).
- Crear un `vdom-link` olvidando rutas de ida y vuelta en ambos VDOMs o definiendo políticas solo en un VDOM.
- Intentar agregar a un `virtual-wire-pair` puertos que aún tienen IP configurada o subinterfaces VLAN asociadas.
- Ubicar la regla `deny` para `all` antes de la regla `accept` de la red NOC en `local-in-policy`, bloqueando la gestión remota.

## Checklist antes de avanzar

- [ ] Diferencio `config global` de `config vdom` y valido índices de VDOM con `diagnose sys vd list`.
- [ ] Interconecto VDOMs con `npu0_vlink` o `vdom-link` y asigno cuotas mediante `resource-limits` y `vdom-property`.
- [ ] Despliego un `virtual-wire-pair` con `wildcard-vlan enable` y perfiles IPS/AV sin asignar IP a sus puertos.
- [ ] Protejo HTTPS, SSH, IKE y BGP en interfaces expuestas con `config firewall local-in-policy`.
