# Solución — pfSense NGFW: Segmentación WAN/LAN y Reglas Stateful

## R-ISP (`vios-l3`)

```text
enable
configure terminal
hostname R-ISP
interface GigabitEthernet0/0
 ip address 203.0.113.1 255.255.255.252
 no shutdown
exit
end
write memory
```

## PFSENSE1 (`pfsense-ce` — Consola y Packet Filter `pf`)

1. En el menú textual de consola de `PFSENSE1`, selecciona **1 (Assign Interfaces)**:
   - ¿Configurar VLANs ahora? `n`
   - Interfaz **WAN**: `vtnet0`
   - Interfaz **LAN**: `vtnet1`
2. Selecciona **2 (Set interface(s) IP address)**:
   - Elige **WAN (`1`)**: IP `203.0.113.2`, máscara `30`, gateway upstream `203.0.113.1`, IPv6 `n`, revertir HTTP `n`.
   - Elige **LAN (`2`)**: IP `192.168.15.1`, máscara `24`, sin gateway upstream, DHCP server opcional (`192.168.15.50`–`192.168.15.100`).
3. Selecciona **8 (Shell)** en pfSense para auditar las reglas cargadas en `pf` y comprobar conectividad WAN:

```sh
ifconfig vtnet0
ifconfig vtnet1
pfctl -sr | head -n 25
pfctl -ss | head -n 15
ping -c 3 203.0.113.1
```

## CLIENT1 (`noble-linux`) y Verificación Stateful

```bash
sudo ip addr replace 192.168.15.10/24 dev ens3
sudo ip link set ens3 up
sudo ip route replace default via 192.168.15.1 dev ens3
ping -c 3 192.168.15.1
ping -c 3 203.0.113.1
```

- **Por qué cumple:** pfSense aplica bloqueo predeterminado (*default deny*) en `WAN` y regla stateful `pass in on vtnet1` con Outbound NAT en `LAN`, permitiendo tráfico saliente desde `CLIENT1` hacia `R-ISP` mientras rechaza conexiones no solicitadas entrantes desde la WAN.
- **Comprobación:** `show ip interface brief` y `ping 203.0.113.2` desde `R-ISP`.
