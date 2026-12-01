# OSPFv2 de área única

## Objetivos

- Configurar el protocolo de enrutamiento Open Shortest Path First (OSPFv2) para IPv4 en una topología de área única (Área 0 / Backbone).
- Configurar manualmente el Router-ID de OSPF.
- Proteger interfaces LAN usando `passive-interface`.
- Modificar el cálculo de costo con `auto-cost reference-bandwidth`.
- Interpretar los estados de adyacencia (Init, 2-Way, ExStart, Exchange, Loading, Full).

## Topología

```text
                  [ R2 (2.2.2.2) ]
                   /            \
           Gi0/0  /              \  Gi0/1
                 /                \
       [ R1 (1.1.1.1) ] ======== [ R3 (3.3.3.3) ]
                     Gi0/1        Gi0/1
```

## Direccionamiento

| Router | Router-ID | Interfaz | IP | Área OSPF |
|---|---|---|---|---|
| R1 | 1.1.1.1 | Gi0/0 | 10.0.12.1/30 | Área 0 |
| R1 | 1.1.1.1 | Gi0/1 | 10.0.13.1/30 | Área 0 |
| R1 | 1.1.1.1 | Lo0 | 192.168.1.1/24 | Área 0 (Pasiva) |
| R2 | 2.2.2.2 | Gi0/0 | 10.0.12.2/30 | Área 0 |
| R2 | 2.2.2.2 | Gi0/1 | 10.0.23.1/30 | Área 0 |
| R2 | 2.2.2.2 | Lo0 | 192.168.2.1/24 | Área 0 (Pasiva) |
| R3 | 3.3.3.3 | Gi0/0 | 10.0.23.2/30 | Área 0 |
| R3 | 3.3.3.3 | Gi0/1 | 10.0.13.2/30 | Área 0 |
| R3 | 3.3.3.3 | Lo0 | 192.168.3.1/24 | Área 0 (Pasiva) |

## Tareas

### Tarea 1 — Configuración OSPF en R1
1. Habilita el proceso: `router ospf 1`.
2. Asigna el Router ID: `router-id 1.1.1.1`.
3. Ajusta el ancho de banda de referencia: `auto-cost reference-bandwidth 1000`.
4. Define la loopback como pasiva: `passive-interface Loopback0`.
5. Publica las redes con:
   - `network 10.0.12.0 0.0.0.3 area 0`
   - `network 10.0.13.0 0.0.0.3 area 0`
   - `network 192.168.1.0 0.0.0.255 area 0`

### Tarea 2 — Configuración en R2 y R3
1. Aplica la configuración equivalente en R2 (Router-ID 2.2.2.2) y R3 (Router-ID 3.3.3.3).

## Verificación

- `show ip ospf neighbor` en cada router: el estado final debe ser **FULL/BDR** o **FULL/DR** (o **FULL/DROTHER** si es multiacceso).
- `show ip route ospf` confirmando que todas las redes remotas y loopbacks son aprendidas vía OSPF (código `O`).

## Preguntas de repaso

1. ¿Cuál es el orden de prioridad para la selección del Router-ID en OSPF si no se configura explícitamente?
   *1. Comando manual `router-id` -> 2. La IP más alta en interfaces Loopback activas -> 3. La IP más alta en interfaces físicas activas.*
2. ¿Por qué es fundamental ejecutar `auto-cost reference-bandwidth` en todos los routers de la red?
   *Para evitar métricas idénticas entre enlaces de 100 Mbps (FastEthernet) y 1 Gbps / 10 Gbps (GigabitEthernet).*
3. ¿Qué función cumple el comando `passive-interface` en OSPF?
   *Anuncia la subred en los LSAs pero suprime el envío de paquetes OSPF Hello por esa interfaz, ahorrando CPU y aumentando la seguridad.*
