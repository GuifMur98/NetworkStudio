# Solución: SNMPv3 AuthPriv (SHA/AES) y NTP con autenticación MD5

## Configuración de R1
```cisco
configure terminal
hostname R1
!
snmp-server group GRP-NOC v3 priv
snmp-server user nocuser GRP-NOC v3 auth sha AuthPass123! priv aes 128 PrivPass123!
!
ntp authenticate
ntp authentication-key 1 md5 NtpSecretKey
ntp trusted-key 1
ntp server 10.19.12.2 key 1
!
interface Loopback0
 ip address 10.19.1.1 255.255.255.252
interface Gi0/0
 ip address 10.19.12.1 255.255.255.252
 no shutdown
interface Gi0/1
 ip address 10.19.13.1 255.255.255.252
 no shutdown
end
```

## Configuración de R2 (Servidor NTP) y R3
```cisco
! --- R2 ---
configure terminal
hostname R2
ntp authenticate
ntp authentication-key 1 md5 NtpSecretKey
ntp trusted-key 1
ntp master 3
interface Loopback0
 ip address 10.19.2.1 255.255.255.252
interface Gi0/0
 ip address 10.19.12.2 255.255.255.252
 no shutdown
end

! --- R3 ---
configure terminal
hostname R3
interface Loopback0
 ip address 10.19.3.1 255.255.255.252
interface Gi0/1
 ip address 10.19.13.2 255.255.255.252
 no shutdown
end
```

## Explicación técnica y verificación
SNMPv3 protege la gestión de red al exigir `v3 priv` en el grupo `GRP-NOC`, obligando a que el usuario `nocuser` firme cada petición con HMAC-SHA y cifre el PDU con AES-128 en lugar de enviar cadenas community en texto claro. Paralelamente, NTP autenticado verifica que las respuestas horarias desde `10.19.12.2` incluyan el resumen MD5 de la clave confiable `1` antes de ajustar el reloj local. Con `show snmp group` se valida `GRP-NOC` y con `show ntp status` se confirma el estado operativo del reloj (`Clock`).
