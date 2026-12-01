# EtherChannel con protocolo LACP

## Objetivos

- Comprender los beneficios de la agregación de enlaces (mayor ancho de banda y redundancia sin bloqueo por STP).
- Configurar LACP (Link Aggregation Control Protocol - IEEE 802.3ad).
- Comprender los modos de LACP: Active y Passive.
- Configurar el Port-Channel como enlace troncal 802.1Q.
- Diagnosticar problemas de consistencia de configuración entre puertos miembros.

## Topología

```text
[ SW1 ] ===== Gi0/0 y Gi0/1 (Port-Channel 1 - LACP) ===== [ SW2 ]
```

## Direccionamiento

Ambos switches operan en capa 2 con el canal de enlaces agregado como trunk.

## Tareas

### Tarea 1 — Configuración de SW1
1. Selecciona el rango de puertos físicos `interface range GigabitEthernet0/0 - 1`.
2. Asócialos al canal con: `channel-group 1 mode active`.
3. Entra a la interfaz lógica `interface port-channel 1`:
   - `switchport trunk encapsulation dot1q`
   - `switchport mode trunk`

### Tarea 2 — Configuración de SW2
1. Selecciona `interface range GigabitEthernet0/0 - 1`.
2. Asócialos con: `channel-group 1 mode active` (o `passive`).
3. Configura `interface port-channel 1` como trunk 802.1Q idéntico a SW1.

## Verificación

- `show etherchannel summary` debe mostrar los flags:
  - **S**: Layer 2
  - **U**: In use
  - **P**: Bundled in port-channel
- `show interfaces trunk` confirmando que Po1 es el único trunk visible para STP.

## Preguntas de repaso

1. ¿Qué combinaciones de modos LACP entre dos extremos logran formar con éxito un EtherChannel?
   *Active-Active y Active-Passive. (Passive-Passive no inicia la negociación y no forma el canal).*
2. ¿Qué protocolo propietario de Cisco compite con el estándar LACP?
   *PAgP (Port Aggregation Protocol), que utiliza los modos Auto y Desirable.*
3. Si un puerto miembro tiene una velocidad o modo dúplex diferente al resto, ¿qué sucede con el EtherChannel?
   *El puerto entra en estado de suspensión o queda fuera del agrupamiento debido a inconsistencia de parámetros.*
