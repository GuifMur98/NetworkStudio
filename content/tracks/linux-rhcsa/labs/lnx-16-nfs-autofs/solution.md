```bash
sudo mkdir -p /srv/nfs_share
echo '/srv/nfs_share *(rw,sync,no_root_squash)' | sudo tee -a /etc/exports
sudo exportfs -rav 2>/dev/null || true
```
