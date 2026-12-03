```bash
sudo systemctl set-default multi-user.target
sudo sed -i 's/^GRUB_TIMEOUT=.*/GRUB_TIMEOUT=3/' /etc/default/grub
sudo update-grub || sudo grub2-mkconfig -o /boot/grub2/grub.cfg
systemd-analyze blame | head -n 10 > /tmp/boot-report.txt
```
