---
title: "Conmutación Interna L2, Tabla MAC/CAM, DTP y VTP"
order: 7
duration: 45
objectives:
  - "Explicar el proceso exacto de aprendizaje de direcciones MAC (Learning), reenvío (Forwarding) e inundación (Flooding) en la tabla CAM (Topic 2.1)."
  - "Configurar modos de negociación DTP (Dynamic Trunking Protocol) y deshabilitar DTP por seguridad con 'switchport nonegotiate'."
  - "Comprender el funcionamiento y los riesgos operativos de VTP (Server, Client, Transparent y número de revisión)."
examTopics: ["2.1", "2.1.a", "2.2"]
lab: "lab-25-integrador-vtp-stp-ospf"
quiz:
  - q: "¿Qué acción toma un switch Ethernet cuando recibe una trama unicast cuya dirección MAC de destino NO figura aún en su tabla CAM?"
    options:
      - "Inunda (Flood) la trama por todos los puertos activos de esa misma VLAN, excepto por el puerto de entrada."
      - "Descarta la trama inmediatamente y envía un mensaje ICMP Unreachable."
      - "Envía una petición ARP hacia el router predeterminado."
      - "Reenvía la trama únicamente por los enlaces troncales 802.1Q."
    answer: 0
    explain: "Cuando una MAC destino es desconocida (Unknown Unicast), el switch realiza flooding dentro del mismo dominio de broadcast (VLAN) exceptuando el puerto por donde ingresó."
  - q: "¿Qué combinación de modos DTP entre dos switches Cisco resulta en un enlace en modo ACCESS (no troncal)?"
    options:
      - "Ambos extremos configurados en 'dynamic auto'"
      - "'dynamic auto' frente a 'dynamic desirable'"
      - "'trunk' frente a 'dynamic auto'"
      - "'dynamic desirable' frente a 'dynamic desirable'"
    answer: 0
    explain: "El modo 'dynamic auto' es pasivo (espera a que el vecino inicie DTP). Si ambos están en dynamic auto, ninguno negocia y el enlace queda en modo acceso."
  - q: "¿Qué sucede si conectas un switch en modo VTP Client con un número de revisión de configuración SUPERIOR al del VTP Server actual en el mismo dominio?"
    options:
      - "El switch nuevo sobrescribe la base de datos de VLANs de toda la red, pudiendo borrar todas las VLANs existentes en producción."
      - "El VTP Server rechaza automáticamente la actualización y apaga el puerto."
      - "Los modos Client nunca envían mensajes VTP con su número de revisión."
      - "Se activa automáticamente Spanning Tree Root Guard."
    answer: 0
    explain: "Tanto Server como Client propagan resúmenes VTP; cualquier switch del mismo dominio confía siempre en el número de revisión más alto. Por eso debe resetearse la revisión cambiando a VTP Transparent antes de conectar switches antiguos."
  - q: "¿Cuál es el tiempo predeterminado de expiración (aging time) de una entrada dinámica en la tabla MAC de Cisco IOS?"
    options:
      - "300 segundos (5 minutos)"
      - "60 segundos"
      - "1800 segundos"
      - "30 segundos"
    answer: 0
    explain: "Si una MAC aprendida dinámicamente no envía tráfico durante 300 segundos, se elimina de la tabla CAM para liberar memoria y adaptarse a cambios de ubicación."
---

## Para qué sirve este tema

Antes de configurar protocolos complejos de capa 3, un ingeniero debe conocer cómo decide un switch cada microsegundo qué hacer con una trama Ethernet, cómo evitar negociaciones automáticas peligrosas en enlaces entre switches (**DTP**) y cómo proteger la base de datos `vlan.dat` frente a sobrescrituras accidentales de **VTP**.

## 1. Aprendizaje y Reenvío en la Tabla CAM

Todo switch Catalyst mantiene la tabla **CAM (Content Addressable Memory)** mapeando `VLAN + MAC -> Puerto`:
1. **Learning (Aprendizaje)**: Al recibir una trama por `Gi0/1`, el switch inspecciona la **MAC de Origen** y registra `(VLAN, MAC Origen, Gi0/1)` con temporizador de 300s.
2. **Lookup (Búsqueda)**: Inspecciona la **MAC de Destino**:
   - **Known Unicast**: Si está en la tabla CAM en el mismo puerto de entrada → descarta (filtra); si está en otro puerto → reenvía únicamente por ese puerto (**Forward**).
   - **Unknown Unicast / Broadcast (`FF:FF:FF:FF:FF:FF`) / Multicast**: Inunda (**Flood**) por todos los puertos de esa VLAN excepto el de origen.

```cisco
Switch# show mac address-table dynamic
Switch# clear mac address-table dynamic
```

## 2. Dynamic Trunking Protocol (DTP)

DTP es un protocolo propietario de Cisco que negocia dinámicamente si un enlace opera como `access` o `trunk`:

| Extremo A | Extremo B | Resultado |
| :--- | :--- | :--- |
| `dynamic auto` | `dynamic auto` | **Access** (ninguno inicia negociación) |
| `dynamic auto` | `dynamic desirable` | **Trunk** |
| `trunk` | `dynamic auto` | **Trunk** |
| `access` | `trunk` | **Mismatch / Caído** |

**Recomendación de seguridad Cisco**: Configurar troncales de forma manual y desactivar DTP:
```cisco
Switch(config-if)# switchport trunk encapsulation dot1q
Switch(config-if)# switchport mode trunk
Switch(config-if)# switchport nonegotiate
```

## 3. VLAN Trunking Protocol (VTP)

VTP replica la creación, renombrado y eliminación de VLANs desde un switch **Server** hacia switches **Client** dentro del mismo dominio.
- **Server**: Crea/borra VLANs y propaga actualizaciones.
- **Client**: Recibe y aplica actualizaciones, **pero no permite crear VLANs locales**.
- **Transparent**: No aplica ni sincroniza las VLANs de VTP (gestiona las suyas localmente), pero reenvía paquetes VTPv2 a otros switches. **Nota**: Modo **VTP Off / Transparent** es el estándar actual recomendado en campus modernos para evitar borrados accidentales por número de revisión superior.
