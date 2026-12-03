```bash
sudo dd if=/dev/zero of=/var/tmp/disk2.img bs=1M count=1024
LOOP=$(sudo losetup -f --show /var/tmp/disk2.img)
sudo pvcreate "$LOOP" && sudo vgcreate vg_ops "$LOOP"
sudo lvcreate -n lv_web -L 200M vg_ops && sudo mkfs.ext4 /dev/vg_ops/lv_web
sudo mkdir -p /var/webdata && sudo mount /dev/vg_ops/lv_web /var/webdata
sudo lvextend -r -L +150M /dev/vg_ops/lv_web
sudo lvcreate -n lv_swap -L 128M vg_ops && sudo mkswap /dev/vg_ops/lv_swap && sudo swapon /dev/vg_ops/lv_swap
UUID_W=$(sudo blkid -s UUID -o value /dev/vg_ops/lv_web)
UUID_S=$(sudo blkid -s UUID -o value /dev/vg_ops/lv_swap)
echo "UUID=$UUID_W /var/webdata ext4 defaults 0 2" | sudo tee -a /etc/fstab
echo "UUID=$UUID_S none swap defaults 0 0" | sudo tee -a /etc/fstab
sudo mount -a
```
