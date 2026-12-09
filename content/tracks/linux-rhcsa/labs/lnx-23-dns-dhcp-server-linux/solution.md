# Solución — Servicios de Red Linux: Servidor DHCP + DNS Local con dnsmasq

## 1. Configuración de red estática e instalación de `dnsmasq` en `NET-SRV`

En `NET-SRV`, primero asignamos la dirección IP estática `192.168.85.1/24` sobre la interfaz `eth0` de forma persistente (vía Netplan o `nmcli`) y desactivamos o liberamos conflictos previos sobre el puerto UDP `53` si `systemd-resolved` estuviera ocupando la interfaz de escucha. Luego instalamos `dnsmasq`, que integra en un único demonio liviano tanto el servidor **DHCP** (UDP `67/68`) como el reenviador/resolvedor **DNS** (UDP/TCP `53`).

```bash
# En NET-SRV: asegurar IP estática en eth0 y actualizar índices
sudo ip addr add 192.168.85.1/24 dev eth0 2>/dev/null || true
sudo apt-get update && sudo apt-get install -y dnsmasq

# Escribir configuración persistente para DHCP y DNS local
cat << 'EOF' | sudo tee /etc/dnsmasq.d/lab.conf
interface=eth0
bind-interfaces
dhcp-range=192.168.85.50,192.168.85.100,12h
dhcp-option=3,192.168.85.1
dhcp-option=6,192.168.85.1
host-record=portal.lab.local,192.168.85.1
address=/portal.lab.local/192.168.85.1
EOF

# Validar sintaxis, habilitar al arranque y reiniciar el servicio
sudo dnsmasq --test
sudo systemctl enable --now dnsmasq
sudo systemctl restart dnsmasq
```

**Explicación técnica:** `bind-interfaces` restringe la escucha exactamente a `eth0` evitando colisiones con la interfaz de loopback (`127.0.0.53`). La directiva `dhcp-range` entrega concesiones de `12h` entre `.50` y `.100`, mientras las opciones DHCP `3` (router/gateway) y `6` (servidor DNS) apuntan a `192.168.85.1`. Finalmente, `host-record` crea el registro A interno para `portal.lab.local`.

## 2. Verificación y pruebas de extremo a extremo

```text
# En CLIENT-PC (VPCS):
ip dhcp
show ip
# Resultado esperado: IP 192.168.85.50/24 GW 192.168.85.1 DNS 192.168.85.1

# En NET-SRV:
sudo ss -ulnp | grep -E ':(53|67)\b'
cat /var/lib/misc/dnsmasq.leases
dig @192.168.85.1 portal.lab.local +short
```
