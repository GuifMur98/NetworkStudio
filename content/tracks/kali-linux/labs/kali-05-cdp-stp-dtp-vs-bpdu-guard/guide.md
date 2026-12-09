# Hardening L2 contra Fugas CDP, DTP Switch Spoofing y BPDU Hijack

## Objetivos
- Audita anuncios CDP expuestos desde KALI-AUD y endurece los puertos de acceso del switch mediante `nonegotiate`, `no cdp enable` y `bpduguard`.
- Configurar, verificar y validar por CLI los resultados exigidos (intermedio · ~35 min).
- Recursos recomendados en GNS3: **1 – 2 GB RAM**.

## Topología
**SW-CORE** (`vios-l2`), **SW-ACC** (`vios-l2`), **KALI-AUD** (`ubuntu-wireless-24-04-202604`), **PC1** (`vpcs`).

## Direccionamiento
| Equipo | Interfaz | Dirección IP / Mask | Gateway |
| :--- | :--- | :--- | :--- |
| KALI-AUD | `ens3` | `10.88.20.50/24` | — |
| PC1 | `eth0` | `10.88.20.10/24` | — |

## Tareas
1. Deshabilita CDP en el puerto de usuario Gi0/1 de SW-ACC (`no cdp enable`).
2. Fuerza el modo acceso sin negociación DTP (`switchport mode access`, `switchport nonegotiate`).
3. Activa `spanning-tree portfast` y `spanning-tree bpduguard enable` sobre Gi0/1 de SW-ACC.

## Verificación
Ejecuta **Evaluar Laboratorio** tras aplicar la configuración; el evaluador automático verificará:
- **SW-ACC**: `show running-config interface GigabitEthernet0/1` *(100 pts)*

## Preguntas de repaso

1. **¿Qué información sensible expone CDP si permanece habilitado en puertos de usuario?**
   *Anuncia periódicamente el identificador del switch, modelo de hardware, versión exacta de Cisco IOS, VLAN nativa, direcciones IP de gestión e interfaz conectada, facilitando el reconocimiento pasivo sin enviar un solo paquete.*
2. **¿Por qué es necesario combinar `switchport mode access` con `switchport nonegotiate`?**
   *`switchport mode access` fuerza el puerto en modo acceso, pero desactivar explícitamente DTP con `nonegotiate` impide la emisión de tramas de negociación y evita ataques de *VLAN Hopping* o *Switch Spoofing*.*
3. **¿Cómo protege `spanning-tree bpduguard enable` frente a intentos de secuestro del Root Bridge?**
   *Si un atacante inyecta tramas BPDU desde `KALI-AUD` por el puerto `Gi0/1`, BPDU Guard coloca inmediatamente la interfaz en estado `err-disabled`, bloqueando cualquier cambio en la topología STP.*
