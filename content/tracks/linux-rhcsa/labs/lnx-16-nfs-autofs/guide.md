### Sistemas de archivos de red: NFS y autofs
Exporta un directorio NFS en SRV1 (/srv/nfs_share) y configura montaje automático bajo demanda en SRV2.

#### Comandos clave
```bash
sudo mkdir -p /srv/nfs_share
echo '/srv/nfs_share *(rw,sync,no_root_squash)' | sudo tee -a /etc/exports
sudo exportfs -rav 2>/dev/null || true
```
