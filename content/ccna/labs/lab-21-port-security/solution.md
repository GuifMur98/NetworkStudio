# Solución — Port Security y mitigación en capa 2

## Configuración en SW1

```text
enable
configure terminal
hostname SW1
!
interface Vlan1
 ip address 192.168.1.2 255.255.255.0
 no shutdown
!
interface GigabitEthernet0/1
 description Acceso_PC1_PortSecurity
 switchport mode access
 switchport access vlan 1
 switchport port-security
 switchport port-security maximum 1
 switchport port-security mac-address sticky
 switchport port-security violation restrict
 no shutdown
!
interface GigabitEthernet0/2
 description Puerto_No_Autorizado_ROUTER-ROQUE
 switchport mode access
 switchport access vlan 1
 switchport port-security
 switchport port-security maximum 1
 switchport port-security violation shutdown
 no shutdown
!
end
copy running-config startup-config
```

## Configuración y generación de tráfico en PC1 (VPCS)

```text
ip 192.168.1.10/24
ping 192.168.1.2
```

## Explicación técnica

1. **Modo de acceso estático (`switchport mode access`)**: Port Security solo puede habilitarse en puertos configurados explícitamente como `access` o `trunk` estáticos; si el puerto permanece en modo `dynamic desirable` o `dynamic auto`, Cisco IOS rechaza el comando `switchport port-security`.
2. **Activación y límite de MAC (`maximum 1`)**: Al habilitar `switchport port-security` con `maximum 1`, el switch restringe el puerto `GigabitEthernet0/1` a una única dirección MAC origen simultánea, mitigando ataques de inundación de tabla CAM (*MAC flooding*) y la conexión de hubs o switches no autorizados.
3. **Aprendizaje persistente (`mac-address sticky`)**: En cuanto `PC1` envía su primera trama (por ejemplo, la solicitud ARP previa al `ping 192.168.1.2`), `SW1` aprende dinámicamente la dirección MAC de `PC1` y la convierte en una entrada segura `Sticky` dentro de la `running-config` (`switchport port-security mac-address sticky <MAC>`). Al ejecutar `copy running-config startup-config`, esa MAC queda persistida ante reinicios.
4. **Modo de violación (`violation restrict`)**: Si `ROUTER-ROQUE` o cualquier dispositivo con una MAC distinta intenta transmitir por `Gi0/1`, `SW1` descarta las tramas no autorizadas, mantiene el puerto operativo (`Secure-up`), incrementa el contador de violaciones y genera alertas Syslog y traps SNMP para auditoría.

## Verificación esperada

```text
SW1# show port-security interface GigabitEthernet0/1
Port Security              : Enabled
Port Status                : Secure-up
Violation Mode             : Restrict
Aging Time                 : 0 mins
Aging Type                 : Absolute
SecureStatic Address Aging : Disabled
Maximum MAC Addresses      : 1
Total MAC Addresses        : 1
Configured MAC Addresses   : 0
Sticky MAC Addresses       : 1
Last Source Address:Vlan   : 0050.7966.6801:1
Security Violation Count   : 0

SW1# show port-security address
               Secure Mac Address Table
-----------------------------------------------------------------------------
Vlan    Mac Address       Type                          Ports   Remaining Age
                                                                   (mins)
----    -----------       ----                          -----   -------------
   1    0050.7966.6801    SecureSticky                  Gi0/1        -
-----------------------------------------------------------------------------
Total Addresses in System (excluding one mac per port)     : 0
Max Addresses limit in System (excluding one mac per port) : 8192
```
