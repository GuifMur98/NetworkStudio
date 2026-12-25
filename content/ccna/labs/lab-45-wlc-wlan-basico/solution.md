# Solución — Lab 45 (vWLC + Switch + Router-on-a-Stick + WLAN WPA2-PSK)

## SW1 (`vios-l2`) y R1 (`vios-l3`)

```cisco
! SW1 — VLANs y Trunks 802.1Q hacia R1 y WLC1
enable
configure terminal
hostname SW1
vlan 10
 name WLAN-CORP
vlan 99
 name WLC-MGMT
exit
interface range GigabitEthernet0/0 - 1
 switchport trunk encapsulation dot1q
 switchport mode trunk
 switchport trunk native vlan 99
 switchport trunk allowed vlan 10,99
 no shutdown
exit
end
write memory

! R1 — Router-on-a-Stick (Gateway VLAN 10 y VLAN 99)
enable
configure terminal
hostname R1
interface GigabitEthernet0/0
 no shutdown
interface GigabitEthernet0/0.10
 encapsulation dot1Q 10
 ip address 10.10.10.1 255.255.255.0
interface GigabitEthernet0/0.99
 encapsulation dot1Q 99 native
 ip address 10.99.0.1 255.255.255.0
end
write memory
```

## Configuración WLAN WPA2-PSK en GUI de WLC1 (CCNA `2.9` / `5.10`)

1. **Acceso Web:** Conecta a `https://10.99.0.10` tras completar el asistente inicial de consola (`Management IP 10.99.0.10/24`, gateway `10.99.0.1`, VLAN `99`).
2. **Crear Interfaz Dinámica (VLAN 10):** En `Controller > Interfaces > New`, crea `wlan-corp` asignada al puerto físico `1`, VLAN ID `10`, IP `10.99.0.10` -> `10.10.10.10/24`, gateway `10.10.10.1`.
3. **Crear WLAN Corporativa (`WLANs > Create New > Go`):** Profile Name `CORP-WIFI`, SSID `CorpNet`, ID `1`.
4. **Asociar Interfaz y Habilitar:** En la pestaña `General`, marca `Status: Enabled` y selecciona `Interface/Interface Group: wlan-corp (10)`.
5. **Seguridad WPA2-PSK (`Security > Layer 2`):** Selecciona `WPA+WPA2`, marca `WPA2 Policy` con cifrado `AES`, habilita `Auth Key Management: PSK` en formato `ASCII` (ej. `WifiSegura2026!`) y pulsa `Apply`.

## Verificación CLI

- `SW1# show interfaces trunk` y `show vlan brief` confirman VLANs `10` (`WLAN-CORP`), `99` (`WLC-MGMT`) y trunk `802.1q` permitiendo `10,99`.
- `R1# show ip interface brief` confirma `10.99.0.1` y `10.10.10.1` en estado `up/up`.
