# Solución — Servicios de Red Linux: Servidor DHCP + DNS Local con dnsmasq

```bash
# NET-SRV
sudo apt-get update && sudo apt-get install -y dnsmasq
cat << 'EOF' | sudo tee /etc/dnsmasq.d/lab.conf
interface=eth0
dhcp-range=192.168.85.50,192.168.85.100,12h
dhcp-option=3,192.168.85.1
address=/portal.lab.local/192.168.85.1
EOF
sudo systemctl restart dnsmasq
```

## Verificación

- En `CLIENT-PC`: `show ip` (espera: `192.168.85.`)
- En `NET-SRV`: `ss -ulnp` (espera: `:67`)
