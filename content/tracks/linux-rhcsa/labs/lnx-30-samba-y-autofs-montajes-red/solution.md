# Solución — Compartición NFS y AutoFS: Montaje Automático Bajo Demanda

## LNX-SRV (`noble-linux` — Servidor NFS)

```bash
# 1. Configurar IP estática en ens3
sudo ip addr replace 10.60.2.10/24 dev ens3
sudo ip link set ens3 up

# 2. Instalar servidor NFS si no está presente y crear recurso compartido
sudo apt-get update && sudo apt-get install -y nfs-kernel-server
sudo mkdir -p /srv/autoshare
echo "AutoFS Lab OK" | sudo tee /srv/autoshare/readme.txt
sudo chmod 0777 /srv/autoshare

# 3. Exportar /srv/autoshare hacia la subred 10.60.2.0/24
echo "/srv/autoshare 10.60.2.0/24(rw,sync,no_subtree_check)" | sudo tee /etc/exports
sudo exportfs -rav
sudo systemctl enable --now nfs-kernel-server

# 4. Verificar exportaciones activas
sudo exportfs -v
```

## LNX-CLI (`noble-linux` — Cliente AutoFS)

```bash
# 1. Configurar IP estática en ens3 y probar ping al servidor NFS
sudo ip addr replace 10.60.2.20/24 dev ens3
sudo ip link set ens3 up
ping -c 3 10.60.2.10

# 2. Instalar AutoFS y cliente NFS
sudo apt-get update && sudo apt-get install -y autofs nfs-common

# 3. Declarar mapa maestro indirecto y archivo de montaje /etc/auto.corp
sudo mkdir -p /mnt/auto
echo "/mnt/auto /etc/auto.corp --timeout=60" | sudo tee /etc/auto.master.d/corp.autofs
echo "corp -fstype=nfs,rw,sync 10.60.2.10:/srv/autoshare" | sudo tee /etc/auto.corp
sudo systemctl enable --now autofs
sudo systemctl restart autofs

# 4. Disparar el montaje bajo demanda y verificar contenido
ls -la /mnt/auto/corp
cat /mnt/auto/corp/readme.txt
mount | grep autoshare
```

## Explicación Técnica y Verificación

- **Por qué cumple:** AutoFS intercepta el acceso a `/mnt/auto/corp` consultando `/etc/auto.master.d/corp.autofs` y monta dinámicamente `10.60.2.10:/srv/autoshare` sin depender de una entrada fija en `/etc/fstab`, evitando bloqueos durante el arranque si `LNX-SRV` está temporalmente fuera de línea.
- **Comprobación:** `sudo exportfs -v` en `LNX-SRV` lista `/srv/autoshare` para `10.60.2.0/24`, y `cat /etc/auto.corp` junto con `ls /mnt/auto/corp` en `LNX-CLI` confirman el montaje funcional.
