---
title: "Rapid PVST+, PortFast, BPDU Guard y Root Guard"
order: 8
duration: 50
objectives:
  - "Diferenciar los estados y roles de puerto de Rapid Spanning Tree (802.1w / Rapid PVST+) frente a 802.1D clásico (Topic 2.5)."
  - "Implementar PortFast en puertos de acceso hacia PCs/servidores eliminando la espera de 30 segundos."
  - "Blindar la topología contra switches no autorizados y bucles mediante BPDU Guard y Root Guard."
examTopics: ["2.5", "2.5.a", "2.5.b"]
lab: "lab-31-rapid-stp-portfast-bpduguard"
quiz:
  - q: "¿Cuáles son los tres estados de puerto utilizados en Rapid Spanning Tree Protocol (RSTP / 802.1w)?"
    options:
      - "Discarding, Learning y Forwarding"
      - "Blocking, Listening, Learning y Forwarding"
      - "Down, Init y Full"
      - "Access, Trunk y Err-disabled"
    answer: 0
    explain: "RSTP simplifica los estados Disabled, Blocking y Listening del clásico 802.1D dentro de un único estado llamado Discarding."
  - q: "¿Qué ocurre si un puerto configurado con 'spanning-tree bpduguard enable' y PortFast recibe una trama BPDU procedente de un switch conectado por un usuario?"
    options:
      - "El puerto pasa inmediatamente al estado 'err-disabled' (bloqueado por seguridad)."
      - "El puerto negocia un nuevo Root Bridge automáticamente."
      - "El switch ignora las BPDUs entrantes y sigue reenviando tramas."
      - "El puerto se convierte en Root Port al instante."
    answer: 0
    explain: "BPDU Guard protege el borde de la red apagando el puerto en estado err-disabled en cuanto detecta cualquier BPDU entrante."
  - q: "¿Qué rol de puerto en RSTP ofrece un camino de respaldo inmediato hacia el Root Bridge si falla el Root Port actual?"
    options:
      - "Alternate Port"
      - "Backup Port"
      - "Designated Port"
      - "Edge Port"
    answer: 0
    explain: "Alternate Port recibe mejores BPDUs de otro switch (respaldo del Root Port); Backup Port recibe BPDUs mejores de otro puerto del MISMO switch (ej. tras un hub)."
  - q: "¿Qué función cumple 'spanning-tree guard root' en un puerto troncal hacia un switch de acceso o cliente?"
    options:
      - "Impide que ese puerto se convierta en Root Port pasando a estado root-inconsistent si recibe BPDUs superiores."
      - "Acelera la transición inmediata a Forwarding en enlaces troncales."
      - "Habilita EtherChannel LACP automáticamente."
      - "Asigna la prioridad 0 al switch remoto."
    answer: 0
    explain: "Root Guard garantiza que el Root Bridge permanezca en el núcleo elegido: si un switch aguas abajo anuncia una prioridad menor (BPDU superior), el puerto entra en root-inconsistent."
---

## Para qué sirve este tema

En topologías Ethernet con enlaces redundantes, un solo bucle de Capa 2 provoca tormentas de broadcast que saturan la CPU de los switches y tumban toda la LAN en segundos. Spanning Tree clásico (**IEEE 802.1D**) evitaba esos bucles, pero requería entre **30 y 50 segundos** de espera por temporizadores cada vez que cambiaba un enlace. **Rapid PVST+ (IEEE 802.1w por VLAN)** logra una convergencia inferior a un segundo mediante negociación activa *Proposal/Agreement*, mientras que **PortFast**, **BPDU Guard** y **Root Guard** blindan el borde de acceso y la jerarquía del núcleo.

## Comparativa: STP clásico (802.1D) frente a Rapid PVST+ (802.1w)

| Característica | PVST+ clásico (IEEE 802.1D) | Rapid PVST+ (IEEE 802.1w) |
| :--- | :--- | :--- |
| **Estados de puerto** | `Disabled`, `Blocking`, `Listening`, `Learning`, `Forwarding` | **`Discarding`**, **`Learning`**, **`Forwarding`** |
| **Roles de puerto** | `Root`, `Designated`, `Non-Designated` | **`Root`**, **`Designated`**, **`Alternate`**, **`Backup`** |
| **Mecanismo de convergencia** | Pasivo basado en temporizadores (`Forward Delay` 15s + `Max Age` 20s) | Negociación síncrona punto a punto (`Proposal / Agreement` < 1s) |
| **Generación de BPDUs** | Solo el Root Bridge origina BPDUs; los demás las reenvían | Cada switch envía sus propias BPDUs cada **2 segundos** (3 pérdidas = 6s) |

Rapid PVST+ simplifica los tres estados sin tráfico (`Disabled`, `Blocking` y `Listening`) en un único estado **`Discarding`** y define dos roles de respaldo inmediatos:

- **Alternate Port**: Recibe BPDUs mejores procedentes de **otro switch vecino** y actúa como ruta de respaldo lista para reemplazar inmediatamente al **Root Port** si este cae.
- **Backup Port**: Recibe BPDUs mejores originadas por **otro puerto del propio switch** en un mismo segmento compartido (por ejemplo, detrás de un hub heredado); su uso en redes modernas conmutadas es residual.

