### LNX-SRV
```bash
sudo mkdir -p /srv/autoshare && echo "AutoFS Lab" | sudo tee /srv/autoshare/readme.txt
echo "/srv/autoshare 10.60.2.0/24(rw,sync,no_subtree_check)" | sudo tee -a /etc/exports
sudo exportfs -ra && sudo systemctl restart nfs-kernel-server
```
### LNX-CLI
```bash
sudo mkdir -p /mnt/auto
echo "/mnt/auto /etc/auto.corp" | sudo tee /etc/auto.master.d/corp.autofs
echo "corp -fstype=nfs,rw 10.60.2.10:/srv/autoshare" | sudo tee /etc/auto.corp
sudo systemctl restart autofs
ls -la /mnt/auto/corp
```
