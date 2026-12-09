# Solución — Sistemas de archivos de red: NFS y autofs

## Comandos completos

### En `SRV1` (Servidor NFS)
```bash
sudo mkdir -p /srv/nfs_share
echo "Recurso NFS NetworkStudio" | sudo tee /srv/nfs_share/archivo.txt >/dev/null
echo '/srv/nfs_share 192.168.100.0/24(rw,sync,no_subtree_check,no_root_squash)' | sudo tee -a /etc/exports >/dev/null
sudo exportfs -rav
sudo systemctl enable --now nfs-kernel-server 2>/dev/null || sudo systemctl enable --now nfs-server 2>/dev/null || true
```

### En `SRV2` (Cliente NFS / AutoFS)
```bash
sudo ip addr add 192.168.100.20/24 dev ens3 2>/dev/null || true
sudo mkdir -p /mnt/nfs

# Opción A: Montaje bajo demanda con autofs
echo '/mnt/nfs /etc/auto.nfs --timeout=60' | sudo tee /etc/auto.master.d/nfs.autofs >/dev/null
echo 'share -fstype=nfs,rw 192.168.100.10:/srv/nfs_share' | sudo tee /etc/auto.nfs >/dev/null
sudo systemctl restart autofs 2>/dev/null || true
ls -la /mnt/nfs/share

# Opción B: Prueba manual directa con mount.nfs
# sudo mkdir -p /mnt/nfs_test
# sudo mount -t nfs 192.168.100.10:/srv/nfs_share /mnt/nfs_test
```

## Explicación técnica
- En `SRV1`, `/etc/exports` define la ruta exportada, la subred autorizada (`192.168.100.0/24`) y las opciones: `rw` permite escritura, `sync` garantiza que los datos se confirmen en disco antes de responder al cliente, y `no_subtree_check` mejora la estabilidad cuando se renombran archivos abiertos.
- `sudo exportfs -rav` reexporta todas las entradas del archivo `/etc/exports` sincronizándolas con la tabla interna del kernel (`/var/lib/nfs/etab`) sin necesidad de reiniciar todo el servidor.
- En `SRV2`, `autofs` escucha accesos bajo `/mnt/nfs` según `/etc/auto.master.d/nfs.autofs`; al acceder a `/mnt/nfs/share`, monta automáticamente `192.168.100.10:/srv/nfs_share` y lo desmonta tras 60 segundos de inactividad.

## Verificación esperada
```bash
# SRV1
cat /etc/exports
# /srv/nfs_share 192.168.100.0/24(rw,sync,no_subtree_check,no_root_squash)

sudo exportfs -v
# /srv/nfs_share  192.168.100.0/24(sync,wdelay,hide,no_subtree_check,sec=sys,rw,secure,no_root_squash,no_all_squash)
```
