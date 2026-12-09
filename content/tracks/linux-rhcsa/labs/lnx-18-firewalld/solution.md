# Solución — Seguridad de red local con firewalld y rich rules

## Comandos completos (`SRV1`)

```bash
sudo systemctl enable --now firewalld
sudo firewall-cmd --zone=public --permanent --add-service=http --add-service=ssh
sudo firewall-cmd --reload
sudo firewall-cmd --zone=public --list-all
```

*(Ejemplo opcional de Rich Rule para bloquear un atacante específico con registro)*:
```bash
# sudo firewall-cmd --zone=public --permanent --add-rich-rule='rule family="ipv4" source address="203.0.113.50/32" log prefix="FW-DROP " drop'
# sudo firewall-cmd --reload
```

## Explicación técnica
- `sudo systemctl enable --now firewalld` inicia el demonio de firewall basado en `nftables` y lo deja activo en futuros arranques.
- `sudo firewall-cmd --zone=public --permanent --add-service=http --add-service=ssh` escribe ambos servicios en `/etc/firewalld/zones/public.xml`, asegurando que sobrevivan a reinicios.
- `sudo firewall-cmd --reload` recompila las reglas permanentes y las carga en el conjunto *runtime* sin cortar las conexiones establecidas existentes, exponiendo los puertos TCP/80 (`http`) y TCP/22 (`ssh`).

## Verificación esperada
```bash
sudo firewall-cmd --list-services
# cockpit dhcpv6-client http ssh

sudo firewall-cmd --zone=public --list-all
# public (active)
#   services: ... http ssh
```
