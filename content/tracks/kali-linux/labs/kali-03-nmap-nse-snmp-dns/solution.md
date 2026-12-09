# Solución — Nmap NSE, SNMPv2c débil vs Remediación SNMPv3

## Parte 1: Exposición inicial y auditoría desde KALI-AUD

Configura temporalmente la comunidad débil en `R-TARGET` para reproducir la auditoría:

```text
configure terminal
interface GigabitEthernet0/0
 ip address 10.88.0.1 255.255.255.0
 no shutdown
exit
snmp-server community public RO
end
```

Desde `KALI-AUD`, enumera la información del sistema expuesta por SNMPv2c:

```bash
snmpwalk -v2c -c public 10.88.0.1
sudo nmap -sV -sU -p 161 --script snmp-sysdescr 10.88.0.1
```

## Parte 2: Remediación a SNMPv3 authPriv en R-TARGET

```text
configure terminal
hostname R-TARGET
!
interface GigabitEthernet0/0
 ip address 10.88.0.1 255.255.255.0
 no shutdown
exit
!
no snmp-server community public
snmp-server group SEC-NMS v3 priv
snmp-server user AUDITOR SEC-NMS v3 auth sha AuthKey2026! priv aes 128 PrivKey2026!
end
copy running-config startup-config
```

## Explicación técnica y verificación

Eliminar `snmp-server community public` cierra el acceso en texto plano sin autenticación de SNMPv2c. Al crear el grupo `SEC-NMS` con el nivel de seguridad `v3 priv` y el usuario `AUDITOR`, Cisco IOS exige autenticación HMAC-SHA (`AuthKey2026!`) y cifrado AES-128 (`PrivKey2026!`) para cualquier consulta MIB. Tras aplicar el cambio, una petición v2c desde `KALI-AUD` expira sin respuesta (*Timeout*), mientras que una consulta autenticada con SNMPv3 (`snmpwalk -v3 -l authPriv -u AUDITOR -a SHA -A AuthKey2026! -x AES -X PrivKey2026! 10.88.0.1 system`) funciona de forma segura. En `R-TARGET`, `show snmp group` confirma el grupo `SEC-NMS` y `show running-config | include snmp-server` valida el modelo `v3 priv`.
