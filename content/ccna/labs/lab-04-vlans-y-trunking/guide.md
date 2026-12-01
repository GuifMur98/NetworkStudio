# VLANs y enlaces troncales 802.1Q

## Objetivos

- Crear y nombrar VLANs en switches Cisco Catalyst.
- Asignar puertos en modo acceso a VLANs específicas.
- Configurar un enlace troncal 802.1Q manual y definir una VLAN nativa distinta de la VLAN 1 por seguridad.
- Filtrar la lista de VLANs permitidas (`allowed vlan`) en el trunk.
- Validar el aislamiento de tráfico entre VLANs distintas y la comunicación en la misma VLAN.

## Topología

```text
[PC1 (VLAN 10)] --- Gi0/1 [   SW1   ] Gi0/0 ====== Gi0/0 [   SW2   ] Gi0/1 --- [PC3 (VLAN 10)]
[PC2 (VLAN 20)] --- Gi0/2 [         ]                     [         ] Gi0/2 --- [PC4 (VLAN 20)]
```

## Direccionamiento

| Dispositivo | Interfaz | VLAN | Dirección IP |
|---|---|---|---|
| PC1 | Eth0 | 10 | 192.168.10.10/24 |
| PC2 | Eth0 | 20 | 192.168.20.10/24 |
| PC3 | Eth0 | 10 | 192.168.10.20/24 |
| PC4 | Eth0 | 20 | 192.168.20.20/24 |

## Tareas

### Tarea 1 — Creación de VLANs en SW1 y SW2
1. Crea las VLANs 10, 20 y 99 con sus nombres descriptivos:
   - VLAN 10: Ventas
   - VLAN 20: Ingenieria
   - VLAN 99: Nativa-Gestion

### Tarea 2 — Configuración de Puertos de Acceso
1. En SW1 y SW2 configura Gi0/1 en modo acceso en VLAN 10.
2. Configura Gi0/2 en modo acceso en VLAN 20.
3. Desactiva la negociación de trunking con `switchport nonegotiate`.

### Tarea 3 — Configuración del Enlace Troncal
1. Configura Gi0/0 en ambos switches como trunk 802.1Q explícito.
2. Cambia la VLAN nativa a 99 con `switchport trunk native vlan 99`.
3. Limita el paso de tráfico a las VLANs necesarias con `switchport trunk allowed vlan 10,20,99`.

## Verificación

- `show vlan brief` para verificar asignación de puertos Gi0/1 y Gi0/2.
- `show interfaces trunk` para confirmar estado de Gi0/0, encapsulación 802.1Q, VLAN nativa 99 y VLANs permitidas.
- Ping de PC1 a PC3 debe ser exitoso (192.168.10.10 -> 192.168.10.20).
- Ping de PC1 a PC2 o PC4 debe fallar (diferentes VLANs, sin router de capa 3).

## Preguntas de repaso

1. ¿Qué ocurre con las tramas pertenecientes a la VLAN nativa cuando cruzan un enlace troncal 802.1Q?
   *Por defecto viajan sin etiqueta (untagged) a través del enlace troncal.*
2. ¿Por qué es una recomendación de seguridad de Cisco cambiar la VLAN nativa por defecto (VLAN 1)?
   *Para mitigar ataques de VLAN Hopping (doble etiquetado 802.1Q).*
3. ¿Qué comando se utiliza para evitar que un puerto de switch envíe tramas DTP de negociación?
   *`switchport nonegotiate`.*
