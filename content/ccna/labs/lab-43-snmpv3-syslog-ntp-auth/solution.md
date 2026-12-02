# Solución Completa — Telemetría NOC: SNMPv3 AuthPriv, NTP Autenticado y Syslog Timestamp

```cisco
! R2-NTPSRV
configure terminal
interface GigabitEthernet0/0
 ip address 10.99.0.1 255.255.255.252
 no shutdown
ntp authenticate
ntp authentication-key 10 md5 NtpClave2026
ntp trusted-key 10
ntp master 3
end
! R1-CLIENT
configure terminal
interface GigabitEthernet0/0
 ip address 10.99.0.2 255.255.255.252
 no shutdown
ntp authenticate
ntp authentication-key 10 md5 NtpClave2026
ntp trusted-key 10
ntp server 10.99.0.1 key 10
snmp-server group NOC_PRIV v3 priv
snmp-server user ADMIN_NOC NOC_PRIV v3 auth sha AuthKey2026 priv aes 128 PrivKey2026
service timestamps log datetime msec localtime show-timezone
logging buffered 32768 informational
end
```

## Verificación Esperada

- En `R1-CLIENT`: `show ntp status` (espera: `Clock is synchronized`)
- En `R1-CLIENT`: `show snmp user` (espera: `ADMIN_NOC`, `NOC_PRIV`)
- En `R1-CLIENT`: `show running-config | include timestamps` (espera: `datetime msec`)
