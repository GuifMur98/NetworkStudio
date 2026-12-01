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

Spanning Tree clásico (802.1D) tardaba entre 30 y 50 segundos en converger tras un cambio de enlace. **Rapid PVST+ (IEEE 802.1w por VLAN)** logra convergencia subsegundo mediante negociación síncrona *Proposal/Agreement*, mientras que **PortFast**, **BPDU Guard** y **Root Guard** protegen el perímetro de acceso.

## 1. Comparativa 802.1D vs Rapid PVST+ (802.1w)

| Característica | 802.1D Clásico (PVST+) | 802.1w (Rapid PVST+) |
| :--- | :--- | :--- |
| **Estados de Puerto** | Disabled, Blocking, Listening, Learning, Forwarding | **Discarding**, **Learning**, **Forwarding** |
| **Roles de Puerto** | Root, Designated, Non-Designated | **Root**, **Designated**, **Alternate**, **Backup** |
| **Convergencia** | Basada en timers (30–50s) | Negociación activa en enlaces P2P (**< 1s**) |
| **Generación BPDUs** | Solo el Root Bridge origina BPDUs | Todos los switches envían BPDUs cada 2s |

## 2. PortFast y BPDU Guard (Puertos de Acceso)

Un puerto conectado a una estación de trabajo o impresora (**Edge Port**) no puede formar bucles con otros switches. **PortFast** omite los estados Discarding y Learning pasando directamente a **Forwarding**. Sin embargo, si alguien conecta un mini-switch por accidente en esa roseta, **BPDU Guard** deshabilita el puerto (`err-disabled`) al instante para impedir bucles L2:

```cisco
Switch(config)# spanning-tree mode rapid-pvst
Switch(config)# interface range GigabitEthernet0/2 - 12
 Switch(config-if-range)# switchport mode access
 Switch(config-if-range)# spanning-tree portfast
 Switch(config-if-range)# spanning-tree bpduguard enable
```

## 3. Root Guard (Protección de Núcleo)

En enlaces troncales hacia edificios secundarios o equipos no administrados por tu equipo central, **Root Guard** bloquea temporalmente (`root-inconsistent`) el puerto si el vecino intenta usurpar el rol de Root Bridge enviando BPDUs con prioridad inferior:

```cisco
Switch(config-if)# spanning-tree guard root
```

## 4. Comandos de Verificación

```cisco
Switch# show spanning-tree summary
Switch# show spanning-tree vlan 10
Switch# show interfaces status err-disabled
```
