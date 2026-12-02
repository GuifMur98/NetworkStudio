# Solución Completa — Desafío NOC Troubleshooting: Aislamiento y Reparación Multi-Capa

```cisco
! SW1
configure terminal
vlan 10
interface GigabitEthernet0/0
 switchport trunk encapsulation dot1q
 switchport mode trunk
 no shutdown
interface GigabitEthernet0/1
 switchport mode access
 switchport access vlan 10
 no shutdown
end
! R1 (corregir hello-interval desigual con default ip ospf hello-interval 10)
configure terminal
interface GigabitEthernet0/1
 default ip ospf hello-interval
 default ip ospf dead-interval
end
```

## Verificación Esperada

- En `SW1`: `show interfaces trunk` (espera: `Gi0/0`, `802.1q`)
- En `R1`: `show ip ospf neighbor` (espera: `FULL`)
- En `R1`: `show ip route ospf` (espera: `172.16.99.1`)
