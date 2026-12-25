# Rapid PVST+, PortFast, BPDU Guard, Root Guard, Loop Guard y BPDU Filter

## Objetivos
- Activar el modo rápido `rapid-pvst` (IEEE 802.1w) en toda la capa de distribución y acceso.
- Configurar `portfast` y `bpduguard` en puertos de acceso hacia hosts finales (`SW-ACC1 Gi0/2`).
- Aplicar `guard root` en los puertos descendentes del switch Core (`SW-CORE Gi0/0-1`).
- Proteger puertos troncales alternativos/bloqueados mediante **Loop Guard** (`spanning-tree guard loop`) y aplicar **BPDU Filter** (`spanning-tree bpdufilter enable`) en borde externo (`SW-ACC2 Gi0/2`), cubriendo íntegramente el objetivo **CCNA 200-301 v1.1 `2.5.d`**.

## Topología
```text
               [ SW-CORE (Root) ]
                 /            \
         Gi0/0  /              \  Gi0/1
               /                \
        [ SW-ACC1 ] ========= [ SW-ACC2 ]
            | Gi0/2               | Gi0/2 (Borde externo BPDU Filter)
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
2. Activa `spanning-tree mode rapid-pvst` en los tres switches.
3. En `SW-CORE`, ejecuta `spanning-tree vlan 1,10 root primary` y activa `spanning-tree guard root` en `Gi0/0` y `Gi0/1`.
4. En `SW-ACC1`, asigna `Gi0/2` a VLAN 10 con `spanning-tree portfast` y `spanning-tree bpduguard enable`.
5. En `SW-ACC1` y `SW-ACC2`, configura `spanning-tree guard loop` en los troncales `Gi0/0` y `Gi0/1` para evitar que un puerto alternativo pase a Forwarding si deja de recibir BPDUs por fallo unidireccional.
6. En `SW-ACC2`, configura `Gi0/2` en modo acceso VLAN 10 con `spanning-tree portfast` y `spanning-tree bpdufilter enable` (sin combinarlo con `bpduguard` en el mismo puerto).

## Verificación
- `show spanning-tree summary` confirma `Switch is in rapid-pvst mode` y protecciones activas.
- `show spanning-tree interface GigabitEthernet0/2 detail` en `SW-ACC1` muestra PortFast y BPDU Guard activos.
- `show spanning-tree interface GigabitEthernet0/1 detail` en `SW-ACC1`/`SW-ACC2` confirma `Loop guard is enabled on the port`.
- `show running-config interface GigabitEthernet0/2` en `SW-ACC2` verifica `spanning-tree bpdufilter enable`.

## Preguntas de repaso

1. **¿Qué ventaja ofrece Rapid PVST+ (802.1w) frente al 802.1D tradicional?**
   *Reduce los tiempos de convergencia de 30–50 segundos a menos de 1–2 segundos mediante estados simplificados (Discarding, Learning, Forwarding) y negociación activa Proposal/Agreement.*
2. **¿Por qué se combinan `portfast` y `bpduguard` en puertos de acceso hacia PCs?**
   *PortFast pasa el puerto directamente a Forwarding sin esperar temporizadores STP, mientras que BPDU Guard lo coloca en `err-disabled` si recibe un BPDU inesperado, evitando bucles si alguien conecta un switch.*
3. **¿Qué fallo previene `spanning-tree guard loop` en enlaces troncales?**
   *Si un enlace de fibra sufre fallo unidireccional y un puerto Root o Alternate deja de recibir BPDUs tras expirar `MaxAge`, Loop Guard lo bloquea en estado `loop-inconsistent` en lugar de promoverlo a Designated Forwarding y crear un bucle.*
4. **¿Qué diferencia existe entre habilitar `bpdufilter` a nivel de interfaz frente a hacerlo de forma global junto a `portfast`?**
   *A nivel global (`spanning-tree portfast bpdufilter default`), si el puerto recibe un BPDU, pierde el filtro y funciona normalmente en STP; a nivel de interfaz (`spanning-tree bpdufilter enable`), ignora BPDUs entrantes y no envía BPDUs salientes, desactivando en la práctica BPDU Guard y STP en ese puerto.*