Además, RSTP clasifica automáticamente el tipo de enlace: **Point-to-Point** (puertos Full-Duplex hacia otro switch, aptos para convergencia rápida), **Shared** (Half-Duplex) y **Edge Port** (puertos con PortFast hacia hosts finales).

## PortFast y BPDU Guard en puertos de acceso

Cuando un usuario conecta un portátil o un servidor a un puerto de acceso normal, esperar 30 segundos en `Listening/Learning` retrasa DHCP y puede hacer que el sistema operativo aborte el arranque PXE o el acceso de red. **PortFast** declara ese puerto como **Edge Port** para que pase de `Discarding` a **`Forwarding` de forma instantánea**.

Sin embargo, dejar PortFast habilitado sin protección entraña un riesgo severo: si un usuario conecta un mini-switch de escritorio con dos cables a la pared, podría formarse un bucle antes de detectar BPDUs. **BPDU Guard** soluciona este problema vigilando el puerto Edge: en el instante en que recibe cualquier trama **BPDU**, coloca el puerto en estado **`err-disabled`** (apagado lógico por seguridad), deteniendo el bucle de inmediato.

```text
! Activar Rapid PVST+ globalmente y definir este switch como Root Bridge principal
SW1(config)# spanning-tree mode rapid-pvst
SW1(config)# spanning-tree vlan 10,20 root primary

! Endurecer puertos de acceso hacia PCs o impresoras
SW1(config)# interface range GigabitEthernet0/2 - 12
SW1(config-if-range)# switchport mode access
SW1(config-if-range)# switchport access vlan 10
SW1(config-if-range)# spanning-tree portfast
SW1(config-if-range)# spanning-tree bpduguard enable
```

También es posible aplicar ambas características globalmente en todos los puertos configurados en modo acceso mediante `spanning-tree portfast default` y `spanning-tree portfast bpduguard default`. Para recuperar un puerto bloqueado en `err-disabled` tras retirar el switch intruso, ejecuta `shutdown` seguido de `no shutdown` (o configura `errdisable recovery cause bpduguard`).

## Root Guard y verificación de topología

Mientras BPDU Guard protege puertos de acceso hacia hosts, **Root Guard** protege enlaces troncales hacia edificios secundarios, armarios remotos o switches de laboratorio que no deberían convertirse jamás en el **Root Bridge** de la red. Si un switch aguas abajo anuncia un Bridge ID inferior (prioridad más baja que el núcleo actual), el puerto protegido pasa a estado **`root-inconsistent`** (descarta tráfico de datos pero sigue escuchando BPDUs) y se recupera automáticamente en cuanto cesan las BPDUs superiores.

```text
! Enlace troncal del switch de núcleo hacia un switch de acceso remoto
SW-Core(config)# interface GigabitEthernet0/1
SW-Core(config-if)# spanning-tree guard root

! Comandos esenciales de verificación y diagnóstico STP
SW1# show spanning-tree summary
SW1# show spanning-tree vlan 10
SW1# show interfaces status err-disabled
```

En `show spanning-tree vlan 10`, revisa que el campo `Spanning tree enabled protocol` muestre **`rstp`** (indicador de Rapid PVST+ en IOS), confirma la prioridad y MAC del `Root ID`, y verifica los roles `Root`, `Desg` o `Altn` en cada interfaz.

## Errores comunes

- **Habilitar `spanning-tree portfast` en un enlace entre switches sin querer**: Puede crear bucles temporales de Capa 2 antes de que lleguen las BPDUs; recuerda combinarlo siempre con `bpduguard enable` en acceso y no usarlo en troncales entre switches (salvo enlaces dedicados hacia servidores con virtualización sin STP).
- **Confundir BPDU Guard con Root Guard**: BPDU Guard apaga el puerto (`err-disabled`) al recibir *cualquier* BPDU y exige intervención o temporizador de recuperación; Root Guard solo bloquea (`root-inconsistent`) si la BPDU entrante es *superior* y se autorrecupera.
- **Olvidar configurar el modo `rapid-pvst` en todos los switches**: Si un switch permanece en `pvst` clásico, el enlace compartido entre ambos retrocede a los temporizadores lentos de 802.1D.
- **No revisar `show interfaces status err-disabled`**: Tras una caída inexplicable en un puerto de usuario, verificar el motivo de `err-disabled` revela en segundos si actuó `bpduguard` o `psecure-violation`.

## Checklist antes de avanzar

- [ ] Diferencio los estados (`Discarding`, `Learning`, `Forwarding`) y roles (`Root`, `Designated`, `Alternate`, `Backup`) de 802.1w.
- [ ] Explico cómo acelera la convergencia el mecanismo *Proposal/Agreement* en enlaces punto a punto.
- [ ] Configuro `spanning-tree mode rapid-pvst` y prioridades de Root Bridge (`root primary` / `priority`).
- [ ] Implemento `portfast` + `bpduguard` en puertos de acceso y `guard root` en troncales hacia bordes.
- [ ] Diagnostico puertos en `err-disabled` o `root-inconsistent` con `show spanning-tree`.
