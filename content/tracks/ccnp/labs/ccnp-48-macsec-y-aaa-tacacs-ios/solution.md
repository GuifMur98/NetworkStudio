# Solución: Seguridad L2/Gestión: AAA TACACS+, RBAC Views y Hardening Switch

## Configuración de SW-CORE1
```cisco
configure terminal
hostname SW-CORE1
!
ip domain-name sec.lab
crypto key generate rsa modulus 2048
ip ssh version 2
!
aaa new-model
enable secret ClassAdmin1!
username admin privilege 15 secret AdminLocal2026!
!
tacacs server ISE-TACACS
 address ipv4 10.88.0.100
 key TacacsSharedKey2026!
!
aaa authentication login default group tacacs+ local
aaa authorization exec default group tacacs+ local
!
parser view OPS-NOC
 secret NocView2026
 commands exec include show ip interface
 commands exec include show vlan
!
interface Vlan10
 ip address 10.88.0.1 255.255.255.0
 no shutdown
!
line vty 0 4
 transport input ssh
end
```

## Configuración de SW-ACC1
```cisco
configure terminal
hostname SW-ACC1
!
ip domain-name sec.lab
crypto key generate rsa modulus 2048
ip ssh version 2
!
aaa new-model
enable secret ClassAdmin1!
username admin privilege 15 secret AdminLocal2026!
aaa authentication login default group tacacs+ local
!
interface Vlan10
 ip address 10.88.0.2 255.255.255.0
 no shutdown
!
line vty 0 4
 transport input ssh
end
```

## Explicación técnica y verificación
El hardening administrativo de `SW-CORE1` y `SW-ACC1` combina cifrado de sesión con `ip ssh version 2` y `transport input ssh` en líneas VTY, autenticación centralizada `group tacacs+ local` con respaldo local ante caída del servidor TACACS+, y control granular de comandos mediante `parser view OPS-NOC` limitado a `show ip interface` y `show vlan`. Ejecutando `show parser view all` y `show ip ssh` en `SW-CORE1` se comprueban las vistas RBAC registradas y el estado activo de SSHv2.
