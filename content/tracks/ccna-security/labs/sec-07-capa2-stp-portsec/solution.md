# Solución — Seguridad de capa 2: STP protegido y port security

## Configuración completa

### SW1 (`vios-l2`)

```cisco
enable
configure terminal
hostname SW1
!
spanning-tree portfast default
spanning-tree portfast bpduguard default
!
interface range GigabitEthernet0/0 - 1
 switchport mode access
 switchport port-security
 switchport port-security maximum 2
 switchport port-security mac-address sticky
 switchport port-security violation restrict
 spanning-tree portfast
 spanning-tree bpduguard enable
 no shutdown
exit
!
interface GigabitEthernet0/2
 switchport trunk encapsulation dot1q
 switchport mode trunk
 spanning-tree guard root
 no shutdown
exit
end
write memory
```

### PC1 y PC2 (`vpcs` — Prueba de tráfico para aprendizaje sticky)

```text
! PC1
ip 192.168.10.10/24

! PC2
ip 192.168.10.20/24
ping 192.168.10.10
```

## Explicación técnica

Esta configuración implementa defensa en profundidad en capa 2 sobre `SW1`. Al habilitar `spanning-tree portfast default` y `spanning-tree portfast bpduguard default` (reforzados también en `Gi0/0 - 1`), las estaciones finales obtienen conectividad inmediata sin esperar transiciones STP de 30 segundos, mientras que cualquier BPDU recibida en un puerto de acceso dispara el estado `err-disabled` para neutralizar switches no autorizados. Simultáneamente, `switchport port-security` con `maximum 2`, `mac-address sticky` y `violation restrict` frena ataques de *MAC Flooding* (desbordamiento de la tabla CAM) descartando tramas excedentes y generando registros de auditoría sin apagar el puerto. Por último, `spanning-tree guard root` en `Gi0/2` protege la elección del Root Bridge frente a enlaces externos.

## Verificación esperada

```text
SW1# show port-security interface Gi0/0
Port Security              : Enabled
Port Status                : Secure-up
Violation Mode             : Restrict
Aging Time                 : 0 mins
Aging Type                 : Absolute
SecureStatic Address Aging : Disabled
Maximum MAC Addresses      : 2
Total MAC Addresses        : 1
Configured MAC Addresses   : 0
Sticky MAC Addresses       : 1

SW1# show spanning-tree summary
Switch is in pvst mode
Root bridge for: VLAN0001
PortFast Default                             enabled
PortFast BPDU Guard Default                  enabled
```
