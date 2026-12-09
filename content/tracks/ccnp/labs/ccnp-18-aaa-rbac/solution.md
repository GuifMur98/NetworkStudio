# Solución: Seguridad de infraestructura: AAA y RBAC (Privilege Views)

## Configuración de R1
```cisco
configure terminal
hostname R1
!
aaa new-model
enable secret ClassAdmin1!
!
parser view OPER-L1
 secret OperL1Pass!
 commands exec include show ip interface brief
 commands exec include ping
!
interface Loopback0
 ip address 10.18.1.1 255.255.255.252
interface Gi0/0
 ip address 10.18.12.1 255.255.255.252
 no shutdown
interface Gi0/1
 ip address 10.18.13.1 255.255.255.252
 no shutdown
end
```

## Configuración de R2 y R3
```cisco
! --- R2 ---
configure terminal
hostname R2
interface Loopback0
 ip address 10.18.2.1 255.255.255.252
interface Gi0/0
 ip address 10.18.12.2 255.255.255.252
 no shutdown
end

! --- R3 ---
configure terminal
hostname R3
interface Loopback0
 ip address 10.18.3.1 255.255.255.252
interface Gi0/1
 ip address 10.18.13.2 255.255.255.252
 no shutdown
end
```

## Explicación técnica y verificación
Tras habilitar `aaa new-model` y `enable secret ClassAdmin1!`, el administrador en vista `root` define `parser view OPER-L1` con su propia contraseña de acceso (`OperL1Pass!`). Mediante `commands exec include`, se restringe la superficie de comandos exclusivamente a `show ip interface brief` y `ping`, bloqueando el acceso a `configure terminal`, `reload` o lectura de configuración sensible. Al ejecutar `show parser view` en `R1` (o tras cambiar con `enable view OPER-L1`), se valida el aislamiento estricto de privilegios por rol.
