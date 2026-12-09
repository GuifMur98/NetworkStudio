# Solución — AAA: autenticación local, TACACS+ y RADIUS

## Configuración completa

### R1 (`vios-l3`)

```cisco
enable
configure terminal
hostname R1
!
interface GigabitEthernet0/0
 ip address 10.0.0.1 255.255.255.0
 no shutdown
exit
!
username rescueadmin privilege 15 secret Rescue2025!
!
aaa new-model
!
tacacs server ISE1
 address ipv4 10.0.0.10
 key TacacsSecret123
!
radius server RAD1
 address ipv4 10.0.0.11
 key RadiusSecret123
!
aaa authentication login default group tacacs+ local
aaa authentication login VTY_AUTH group tacacs+ local
aaa authorization exec default group tacacs+ local
aaa accounting exec default start-stop group tacacs+
!
line vty 0 4
 login authentication VTY_AUTH
 transport input ssh telnet
exit
end
write memory
```

### R2 (`vios-l3` — Simulación de segmento de servidores)

```cisco
enable
configure terminal
hostname R2
interface GigabitEthernet0/0
 ip address 10.0.0.10 255.255.255.0
 no shutdown
exit
end
write memory
```

## Explicación técnica

Activar `aaa new-model` transforma el comportamiento por defecto de Cisco IOS: las líneas de consola y VTY dejan de usar `login` clásico y pasan a depender de listas de métodos AAA. Al declarar el servidor TACACS+ `ISE1` (`10.0.0.10`) y el servidor RADIUS `RAD1` (`10.0.0.11`), el router dispone de infraestructura centralizada para autenticar administradores. La lista `VTY_AUTH` aplicada en `line vty 0 4` prioriza el grupo `tacacs+` y recurre a `local` (`rescueadmin`) únicamente si `10.0.0.10` no contesta (no si rechaza las credenciales). Adicionalmente, `aaa authorization exec default` asigna automáticamente los privilegios al iniciar la sesión y `aaa accounting exec default start-stop` envía registros de inicio y fin de sesión para trazabilidad operativa.

## Verificación esperada

```text
R1# show running-config | include aaa
aaa new-model
aaa authentication login default group tacacs+ local
aaa authentication login VTY_AUTH group tacacs+ local
aaa authorization exec default group tacacs+ local
aaa accounting exec default start-stop group tacacs+

R1# show running-config | include tacacs
tacacs server ISE1
 address ipv4 10.0.0.10
aaa authentication login default group tacacs+ local
aaa authentication login VTY_AUTH group tacacs+ local
aaa authorization exec default group tacacs+ local
aaa accounting exec default start-stop group tacacs+
```
