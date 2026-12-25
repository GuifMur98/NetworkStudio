# Solución — HSRP Gateway Redundante

## R1 (Router Activo — Prioridad 110 y Preempt)

```text
enable
configure terminal
hostname R1
interface GigabitEthernet0/0
 ip address 192.168.1.2 255.255.255.0
 standby version 2
 standby 1 ip 192.168.1.1
 standby 1 priority 110
 standby 1 preempt
 no shutdown
end
copy running-config startup-config
```

## R2 (Router Standby — Prioridad por defecto 100)

```text
enable
configure terminal
hostname R2
interface GigabitEthernet0/0
 ip address 192.168.1.3 255.255.255.0
 standby version 2
 standby 1 ip 192.168.1.1
 no shutdown
end
copy running-config startup-config
```

## PC1 (VPCS)

```text
ip 192.168.1.100/24 192.168.1.1
ping 192.168.1.1 -c 4
```

## Explicación Técnica y Verificación

- **Por qué cumple:** `standby version 2` habilita HSRPv2 con dirección MAC virtual `0000.0c9f.f001` y soporte de grupos 0–4095. Al asignar `priority 110` junto con `standby 1 preempt` en `R1`, este gana la elección frente a `R2` (prioridad por defecto `100`) y recupera automáticamente el rol **Active** tras recuperarse de un corte en `Gi0/0`.
- **Comandos de verificación:**
  - En `R1`: `show standby brief` debe mostrar estado `Active`, prioridad `110`, flag `P` (preempt activo) y VIP `192.168.1.1`.
  - En `R2`: `show standby brief` debe mostrar estado `Standby`, prioridad `100` y `Active router` apuntando a `192.168.1.2`.
  - Con `show standby` se comprueba el temporizador Hello (`3s`) / Hold (`10s`) y la MAC virtual activa.
