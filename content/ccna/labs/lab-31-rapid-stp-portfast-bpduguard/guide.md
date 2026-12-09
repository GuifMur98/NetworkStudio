# Rapid PVST+, PortFast, BPDU Guard y Root Guard

## Objetivos
- Activar el modo rápido `rapid-pvst` (IEEE 802.1w) en toda la capa de distribución y acceso.
- Configurar `portfast` y `bpduguard` en puertos hacia hosts finales.
- Aplicar `guard root` en los puertos descendentes del switch Core.

## Topología
```text
               [ SW-CORE (Root) ]
                 /            \
         Gi0/0  /              \  Gi0/1
               /                \
        [ SW-ACC1 ] ========= [ SW-ACC2 ]
            | Gi0/2
          [ PC1 ]
```

## Direccionamiento
| Dispositivo | Interfaz | IP / Máscara |
| :--- | :--- | :--- |
| SW-CORE | Vlan10 | 10.10.10.2/24 |
| SW-ACC1 | Vlan10 | 10.10.10.3/24 |
| SW-ACC2 | Vlan10 | 10.10.10.4/24 |
| PC1 | Eth0 | 10.10.10.10/24 |

## Tareas
1. Crea `vlan 10` y configura los enlaces entre switches como `switchport mode trunk`.
2. Activa `spanning-tree mode rapid-pvst` en todos los switches.
3. En `SW-CORE`, ejecuta `spanning-tree vlan 1,10 root primary` y activa `spanning-tree guard root` en `Gi0/0` y `Gi0/1`.
4. En `SW-ACC1`, asigna `Gi0/2` a VLAN 10 con `spanning-tree portfast` y `spanning-tree bpduguard enable`.

## Verificación
- `show spanning-tree summary` confirma `Switch is in rapid-pvst mode`.
- `show spanning-tree interface GigabitEthernet0/2 detail` en `SW-ACC1` muestra PortFast y BPDU Guard activos.

## Preguntas de repaso

1. **¿Qué ventaja ofrece Rapid PVST+ (802.1w) frente al 802.1D tradicional?**
   *Reduce los tiempos de convergencia de 30–50 segundos a menos de 1–2 segundos mediante estados simplificados (Discarding, Learning, Forwarding) y negociación activa Proposal/Agreement.*
2. **¿Por qué se combinan `portfast` y `bpduguard` en puertos de acceso hacia PCs?**
   *PortFast pasa el puerto directamente a Forwarding sin esperar temporizadores STP, mientras que BPDU Guard lo coloca en `err-disabled` si recibe un BPDU inesperado, evitando bucles si alguien conecta un switch.*
3. **¿Qué ocurre cuando un puerto con `spanning-tree guard root` recibe una BPDU superior?**
   *El puerto pasa a estado `root-inconsistent` (bloqueado para tráfico de datos) y evita que el equipo externo asuma el rol de Root Bridge en la topología.*
4. **¿Qué valor de prioridad asigna típicamente `spanning-tree vlan 1,10 root primary`?**
   *Configura la prioridad del switch por debajo de la del Root actual (normalmente 24576 más el System ID extendido de la VLAN) para garantizar que sea elegido Root Bridge.*
