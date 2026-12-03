### R-ISP
```text
configure terminal
interface GigabitEthernet0/0
 ip address 203.0.113.1 255.255.255.252
 no shutdown
end
```
### En menú consola de PFSENSE1
1. Selecciona **1 (Assign Interfaces)**: WAN = `vtnet0`, LAN = `vtnet1`.
2. Selecciona **2 (Set interface IP address)**: WAN = `203.0.113.2/30` (gw `203.0.113.1`), LAN = `192.168.15.1/24`.
3. Opción **8 (Shell)**: `pfctl -sr | head -n 20` y `ping -c 3 203.0.113.1`.
